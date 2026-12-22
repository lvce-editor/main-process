import { beforeEach, expect, jest, test } from '@jest/globals'
import EventEmitter from 'node:events'

const browserWindows: MockBrowserWindow[] = []

class MockBrowserWindow extends EventEmitter {
  focus = jest.fn()
  loadURL = jest.fn()
  setMenuBarVisibility = jest.fn()

  constructor(public readonly options: Electron.BrowserWindowConstructorOptions) {
    super()
    browserWindows.push(this)
  }
}

jest.unstable_mockModule('electron', () => ({ BrowserWindow: MockBrowserWindow }))

const ElectronWindowGpuInfo = await import('../src/parts/ElectronWindowGpuInfo/ElectronWindowGpuInfo.ts')

beforeEach(() => {
  browserWindows.length = 0
  jest.clearAllMocks()
})

test('open', async () => {
  await ElectronWindowGpuInfo.open()

  expect(browserWindows).toHaveLength(1)
  expect(browserWindows[0].options).toStrictEqual({
    height: 800,
    title: 'GPU Internals',
    webPreferences: {
      sandbox: true,
      spellcheck: false,
    },
    width: 1200,
  })
  expect(browserWindows[0].setMenuBarVisibility).toHaveBeenCalledTimes(1)
  expect(browserWindows[0].setMenuBarVisibility).toHaveBeenCalledWith(false)
  expect(browserWindows[0].loadURL).toHaveBeenCalledTimes(1)
  expect(browserWindows[0].loadURL).toHaveBeenCalledWith('chrome://gpu')

  await ElectronWindowGpuInfo.open()

  expect(browserWindows).toHaveLength(1)
  expect(browserWindows[0].focus).toHaveBeenCalledTimes(1)

  browserWindows[0].emit('closed')
  await ElectronWindowGpuInfo.open()

  expect(browserWindows).toHaveLength(2)
})
