import type { Rpc } from '@lvce-editor/rpc'
import type { BrowserWindow } from 'electron'
const rpcByWindow = new WeakMap<object, Rpc>()

let lastFocusedWindow: BrowserWindow | undefined

export const register = (window: BrowserWindow, rpc: Rpc): void => {
  rpcByWindow.set(window, rpc)
  window.on('focus', () => {
    lastFocusedWindow = window
  })
  window.once('closed', () => {
    rpcByWindow.delete(window)
    if (lastFocusedWindow === window) {
      lastFocusedWindow = undefined
    }
  })
}

export const get = (window: object): Rpc | undefined => {
  return rpcByWindow.get(window)
}

export const getLastFocusedWindow = (): BrowserWindow | undefined => {
  return lastFocusedWindow
}
