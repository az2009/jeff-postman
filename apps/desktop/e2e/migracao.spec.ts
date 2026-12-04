import { _electron as electron, expect, test } from '@playwright/test'
import { existsSync, mkdtempSync, renameSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import type { JeffClientBridge } from '../src/shared/types'

declare const window: { jeffClient: JeffClientBridge }

/**
 * Migração do JEFF Postman: os dados da pasta antiga chegam à nova, inclusive as Settings cifradas
 * (a chave do safeStorage mora no Local State, que tem de vir junto e valer na primeira abertura).
 */
test('dados do JEFF Postman chegam ao JeffClient, com as Settings cifradas abrindo', async () => {
  const base = mkdtempSync(join(tmpdir(), 'jeffclient-migracao-'))
  const oldDir = join(base, 'JEFF Postman')
  const cwd = join(__dirname, '..')
  try {
    // 1) "app antigo": grava uma collection e uma Setting cifrada na pasta do JEFF Postman
    const old = await electron.launch({ args: ['.'], cwd, env: { ...process.env, JEFFCLIENT_USER_DATA: oldDir, JEFFCLIENT_E2E: '1' } })
    const p1 = await old.firstWindow()
    await p1.waitForSelector('.tabbar')
    await p1.evaluate(async () => {
      const c = window.jeffClient
      await c.invoke('collections:create', 'Migrada')
      const s = await c.invoke('settings:get')
      await c.invoke('settings:set', { ...s, proxy: { ...s.proxy, host: 'proxy.migracao.test' } })
    })
    await old.close()
    // o banco do app antigo tinha outro nome
    for (const suffix of ['', '-wal']) {
      const f = join(oldDir, 'jeffclient.db' + suffix)
      if (existsSync(f)) renameSync(f, join(oldDir, 'jeff-postman.db' + suffix))
    }
    rmSync(join(oldDir, 'jeffclient.db-shm'), { force: true })

    // 2) primeira abertura do JeffClient: copia a pasta e abre os dados
    const app = await electron.launch({ args: ['.'], cwd, env: { ...process.env, JEFFCLIENT_TEST_APPDATA: base, JEFFCLIENT_E2E: '1' } })
    const p2 = await app.firstWindow()
    await p2.waitForSelector('.tabbar')
    const got = await p2.evaluate(async () => {
      const c = window.jeffClient
      return {
        collections: (await c.invoke('collections:list')).map((x) => x.name),
        proxyHost: (await c.invoke('settings:get')).proxy.host,
        dbPath: (await c.invoke('app:info')).dbPath
      }
    })
    await app.close()
    expect(got.collections).toContain('Migrada')
    expect(got.proxyHost).toBe('proxy.migracao.test')
    expect(got.dbPath).toBe(join(base, 'JeffClient', 'jeffclient.db'))
    // a pasta antiga fica intacta, como cópia de segurança
    expect(existsSync(join(oldDir, 'jeff-postman.db'))).toBe(true)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})
