import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getLoadedConfig } from '../GetOrCreateConfig/GetOrCreateConfig.ts'
import { root } from '../Root/Root.ts'

export const hasPackageChanged = (): boolean => {
  const original = getLoadedConfig()
  if (!original) {
    return false
  }
  const path = join(root, 'config.json')
  if (!existsSync(path)) {
    // The update moved or removed the directory this process was started from.
    return true
  }
  try {
    const installed = JSON.parse(readFileSync(path, 'utf8'))
    return typeof original.commit === 'string' && typeof installed.commit === 'string' && original.commit !== installed.commit
  } catch {
    // The package manager is still writing the new manifest.
    return true
  }
}
