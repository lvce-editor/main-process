import * as ElectronInputType from '../ElectronInputType/ElectronInputType.ts'
import * as ElectronWebContentsEventType from '../ElectronWebContentsEventType/ElectronWebContentsEventType.ts'
import * as ElectronWebContentsViewState from '../ElectronWebContentsViewState/ElectronWebContentsViewState.ts'
import * as GetKeyBindingIdentifier from '../GetKeyBindingIdentifier/GetKeyBindingIdentifier.ts'
import * as HandleWebContentsViewZoomKeyBinding from '../HandleWebContentsViewZoomKeyBinding/HandleWebContentsViewZoomKeyBinding.ts'

export const key = 'before-input'

export const attach = (webContents, listener): void => {
  webContents.on(ElectronWebContentsEventType.BeforeInputEvent, listener)
}

export const detach = (webContents, listener): void => {
  webContents.off(ElectronWebContentsEventType.BeforeInputEvent, listener)
}

export const handler = (event, input, webContentsId): { messages: [string, number][]; result: undefined } => {
  // The page preload decides whether a period targets editable content.
  const isPeriod = input.key === '.' && !input.control && !input.meta && !input.alt && !input.shift
  if (isPeriod || input.type !== ElectronInputType.KeyDown) {
    return {
      messages: [],
      result: undefined,
    }
  }
  const didZoom = HandleWebContentsViewZoomKeyBinding.handleWebContentsViewZoomKeyBinding(webContentsId, input)
  if (didZoom) {
    event.preventDefault()
    return {
      messages: [],
      result: undefined,
    }
  }
  const falltroughKeyBindings = ElectronWebContentsViewState.getFallthroughKeyBindings()
  const identifier = GetKeyBindingIdentifier.getKeyBindingIdentifier(input)
  const matches = falltroughKeyBindings.includes(identifier)
  if (matches) {
    event.preventDefault()
    return {
      messages: [['handleKeyBinding', identifier]],
      result: undefined,
    }
  }
  return {
    messages: [],
    result: undefined,
  }
}
