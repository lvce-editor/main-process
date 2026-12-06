import { safeStorage } from 'electron'
import * as EncodingType from '../EncodingType/EncodingType.ts'

// Chromium prefixes ciphertext created with a key from the Linux secret service
// (libsecret or KWallet) with `v11`. Without a keyring, the async encryptor
// falls back to a hardcoded key and uses the `v10` prefix instead.
const linuxKeyringPrefix = 'v11'
const keyringProbe = 'lvce-keyring-probe'

export const getSelectedStorageBackend = () => {
  return safeStorage.getSelectedStorageBackend()
}

export const isEncryptionAvailable = (): Promise<boolean> => {
  return safeStorage.isAsyncEncryptionAvailable()
}

export const isLinuxKeyringEncryption = async (): Promise<boolean> => {
  const encrypted = await safeStorage.encryptStringAsync(keyringProbe)
  return encrypted.subarray(0, linuxKeyringPrefix.length).toString('latin1') === linuxKeyringPrefix
}

export const encrypt = async (plainText: string): Promise<string> => {
  const encrypted = await safeStorage.encryptStringAsync(plainText)
  return encrypted.toString(EncodingType.Base64)
}

export const decrypt = async (encrypted: string): Promise<string> => {
  const buffer = Buffer.from(encrypted, EncodingType.Base64)
  const { result } = await safeStorage.decryptStringAsync(buffer)
  return result
}
