import type { launchSharedProcess } from '../LaunchSharedProcess/LaunchSharedProcess.ts'

export const state: { promise: ReturnType<typeof launchSharedProcess> | undefined } = {
  promise: undefined,
}
