import { afterEach, expect, jest, test } from '@jest/globals'

jest.unstable_mockModule('../src/parts/Cli/Cli.ts', () => ({
  canHandleFastCliArgs: jest.fn(() => 0),
  handleFastCliArgs: jest.fn(),
}))

jest.unstable_mockModule('../src/parts/HandleElectronReady/HandleElectronReady.ts', () => ({
  handleReady: jest.fn(),
}))

jest.unstable_mockModule('../src/parts/OutdatedPackage/OutdatedPackage.ts', () => ({
  handleOutdatedPackage: jest.fn(() => false),
}))

jest.unstable_mockModule('../src/parts/ParseCliArgs/ParseCliArgs.ts', () => ({
  parseCliArgs: jest.fn(() => ({ _: ['/workspace'] })),
}))

jest.unstable_mockModule('../src/parts/ReuseAppWindow/ReuseAppWindow.ts', () => ({
  openFileInAppWindow: jest.fn(() => true),
  reuseAppWindow: jest.fn(() => true),
}))

const HandleSecondInstance = await import('../src/parts/HandleSecondInstance/HandleSecondInstance.ts')
const HandleElectronReady = await import('../src/parts/HandleElectronReady/HandleElectronReady.ts')
const OutdatedPackage = await import('../src/parts/OutdatedPackage/OutdatedPackage.ts')
const ParseCliArgs = await import('../src/parts/ParseCliArgs/ParseCliArgs.ts')
const ReuseAppWindow = await import('../src/parts/ReuseAppWindow/ReuseAppWindow.ts')

afterEach(() => {
  jest.clearAllMocks()
})

test('handleSecondInstance reuses the existing window when requested', async () => {
  jest.mocked(ParseCliArgs.parseCliArgs).mockReturnValue({ _: ['/workspace'], reuse: true })

  await HandleSecondInstance.handleSecondInstance({}, [], '/home/test', ['/usr/bin/lvce', '-r', '/workspace'])

  expect(ReuseAppWindow.reuseAppWindow).toHaveBeenCalledWith({ _: ['/workspace'], reuse: true }, '/home/test')
  expect(HandleElectronReady.handleReady).not.toHaveBeenCalled()
})

test('handleSecondInstance opens a new window when reuse is unavailable', async () => {
  jest.mocked(ParseCliArgs.parseCliArgs).mockReturnValue({ _: ['/workspace'], reuse: true })
  jest.mocked(ReuseAppWindow.reuseAppWindow).mockResolvedValue(false)

  await HandleSecondInstance.handleSecondInstance({}, [], '/home/test', ['/usr/bin/lvce', '-r', '/workspace'])

  expect(HandleElectronReady.handleReady).toHaveBeenCalledWith({ _: ['/workspace'], reuse: true }, '/home/test')
})

test('handleSecondInstance opens a file in an existing window by default', async () => {
  jest.mocked(ParseCliArgs.parseCliArgs).mockReturnValue({ _: ['/workspace/file.txt'] })

  await HandleSecondInstance.handleSecondInstance({}, [], '/home/test', ['/usr/bin/lvce', '/workspace/file.txt'])

  expect(ReuseAppWindow.openFileInAppWindow).toHaveBeenCalledWith({ _: ['/workspace/file.txt'] }, '/home/test')
  expect(HandleElectronReady.handleReady).not.toHaveBeenCalled()
})

test('handleSecondInstance starts normally when no existing window can open a file', async () => {
  jest.mocked(ParseCliArgs.parseCliArgs).mockReturnValue({ _: ['/workspace/file.txt'] })
  jest.mocked(ReuseAppWindow.openFileInAppWindow).mockResolvedValue(false)

  await HandleSecondInstance.handleSecondInstance({}, [], '/home/test', ['/usr/bin/lvce', '/workspace/file.txt'])

  expect(HandleElectronReady.handleReady).toHaveBeenCalledWith({ _: ['/workspace/file.txt'] }, '/home/test')
})

test('handleSecondInstance does not open a window from an outdated package', async () => {
  jest.mocked(ParseCliArgs.parseCliArgs).mockReturnValue({ _: [] })
  jest.mocked(ReuseAppWindow.openFileInAppWindow).mockResolvedValue(false)
  jest.mocked(OutdatedPackage.handleOutdatedPackage).mockResolvedValueOnce(true)

  await HandleSecondInstance.handleSecondInstance({}, [], '/home/test', ['/usr/bin/lvce'])

  expect(HandleElectronReady.handleReady).not.toHaveBeenCalled()
})
