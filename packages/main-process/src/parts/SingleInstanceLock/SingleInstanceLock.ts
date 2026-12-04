import { app } from 'electron'

export const requestSingleInstanceLock = (argv: readonly string[]): boolean => {
  return app.requestSingleInstanceLock(argv)
}
