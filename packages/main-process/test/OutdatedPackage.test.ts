import { beforeEach, expect, jest, test } from '@jest/globals'

const showMessageBox = jest.fn<(options: object) => Promise<{ response: number }>>()
const hasPackageChanged = jest.fn(() => true)
const canRelaunch = jest.fn(() => true)
const restart = jest.fn()
jest.unstable_mockModule('electron', () => ({ dialog: { showMessageBox } }))
jest.unstable_mockModule('../src/parts/HasPackageChanged/HasPackageChanged.ts', () => ({ hasPackageChanged }))
jest.unstable_mockModule('../src/parts/RestartApplication/RestartApplication.ts', () => ({ canRelaunch, restart }))
const { handleOutdatedPackage } = await import('../src/parts/OutdatedPackage/OutdatedPackage.ts')

beforeEach(() => {
  jest.clearAllMocks()
})

test('does nothing while the package is unchanged', async () => {
  hasPackageChanged.mockReturnValueOnce(false)
  expect(await handleOutdatedPackage()).toBe(false)
  expect(showMessageBox).not.toHaveBeenCalled()
})

test('restarts after confirmation', async () => {
  showMessageBox.mockResolvedValue({ response: 0 })
  expect(await handleOutdatedPackage()).toBe(true)
  expect(showMessageBox).toHaveBeenCalledWith(expect.objectContaining({ buttons: ['Restart', 'Cancel'] }))
  expect(restart).toHaveBeenCalledTimes(1)
})

test('keeps the running application when cancelled', async () => {
  showMessageBox.mockResolvedValue({ response: 1 })
  expect(await handleOutdatedPackage()).toBe(true)
  expect(restart).not.toHaveBeenCalled()
})

test('offers to quit when the updated application cannot be relaunched', async () => {
  canRelaunch.mockReturnValueOnce(false)
  showMessageBox.mockResolvedValue({ response: 0 })
  await handleOutdatedPackage()
  expect(showMessageBox).toHaveBeenCalledWith(expect.objectContaining({ buttons: ['Quit', 'Cancel'] }))
  expect(restart).toHaveBeenCalledTimes(1)
})

test('shows one prompt for repeated launches', async () => {
  const { promise, resolve } = Promise.withResolvers<{ response: number }>()
  showMessageBox.mockReturnValue(promise)
  const first = handleOutdatedPackage()
  expect(await handleOutdatedPackage()).toBe(true)
  resolve({ response: 1 })
  await first
  expect(showMessageBox).toHaveBeenCalledTimes(1)
})
