import { beforeEach, expect, jest, test } from '@jest/globals'

beforeEach(() => {
  jest.restoreAllMocks()
  jest.resetModules()
  jest.resetAllMocks()
})

jest.unstable_mockModule('electron', () => {
  return {
    BrowserWindow: {
      getAllWindows: jest.fn(() => {
        throw new Error('not implemented')
      }),
    },
  }
})

const getWebContentsViews = jest.fn((): readonly unknown[] => [])

jest.unstable_mockModule('../src/parts/ElectronWebContentsViewState/ElectronWebContentsViewState.ts', () => ({
  getAll: getWebContentsViews,
}))

const CreatePidMap = await import('../src/parts/CreatePidMap/CreatePidMap.ts')
const UtilityProcessState = await import('../src/parts/UtilityProcessState/UtilityProcessState.ts')
const electron = await import('electron')

beforeEach(() => {
  UtilityProcessState.state.all = Object.create(null)
  getWebContentsViews.mockReturnValue([])
})

test('createPidMap - detect chrome devtools', () => {
  jest.mocked(electron.BrowserWindow.getAllWindows).mockImplementation(() => {
    return [
      {
        webContents: {
          devToolsWebContents: {
            getOSProcessId() {
              return 200_152
            },
          },
          getOSProcessId() {
            return 123
          },
        },
      },
    ] as unknown as Electron.BrowserWindow[]
  })
  expect({ ...CreatePidMap.createPidMap() }).toStrictEqual({ 123: 'renderer', 200_152: 'chrome-devtools' })
})

test('createPidMap - detect renderer', () => {
  jest.mocked(electron.BrowserWindow.getAllWindows).mockImplementation(() => {
    return [
      {
        webContents: {
          getOSProcessId() {
            return 200_152
          },
        },
      },
    ] as unknown as Electron.BrowserWindow[]
  })
  expect({ ...CreatePidMap.createPidMap() }).toStrictEqual({
    200_152: 'renderer',
  })
})

test('createPidMap - unknown renderer', () => {
  jest.mocked(electron.BrowserWindow.getAllWindows).mockImplementation(() => {
    return []
  })
  expect({ ...CreatePidMap.createPidMap() }).toStrictEqual({})
})

test('createPidMap - web contents view with hostname', () => {
  jest.mocked(electron.BrowserWindow.getAllWindows).mockReturnValue([])
  getWebContentsViews.mockReturnValue([
    {
      view: {
        webContents: {
          getOSProcessId() {
            return 200_152
          },
          getURL() {
            return 'https://soundcloud.com/discover'
          },
        },
      },
    },
  ])

  expect({ ...CreatePidMap.createPidMap() }).toStrictEqual({
    200_152: 'webcontents-view / soundcloud.com',
  })
})

test('createPidMap - web contents view without hostname', () => {
  jest.mocked(electron.BrowserWindow.getAllWindows).mockReturnValue([])
  getWebContentsViews.mockReturnValue([
    {
      view: {
        webContents: {
          getOSProcessId() {
            return 200_152
          },
          getURL() {
            return 'file:///tmp/error.html'
          },
        },
      },
    },
  ])

  expect({ ...CreatePidMap.createPidMap() }).toStrictEqual({
    200_152: 'webcontents-view',
  })
})

test('createPidMap - utility process', () => {
  jest.mocked(electron.BrowserWindow.getAllWindows).mockReturnValue([])
  UtilityProcessState.add(123, {}, 'file-system-process')

  expect({ ...CreatePidMap.createPidMap() }).toStrictEqual({
    123: 'file-system-process',
  })
})
