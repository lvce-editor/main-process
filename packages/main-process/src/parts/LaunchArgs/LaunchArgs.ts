import { readFileSync } from 'node:fs'

const getOriginalArgs = (): readonly string[] => {
  return readFileSync('/proc/self/cmdline', 'utf8').split('\0').slice(1, -1)
}

// The arguments that start this application again. Linux packages that run on a
// system Electron can preload a script that removes the application path from
// process.argv, and Electron without that path shows its default page.
export const getLaunchArgs = (argv: readonly string[]): readonly string[] => {
  if (process.platform === 'linux' && process.defaultApp) {
    try {
      return getOriginalArgs()
    } catch {
      // Fall back to process.argv when /proc is not available.
    }
  }
  return argv.slice(1)
}
