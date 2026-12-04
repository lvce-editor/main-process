import type { WebContents } from 'electron'

export const disposeWebContents = (webContents: WebContents & { readonly destroy?: () => void }) => {
  if (webContents.close) {
    // electron v22
    webContents.close()
  } else if (webContents.destroy) {
    // older versions of electron
    webContents.destroy()
  }
}
