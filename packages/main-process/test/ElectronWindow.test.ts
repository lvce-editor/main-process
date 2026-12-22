import { beforeEach, expect, jest, test } from '@jest/globals'

let mockWindow: ({ readonly id: number } & Readonly<Record<string, unknown>>) | undefined
const hasPackageChanged = jest.fn(() => false)
const restart = jest.fn()

jest.unstable_mockModule('../src/parts/HasPackageChanged/HasPackageChanged.ts', () => ({ hasPackageChanged }))
jest.unstable_mockModule('../src/parts/RestartApplication/RestartApplication.ts', () => ({ restart }))

jest.unstable_mockModule('electron', () => {
  return {
    BrowserWindow: {
      fromId: jest.fn((windowId: number) => {
        if (!mockWindow || mockWindow.id !== windowId) {
          return undefined
        }
        return mockWindow
      }),
      getFocusedWindow: jest.fn(() => undefined),
    },
  }
})

const electron = await import('electron')
const ElectronWindow = await import('../src/parts/ElectronWindow/ElectronWindow.ts')

beforeEach(() => {
  jest.resetAllMocks()
  mockWindow = undefined
  hasPackageChanged.mockReturnValue(false)
  jest.mocked(electron.BrowserWindow.fromId).mockImplementation((windowId: number) => {
    if (!mockWindow || mockWindow.id !== windowId) {
      return null
    }
    return mockWindow as unknown as Electron.BrowserWindow
  })
  jest.mocked(electron.BrowserWindow.getFocusedWindow).mockReturnValue(null)
})

test('reloads the current window when its installed build is unchanged', () => {
  mockWindow = { id: 1, reload: jest.fn() }
  ElectronWindow.executeWindowFunction(1, 'reload')
  expect(mockWindow.reload).toHaveBeenCalledTimes(1)
  expect(restart).not.toHaveBeenCalled()
})

test('restarts the application instead of reloading with removed preload and asset paths after an update', () => {
  mockWindow = { id: 1, reload: jest.fn() }
  hasPackageChanged.mockReturnValue(true)
  ElectronWindow.executeWindowFunction(1, 'reload')
  expect(mockWindow.reload).not.toHaveBeenCalled()
  expect(restart).toHaveBeenCalledTimes(1)
})

test('executeWindowFunction - toggleDevtools - no window', () => {
  expect(ElectronWindow.executeWindowFunction(1, 'toggleDevtools')).toBeUndefined()
})

test('executeWindowFunction - toggleFullScreen - enters full screen', () => {
  const isFullScreen = jest.fn(() => false)
  const setFullScreen = jest.fn()
  mockWindow = {
    id: 1,
    isFullScreen,
    setFullScreen,
  }

  ElectronWindow.executeWindowFunction(1, 'toggleFullScreen')

  expect(isFullScreen).toHaveBeenCalledTimes(1)
  expect(setFullScreen).toHaveBeenCalledTimes(1)
  expect(setFullScreen).toHaveBeenCalledWith(true)
})

test('executeWindowFunction - toggleFullScreen - exits full screen', () => {
  const isFullScreen = jest.fn(() => true)
  const setFullScreen = jest.fn()
  mockWindow = {
    id: 1,
    isFullScreen,
    setFullScreen,
  }

  ElectronWindow.executeWindowFunction(1, 'toggleFullScreen')

  expect(isFullScreen).toHaveBeenCalledTimes(1)
  expect(setFullScreen).toHaveBeenCalledTimes(1)
  expect(setFullScreen).toHaveBeenCalledWith(false)
})

test('executeWindowFunction - toggleDevtools - closes when already open', () => {
  const pageWebContents = {
    closeDevTools: jest.fn(),
    isDevToolsOpened: jest.fn(() => true),
    once: jest.fn(),
    openDevTools: jest.fn(),
  }
  mockWindow = {
    id: 1,
    webContents: pageWebContents,
  }

  ElectronWindow.executeWindowFunction(1, 'toggleDevtools')

  expect(pageWebContents.closeDevTools).toHaveBeenCalledTimes(1)
  expect(pageWebContents.openDevTools).not.toHaveBeenCalled()
})

