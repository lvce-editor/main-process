import { app, BrowserWindow, dialog, protocol } from 'electron'
import assert from 'node:assert/strict'
import { existsSync, writeFileSync } from 'node:fs'
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { commandMapRef } from '../../packages/main-process/src/parts/CommandMapRef/CommandMapRef.ts'
import { handleSecondInstance } from '../../packages/main-process/src/parts/HandleSecondInstance/HandleSecondInstance.ts'
import { handleWindowAllClosed } from '../../packages/main-process/src/parts/HandleWindowAllClosed/HandleWindowAllClosed.ts'
import { createElectronSession } from '../../packages/main-process/src/parts/CreateElectronSession/CreateElectronSession.ts'
import { createWindowCloseHandler } from '../../packages/main-process/src/parts/CreateWindowCloseHandler/CreateWindowCloseHandler.ts'
import { executeWindowFunction } from '../../packages/main-process/src/parts/ElectronWindow/ElectronWindow.ts'
import { getOrCreateConfig } from '../../packages/main-process/src/parts/GetOrCreateConfig/GetOrCreateConfig.ts'
import * as IpcChildType from '../../packages/main-process/src/parts/IpcChildType/IpcChildType.ts'
import * as Platform from '../../packages/main-process/src/parts/Platform/Platform.ts'
import { enable } from '../../packages/main-process/src/parts/Protocol/Protocol.ts'
import * as RestartApplication from '../../packages/main-process/src/parts/RestartApplication/RestartApplication.ts'
import { root } from '../../packages/main-process/src/parts/Root/Root.ts'
import * as SharedProcess from '../../packages/main-process/src/parts/SharedProcess/SharedProcess.ts'
import { trackWindowRenderer } from '../../packages/main-process/src/parts/TrackWindowRenderer/TrackWindowRenderer.ts'

enable(protocol)
app.on('window-all-closed', handleWindowAllClosed)
commandMapRef['Exit.exit'] = () => {
  writeFileSync(join(root, 'shared-close'), 'real shared-process close command executed')
  setImmediate(() => app.quit())
}
commandMapRef['Process.writeStdout'] = (value) => process.stdout.write(value)
commandMapRef['Process.writeStderr'] = (value) => process.stderr.write(value)
const marker = join(root, 'restarting')
const mode = process.argv.at(-1)

