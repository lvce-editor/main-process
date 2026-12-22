import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { EventEmitter } from 'node:events'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import * as os from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

let attached = false
let downloadsPath = ''
let mockWindow: unknown
let takeSnapshotError: Error | undefined
let onTakeSnapshot: (() => Promise<void>) | undefined
let usedHeapSize = 1024
let heapUsageError: Error | undefined
const platformDescriptor = Object.getOwnPropertyDescriptor(process, 'platform')!
const setPlatform = (platform: NodeJS.Platform): void => {
  Object.defineProperty(process, 'platform', { ...platformDescriptor, value: platform })
}
let webContents: EventEmitter

const emitter = new EventEmitter()
const electronDebugger = {
  attach: jest.fn(() => {
    attached = true
  }),
  detach: jest.fn(() => {
    attached = false
  }),
  isAttached: jest.fn(() => attached),
  off: jest.fn((event: string, listener: (...args: readonly unknown[]) => void) => {
    emitter.off(event, listener)
  }),
  on: jest.fn((event: string, listener: (...args: readonly unknown[]) => void) => {
    emitter.on(event, listener)
  }),
  sendCommand: jest.fn(async (method: string, _parameters?: unknown, sessionId?: string) => {
    switch (method) {
      case 'HeapProfiler.enable':
        return {}
      case 'HeapProfiler.takeHeapSnapshot':
        emitter.emit('message', {}, 'Runtime.consoleAPICalled', {}, sessionId)
        emitter.emit('message', {}, 'HeapProfiler.addHeapSnapshotChunk', { chunk: 'ignored' }, 'other-session')
        emitter.emit('message', {}, 'HeapProfiler.addHeapSnapshotChunk', { chunk: '{"snapshot":' }, sessionId)
        emitter.emit('message', {}, 'HeapProfiler.addHeapSnapshotChunk', { chunk: '{}}' }, sessionId)
        if (onTakeSnapshot) {
          await onTakeSnapshot()
        }
        if (takeSnapshotError) {
          throw takeSnapshotError
        }
        return {}
      case 'Page.getFrameTree':
        return { frameTree: { frame: { id: 'main-frame' } } }
      case 'Runtime.getHeapUsage':
        if (heapUsageError) {
          throw heapUsageError
        }
        return { totalSize: usedHeapSize * 2, usedSize: usedHeapSize }
      case 'Target.attachToTarget':
        return { sessionId: 'worker-session' }
      case 'Target.detachFromTarget':
        return {}
      case 'Target.getTargets':
        return {
          targetInfos: [
            { targetId: 'page-target', title: 'Lvce Editor', type: 'page' },
            {
              parentFrameId: 'other-frame',
              targetId: 'other-worker-target',
              title: 'Extension API (Electron): sample.extension',
              type: 'worker',
            },
            {
              parentFrameId: 'main-frame',
              targetId: 'worker-target',
              title: 'Extension API (Electron): sample.extension',
              type: 'worker',
            },
          ],
        }
      default:
        throw new Error(`Unexpected command: ${method}`)
    }
  }),
}

const freemem = jest.fn(() => 64 * 1024 * 1024 * 1024)
jest.unstable_mockModule('node:os', () => ({ ...os, freemem }))

jest.unstable_mockModule('electron', () => ({
  app: {
    getPath: jest.fn(() => downloadsPath),
  },
  BrowserWindow: {
    fromId: jest.fn(() => mockWindow),
  },
}))

const { takeWorkerHeapSnapshot } = await import('../src/parts/TakeWorkerHeapSnapshot/TakeWorkerHeapSnapshot.ts')

beforeEach(() => {
  jest.clearAllMocks()
  emitter.removeAllListeners()
  attached = false
  takeSnapshotError = undefined
  onTakeSnapshot = undefined
  usedHeapSize = 1024
  heapUsageError = undefined
  freemem.mockReturnValue(64 * 1024 * 1024 * 1024)
  webContents = Object.assign(new EventEmitter(), { debugger: electronDebugger })
  downloadsPath = mkdtempSync(join(os.tmpdir(), 'lvce-worker-heap-snapshot-'))
  mockWindow = { webContents }
})

afterEach(() => {
  jest.restoreAllMocks()
  Object.defineProperty(process, 'platform', platformDescriptor)
  rmSync(downloadsPath, { force: true, recursive: true })
})

