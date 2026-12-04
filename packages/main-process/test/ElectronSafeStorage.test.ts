import { beforeEach, expect, jest, test } from '@jest/globals'

jest.unstable_mockModule('electron', () => {
  return {
    safeStorage: {
      decryptString: jest.fn(),
      encryptString: jest.fn(),
      isEncryptionAvailable: jest.fn(),
      setUsePlainTextEncryption: jest.fn(),
    },
  }
})

const electron = await import('electron')
const ElectronSafeStorage = await import('../src/parts/ElectronSafeStorage/ElectronSafeStorage.ts')

beforeEach(() => {
  jest.resetAllMocks()
  jest.mocked(electron.safeStorage.isEncryptionAvailable).mockReturnValue(true)
})

test('isEncryptionAvailable - error', () => {
  jest.mocked(electron.safeStorage.isEncryptionAvailable).mockImplementation(() => {
    throw new TypeError('x is not a function')
  })
  expect(() => ElectronSafeStorage.isEncryptionAvailable()).toThrow(new TypeError('x is not a function'))
})

test('isEncryptionAvailable', () => {
  jest.mocked(electron.safeStorage.isEncryptionAvailable).mockImplementation(() => {
    return true
  })
  expect(ElectronSafeStorage.isEncryptionAvailable()).toBe(true)
  expect(electron.safeStorage.isEncryptionAvailable).toHaveBeenCalledTimes(1)
})

test('encryptString - error', () => {
  jest.mocked(electron.safeStorage.encryptString).mockImplementation(() => {
    throw new TypeError('x is not a function')
  })
  expect(() => ElectronSafeStorage.encrypt('test')).toThrow(new TypeError('x is not a function'))
})

test('encryptString', () => {
  const encrypted = Buffer.from('encrypted')
  jest.mocked(electron.safeStorage.encryptString).mockReturnValue(encrypted)
  expect(ElectronSafeStorage.encrypt('test')).toBe('ZW5jcnlwdGVk')
  expect(electron.safeStorage.encryptString).toHaveBeenCalledTimes(1)
  expect(electron.safeStorage.encryptString).toHaveBeenCalledWith('test')
})

test('encryptString does not enable the non-persistent in-memory fallback', () => {
  jest.mocked(electron.safeStorage.isEncryptionAvailable).mockReturnValue(false)
  jest.mocked(electron.safeStorage.encryptString).mockImplementation(() => {
    throw new Error('Encryption is not available')
  })

  expect(() => ElectronSafeStorage.encrypt('test')).toThrow(new Error('Encryption is not available'))
  expect(electron.safeStorage.setUsePlainTextEncryption).not.toHaveBeenCalled()
  expect(electron.safeStorage.encryptString).toHaveBeenCalledWith('test')
})
