import { beforeEach, expect, jest, test } from '@jest/globals'

const addChildView = jest.fn()
const listenerAttach = jest.fn()
const listenerHandler = jest.fn(async (_event, favicons, _webContentsId, _webContents, _createWindow) => {
  return {
    messages: [['handlePageFaviconUpdated', favicons]],
    result: undefined,
  }
})
const navigationFocusAttach = jest.fn()
const performanceAttach = jest.fn()
const send = jest.fn()
const setBounds = jest.fn()
const webContents = {
  id: 1,
  ipc: { on: jest.fn() },
  isDestroyed: () => false,
  loadURL: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
  on: jest.fn(),
} as unknown as Electron.WebContents
const view = {
  setBounds,
  webContents,
}
const createView = jest.fn((_options: Electron.WebContentsViewConstructorOptions) => view)
const browserWindow = {
  contentView: {
    addChildView,
  },
  isDestroyed: () => false,
  webContents: {},
}
const fromId = jest.fn(() => webContents)
const windowFromId = jest.fn<(id: number) => unknown>()

jest.unstable_mockModule('electron', () => ({
  BrowserWindow: {
    fromId: windowFromId,
    getAllWindows: jest.fn(() => [browserWindow]),
    getFocusedWindow: jest.fn(() => browserWindow),
  },
  webContents: {
    fromId,
  },
  WebContentsView: createView,
}))

jest.unstable_mockModule('../src/parts/ElectronBrowserViewEventListeners/ElectronBrowserViewEventListeners.ts', () => ({
  pageFaviconUpdated: {
    attach: listenerAttach,
    handler: listenerHandler,
  },
}))

jest.unstable_mockModule('../src/parts/ElectronSessionForBrowserView/ElectronSessionForBrowserView.ts', () => ({
  getSession: jest.fn(),
}))

jest.unstable_mockModule('../src/parts/ElectronWebContentsViewNavigationFocus/ElectronWebContentsViewNavigationFocus.ts', () => ({
  attach: navigationFocusAttach,
}))

jest.unstable_mockModule('../src/parts/ElectronWebContentsViewPerformance/ElectronWebContentsViewPerformance.ts', () => ({
  attach: performanceAttach,
}))

jest.unstable_mockModule('../src/parts/ElectronWebContentsViewIpc/ElectronWebContentsViewIpc.ts', () => ({
  send,
}))

const ElectronWebContentsView = await import('../src/parts/ElectronWebContentsView/ElectronWebContentsView.ts')
const ElectronWebContentsViewState = await import('../src/parts/ElectronWebContentsViewState/ElectronWebContentsViewState.ts')

beforeEach(() => {
  jest.clearAllMocks()
  for (const id of [1, 2, 3]) {
    ElectronWebContentsViewState.remove(id)
  }
})

test('createWebContentsView attaches event listeners before returning', async () => {
  await expect(ElectronWebContentsView.createWebContentsView()).resolves.toBe(1)

  expect(addChildView).toHaveBeenCalledWith(view, 0)
  expect(navigationFocusAttach).toHaveBeenCalledWith(webContents, browserWindow.webContents)
  expect(performanceAttach).toHaveBeenCalledWith(webContents)
  expect(listenerAttach).toHaveBeenCalledWith(webContents, expect.any(Function))
  expect(createView.mock.calls[0][0]).not.toHaveProperty('webContents')
  expect(createView.mock.calls[0][0].webPreferences).toHaveProperty('focusOnNavigation', false)

  const listener = listenerAttach.mock.calls[0][1] as (event: unknown, favicons: readonly string[]) => Promise<void>
  await listener({}, ['https://example.com/favicon.png'])

  expect(listenerHandler).toHaveBeenCalledWith({}, ['https://example.com/favicon.png'], 1, webContents, expect.any(Function))
  expect(send).toHaveBeenCalledWith(1, 'ElectronBrowserView.handlePageFaviconUpdated', 1, ['https://example.com/favicon.png'])

  const createWindow = listenerHandler.mock.calls[0][4] as (
    options: Electron.BrowserWindowConstructorOptions,
    url: string,
    disposition: string,
  ) => Electron.WebContents
  expect(createWindow({ webPreferences: { sandbox: true } }, 'https://accounts.google.com', 'new-window')).toBe(webContents)
  expect(send).toHaveBeenCalledWith(1, 'ElectronBrowserView.handleWindowOpen', 1, 1, 'https://accounts.google.com', 'new-window')

  expect(webContents.loadURL).toHaveBeenCalledWith('https://accounts.google.com')

  ElectronWebContentsView.attachEventListeners(1)
  expect(listenerAttach).toHaveBeenCalledTimes(1)

  const popupContents = { id: 2, ipc: { on: jest.fn() }, loadURL: jest.fn(), on: jest.fn() } as unknown as Electron.WebContents
  const popupView = { setBounds: jest.fn(), webContents: popupContents }
  const popupOptions = { webContents: popupContents, webPreferences: { sandbox: true } }
  createView.mockReturnValueOnce(popupView)
  expect(createWindow(popupOptions, 'https://accounts.google.com', 'new-window')).toBe(popupContents)
  expect(popupContents.loadURL).not.toHaveBeenCalled()
  expect(createView).toHaveBeenLastCalledWith({
    webContents: popupContents,
    webPreferences: {
      contextIsolation: true,
      focusOnNavigation: false,
      nodeIntegration: false,
      nodeIntegrationInSubFrames: true,
      sandbox: true,
      session: undefined,
    },
  })
  expect(addChildView).toHaveBeenLastCalledWith(popupView, 0)
  expect(ElectronWebContentsViewState.get(2)).toStrictEqual({ browserWindow, view: popupView })
  expect(send).toHaveBeenLastCalledWith(1, 'ElectronBrowserView.handleWindowOpen', 1, 2, 'https://accounts.google.com', 'new-window')
})