test('takes a heap snapshot for the named worker', async () => {
  jest.spyOn(Date, 'now').mockReturnValue(123_456)

  const result = await takeWorkerHeapSnapshot(7, 'Extension API (Electron): sample.extension')

  expect(result).toBe(pathToFileURL(join(downloadsPath, 'Extension-API-Electron-sample.extension-123456.heapsnapshot')).href)
  expect(readFileSync(fileURLToPath(result), 'utf8')).toBe('{"snapshot":{}}')
  expect(electronDebugger.sendCommand).toHaveBeenNthCalledWith(1, 'Page.getFrameTree')
  expect(electronDebugger.sendCommand).toHaveBeenNthCalledWith(2, 'Target.getTargets')
  expect(electronDebugger.sendCommand).toHaveBeenNthCalledWith(3, 'Target.attachToTarget', {
    flatten: true,
    targetId: 'worker-target',
  })
  expect(electronDebugger.sendCommand).toHaveBeenNthCalledWith(4, 'Runtime.getHeapUsage', undefined, 'worker-session')
  expect(electronDebugger.sendCommand).toHaveBeenNthCalledWith(5, 'HeapProfiler.enable', undefined, 'worker-session')
  expect(electronDebugger.sendCommand).toHaveBeenNthCalledWith(6, 'HeapProfiler.takeHeapSnapshot', { reportProgress: false }, 'worker-session')
  expect(electronDebugger.sendCommand).toHaveBeenNthCalledWith(7, 'Target.detachFromTarget', { sessionId: 'worker-session' })
  expect(electronDebugger.attach).toHaveBeenCalledTimes(1)
  expect(electronDebugger.detach).toHaveBeenCalledTimes(1)
  expect(webContents.eventNames()).toStrictEqual([])
  expect(emitter.eventNames()).toStrictEqual([])
})

test('takes a heap snapshot when Electron omits the worker parent frame id', async () => {
  electronDebugger.sendCommand.mockResolvedValueOnce({ frameTree: { frame: { id: 'main-frame' } } }).mockResolvedValueOnce({
    targetInfos: [
      {
        targetId: 'worker-target',
        title: 'Extension API (Electron): sample.extension',
        type: 'worker',
      },
    ],
  })

  const result = await takeWorkerHeapSnapshot(7, 'Extension API (Electron): sample.extension')

  expect(readFileSync(fileURLToPath(result), 'utf8')).toBe('{"snapshot":{}}')
  expect(electronDebugger.sendCommand).toHaveBeenCalledWith('Target.attachToTarget', {
    flatten: true,
    targetId: 'worker-target',
  })
})

test('takes a heap snapshot when Electron prefixes the worker target title', async () => {
  electronDebugger.sendCommand.mockResolvedValueOnce({ frameTree: { frame: { id: 'main-frame' } } }).mockResolvedValueOnce({
    targetInfos: [
      {
        parentFrameId: 'main-frame',
        targetId: 'worker-target',
        title: '[worker-18] Extension API (Electron): sample.extension',
        type: 'worker',
      },
    ],
  })

  const result = await takeWorkerHeapSnapshot(7, 'Extension API (Electron): sample.extension')

  expect(readFileSync(fileURLToPath(result), 'utf8')).toBe('{"snapshot":{}}')
  expect(electronDebugger.sendCommand).toHaveBeenCalledWith('Target.attachToTarget', {
    flatten: true,
    targetId: 'worker-target',
  })
})

test('takes a heap snapshot when the requested worker name has an internal worker suffix', async () => {
  electronDebugger.sendCommand.mockResolvedValueOnce({ frameTree: { frame: { id: 'main-frame' } } }).mockResolvedValueOnce({
    targetInfos: [
      {
        parentFrameId: 'main-frame',
        targetId: 'worker-target',
        title: '[worker-21] Explorer Worker',
        type: 'worker',
      },
    ],
  })

  const result = await takeWorkerHeapSnapshot(7, 'Explorer Worker [worker-1]')

  expect(readFileSync(fileURLToPath(result), 'utf8')).toBe('{"snapshot":{}}')
  expect(electronDebugger.sendCommand).toHaveBeenCalledWith('Target.attachToTarget', {
    flatten: true,
    targetId: 'worker-target',
  })
})

test('does not select an ambiguous same-window worker', async () => {
  electronDebugger.sendCommand.mockResolvedValueOnce({ frameTree: { frame: { id: 'main-frame' } } }).mockResolvedValueOnce({
    targetInfos: [
      {
        parentFrameId: 'main-frame',
        targetId: 'first-worker-target',
        title: '[worker-21] Explorer Worker',
        type: 'worker',
      },
      {
        parentFrameId: 'main-frame',
        targetId: 'second-worker-target',
        title: '[worker-22] Explorer Worker',
        type: 'worker',
      },
    ],
  })

  await expect(takeWorkerHeapSnapshot(7, 'Explorer Worker [worker-1]')).rejects.toThrow('Worker not found: Explorer Worker [worker-1]')
  expect(electronDebugger.sendCommand).not.toHaveBeenCalledWith('Target.attachToTarget', expect.objectContaining({ targetId: expect.any(String) }))
})

test('reuses an attached debugger', async () => {
  attached = true

  await takeWorkerHeapSnapshot(7, 'Extension API (Electron): sample.extension')

  expect(electronDebugger.attach).not.toHaveBeenCalled()
  expect(electronDebugger.detach).not.toHaveBeenCalled()
})

