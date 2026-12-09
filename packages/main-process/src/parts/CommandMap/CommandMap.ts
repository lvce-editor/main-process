import * as AppWindow from '../AppWindow/AppWindow.ts'
import * as Beep from '../Beep/Beep.ts'
import * as BrowserFind from '../BrowserFind/BrowserFind.ts'
import * as Crash from '../Crash/Crash.ts'
import * as CreateMessagePort from '../CreateMessagePort/CreateMessagePort.ts'
import * as CreatePidMap from '../CreatePidMap/CreatePidMap.ts'
import * as CreateUtilityProcessRpc from '../CreateUtilityProcessRpc/CreateUtilityProcessRpc.ts'
import * as DesktopCapturer from '../DesktopCapturer/DesktopCapturer.ts'
import * as ElectronApp from '../ElectronApp/ElectronApp.ts'
import * as ElectronApplicationMenu from '../ElectronApplicationMenu/ElectronApplicationMenu.ts'
import * as ElectronBeep from '../ElectronBeep/ElectronBeep.ts'
import * as ElectronClipBoard from '../ElectronClipBoard/ElectronClipBoard.ts'
import * as ElectronContentTracing from '../ElectronContentTracing/ElectronContentTracing.ts'
import * as ElectronContextMenu from '../ElectronContextMenu/ElectronContextMenu.ts'
import * as ElectronDeveloper from '../ElectronDeveloper/ElectronDeveloper.ts'
import * as ElectronDialog from '../ElectronDialog/ElectronDialog.ts'
import * as ElectronMacUpdater from '../ElectronMacUpdater/ElectronMacUpdater.ts'
import * as ElectronNet from '../ElectronNet/ElectronNet.ts'
import * as ElectronNetLog from '../ElectronNetLog/ElectronNetLog.ts'
import * as ElectronPowerSaveBlocker from '../ElectronPowerSaveBlocker/ElectronPowerSaveBlocker.ts'
import * as ElectronSafeStorage from '../ElectronSafeStorage/ElectronSafeStorage.ts'
import * as ElectronScreen from '../ElectronScreen/ElectronScreen.ts'
import * as ElectronSession from '../ElectronSession/ElectronSession.ts'
import * as ElectronShell from '../ElectronShell/ElectronShell.ts'
import * as ElectronWebContents from '../ElectronWebContents/ElectronWebContents.ts'
import * as ElectronWebContentsView from '../ElectronWebContentsView/ElectronWebContentsView.ts'
import * as ElectronWebContentsViewAuthenticationState from '../ElectronWebContentsViewAuthenticationState/ElectronWebContentsViewAuthenticationState.ts'
import * as ElectronWebContentsViewCookies from '../ElectronWebContentsViewCookies/ElectronWebContentsViewCookies.ts'
import * as ElectronWebContentsViewFunctions from '../ElectronWebContentsViewFunctions/ElectronWebContentsViewFunctions.ts'
import * as ElectronWindow from '../ElectronWindow/ElectronWindow.ts'
import * as ElectronWindowDrag from '../ElectronWindowDrag/ElectronWindowDrag.ts'
import * as ElectronWindowGpuInfo from '../ElectronWindowGpuInfo/ElectronWindowGpuInfo.ts'
import * as ElectronWindowProcessExplorer from '../ElectronWindowProcessExplorer/ElectronWindowProcessExplorer.ts'
import * as Exit from '../Exit/Exit.ts'
import * as GetWindowId from '../GetWindowId/GetWindowId.ts'
import * as HandleElectronMessagePort from '../HandleElectronMessagePort/HandleElectronMessagePort.ts'
import * as HandleWorkerMemoryMessagePort from '../HandleWorkerMemoryMessagePort/HandleWorkerMemoryMessagePort.ts'
import * as IpcParent from '../IpcParent/IpcParent.ts'
import * as OpenExternal from '../OpenExternal/OpenExternal.ts'
import * as Process from '../Process/Process.ts'
import * as ProcessId from '../ProcessId/ProcessId.ts'
import * as SecretStorage from '../SecretStorage/SecretStorage.ts'
import * as StartupCpuProfile from '../StartupCpuProfile/StartupCpuProfile.ts'
import * as TemporaryMessagePort from '../TemporaryMessagePort/TemporaryMessagePort.ts'
import * as Trash from '../Trash/Trash.ts'
import * as WebsitePasswords from '../WebsitePasswords/WebsitePasswords.ts'

