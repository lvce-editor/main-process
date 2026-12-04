import * as Electron from 'electron'
import { pathToFileURL } from 'node:url'
import type { SaveDialogResult } from '../SaveDialogResult/SaveDialogResult.ts'
import * as Assert from '../Assert/Assert.ts'
import * as ElectronMessageBoxType from '../ElectronMessageBoxType/ElectronMessageBoxType.ts'
import * as ElectronWindow from '../ElectronWindow/ElectronWindow.ts'
import * as GetElectronWindow from '../GetElectronWindow/GetElectronWindow.ts'
import * as Logger from '../Logger/Logger.ts'

export const showOpenDialog = async (title, properties) => {
  Assert.string(title)
  Assert.array(properties)
  const focusedWindow = ElectronWindow.getFocusedWindow()
  if (!focusedWindow) {
    return
  }
  const result = await Electron.dialog.showOpenDialog(focusedWindow, {
    properties,
    title,
  })
  if (result.canceled || result.filePaths.length !== 1) {
    return
  }
  return pathToFileURL(result.filePaths[0]).href
}

export const showSaveDialog = async (title: string, properties: NonNullable<Electron.SaveDialogOptions['properties']>): Promise<SaveDialogResult> => {
  Assert.string(title)
  Assert.array(properties)
  const focusedWindow = ElectronWindow.getFocusedWindow()
  if (!focusedWindow) {
    return {
      canceled: true,
      filePath: '',
    }
  }
  const result = await Electron.dialog.showSaveDialog(focusedWindow, {
    properties,
    title,
  })
  return {
    canceled: result.canceled,
    filePath: result.filePath,
  }
}

/**

@param {{message:string, buttons:string[], type:'error'|'info'|'question'|'none'|'warning', detail?:string, title?:string, windowId?:number, productName?:string, defaultId?:number  }} options
@returns
*/
export const showMessageBox = async ({
  buttons,
  defaultId,
  detail,
  message,
  productName,
  title,
  type = ElectronMessageBoxType.Error,
  windowId = -1,
}) => {
  Assert.string(message)
  Assert.array(buttons)
  const window = GetElectronWindow.getElectronWindow(windowId)
  if (!window) {
    Logger.info(`[main-process] cannot show dialog message because there is no window with id ${windowId}`)
    return
  }
  if (message.message) {
    message = message.message
  }
  const result = await Electron.dialog.showMessageBox(window, {
    buttons,
    cancelId: 1,
    defaultId,
    detail,
    message,
    noLink: true,
    title: title || productName,
    type: type as Electron.MessageBoxOptions['type'],
  })
  const selectedButtonIndex = result.response
  return selectedButtonIndex
}
