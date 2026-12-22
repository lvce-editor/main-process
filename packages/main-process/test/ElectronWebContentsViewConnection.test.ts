import { beforeEach, expect, jest, test } from '@jest/globals'
import * as RpcRegistry from '@lvce-editor/rpc-registry'
import { EventEmitter } from 'node:events'

const createRpc = jest.fn<() => Promise<unknown>>()

jest.unstable_mockModule('electron', () => ({
  BrowserWindow: {},
  webContents: {},
  WebContentsView: class {},
}))

jest.unstable_mockModule('../src/parts/HandleElectronMessagePort/HandleElectronMessagePort.ts', () => ({
  handleElectronMessagePort: async (_messagePort: unknown, rpcId: number) => {
    RpcRegistry.set(rpcId, (await createRpc()) as Parameters<typeof RpcRegistry.set>[1])
  },
}))

jest.unstable_mockModule('../src/parts/ElectronBrowserViewEventListeners/ElectronBrowserViewEventListeners.ts', () => ({}))

jest.unstable_mockModule('../src/parts/ElectronSessionForBrowserView/ElectronSessionForBrowserView.ts', () => ({
  getSession: jest.fn(),
}))

const ElectronWebContentsView = await import('../src/parts/ElectronWebContentsView/ElectronWebContentsView.ts')
const ElectronWebContentsViewIpc = await import('../src/parts/ElectronWebContentsViewIpc/ElectronWebContentsViewIpc.ts')
const ElectronWebContentsViewState = await import('../src/parts/ElectronWebContentsViewState/ElectronWebContentsViewState.ts')

const connectionId = 1007
const otherConnectionId = 1008

const createRpcForPort = () => ({ send: jest.fn() })

const connect = async (id = connectionId) => {
  const port = new EventEmitter()
  const rpc = createRpcForPort()
  createRpc.mockResolvedValueOnce(rpc)
  await ElectronWebContentsView.handleMessagePort(port, id)
  return { port, rpc }
}

const addView = (id: number, ownerId = connectionId) => {
  const close = jest.fn()
  const view = { webContents: { close, isDestroyed: () => false } }
  const browserWindow = { contentView: { removeChildView: jest.fn() }, isDestroyed: () => false }
  ElectronWebContentsViewState.add(id, browserWindow as unknown as Electron.BrowserWindow, view as unknown as Electron.WebContentsView, ownerId)
  return close
}

beforeEach(() => {
  createRpc.mockReset()
  ElectronWebContentsViewState.clear()
  RpcRegistry.remove(connectionId)
  RpcRegistry.remove(otherConnectionId)
})

test('events are sent through the connection that owns the view', async () => {
  const { rpc } = await connect()
  const other = await connect(otherConnectionId)
  addView(1)

  ElectronWebContentsViewIpc.send(1, 'ElectronBrowserView.handleDidNavigate', 1, 'https://example.com')

  expect(rpc.send).toHaveBeenCalledTimes(1)
  expect(rpc.send).toHaveBeenCalledWith('ElectronBrowserView.handleDidNavigate', 1, 'https://example.com')
  expect(other.rpc.send).not.toHaveBeenCalled()
})

test('closing a connection disposes only its own views', async () => {
  const { port } = await connect()
  const other = await connect(otherConnectionId)
  const closeFirst = addView(1)
  const closeSecond = addView(2)
  const closeOther = addView(3, otherConnectionId)

  port.emit('close')

  expect(closeFirst).toHaveBeenCalledTimes(1)
  expect(closeSecond).toHaveBeenCalledTimes(1)
  expect(closeOther).not.toHaveBeenCalled()
  expect(ElectronWebContentsViewState.getIdsByConnectionId(connectionId)).toStrictEqual([])
  expect(RpcRegistry.get(connectionId)).toBeUndefined()
  expect(RpcRegistry.get(otherConnectionId)).toBe(other.rpc)
})

test('replacing a connection disposes the views of the previous connection', async () => {
  await connect()
  const close = addView(1)

  const { rpc } = await connect()

  expect(close).toHaveBeenCalledTimes(1)
  expect(ElectronWebContentsViewState.get(1)).toBeUndefined()
  expect(RpcRegistry.get(connectionId)).toBe(rpc)
})

test('a late close of a replaced connection keeps the views of the new connection', async () => {
  const { port: oldPort } = await connect()
  const { port, rpc } = await connect()
  const close = addView(2)

  oldPort.emit('close')

  expect(close).not.toHaveBeenCalled()
  expect(ElectronWebContentsViewState.get(2)).toBeDefined()
  expect(RpcRegistry.get(connectionId)).toBe(rpc)

  port.emit('close')

  expect(close).toHaveBeenCalledTimes(1)
  expect(RpcRegistry.get(connectionId)).toBeUndefined()
})

test('a connection that closes while it is being set up is not registered', async () => {
  const port = new EventEmitter()
  createRpc.mockImplementationOnce(async () => {
    port.emit('close')
    return createRpcForPort()
  })

  await ElectronWebContentsView.handleMessagePort(port, connectionId)

  expect(RpcRegistry.get(connectionId)).toBeUndefined()
})
