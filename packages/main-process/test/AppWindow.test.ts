import { beforeEach, jest, test } from '@jest/globals'
import EventEmitter from 'node:events'

beforeEach(() => {
  jest.resetModules()
  jest.resetAllMocks()
})

jest.unstable_mockModule('electron', () => {
  const BrowserWindow = class extends EventEmitter {
    readonly webContents = { id: 1 }
    loadURL = jest.fn()
    setAutoHideMenuBar = jest.fn()
    setMenuBarVisibility = jest.fn()
  }
  return {
    app: {},
    BrowserWindow,
    dialog: {},
    Menu: class {},
    MessageChannelMain: class {},
    net: {},
    screen: {
      getPrimaryDisplay() {
        return {
          bounds: {
            height: 10,
            width: 10,
          },
        }
      },
    },
    session: {
      fromPartition() {
        return {
          protocol: {
            handle() {},
            registerFileProtocol() {},
          },
          setPermissionCheckHandler() {},
          setPermissionRequestHandler() {},
          webRequest: {
            onHeadersReceived() {},
          },
        }
      },
    },
  }
})

await import('../src/parts/AppWindow/AppWindow.ts')

test.todo('createAppWindow')

test.todo('createAppWindow - error')
