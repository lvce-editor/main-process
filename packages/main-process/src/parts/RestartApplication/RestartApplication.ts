import { app } from 'electron'
import { existsSync } from 'node:fs'
import * as LaunchArgs from '../LaunchArgs/LaunchArgs.ts'

let pending = false

const resumeQuit = (): void => {
  setImmediate(() => app.quit())
}

// An update can move the application, for example when a distribution changes its package layout.
export const canRelaunch = (): boolean => {
  return existsSync(app.getPath('exe')) && existsSync(app.getAppPath())
}

const relaunch = (): void => {
  cancel()
  if (!canRelaunch()) {
    return
  }
  app.relaunch({ args: [...LaunchArgs.getLaunchArgs(process.argv)], execPath: app.getPath('exe') })
}

export const cancel = (): void => {
  pending = false
  app.off('window-all-closed', resumeQuit)
  app.off('will-quit', relaunch)
}

export const restart = (): void => {
  if (pending) {
    return
  }
  pending = true
  // Relaunch only after every window has approved closing and saved its state.
  app.once('will-quit', relaunch)
  app.once('window-all-closed', resumeQuit)
  setImmediate(() => {
    if (pending) {
      app.quit()
    }
  })
}