test('throws when the browser window does not exist', async () => {
  mockWindow = undefined

  await expect(takeWorkerHeapSnapshot(7, 'Extension API (Electron): sample.extension')).rejects.toThrow('Browser window not found: 7')
  expect(electronDebugger.attach).not.toHaveBeenCalled()
})

test('throws when the worker does not exist', async () => {
  electronDebugger.sendCommand.mockResolvedValueOnce({ frameTree: { frame: { id: 'main-frame' } } }).mockResolvedValueOnce({ targetInfos: [] })

  await expect(takeWorkerHeapSnapshot(7, 'Extension API (Electron): missing.extension')).rejects.toThrow(
    'Worker not found: Extension API (Electron): missing.extension',
  )
  expect(electronDebugger.detach).toHaveBeenCalledTimes(1)
})

test('removes an incomplete snapshot', async () => {
  takeSnapshotError = new Error('Snapshot failed')

  await expect(takeWorkerHeapSnapshot(7, 'Extension API (Electron): sample.extension')).rejects.toThrow('Snapshot failed')
  expect(readdirSync(downloadsPath)).toStrictEqual([])
})

const hang = async (): Promise<void> => {
  await new Promise(() => {})
}

test.each([
  [
    'the renderer runs out of memory',
    () => webContents.emit('render-process-gone', {}, { reason: 'oom' }),
    'The window ran out of memory while taking a heap snapshot of Extension API (Electron): sample.extension',
  ],
  [
    'the renderer is killed',
    () => webContents.emit('render-process-gone', {}, { reason: 'killed' }),
    "The window's renderer process exited (killed) while taking a heap snapshot of Extension API (Electron): sample.extension",
  ],
  [
    'the window is closed',
    () => webContents.emit('destroyed'),
    'The window was closed while taking a heap snapshot of Extension API (Electron): sample.extension',
  ],
  [
    'the debugger detaches',
    () => emitter.emit('detach'),
    'The debugger detached while taking a heap snapshot of Extension API (Electron): sample.extension',
  ],
])('stops waiting for an unfinished snapshot when %s', async (_name, stop, message) => {
  // Debugger commands of a crashed renderer never settle.
  onTakeSnapshot = hang
  const result = takeWorkerHeapSnapshot(7, 'Extension API (Electron): sample.extension')
  await new Promise((resolve) => setImmediate(resolve))
  stop()

  await expect(result).rejects.toThrow(message)
  expect(readdirSync(downloadsPath)).toStrictEqual([])
  expect(electronDebugger.sendCommand).not.toHaveBeenCalledWith('Target.detachFromTarget', expect.anything())
  expect(electronDebugger.detach).toHaveBeenCalledTimes(1)
  expect(webContents.eventNames()).toStrictEqual([])
  expect(emitter.listenerCount('message')).toBe(0)
  expect(emitter.listenerCount('detach')).toBe(0)
})

test('refuses a snapshot that needs more memory than is available', async () => {
  setPlatform('linux')
  freemem.mockReturnValue(1024 * 1024 * 1024)
  usedHeapSize = 180 * 1024 * 1024

  await expect(takeWorkerHeapSnapshot(7, 'Extension API (Electron): sample.extension')).rejects.toThrow(
    'Not enough memory to take a heap snapshot of Extension API (Electron): sample.extension: its 180 MB heap needs about 2340 MB, but only 1024 MB is available',
  )
  expect(electronDebugger.sendCommand).not.toHaveBeenCalledWith('HeapProfiler.takeHeapSnapshot', expect.anything(), expect.anything())
  expect(electronDebugger.sendCommand).toHaveBeenCalledWith('Target.detachFromTarget', { sessionId: 'worker-session' })
  expect(readdirSync(downloadsPath)).toStrictEqual([])
  expect(electronDebugger.detach).toHaveBeenCalledTimes(1)
})

test('takes a snapshot when enough memory is available', async () => {
  setPlatform('linux')
  freemem.mockReturnValue(4 * 1024 * 1024 * 1024)
  usedHeapSize = 180 * 1024 * 1024

  const result = await takeWorkerHeapSnapshot(7, 'Extension API (Electron): sample.extension')

  expect(readFileSync(fileURLToPath(result), 'utf8')).toBe('{"snapshot":{}}')
})

test('takes a snapshot when the heap usage is unavailable', async () => {
  freemem.mockReturnValue(1)
  heapUsageError = new Error('Not supported')

  const result = await takeWorkerHeapSnapshot(7, 'Extension API (Electron): sample.extension')

  expect(readFileSync(fileURLToPath(result), 'utf8')).toBe('{"snapshot":{}}')
})

test('does not estimate snapshot memory on macOS', async () => {
  setPlatform('darwin')
  freemem.mockReturnValue(1)
  usedHeapSize = 180 * 1024 * 1024

  const result = await takeWorkerHeapSnapshot(7, 'Extension API (Electron): sample.extension')

  expect(readFileSync(fileURLToPath(result), 'utf8')).toBe('{"snapshot":{}}')
})
