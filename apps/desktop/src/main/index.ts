import { app, BrowserWindow, dialog, safeStorage } from 'electron'
import { basename, dirname, join } from 'path'
import { copyFileSync, cpSync, existsSync, mkdirSync, renameSync, rmSync } from 'fs'
import { execFileSync } from 'child_process'
import { pathToFileURL } from 'url'
import { Repo } from './db'
import { registerIpc } from './ipc'
import { createAppWindow, getMainWindow, registerWindowIpc } from './windows'
import { showSplash } from './splash'

/** Endereço da tela do app (o servidor do Vite em desenvolvimento, o index.html empacotado no build). */
function isAppUrl(url: string): boolean {
  try {
    const u = new URL(url)
    const dev = process.env['ELECTRON_RENDERER_URL']
    if (dev) return u.origin === new URL(dev).origin
    const page = pathToFileURL(join(__dirname, '../renderer/index.html')).pathname
    return u.protocol === 'file:' && decodeURIComponent(u.pathname).toLowerCase() === decodeURIComponent(page).toLowerCase()
  } catch {
    return false
  }
}

let repo: Repo | null = null

// testes (E2E e manuais) rodam com uma pasta de dados própria, sem tocar no banco do usuário
if (process.env.JEFFCLIENT_USER_DATA) app.setPath('userData', process.env.JEFFCLIENT_USER_DATA)
// teste da migração: uma pasta-base própria no lugar do %APPDATA% (a do JEFF Postman fica dentro dela)
const testAppData = process.env.JEFFCLIENT_TEST_APPDATA
if (testAppData) {
  app.setPath('appData', testAppData)
  app.setPath('userData', join(testAppData, 'JeffClient'))
}

const DB_FILE = 'jeffclient.db'
// (as constantes da migração ficam antes da chamada: ela roda na carga do módulo, antes do ready)
/** Caches do Chromium: não vale copiar, ele refaz. */
const SKIP_ON_COPY = new Set([
  'Cache', 'Code Cache', 'GPUCache', 'GPUPersistentCache', 'GrShaderCache', 'ShaderCache',
  'DawnGraphiteCache', 'DawnWebGPUCache', 'Shared Dictionary', 'Crashpad', 'DevToolsActivePort',
  // travas do Chromium: com o app antigo aberto não dá para lê-las, e cada processo cria a sua
  'lockfile', 'SingletonLock', 'SingletonCookie', 'SingletonSocket'
])
// mesmo id dos atalhos do instalador (appId): a barra de tarefas agrupa e fixa com o ícone certo
if (process.platform === 'win32') app.setAppUserModelId('local.jeffclient.app')
// uma instância só (por pasta de dados): abrir de novo traz para a frente a janela que já está aberta,
// em vez de outra tela de abertura e outro processo gravando no mesmo banco
const primary = app.requestSingleInstanceLock()
if (!primary) app.quit()
app.on('second-instance', () => {
  const win = getMainWindow()
  // ainda na tela de abertura: a principal aparece sozinha quando terminar
  if (!win || !win.isVisible()) return
  if (win.isMinimized()) win.restore()
  win.focus()
})
// antes do ready: o Chromium cria o Local State (com a chave do safeStorage) ao iniciar
const migrationError = primary ? migrateFromJeffPostman() : null

app.whenReady().then(() => {
  if (!primary) return
  // a cópia falhou: abrir agora criaria um banco vazio e as próximas aberturas não tentariam de novo
  if (migrationError) {
    dialog.showErrorBox(
      'JeffClient',
      `Não foi possível trazer os seus dados do JEFF Postman.

Feche o JEFF Postman, se estiver aberto, e abra o JeffClient de novo. Os dados continuam intactos na pasta antiga.

Detalhe: ${migrationError}`
    )
    app.quit()
    return
  }
  const dbPath = join(app.getPath('userData'), DB_FILE)
  migrateFromCarteiro(dbPath)
  repo = new Repo(dbPath)
  if (safeStorage.isEncryptionAvailable()) {
    repo.crypt = {
      enc: (s) => safeStorage.encryptString(s),
      dec: (b) => safeStorage.decryptString(Buffer.from(b))
    }
  }
  registerIpc(repo, dbPath, isAppUrl)
  registerWindowIpc(isAppUrl)
  // nos testes automáticos a primeira janela tem de ser a do app
  if (!process.env.JEFFCLIENT_E2E) showSplash()
  createAppWindow('main', isAppUrl)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createAppWindow('main', isAppUrl)
  })
})

