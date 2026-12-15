import * as Electron from 'electron'
import { closeSync, mkdirSync, openSync, rmSync, writeSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import * as Assert from '../Assert/Assert.ts'
import * as HeapSnapshotMemory from '../HeapSnapshotMemory/HeapSnapshotMemory.ts'

interface TargetInfo {
  readonly parentFrameId?: string
  readonly targetId: string
  readonly title: string
  readonly type: string
}

interface TargetInfosResult {
  readonly targetInfos: readonly TargetInfo[]
}

interface FrameTreeResult {
  readonly frameTree: {
    readonly frame: {
      readonly id: string
    }
  }
}

const getFileName = (workerName: string): string => {
  const safeWorkerName =
    workerName
      .replaceAll(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-/, '')
      .replace(/-$/, '') || 'worker'
  return `${safeWorkerName}-${Date.now()}.heapsnapshot`
}

const normalizeWorkerName = (workerName: string): string => {
  return workerName.replace(/^\[worker-\d+\] /, '').replace(/ \[worker-\d+\]$/, '')
}

interface RenderProcessGoneDetails {
  readonly reason?: string
}

// Pending debugger commands never settle when the renderer crashes, for example
// when the system kills it while it builds a large snapshot.
const watchTarget = (webContents: Electron.WebContents, electronDebugger: Electron.Debugger, workerName: string) => {
  const waiters = new Set<(error: Error) => void>()
  let goneError: Error | undefined
  const fail = (message: string): void => {
    if (goneError) return
    goneError = new Error(message)
    for (const reject of waiters) {
      reject(goneError)
    }
  }
  const handleRenderProcessGone = (_event: unknown, details: RenderProcessGoneDetails | undefined): void => {
    const reason = details?.reason || 'unknown'
    fail(
      reason === 'oom'
        ? `The window ran out of memory while taking a heap snapshot of ${workerName}`
        : `The window's renderer process exited (${reason}) while taking a heap snapshot of ${workerName}`,
    )
  }
  const handleDestroyed = (): void => {
    fail(`The window was closed while taking a heap snapshot of ${workerName}`)
  }
  const handleDetach = (): void => {
    fail(`The debugger detached while taking a heap snapshot of ${workerName}`)
  }
  webContents.on('render-process-gone', handleRenderProcessGone)
  webContents.on('destroyed', handleDestroyed)
  electronDebugger.on('detach', handleDetach)
  const run = async <T>(command: Promise<T>): Promise<T> => {
    const { promise, reject } = Promise.withResolvers<never>()
    if (goneError) {
      reject(goneError)
    } else {
      waiters.add(reject)
    }
    try {
      return await Promise.race([command, promise])
    } finally {
      waiters.delete(reject)
    }
  }
  return {
    dispose: (): void => {
      webContents.off('render-process-gone', handleRenderProcessGone)
      webContents.off('destroyed', handleDestroyed)
      electronDebugger.off('detach', handleDetach)
    },
    isGone: (): boolean => goneError !== undefined,
    run,
  }
}

const getUsedHeapSize = async (
  run: <T>(command: Promise<T>) => Promise<T>,
  electronDebugger: Electron.Debugger,
  sessionId: string,
): Promise<unknown> => {
  try {
    const { usedSize } = await run(electronDebugger.sendCommand('Runtime.getHeapUsage', undefined, sessionId))
    return usedSize
  } catch {
    return undefined
  }
}

export const takeWorkerHeapSnapshot = async (windowId: number, workerName: string): Promise<string> => {
  Assert.number(windowId)
  Assert.string(workerName)
  const browserWindow = Electron.BrowserWindow.fromId(windowId)
  if (!browserWindow) {
    throw new Error(`Browser window not found: ${windowId}`)
  }
  const { webContents } = browserWindow
  const electronDebugger = webContents.debugger
  const wasAttached = electronDebugger.isAttached()
  let fileDescriptor: number | undefined
  let filePath = ''
  let sessionId = ''
  let success = false
  if (!wasAttached) {
    electronDebugger.attach()
  }
  const target = watchTarget(webContents, electronDebugger, workerName)
  const { run } = target
  try {
    const { frameTree } = (await run(electronDebugger.sendCommand('Page.getFrameTree'))) as FrameTreeResult
    const { targetInfos } = (await run(electronDebugger.sendCommand('Target.getTargets'))) as TargetInfosResult
    const normalizedWorkerName = normalizeWorkerName(workerName)
    const matchingTargets = targetInfos.filter(
      (targetInfo) => targetInfo.type === 'worker' && normalizeWorkerName(targetInfo.title) === normalizedWorkerName,
    )
    const matchingFrameTargets = matchingTargets.filter((targetInfo) => targetInfo.parentFrameId === frameTree.frame.id)
    let workerTarget: TargetInfo | undefined
    if (matchingFrameTargets.length === 1) {
      workerTarget = matchingFrameTargets[0]
    } else if (matchingTargets.length === 1 && matchingTargets[0].parentFrameId === undefined) {
      workerTarget = matchingTargets[0]
    }
    if (!workerTarget) {
      throw new Error(`Worker not found: ${workerName}`)
    }
    const attachResult = await run(
      electronDebugger.sendCommand('Target.attachToTarget', {
        flatten: true,
        targetId: workerTarget.targetId,
      }),
    )
    sessionId = attachResult.sessionId
    // Building the snapshot happens inside the renderer process. Refuse early
    // instead of risking that the system kills the whole window.
    HeapSnapshotMemory.assertEnoughMemory(await getUsedHeapSize(run, electronDebugger, sessionId), workerName)
    const downloadsPath = Electron.app.getPath('downloads')
    mkdirSync(downloadsPath, { recursive: true })
    filePath = join(downloadsPath, getFileName(workerName))
    fileDescriptor = openSync(filePath, 'wx')
    const currentFileDescriptor = fileDescriptor
    let writeError: Error | undefined
    const handleMessage = (_event: unknown, method: string, parameters: { readonly chunk: string }, messageSessionId: string): void => {
      if (method !== 'HeapProfiler.addHeapSnapshotChunk' || messageSessionId !== sessionId || writeError) {
        return
      }
      try {
        writeSync(currentFileDescriptor, parameters.chunk)
      } catch (error) {
        writeError = error as Error
      }
    }
    electronDebugger.on('message', handleMessage)
    try {
      await run(electronDebugger.sendCommand('HeapProfiler.enable', undefined, sessionId))
      await run(electronDebugger.sendCommand('HeapProfiler.takeHeapSnapshot', { reportProgress: false }, sessionId))
      if (writeError) {
        throw writeError
      }
    } finally {
      electronDebugger.off('message', handleMessage)
    }
    success = true
    return pathToFileURL(filePath).href
  } finally {
    try {
      if (fileDescriptor !== undefined) {
        closeSync(fileDescriptor)
      }
      if (!success && filePath) {
        rmSync(filePath, { force: true })
      }
    } finally {
      try {
        if (sessionId && !target.isGone() && electronDebugger.isAttached()) {
          await run(electronDebugger.sendCommand('Target.detachFromTarget', { sessionId }))
        }
      } finally {
        target.dispose()
        if (!wasAttached && electronDebugger.isAttached()) {
          electronDebugger.detach()
        }
      }
    }
  }
}
