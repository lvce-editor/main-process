import { beforeEach, expect, jest, test } from '@jest/globals'

jest.unstable_mockModule('electron', () => {
  return {
    safeStorage: {
      decryptString: jest.fn(),
      decryptStringAsync: jest.fn(),
      encryptString: jest.fn(),
      encryptStringAsync: jest.fn(),
      getSelectedStorageBackend: jest.fn(),
      isAsyncEncryptionAvailable: jest.fn(),
      isEncryptionAvailable: jest.fn(),
    },
  }
})

const electron = await import('electron')
const ElectronSafeStorage = await import('../src/parts/ElectronSafeStorage/ElectronSafeStorage.ts')

const expectNoDeprecatedApiCalls = (): void => {
  expect(electron.safeStorage.isEncryptionAvailable).not.toHaveBeenCalled()
  expect(electron.safeStorage.encryptString).not.toHaveBeenCalled()
  expect(electron.safeStorage.decryptString).not.toHaveBeenCalled()
}

beforeEach(() => {
  jest.resetAllMocks()
})

test('isEncryptionAvailable - error', async () => {
  jest.mocked(electron.safeStorage.isAsyncEncryptionAvailable).mockRejectedValue(new TypeError('x is not a function'))
  await expect(ElectronSafeStorage.isEncryptionAvailable()).rejects.toThrow(new TypeError('x is not a function'))
})

test('isEncryptionAvailable uses the non-deprecated async api', async () => {
  jest.mocked(electron.safeStorage.isAsyncEncryptionAvailable).mockResolvedValue(true)
  await expect(ElectronSafeStorage.isEncryptionAvailable()).resolves.toBe(true)
  expect(electron.safeStorage.isAsyncEncryptionAvailable).toHaveBeenCalledTimes(1)
  expectNoDeprecatedApiCalls()
})

test('encrypt - error', async () => {
  jest.mocked(electron.safeStorage.encryptStringAsync).mockRejectedValue(new TypeError('x is not a function'))
  await expect(ElectronSafeStorage.encrypt('test')).rejects.toThrow(new TypeError('x is not a function'))
})

test('encrypt uses the non-deprecated async api', async () => {
  jest.mocked(electron.safeStorage.encryptStringAsync).mockResolvedValue(Buffer.from('encrypted'))
  await expect(ElectronSafeStorage.encrypt('test')).resolves.toBe('ZW5jcnlwdGVk')
  expect(electron.safeStorage.encryptStringAsync).toHaveBeenCalledTimes(1)
  expect(electron.safeStorage.encryptStringAsync).toHaveBeenCalledWith('test')
  expectNoDeprecatedApiCalls()
})

test('decrypt - error', async () => {
  jest.mocked(electron.safeStorage.decryptStringAsync).mockRejectedValue(new Error('Error while decrypting'))
  await expect(ElectronSafeStorage.decrypt('ZW5jcnlwdGVk')).rejects.toThrow(new Error('Error while decrypting'))
})

test('decrypt uses the non-deprecated async api', async () => {
  jest.mocked(electron.safeStorage.decryptStringAsync).mockResolvedValue({ result: 'test', shouldReEncrypt: false })
  await expect(ElectronSafeStorage.decrypt('ZW5jcnlwdGVk')).resolves.toBe('test')
  expect(electron.safeStorage.decryptStringAsync).toHaveBeenCalledWith(Buffer.from('encrypted'))
  expectNoDeprecatedApiCalls()
})

test.each([
  ['v11', true],
  ['v10', false],
])('isLinuxKeyringEncryption detects %s ciphertext', async (prefix, expected) => {
  jest.mocked(electron.safeStorage.encryptStringAsync).mockResolvedValue(Buffer.from(`${prefix}ciphertext`))
  await expect(ElectronSafeStorage.isLinuxKeyringEncryption()).resolves.toBe(expected)
  expectNoDeprecatedApiCalls()
})
