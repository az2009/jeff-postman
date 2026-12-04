import { app, BrowserWindow, screen } from 'electron'
import { join } from 'path'

/**
 * Ícone das janelas: no app instalado vai em resources; em desenvolvimento fica em build/.
 * O Windows usa o .ico; o Linux, o .png (no Mac a janela não tem ícone: vale o do .app).
 */
export function appIconPath(): string {
  const file = process.platform === 'win32' ? 'icon.ico' : 'icon.png'
  return app.isPackaged ? join(process.resourcesPath, file) : join(__dirname, '../../build', file)
}

/**
 * Tela de abertura: janela sem bordas só com a logo (splash.png, 3:1) enquanto a principal carrega.
 * A principal aparece quando estiver pronta e a logo já tiver ficado MIN_MS na tela.
 */

/** tom escuro do fundo da logo: a janela nasce com ele, sem piscar branco antes da imagem */
export const SPLASH_BG = '#060016'
/** tempo da logo na tela, para dar tempo de vê-la */
const MIN_MS = 3000
/** limite para a logo aparecer (carregar a imagem); passou disso, segue sem ela */
const SHOW_TIMEOUT_MS = 2000

let splash: BrowserWindow | null = null
let minTime: Promise<void> = Promise.resolve()

export function showSplash(): void {
  const { width: sw } = screen.getPrimaryDisplay().workAreaSize
  const width = Math.min(840, Math.round(sw * 0.6))
  splash = new BrowserWindow({
    width,
    height: Math.round(width / 3),
    center: true,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    show: false,
    backgroundColor: SPLASH_BG,
    title: 'JeffClient',
    icon: appIconPath(),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  })
  splash.setMenu(null)
  // tela fixa, sem navegação nem janelas novas
  splash.webContents.on('will-navigate', (e) => e.preventDefault())
  splash.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  // os MIN_MS contam de quando a logo aparece; se ela nunca aparecer, a principal não fica presa
  minTime = new Promise((r) => {
    splash?.once('show', () => setTimeout(r, MIN_MS))
    setTimeout(r, MIN_MS + SHOW_TIMEOUT_MS)
  })
  splash.once('ready-to-show', () => splash?.show())
  splash.on('closed', () => (splash = null))
  const dev = process.env['ELECTRON_RENDERER_URL']
  if (dev) splash.loadURL(`${dev}/splash.html`)
  else splash.loadFile(join(__dirname, '../renderer/splash.html'))
}

/** A tela de abertura não tem barra de título nem tela do app: fica de fora do tema e dos avisos. */
export function isSplash(win: BrowserWindow): boolean {
  return win === splash
}

/** Mostra a janela principal depois do tempo mínimo da logo e fecha a tela de abertura. */
export function revealAfterSplash(win: BrowserWindow): void {
  minTime.then(() => {
    if (win.isDestroyed()) return
    win.show()
    win.focus()
    if (splash && !splash.isDestroyed()) splash.close()
  })
}
