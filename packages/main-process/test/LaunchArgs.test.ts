import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'

const readFileSync = jest.fn<() => string>()
jest.unstable_mockModule('node:fs', () => ({ readFileSync }))
const { getLaunchArgs } = await import('../src/parts/LaunchArgs/LaunchArgs.ts')

const { platform } = process

const setProcess = (value: string, defaultApp: boolean | undefined): void => {
  Object.defineProperties(process, {
    defaultApp: { configurable: true, value: defaultApp },
    platform: { configurable: true, value },
  })
}

beforeEach(() => {
  readFileSync.mockReset()
})

afterEach(() => {
  setProcess(platform, undefined)
})

test('keeps the application path that a system Electron preload removed from argv', () => {
  setProcess('linux', true)
  readFileSync.mockReturnValue('/usr/lib/electron45/electron\0--require\0/usr/lib/lvce/lvce.js\0/usr/lib/lvce/app\0/workspace\0')
  expect(getLaunchArgs(['/usr/lib/electron45/electron', '/workspace'])).toStrictEqual([
    '--require',
    '/usr/lib/lvce/lvce.js',
    '/usr/lib/lvce/app',
    '/workspace',
  ])
})

test('uses argv when the original command line is not readable', () => {
  setProcess('linux', true)
  readFileSync.mockImplementation(() => {
    throw new Error('ENOENT')
  })
  expect(getLaunchArgs(['/usr/bin/electron', '/app'])).toStrictEqual(['/app'])
})

test.each(['linux', 'darwin', 'win32'])('uses argv for a bundled Electron on %s', (value) => {
  setProcess(value, undefined)
  expect(getLaunchArgs(['/usr/bin/lvce', '/workspace'])).toStrictEqual(['/workspace'])
  expect(readFileSync).not.toHaveBeenCalled()
})