test('disposeWebContentsView removes and closes the view', () => {
  const close = jest.fn()
  const removeChildView = jest.fn()
  const view = {
    webContents: {
      close,
      isDestroyed: () => false,
    },
  }
  const browserWindow = {
    contentView: {
      removeChildView,
    },
    isDestroyed: () => false,
  }
  ElectronWebContentsViewState.add(1, browserWindow as unknown as Electron.BrowserWindow, view as unknown as Electron.WebContentsView)

  ElectronWebContentsView.disposeWebContentsView(1)

  expect(removeChildView).toHaveBeenCalledWith(view)
  expect(close).toHaveBeenCalledTimes(1)
  expect(ElectronWebContentsViewState.get(1)).toBeUndefined()
})

test('creates the native view in the requesting window even when another window has focus', async () => {
  const requestingWindow = {
    contentView: { addChildView: jest.fn() },
    isDestroyed: () => false,
    webContents: {},
  }
  windowFromId.mockReturnValueOnce(requestingWindow)
  await expect(ElectronWebContentsView.createWebContentsView(0, 7)).resolves.toBe(1)
  expect(windowFromId).toHaveBeenCalledWith(7)
  expect(requestingWindow.contentView.addChildView).toHaveBeenCalledWith(view, 0)
  expect(addChildView).not.toHaveBeenCalled()
  expect(ElectronWebContentsViewState.get(1)).toStrictEqual({ browserWindow: requestingWindow, view })
})

test.each([null, { isDestroyed: () => true }])(
  'does not fall back to another window when the requested window has closed: %j',
  async (closedWindow) => {
    windowFromId.mockReturnValueOnce(closedWindow)
    await expect(ElectronWebContentsView.createWebContentsView(0, 7)).rejects.toThrow('window is closed')
    expect(createView).not.toHaveBeenCalled()
    expect(addChildView).not.toHaveBeenCalled()
  },
)

test('repeated restoration reuses the attached native view without changing its page or presentation', async () => {
  ElectronWebContentsViewState.add(1, browserWindow as unknown as Electron.BrowserWindow, view as unknown as Electron.WebContentsView)
  windowFromId.mockReturnValue(browserWindow)

  await expect(ElectronWebContentsView.createWebContentsView(1, 7)).resolves.toBe(1)
  await expect(ElectronWebContentsView.createWebContentsView(1, 7)).resolves.toBe(1)

  expect(createView).not.toHaveBeenCalled()
  expect(addChildView).not.toHaveBeenCalled()
  expect(setBounds).not.toHaveBeenCalled()
  expect(webContents.loadURL).not.toHaveBeenCalled()
  expect(listenerAttach).not.toHaveBeenCalled()
  expect(ElectronWebContentsViewState.get(1)).toStrictEqual({ browserWindow, view })
})

test('restoration rejects a native view owned by another window', async () => {
  ElectronWebContentsViewState.add(1, browserWindow as unknown as Electron.BrowserWindow, view as unknown as Electron.WebContentsView)
  windowFromId.mockReturnValue({ isDestroyed: () => false })

  await expect(ElectronWebContentsView.createWebContentsView(1, 8)).rejects.toThrow('another window')
  expect(createView).not.toHaveBeenCalled()
  expect(addChildView).not.toHaveBeenCalled()
  expect(ElectronWebContentsViewState.get(1)).toStrictEqual({ browserWindow, view })
})

test('a missing restore ID creates a new native view for an ordinary reload', async () => {
  windowFromId.mockReturnValue(browserWindow)
  await expect(ElectronWebContentsView.createWebContentsView(123, 7)).resolves.toBe(1)
  expect(createView).toHaveBeenCalledTimes(1)
  expect(addChildView).toHaveBeenCalledWith(view, 0)
})

test('a destroyed restore target is replaced', async () => {
  ElectronWebContentsViewState.add(
    2,
    browserWindow as unknown as Electron.BrowserWindow,
    { webContents: { isDestroyed: () => true } } as unknown as Electron.WebContentsView,
  )
  windowFromId.mockReturnValue(browserWindow)

  await expect(ElectronWebContentsView.createWebContentsView(2, 7)).resolves.toBe(1)

  expect(createView).toHaveBeenCalledTimes(1)
  expect(ElectronWebContentsViewState.get(2)).toBeUndefined()
})

test.each([false, true])('disposes a guest after its owner is destroyed (guest destroyed: %s)', (guestDestroyed) => {
  const close = jest.fn()
  const view = { webContents: { close, isDestroyed: () => guestDestroyed } }
  const owner = {
    get contentView() {
      throw new Error('Object has been destroyed')
    },
    isDestroyed: () => true,
  }
  ElectronWebContentsViewState.add(1, owner as unknown as Electron.BrowserWindow, view as unknown as Electron.WebContentsView)
  ElectronWebContentsView.disposeWebContentsView(1)
  expect(close).toHaveBeenCalledTimes(guestDestroyed ? 0 : 1)
  expect(ElectronWebContentsViewState.get(1)).toBeUndefined()
  ElectronWebContentsView.disposeWebContentsView(1)
  expect(close).toHaveBeenCalledTimes(guestDestroyed ? 0 : 1)
})
