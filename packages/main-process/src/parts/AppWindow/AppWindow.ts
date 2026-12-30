import { ElectronWebContentsRpcClient } from '@lvce-editor/rpc'
import { BrowserWindow, screen } from 'electron'
import * as AppWindowRpc from '../AppWindowRpc/AppWindowRpc.ts'
import * as BrowserFullWidthGesture from '../BrowserFullWidthGesture/BrowserFullWidthGesture.ts'
import * as CommandMapRef from '../CommandMapRef/CommandMapRef.ts'
import { createWindowCloseHandler } from '../CreateWindowCloseHandler/CreateWindowCloseHandler.ts'
import * as ElectronApplicationMenu from '../ElectronApplicationMenu/ElectronApplicationMenu.ts'
import * as Session from '../ElectronSession/ElectronSession.ts'
import * as ElectronWindowFullScreen from '../ElectronWindowFullScreen/ElectronWindowFullScreen.ts'
import * as ErrorHandling from '../ErrorHandling/ErrorHandling.ts'
import * as IsPromptMode from '../IsPromptMode/IsPromptMode.ts'
import * as LifeCycle from '../LifeCycle/LifeCycle.ts'
import * as Logger from '../Logger/Logger.ts'
import * as OutdatedPackage from '../OutdatedPackage/OutdatedPackage.ts'
import * as Performance from '../Performance/Performance.ts'
import * as PerformanceMarkerType from '../PerformanceMarkerType/PerformanceMarkerType.ts'
import * as RestartApplication from '../RestartApplication/RestartApplication.ts'
import * as ShowWindowWhenLoaded from '../ShowWindowWhenLoaded/ShowWindowWhenLoaded.ts'
import * as StartupCpuProfile from '../StartupCpuProfile/StartupCpuProfile.ts'
import * as TrackWindowRenderer from '../TrackWindowRenderer/TrackWindowRenderer.ts'
import { VError } from '../VError/VError.ts'
import * as WindowAppearance from '../WindowAppearance/WindowAppearance.ts'
import { WindowLoadError } from '../WindowLoadError/WindowLoadError.ts'
import * as WindowLogger from '../WindowLogger/WindowLogger.ts'
import * as GetRestoredWindowOptions from '../WindowState/GetRestoredWindowOptions.ts'
import * as LimitRestoredWindowSize from '../WindowState/LimitRestoredWindowSize.ts'
import * as WindowState from '../WindowState/WindowState.ts'
// TODO impossible to test these methods
// and ensure that there is no memory leak

const loadUrl = async (browserWindow, url) => {
  Performance.mark(PerformanceMarkerType.WillLoadUrl)
  try {
    await browserWindow.loadURL(url)
  } catch (error) {
    if (LifeCycle.isShutDown()) {
      Logger.info('error during shutdown', error)
    } else {
      throw new WindowLoadError(error, url)
    }
  }
  Performance.mark(PerformanceMarkerType.DidLoadUrl)
}

const addDevDiagnostics = (window) => {
  if (!process.env.DEV) {
    return
  }
  window.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedUrl, isMainFrame) => {
    Logger.error(`[app window did-fail-load] code=${errorCode} mainFrame=${isMainFrame} url=${validatedUrl} error=${errorDescription}`)
  })
  window.webContents.on('render-process-gone', (_event, details) => {
    Logger.error(`[app window render-process-gone] reason=${details.reason} exitCode=${details.exitCode}`)
  })
  window.webContents.on('did-finish-load', () => {
    Logger.info('[app window did-finish-load]')
  })
}

// TODO avoid mixing BrowserWindow, childprocess and various lifecycle methods in one file -> separate concerns
export const createAppWindow = async (windowOptions, parsedArgs, workingDirectory, titleBarItems, url) => {
  if (await OutdatedPackage.handleOutdatedPackage()) {
    return
  }
  const session = Session.get()
  const promptMode = IsPromptMode.isPromptMode(parsedArgs)
  const savedWindowState = promptMode || StartupCpuProfile.isEnabled() ? undefined : await WindowState.readWindowState()
  const workArea = screen.getPrimaryDisplay().workAreaSize
  const restoredWindowOptions = GetRestoredWindowOptions.getRestoredWindowOptions(savedWindowState, workArea)
  const { appearanceByName, ...browserWindowOptions } = windowOptions
  Performance.mark(PerformanceMarkerType.WillCreateCodeWindow)
  const window = new BrowserWindow({
    ...browserWindowOptions,
    ...restoredWindowOptions,
    webPreferences: {
      ...windowOptions.webPreferences,
      session,
    },
  })
  if (process.platform === 'linux' && browserWindowOptions.titleBarStyle === 'hidden' && browserWindowOptions.titleBarOverlay) {
    LimitRestoredWindowSize.limitRestoredWindowSize(window)
  }
  if (appearanceByName) {
    WindowAppearance.register(window, browserWindowOptions, appearanceByName)
  }
  const windowStateTracker = promptMode || StartupCpuProfile.isEnabled() ? undefined : WindowState.trackWindowState(window)
  const isRendererAvailable = TrackWindowRenderer.trackWindowRenderer(window.webContents, windowOptions.webPreferences?.preload)
  window.webContents.on('preload-error', (_event, path, error) => {
    Logger.error(`Failed to load window preload ${path}`, error)
  })
  Performance.mark(PerformanceMarkerType.DidCreateCodeWindow)
  WindowLogger.addListener(window.id, window.webContents)
  addDevDiagnostics(window)

  if (!promptMode) {
    ShowWindowWhenLoaded.showWindowWhenLoaded(window, savedWindowState?.maximized ? () => window.maximize() : undefined)
  }
  // TODO query applicarion menu items from shared process
  const menu = ElectronApplicationMenu.createTitleBar(titleBarItems)
  ElectronApplicationMenu.setMenu(menu)

  // window.setMenu(menu)
  window.setMenuBarVisibility(true)
  window.setAutoHideMenuBar(false)
  const rpc = await ElectronWebContentsRpcClient.create({
    commandMap: CommandMapRef.commandMapRef,
    webContents: window.webContents,
  })
  AppWindowRpc.register(window, rpc)
  const disposeFullScreenListener = ElectronWindowFullScreen.listen(window, rpc)
  const disposeBrowserGesture = BrowserFullWidthGesture.listen(window, rpc)
  const handleWindowClose = createWindowCloseHandler(
    window,
    rpc,
    (error) => ErrorHandling.handleError(new VError(error, `Failed to prepare window close`)),
    () => {
      disposeBrowserGesture()
      disposeFullScreenListener()
      windowStateTracker?.dispose()
    },
    async () => {
      if (!windowStateTracker) {
        return
      }
      await WindowState.writeWindowState(windowStateTracker.getState())
    },
    {
      isRendererAvailable,
      onCloseCancelled: RestartApplication.cancel,
    },
  )
  window.on('close', handleWindowClose)
  await loadUrl(window, url)
}
