import { app, BrowserWindow, ipcMain, type MessagePortMain, webContents } from 'electron'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createWebContentsView, handleMessagePort } from '../../packages/main-process/src/parts/ElectronWebContentsView/ElectronWebContentsView.ts'
import * as BrowserViewState from '../../packages/main-process/src/parts/ElectronWebContentsViewState/ElectronWebContentsViewState.ts'

// The page plays the renderer worker: it starts a worker, which owns the port to the main process.
const page = `<script>
const { ipcRenderer } = require('electron')
const workerSource = \`
  const { port1, port2 } = new MessageChannel()
  port1.onmessage = (event) => {
    if (event.data.method) postMessage(event.data)
  }
  postMessage('port', [port2])
\`
window.events = []
window.connect = () => {
  window.worker = new Worker(URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' })))
  worker.onmessage = (event) => {
    if (event.data === 'port') {
      ipcRenderer.postMessage('connect', null, event.ports)
    } else {
      events.push(event.data.method)
    }
  }
}
</script>`

const waitFor = async (description: string, condition: () => boolean | Promise<boolean>): Promise<void> => {
  const end = Date.now() + 10_000
  while (!(await condition())) {
    assert.ok(Date.now() < end, `timed out waiting until ${description}`)
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
}

const createWindow = async (): Promise<BrowserWindow> => {
  const window = new BrowserWindow({ height: 700, webPreferences: { contextIsolation: false, nodeIntegration: true }, width: 1000 })
  await window.loadURL(`data:text/html,${encodeURIComponent(page)}`)
  return window
}

const connect = async (window: BrowserWindow): Promise<MessagePortMain> => {
  const connected = once(ipcMain, 'connect')
  await window.webContents.executeJavaScript('window.connect()')
  const [event] = await connected
  const [port] = event.ports
  await handleMessagePort(port, 1000 + window.id)
  return port
}

const createView = (window: BrowserWindow): Promise<number> => createWebContentsView(0, window.id, 1000 + window.id)

const assertDisposed = async (id: number): Promise<void> => {
  await waitFor(`view ${id} is destroyed`, () => !webContents.fromId(id))
  assert.equal(BrowserViewState.get(id), undefined)
}

const assertAlive = (id: number): void => {
  assert.ok(webContents.fromId(id))
  assert.ok(BrowserViewState.get(id))
}

const main = async (): Promise<void> => {
  app.on('window-all-closed', () => {})
  await app.whenReady()
  const window = await createWindow()
  const otherWindow = await createWindow()
  await connect(otherWindow)
  const otherView = await createView(otherWindow)

  const firstPort = await connect(window)
  const firstView = await createView(window)
  await webContents.fromId(firstView)!.loadURL('data:text/html,<title>first</title>')
  await waitFor('navigation events reach the worker', () =>
    window.webContents.executeJavaScript(`events.includes('ElectronBrowserView.handleDidNavigate')`),
  )
  assert.equal(await otherWindow.webContents.executeJavaScript('events.length'), 0)

  // The worker is replaced while the previous port is still open.
  await window.webContents.executeJavaScript('window.previousWorker = window.worker')
  await connect(window)
  await assertDisposed(firstView)
  const secondView = await createView(window)
  const firstClosed = once(firstPort, 'close')
  await window.webContents.executeJavaScript('previousWorker.terminate()')
  await firstClosed
  assertAlive(secondView)
  await window.webContents.executeJavaScript('events.length = 0')
  await webContents.fromId(secondView)!.loadURL('data:text/html,<title>second</title>')
  await waitFor('events reach the replacement worker', () =>
    window.webContents.executeJavaScript(`events.includes('ElectronBrowserView.handleDidNavigate')`),
  )

  await window.webContents.executeJavaScript('worker.terminate()')
  await assertDisposed(secondView)
  assert.deepEqual(window.contentView.children.length, 0)

  await connect(window)
  const reloadedView = await createView(window)
  window.webContents.reload()
  await assertDisposed(reloadedView)
  await waitFor('the page is reloaded', () => window.webContents.executeJavaScript(`document.readyState === 'complete' && !window.worker`))

  await connect(window)
  const closedView = await createView(window)
  window.close()
  await assertDisposed(closedView)

  assertAlive(otherView)
  otherWindow.close()
  await assertDisposed(otherView)
  assert.deepEqual(BrowserViewState.getAll(), [])
  assert.deepEqual(webContents.getAllWebContents(), [])
  console.log('PASS: browser views follow the lifetime of the worker connection that created them')
}

main().then(
  () => app.exit(0),
  (error) => {
    console.error(error)
    app.exit(1)
  },
)