export const commandMap = {
  'AppWindow.createAppWindow': AppWindow.createAppWindow,
  'Beep.beep': Beep.beep,
  'BrowserFind.find': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(BrowserFind.find),
  'BrowserFind.stop': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(BrowserFind.stop),
  'Crash.crashMainProcess': Crash.crashMainProcess,
  'CreateMessagePort.createMessagePort': CreateMessagePort.createMessagePort,
  'CreatePidMap.createPidMap': CreatePidMap.createPidMap,
  'CreateUtilityProcessRpc.createUtilityProcessRpc': CreateUtilityProcessRpc.createUtilityProcessRpc,
  'DesktopCapturer.getSources': DesktopCapturer.getSources,
  'ElectronApp.isPackagedDeb': ElectronApp.isPackagedDeb,
  'ElectronApplicationMenu.setItems': ElectronApplicationMenu.setItems,
  'ElectronBeep.beep': ElectronBeep.beep,
  'ElectronClipBoard.writeText': ElectronClipBoard.writeText,
  'ElectronContentTracing.startRecording': ElectronContentTracing.startRecording,
  'ElectronContentTracing.stopRecording': ElectronContentTracing.stopRecording,
  'ElectronContextMenu.openContextMenu': ElectronContextMenu.openContextMenu,
  'ElectronDeveloper.crashMainProcess': ElectronDeveloper.crashMainProcess,
  'ElectronDeveloper.getPerformanceEntries': ElectronDeveloper.getPerformanceEntries,
  'ElectronDeveloper.getWorkerMemoryUsage': ElectronDeveloper.getWorkerMemoryUsage,
  'ElectronDeveloper.takeRendererHeapSnapshot': ElectronDeveloper.takeRendererHeapSnapshot,
  'ElectronDeveloper.takeWindowCpuProfile': ElectronDeveloper.takeWindowCpuProfile,
  'ElectronDeveloper.takeWorkerCpuProfile': ElectronDeveloper.takeWorkerCpuProfile,
  'ElectronDeveloper.takeWorkerHeapSnapshot': ElectronDeveloper.takeWorkerHeapSnapshot,
  'ElectronDialog.showMessageBox': ElectronDialog.showMessageBox,
  'ElectronDialog.showOpenDialog': ElectronDialog.showOpenDialog,
  'ElectronDialog.showSaveDialog': ElectronDialog.showSaveDialog,
  'ElectronMacUpdater.restart': ElectronMacUpdater.restart,
  'ElectronMacUpdater.stage': ElectronMacUpdater.stage,
  'ElectronNet.getJson': ElectronNet.getJson,
  'ElectronNetLog.startLogging': ElectronNetLog.startLogging,
  'ElectronNetLog.stopLogging': ElectronNetLog.stopLogging,
  'ElectronPowerSaveBlocker.start': ElectronPowerSaveBlocker.start,
  'ElectronPowerSaveBlocker.stop': ElectronPowerSaveBlocker.stop,
  'ElectronSafeStorage.decrypt': ElectronSafeStorage.decrypt,
  'ElectronSafeStorage.encrypt': ElectronSafeStorage.encrypt,
  'ElectronSafeStorage.isEncryptionAvailable': ElectronSafeStorage.isEncryptionAvailable,
  'ElectronScreen.getBounds': ElectronScreen.getBounds,
  'ElectronScreen.getHeight': ElectronScreen.getHeight,
  'ElectronScreen.getWidth': ElectronScreen.getWidth,
  'ElectronSession.registerWebviewProtocol': ElectronSession.registerWebviewProtocol,
  'ElectronShell.beep': ElectronBeep.beep,
  'ElectronShell.openExternal': OpenExternal.openExternal,
  'ElectronShell.openPath': ElectronShell.openPath,
  'ElectronShell.showItemInFolder': ElectronShell.showItemInFolder,
  'ElectronWebContents.callFunction': ElectronWebContents.callFunction,
  'ElectronWebContents.dispose': ElectronWebContents.dispose,
  'ElectronWebContents.getStats': ElectronWebContents.getStats,
  'ElectronWebContentsView.acceptLogin': ElectronWebContentsViewAuthenticationState.accept,
  'ElectronWebContentsView.addCookies': ElectronWebContentsViewCookies.addCookies,
  'ElectronWebContentsView.attachEventListeners': ElectronWebContentsView.attachEventListeners,
  'ElectronWebContentsView.cancelLogin': ElectronWebContentsViewAuthenticationState.cancel,
  'ElectronWebContentsView.createWebContentsView': ElectronWebContentsView.createWebContentsView,
  'ElectronWebContentsView.disposeWebContentsView': ElectronWebContentsView.disposeWebContentsView,
  'ElectronWebContentsView.handleMessagePort': ElectronWebContentsView.handleMessagePort,
  'ElectronWebContentsView.removeCookies': ElectronWebContentsViewCookies.removeCookies,
  'ElectronWebContentsViewFunctions.addToWindow': ElectronWebContentsViewFunctions.addToWindow,
  'ElectronWebContentsViewFunctions.backward': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(ElectronWebContentsViewFunctions.backward),
  'ElectronWebContentsViewFunctions.cancelNavigation': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(
    ElectronWebContentsViewFunctions.cancelNavigation,
  ),
  'ElectronWebContentsViewFunctions.capturePage': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(
    ElectronWebContentsViewFunctions.capturePage,
  ),
  'ElectronWebContentsViewFunctions.click': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(ElectronWebContentsViewFunctions.click),
  'ElectronWebContentsViewFunctions.copyImageAt': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(
    ElectronWebContentsViewFunctions.copyImageAt,
  ),
  'ElectronWebContentsViewFunctions.executeJavaScript': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(
    ElectronWebContentsViewFunctions.executeJavaScript,
  ),
  'ElectronWebContentsViewFunctions.focus': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(ElectronWebContentsViewFunctions.focus),
  'ElectronWebContentsViewFunctions.forward': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(ElectronWebContentsViewFunctions.forward),
  'ElectronWebContentsViewFunctions.getDomTree': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(ElectronWebContentsViewFunctions.getDomTree),
  'ElectronWebContentsViewFunctions.getStats': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(ElectronWebContentsViewFunctions.getStats),
  'ElectronWebContentsViewFunctions.hide': ElectronWebContentsViewFunctions.hide,
  'ElectronWebContentsViewFunctions.insertCss': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(ElectronWebContentsViewFunctions.insertCss),
  'ElectronWebContentsViewFunctions.insertJavaScript': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(
    ElectronWebContentsViewFunctions.executeJavaScript,
  ),
  'ElectronWebContentsViewFunctions.inspectElement': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(
    ElectronWebContentsViewFunctions.inspectElement,
  ),
  'ElectronWebContentsViewFunctions.openDevtools': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(
    ElectronWebContentsViewFunctions.openDevtools,
  ),
  'ElectronWebContentsViewFunctions.passwords': WebsitePasswords.show,
  'ElectronWebContentsViewFunctions.pressKey': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(ElectronWebContentsViewFunctions.pressKey),
  'ElectronWebContentsViewFunctions.reload': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(ElectronWebContentsViewFunctions.reload),
  'ElectronWebContentsViewFunctions.resizeBrowserView': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(
    ElectronWebContentsViewFunctions.resizeBrowserView,
  ),
  'ElectronWebContentsViewFunctions.setAudioMuted': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(
    ElectronWebContentsViewFunctions.setAudioMuted,
  ),
  'ElectronWebContentsViewFunctions.setBackgroundColor': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(
    ElectronWebContentsViewFunctions.setBackgroundColor,
  ),
  'ElectronWebContentsViewFunctions.setFallthroughKeyBindings': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(
    ElectronWebContentsViewFunctions.setFallThroughKeyBindings,
  ),
  'ElectronWebContentsViewFunctions.setIframeSrc': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(
    ElectronWebContentsViewFunctions.setIframeSrc,
  ),
  'ElectronWebContentsViewFunctions.setIframeSrcFallback': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(
    ElectronWebContentsViewFunctions.setIframeSrcFallback,
  ),
  'ElectronWebContentsViewFunctions.setZoomLevel': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(
    ElectronWebContentsViewFunctions.setZoomLevel,
  ),
  'ElectronWebContentsViewFunctions.show': ElectronWebContentsViewFunctions.show,
  'ElectronWebContentsViewFunctions.toggleDevTools': ElectronWebContentsViewFunctions.wrapBrowserViewCommand(
    ElectronWebContentsViewFunctions.toggleDevTools,
  ),
  'ElectronWindow.executeWebContentsFunction': ElectronWindow.executeWebContentsFunction,
  'ElectronWindow.executeWindowFunction': ElectronWindow.executeWindowFunction,
  'ElectronWindow.getFocusedWindowId': ElectronWindow.getFocusedWindowId,
  'ElectronWindow.getZoom': ElectronWindow.getZoom,
  'ElectronWindow.setAppearance': ElectronWindow.setAppearance,
  'ElectronWindow.startDrag': ElectronWindowDrag.startDrag,
  'ElectronWindowGpuInfo.open': ElectronWindowGpuInfo.open,
  'ElectronWindowProcessExplorer.open2': ElectronWindowProcessExplorer.open2,
  'Exit.exit': Exit.exit,
  'GetWindowId.getWindowId': GetWindowId.getWindowId,
  'HandleElectronMessagePort.handleElectronMessagePort': HandleElectronMessagePort.handleElectronMessagePort,
  'IpcParent.create': IpcParent.create,
  'OpenExternal.openExternal': OpenExternal.openExternal,
  'Process.getArgv': Process.getArgv,
  'Process.getChromeVersion': Process.getChromeVersion,
  'Process.getElectronVersion': Process.getElectronVersion,
  'Process.getNodeVersion': Process.getNodeVersion,
  'Process.getPid': Process.getPid,
  'Process.getV8Version': Process.getV8Version,
  'Process.writeStderr': Process.writeStderr,
  'Process.writeStdout': Process.writeStdout,
  'ProcessId.getMainProcessId': ProcessId.getMainProcessId,
  'SecretStorage.delete': SecretStorage.deleteSecret,
  'SecretStorage.get': SecretStorage.get,
  'SecretStorage.list': SecretStorage.list,
  'SecretStorage.store': SecretStorage.store,
  'StartupCpuProfile.complete': StartupCpuProfile.complete,
  'TemporaryMessagePort.createPortTuple': TemporaryMessagePort.createPortTuple,
  'TemporaryMessagePort.dispose': TemporaryMessagePort.dispose,
  'TemporaryMessagePort.sendTo': TemporaryMessagePort.sendTo,
  'TemporaryMessagePort.sendTo2': TemporaryMessagePort.sendTo2,
  'Trash.trash': Trash.trash,
  'WorkerMemory.handleMessagePort': HandleWorkerMemoryMessagePort.handleWorkerMemoryMessagePort,
}
