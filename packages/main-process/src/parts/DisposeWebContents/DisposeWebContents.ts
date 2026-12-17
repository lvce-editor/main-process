import type { WebContents } from 'electron'

// close() only exists since electron v22 and destroy() only before it, so both are optional here.
export const disposeWebContents = (
  webContents: Omit<WebContents, 'close'> & { readonly close?: WebContents['close']; readonly destroy?: () => void },
) => {
  if (webContents.close) {
    // electron v22
    webContents.close()
  } else if (webContents.destroy) {
    // older versions of electron
    webContents.destroy()
  }
}