const main = async (): Promise<void> => {
  await app.whenReady()
  writeFileSync(join(root, 'pid'), String(process.pid))
  await SharedProcess.getOrCreate({ method: IpcChildType.ElectronUtilityProcess })
  const restarted = existsSync(marker)
  const commit = restarted ? 'new' : 'old'
  const config = getOrCreateConfig()
  assert.equal(config.commit, commit)
  const preload = join(root, 'static', commit, 'preload.cjs')
  const window = new BrowserWindow({ show: false, webPreferences: { preload, sandbox: false, session: createElectronSession() } })
  const isRendererAvailable = trackWindowRenderer(window.webContents, preload)
  const connected = new Promise<void>((resolve) => window.webContents.ipc.once('port', () => resolve()))
  const cancelled = Promise.withResolvers<void>()
  let rpcCalls = 0
  const closeHandler = createWindowCloseHandler(
    window,
    {
      invoke: async (method) => {
        rpcCalls++
        if (method === 'Window.canClose') {
          if (mode === 'startup-close') {
            return new Promise(() => {})
          }
          return window.webContents.executeJavaScript('globalThis.closeAllowed')
        }
        await writeFile(join(root, 'saved'), 'saved before relaunch')
      },
    },
    (error) => {
      throw error
    },
    undefined,
    undefined,
    {
      isRendererAvailable,
      onCloseCancelled: () => {
        RestartApplication.cancel()
        cancelled.resolve()
      },
    },
  )
  window.on('close', closeHandler)
  if (mode === 'preload-failure') {
    await rm(preload)
    await window.loadURL(`${Platform.scheme}://-/`)
    assert.equal(isRendererAvailable(), false)
    app.once('will-quit', () => assert.equal(rpcCalls, 0, 'failed preload must not wait for renderer RPC'))
    app.once('will-quit', () => writeFileSync(join(root, 'success'), 'failed-preload Quit passed'))
    app.quit()
    return
  }
  await window.loadURL(`${Platform.scheme}://-/`)
  if (mode === 'startup-close') {
    window.show()
    assert.equal(window.isVisible(), true)
    app.once('will-quit', () => {
      assert.equal(rpcCalls, 0, 'closing before the renderer connects must not wait for close RPC')
      writeFileSync(join(root, 'success'), 'native window closed before renderer RPC connection')
    })
    window.close()
    return
  }
  await connected
  assert.equal(isRendererAvailable(), true)
  assert.equal(await window.webContents.executeJavaScript('document.documentElement.dataset.preload'), commit)
  assert.equal(await window.webContents.executeJavaScript('globalThis.loadedBuild'), commit)
  if (restarted) {
    assert.equal(await readFile(join(root, 'saved'), 'utf8'), 'saved before relaunch')
    app.once('will-quit', () => writeFileSync(join(root, 'success'), 'restarted into new preload and assets'))
    app.quit()
    return
  }
  if (mode === 'normal-close') {
    app.once('will-quit', () => {
      assert.equal(rpcCalls, 2, 'a connected renderer must confirm close and persist its state')
      assert.equal(existsSync(join(root, 'shared-close')), true)
      writeFileSync(join(root, 'success'), 'normal close reached the real shared-process command')
    })
    window.close()
    return
  }
  const reloaded = new Promise<void>((resolve) => window.webContents.once('did-finish-load', resolve))
  const reconnected = new Promise<void>((resolve) => window.webContents.ipc.once('port', () => resolve()))
  executeWindowFunction(window.id, 'reload')
  await Promise.all([reloaded, reconnected])
  assert.equal(await window.webContents.executeJavaScript('globalThis.loadedBuild'), 'old')

  // Replace the build and remove its old preload exactly as package installation does.
  await mkdir(join(root, 'static', 'new'), { recursive: true })
  await writeFile(join(root, 'static', 'new', 'preload.cjs'), await readFile(preload, 'utf8'))
  await writeFile(join(root, 'static', 'new', 'app.js'), "globalThis.loadedBuild = 'new'; globalThis.closeAllowed = true")
  const html = await readFile(join(root, 'static', 'index.html'), 'utf8')
  await writeFile(join(root, 'static', 'index.html'), html.replaceAll('/old/', '/new/'))
  const manifest = JSON.parse(await readFile(join(root, 'config.json'), 'utf8'))
  await writeFile(join(root, 'config.json'), JSON.stringify({ ...manifest, commit: 'new', files: { '/index.html': 0, '/new/app.js': 1 } }))
  await rm(join(root, 'static', 'old'), { recursive: true })
  await rm(join(root, 'shared-process'), { recursive: true })
  await cp(join(root, 'new-shared-process'), join(root, 'shared-process'), { recursive: true })

  if (mode === 'updated-close') {
    app.once('will-quit', () => writeFileSync(join(root, 'success'), 'updated package closed without importing obsolete shared-process modules'))
    window.close()
    return
  }

  if (mode === 'updated-second-launch' || mode === 'moved-second-launch') {
    const isMoved = mode === 'moved-second-launch'
    if (isMoved) {
      await rm(join(root, 'config.json'))
      await rm(join(root, 'static'), { recursive: true })
      app.getAppPath = () => join(root, 'moved')
    }
    const prompts: string[] = []
    let response = 1
    dialog.showMessageBox = async (options) => {
      prompts.push((options as Electron.MessageBoxOptions).buttons?.[0] || '')
      return { checkboxChecked: false, response }
    }
    const label = isMoved ? 'Quit' : 'Restart'
    await handleSecondInstance({}, [], root, process.argv.slice(0, 2))
    assert.deepEqual(prompts, [label])
    assert.equal(BrowserWindow.getAllWindows().length, 1, 'an outdated process must not open a window without its files')
    assert.equal(window.isDestroyed(), false, 'cancel preserves the live editor')
    app.once('will-quit', () => {
      writeFileSync(isMoved ? join(root, 'success') : marker, 'moved application quit after confirmation')
    })
    response = 0
    await handleSecondInstance({}, [], root, process.argv.slice(0, 2))
    assert.deepEqual(prompts, [label, label])
    return
  }

  await window.webContents.executeJavaScript('globalThis.closeAllowed = false')
  executeWindowFunction(window.id, 'reload')
  await cancelled.promise
  assert.equal(window.isDestroyed(), false, 'cancel preserves the live editor')
  assert.equal(await window.webContents.executeJavaScript('globalThis.loadedBuild'), 'old')
  assert.equal(existsSync(marker), false)

  await window.webContents.executeJavaScript('globalThis.closeAllowed = true')
  app.once('will-quit', () => {
    // The next process verifies the new preload, assets and previously persisted state.
    writeFileSync(marker, 'ready')
  })
  executeWindowFunction(window.id, 'reload')
}

void main().catch((error: unknown) => {
  console.error(error)
  app.exit(1)
})