app.on('window-all-closed', () => {
  repo?.close()
  repo = null
  if (process.platform !== 'darwin') app.quit()
})

/**
 * O app se chamava "JEFF Postman" até 03/12/2026. Na primeira abertura com o nome novo, copia a pasta
 * antiga (%APPDATA%\JEFF Postman) para a nova (%APPDATA%\JeffClient), com o banco renomeado para
 * jeffclient.db. Vai junto o Local State: sem ele as Settings e os tokens OAuth cifrados não abrem.
 * O banco é copiado por último e entra pelo rename: se a cópia falhar no meio, a próxima abertura tenta
 * de novo. A pasta antiga fica como cópia de segurança. Devolve a mensagem de erro, se a cópia falhar.
 */
function migrateFromJeffPostman(): string | null {
  if (process.env.JEFFCLIENT_USER_DATA) return null
  const newDir = app.getPath('userData')
  const newDb = join(newDir, DB_FILE)
  const oldDir = join(app.getPath('appData'), 'JEFF Postman')
  const oldDb = join(oldDir, 'jeff-postman.db')
  if (existsSync(newDb) || !existsSync(oldDb)) return null
  // aberto, ele pode estar gravando no meio da cópia, e o que for editado nele depois não viria junto
  if (!testAppData && jeffPostmanRunning()) return 'o JEFF Postman está aberto.'
  try {
    // sobra de uma tentativa que falhou: um -wal de outra cópia não pode ser aplicado no banco novo
    for (const suffix of ['-wal', '-shm']) rmSync(newDb + suffix, { force: true })
    cpSync(oldDir, newDir, {
      recursive: true,
      filter: (src) => !SKIP_ON_COPY.has(basename(src)) && !basename(src).startsWith('jeff-postman.db')
    })
    // o -shm o SQLite refaz; o -wal tem transações ainda não passadas para o banco
    if (existsSync(oldDb + '-wal')) copyFileSync(oldDb + '-wal', newDb + '-wal')
    copyFileSync(oldDb, newDb + '.migrando')
    renameSync(newDb + '.migrando', newDb)
    return null
  } catch (e) {
    console.error('Falha ao trazer os dados do JEFF Postman:', e)
    return (e as Error).message ?? String(e)
  }
}

/** O JEFF Postman está rodando? (lista de processos do Windows; na dúvida, segue com a cópia) */
function jeffPostmanRunning(): boolean {
  if (process.platform !== 'win32') return false
  try {
    const out = execFileSync('tasklist', ['/FI', 'IMAGENAME eq JEFF Postman.exe', '/NH'], { encoding: 'utf8', windowsHide: true, timeout: 5000 })
    return out.toLowerCase().includes('jeff postman.exe')
  } catch {
    return false
  }
}

/**
 * O app se chamava "Carteiro" até 24/11/2026. Na primeira abertura com o nome novo, copia o banco
 * antigo (%APPDATA%\Carteiro\carteiro.db, com -wal e -shm). A pasta antiga fica como cópia de segurança.
 */
function migrateFromCarteiro(newPath: string): void {
  if (process.env.JEFFCLIENT_USER_DATA || existsSync(newPath)) return
  const old = join(app.getPath('appData'), 'Carteiro', 'carteiro.db')
  if (!existsSync(old)) return
  mkdirSync(dirname(newPath), { recursive: true })
  for (const suffix of ['', '-wal', '-shm']) {
    if (existsSync(old + suffix)) copyFileSync(old + suffix, newPath + suffix)
  }
}
