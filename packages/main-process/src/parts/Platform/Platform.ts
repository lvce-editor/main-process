import { homedir, tmpdir } from 'node:os'
import * as Path from '../Path/Path.ts'
import * as Root from '../Root/Root.ts'

const { env, platform } = process

export const isLinux = platform === 'linux'

export const isProduction = false

const homeDirectory = homedir()

export const applicationName = 'lvce-oss'

const xdgCache = env.XDG_CACHE_HOME || (homeDirectory ? Path.join(homeDirectory, '.cache') : undefined)

export const cacheDir = Path.join(xdgCache || tmpdir(), applicationName)

const xdgConfig = env.XDG_CONFIG_HOME || (homeDirectory ? Path.join(homeDirectory, '.config') : undefined)

export const configDir = Path.join(xdgConfig || tmpdir(), applicationName)

const xdgData = env.XDG_DATA_HOME || (homeDirectory ? Path.join(homeDirectory, '.local', 'share') : undefined)

const dataDir = Path.join(xdgData || tmpdir(), applicationName)

const xdgState = env.XDG_STATE_HOME || (homeDirectory ? Path.join(homeDirectory, '.local', 'state') : undefined)

export const logsDir = Path.join(xdgState || tmpdir(), applicationName, 'logs')

export const electronUserDataPath = Path.join(configDir, 'electron')

export const crashDumpsPath = Path.join(electronUserDataPath, 'Crashpad')

export const getBuiltinSelfTestPath = () => {
  return process.env.BUILTIN_SELF_TEST_PATH || Path.join(Root.root, 'extensions', 'builtin.self-test', 'bin', 'SelfTest.ts')
}

export const getWebPath = () => {
  return process.env.WEB_PATH || Path.join(Root.root, 'packages', 'web', 'src', 'web.ts')
}

export const electronSessionDataPath = Path.join(cacheDir, 'userdata')

export const windowStatePath = Path.join(cacheDir, 'window-state.json')

export const getArgvConfigPath = () => {
  return Path.join(configDir, 'argv.json')
}

export const getUserSettingsPath = () => {
  return Path.join(configDir, 'settings.json')
}

export const version = '0.0.0-dev'

export const commit = 'unknown commit'

export const scheme = 'lvce-oss'

export const fontScheme = `${scheme}-font`

export const resourceScheme = `${scheme}-resource`

export const useIpcForResponse = JSON.parse('true')

export const getSessionId = () => {
  return process.env.SESSION_ID || `persist:${scheme}`
}

export const getSharedProcessPath = () => {
  if (process.env.LVCE_SHARED_PROCESS_PATH) {
    return process.env.LVCE_SHARED_PROCESS_PATH
  }
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- isProduction is patched to true in production bundles (PatchSandboxBundles)
  if (isProduction) {
    return Path.join(Root.root, 'packages', 'shared-process', 'src', 'sharedProcessMain.ts')
  }
  return Path.join(Root.root, 'packages', 'shared-process', 'src', 'sharedProcessMain.ts')
}

export const getChromeExtensionsPath = () => {
  return Path.join(dataDir, 'electron-browser-view-chrome-extensions')
}