test('executeWindowFunction - toggleDevtools - opens and closes from focused devtools shortcut', () => {
  let devtoolsClosedListener: (() => void) | undefined
  let devtoolsBeforeInputListener: ((event: object, input: Readonly<Record<string, unknown>>) => void) | undefined
  let devtoolsDestroyedListener: (() => void) | undefined

  const devtoolsWebContents = {
    off: jest.fn(),
    on: jest.fn((event: string, listener: unknown) => {
      if (event === 'before-input-event') {
        devtoolsBeforeInputListener = listener as NonNullable<typeof devtoolsBeforeInputListener>
      }
    }),
    once: jest.fn((event: string, listener: unknown) => {
      if (event === 'destroyed') {
        devtoolsDestroyedListener = listener as () => void
      }
    }),
  }
  const pageWebContents = {
    closeDevTools: jest.fn(),
    devToolsWebContents: devtoolsWebContents,
    isDevToolsOpened: jest.fn(() => false),
    once: jest.fn((event: string, listener: unknown) => {
      if (event === 'devtools-closed') {
        devtoolsClosedListener = listener as () => void
      }
    }),
    openDevTools: jest.fn(),
  }
  mockWindow = {
    id: 1,
    webContents: pageWebContents,
  }

  ElectronWindow.executeWindowFunction(1, 'toggleDevtools')

  expect(pageWebContents.openDevTools).toHaveBeenCalledTimes(1)
  expect(pageWebContents.openDevTools).toHaveBeenCalledWith({
    mode: 'bottom',
  })
  expect(devtoolsWebContents.on).toHaveBeenCalledTimes(1)
  expect(devtoolsWebContents.on).toHaveBeenCalledWith('before-input-event', expect.any(Function))
  expect(devtoolsClosedListener).toStrictEqual(expect.any(Function))
  expect(devtoolsDestroyedListener).toStrictEqual(expect.any(Function))

  const event = {
    preventDefault: jest.fn(),
  }

  devtoolsBeforeInputListener!(event, {
    code: 'KeyI',
    control: true,
    key: 'I',
    meta: false,
    shift: true,
    type: 'keyDown',
  })

  expect(event.preventDefault).toHaveBeenCalledTimes(1)
  expect(pageWebContents.closeDevTools).toHaveBeenCalledTimes(1)

  devtoolsClosedListener!()

  expect(devtoolsWebContents.off).toHaveBeenCalledTimes(1)
  expect(devtoolsWebContents.off).toHaveBeenCalledWith('before-input-event', devtoolsBeforeInputListener)
})

test('executeWindowFunction - toggleDevtools - does not add duplicate devtools listeners', () => {
  const devtoolsWebContents = {
    off: jest.fn(),
    on: jest.fn(),
    once: jest.fn(),
  }
  const pageWebContents = {
    closeDevTools: jest.fn(),
    devToolsWebContents: devtoolsWebContents,
    isDevToolsOpened: jest.fn(() => false),
    once: jest.fn(),
    openDevTools: jest.fn(),
  }
  mockWindow = {
    id: 1,
    webContents: pageWebContents,
  }

  ElectronWindow.executeWindowFunction(1, 'toggleDevtools')
  ElectronWindow.executeWindowFunction(1, 'toggleDevtools')

  expect(devtoolsWebContents.on).toHaveBeenCalledTimes(1)
})

test('executeWindowFunction - toggleDevtools - waits for devtools-opened when devtools webcontents are not ready yet', () => {
  let devtoolsOpenedListener: (() => void) | undefined
  let devtoolsBeforeInputListener: ((event: object, input: Readonly<Record<string, unknown>>) => void) | undefined

  const devtoolsWebContents = {
    off: jest.fn(),
    on: jest.fn((event: string, listener: unknown) => {
      if (event === 'before-input-event') {
        devtoolsBeforeInputListener = listener as NonNullable<typeof devtoolsBeforeInputListener>
      }
    }),
    once: jest.fn(),
  }
  const pageWebContents = {
    closeDevTools: jest.fn(),
    devToolsWebContents: undefined as typeof devtoolsWebContents | undefined,
    isDevToolsOpened: jest.fn(() => false),
    once: jest.fn((event: string, listener: unknown) => {
      if (event === 'devtools-opened') {
        devtoolsOpenedListener = listener as () => void
      }
    }),
    openDevTools: jest.fn(),
  }
  mockWindow = {
    id: 1,
    webContents: pageWebContents,
  }

  ElectronWindow.executeWindowFunction(1, 'toggleDevtools')

  expect(pageWebContents.once).toHaveBeenCalledWith('devtools-opened', expect.any(Function))
  expect(devtoolsOpenedListener).toStrictEqual(expect.any(Function))

  pageWebContents.devToolsWebContents = devtoolsWebContents
  devtoolsOpenedListener!()

  expect(devtoolsWebContents.on).toHaveBeenCalledWith('before-input-event', expect.any(Function))

  const event = {
    preventDefault: jest.fn(),
  }

  devtoolsBeforeInputListener!(event, {
    code: 'KeyI',
    control: true,
    key: 'I',
    meta: false,
    shift: true,
    type: 'keyDown',
  })

  expect(event.preventDefault).toHaveBeenCalledTimes(1)
  expect(pageWebContents.closeDevTools).toHaveBeenCalledTimes(1)
})

for (const maximized of [false, true]) {
  test(`executeWindowFunction - toggleMaximize uses current native state (${maximized})`, () => {
    mockWindow = {
      id: 1,
      isMaximized: jest.fn(() => maximized),
      maximize: jest.fn(),
      unmaximize: jest.fn(),
    }
    ElectronWindow.executeWindowFunction(1, 'toggleMaximize')
    expect(mockWindow.isMaximized).toHaveBeenCalledTimes(1)
    expect(mockWindow.maximize).toHaveBeenCalledTimes(maximized ? 0 : 1)
    expect(mockWindow.unmaximize).toHaveBeenCalledTimes(maximized ? 1 : 0)
  })
}
