import { beforeEach, expect, jest, test } from '@jest/globals'

const mockInfo = jest.fn()
const mockExit = jest.fn()
const mockGetArgv = jest.fn(() => [])
const mockGetSharedProcessPath = jest.fn(() => '/shared-process.js')
const mockPerformanceMark = jest.fn()
const mockIsEnabled = jest.fn(() => false)
const mockCompleteProfile = jest.fn<(failure: string) => Promise<void>>(async () => {})
const mockCreateElectronUtilityProcessRpc = jest.fn()
const mockInvokeAndTransfer = jest.fn(async () => {})
const mockMessagePortRpcCreate = jest.fn(async () => {})

jest.unstable_mockModule('../src/parts/Logger/Logger.ts', () => ({
  info: mockInfo,
}))

jest.unstable_mockModule('../src/parts/Process/Process.ts', () => ({
  exit: mockExit,
  getArgv: mockGetArgv,
}))

jest.unstable_mockModule('../src/parts/Platform/Platform.ts', () => ({
  getSharedProcessPath: mockGetSharedProcessPath,
  isProduction: false,
}))

jest.unstable_mockModule('../src/parts/Performance/Performance.ts', () => ({
  mark: mockPerformanceMark,
}))

jest.unstable_mockModule('../src/parts/StartupCpuProfile/StartupCpuProfile.ts', () => ({
  complete: mockCompleteProfile,
  isEnabled: mockIsEnabled,
}))

jest.unstable_mockModule('../src/parts/CreateElectronUtilityProcessRpc/CreateElectronUtilityProcessRpc.ts', () => ({
  createElectronUtilityProcessRpc: mockCreateElectronUtilityProcessRpc,
}))

jest.unstable_mockModule('../src/parts/GetPortTuple/GetPortTuple.ts', () => ({
  getPortTuple: () => ({ port1: {}, port2: {} }),
}))

jest.unstable_mockModule('@lvce-editor/rpc', () => ({
  ElectronMessagePortRpcClient: {
    create: mockMessagePortRpcCreate,
  },
}))

const LaunchSharedProcess = await import('../src/parts/LaunchSharedProcess/LaunchSharedProcess.ts')

type ExitListener = (code: number | null) => void

let listeners: Record<string, ExitListener>

const launch = async () => {
  listeners = Object.create(null)
  const rawIpc = {
    on: jest.fn((event: string, listener: ExitListener) => {
      listeners[event] = listener
    }),
  }
  mockCreateElectronUtilityProcessRpc.mockImplementation(async () => ({
    invokeAndTransfer: mockInvokeAndTransfer,
    ipc: {
      _rawIpc: rawIpc,
    },
  }))
  await LaunchSharedProcess.launchSharedProcess({ method: 'test' })
}

const sharedProcessExitedLogs = () => mockInfo.mock.calls.filter((call) => String(call[0]).includes('shared process exited'))

beforeEach(() => {
  jest.clearAllMocks()
  mockIsEnabled.mockReturnValue(false)
})

test('launchSharedProcess - does not log when shared process exits with code 0', async () => {
  await launch()

  listeners.exit(0)

  expect(sharedProcessExitedLogs()).toStrictEqual([])
  expect(mockExit).toHaveBeenCalledWith(0)
})

test('launchSharedProcess - logs and exits with the code when shared process exits with non-zero code', async () => {
  await launch()

  listeners.exit(1)

  expect(sharedProcessExitedLogs()).toStrictEqual([['[main process] shared process exited with code 1']])
  expect(mockExit).toHaveBeenCalledWith(1)
})

test('launchSharedProcess - logs when shared process exits without a code', async () => {
  await launch()

  listeners.exit(null)

  expect(sharedProcessExitedLogs()).toStrictEqual([['[main process] shared process exited with code null']])
  expect(mockExit).toHaveBeenCalledWith(null)
})

test('launchSharedProcess - completes startup cpu profile on code 0 without logging', async () => {
  mockIsEnabled.mockReturnValue(true)
  await launch()

  listeners.exit(0)

  expect(sharedProcessExitedLogs()).toStrictEqual([])
  expect(mockCompleteProfile).toHaveBeenCalledWith('Shared process exited with code 0')
  expect(mockExit).not.toHaveBeenCalled()
})
