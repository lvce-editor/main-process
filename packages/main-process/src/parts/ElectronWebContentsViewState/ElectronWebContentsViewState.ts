interface WebContentsViewRecord {
  readonly browserWindow: Electron.BrowserWindow
  readonly connectionId?: number
  readonly view: Electron.WebContentsView
}
import * as Assert from '../Assert/Assert.ts'

const state = {
  canceled: Object.create(null),
  failedNavigationUrls: Object.create(null),
  fallThroughKeyBindings: [] as readonly number[],
  views: Object.create(null) as Record<number, WebContentsViewRecord>,
}

export const add = (id: number, browserWindow: Electron.BrowserWindow, view: Electron.WebContentsView, connectionId?: number) => {
  // state
  state.views[id] = {
    browserWindow,
    ...(connectionId !== undefined && { connectionId }),
    view,
  }
}

export const hasWebContents = (id) => {
  Assert.number(id)
  return id in state.views
}
/**

@param {number} id
@returns {{browserWindow: Electron.BrowserWindow, view: Electron.WebContentsView}}
*/
export const get = (id: number): WebContentsViewRecord | undefined => {
  return state.views[id]
}

export const getAll = () => {
  return Object.values(state.views)
}

export const getConnectionId = (id) => {
  return (state.views[id] as WebContentsViewRecord | undefined)?.connectionId
}

export const getIdsByConnectionId = (connectionId) => {
  return Object.entries(state.views)
    .filter(([, value]) => value.connectionId === connectionId)
    .map(([id]) => Number.parseInt(id))
}

export const remove = (id) => {
  delete state.views[id]
  delete state.failedNavigationUrls[id]
}

// For tests: reset all module state.
export const clear = (): void => {
  state.canceled = Object.create(null)
  state.failedNavigationUrls = Object.create(null)
  state.fallThroughKeyBindings = []
  state.views = Object.create(null)
}

export const getAnyKey = () => {
  const keys = Object.keys(state.views)
  if (keys.length === 0) {
    throw new Error('no browser view found')
  }
  return Number.parseInt(keys[0])
}

/**

@param {import('electron').WebContents} webContents
@returns {import('electron').BrowserView|undefined}
*/
export const getWindow = (webContents) => {
  for (const value of Object.values(state.views)) {
    if (value.view.webContents === webContents) {
      return value.browserWindow
    }
  }
  return undefined
}

export const setFallthroughKeyBindings = (fallthroughKeyBindings) => {
  state.fallThroughKeyBindings = fallthroughKeyBindings
}

export const getFallthroughKeyBindings = () => {
  return state.fallThroughKeyBindings
}

export const isCanceled = (id) => {
  return id in state.canceled
}

export const removeCanceled = (id) => {
  delete state.canceled[id]
}

export const setCanceled = (id) => {
  state.canceled[id] = true
}

export const setFailedNavigationUrl = (id, url) => {
  state.failedNavigationUrls[id] = url
}

export const getFailedNavigationUrl = (id) => {
  return state.failedNavigationUrls[id]
}

export const removeFailedNavigationUrl = (id) => {
  delete state.failedNavigationUrls[id]
}
