import { freemem } from 'node:os'

// Measured with Electron 45 on Linux: a worker heap snapshot temporarily grows
// the renderer process by about 12.4 times the worker's used heap for heaps of
// many small objects (147 MB used heap -> 1.8 GB peak growth).
const snapshotMemoryFactor = 13

const formatMegabytes = (bytes: number): string => {
  return `${Math.ceil(bytes / 1024 / 1024)} MB`
}

export const getRequiredMemory = (usedHeapSize: number): number => {
  return usedHeapSize * snapshotMemoryFactor
}

export const getAvailableMemory = (): number | undefined => {
  // macOS reports only completely free pages, which would refuse most snapshots.
  if (process.platform === 'darwin') {
    return undefined
  }
  // Uses MemAvailable on Linux. Chromium moves the main process into its own
  // systemd scope, so cgroup limits of the main process do not apply to the renderer.
  return freemem()
}

export const assertEnoughMemory = (usedHeapSize: unknown, workerName: string): void => {
  if (typeof usedHeapSize !== 'number' || !Number.isFinite(usedHeapSize) || usedHeapSize <= 0) {
    return
  }
  const availableMemory = getAvailableMemory()
  if (availableMemory === undefined || !Number.isFinite(availableMemory) || availableMemory <= 0) {
    return
  }
  const requiredMemory = getRequiredMemory(usedHeapSize)
  if (requiredMemory <= availableMemory) {
    return
  }
  throw new Error(
    `Not enough memory to take a heap snapshot of ${workerName}: its ${formatMegabytes(usedHeapSize)} heap needs about ${formatMegabytes(requiredMemory)}, but only ${formatMegabytes(availableMemory)} is available`,
  )
}
