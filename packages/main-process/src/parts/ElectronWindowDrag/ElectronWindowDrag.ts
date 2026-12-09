import * as Electron from 'electron'
import * as GetWindowById from '../GetWindowById/GetWindowById.ts'

// A small generic document glyph, used when the platform has no file icon.
const fallbackIconDataUrl =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAJUlEQVR42mNgoCaIior6TwzGa8DXr1/x4lEDRg0YKQZQlJnIAQBurc2MPzQPkwAAAABJRU5ErkJggg=='

const isStringArray = (value: unknown): value is readonly string[] => {
  return Array.isArray(value) && value.every((item) => typeof item === 'string' && item !== '')
}

const getFallbackIcon = (): Electron.NativeImage => {
  return Electron.nativeImage.createFromDataURL(fallbackIconDataUrl)
}

const getDragIcon = async (path: string): Promise<Electron.NativeImage> => {
  try {
    const icon = await Electron.app.getFileIcon(path, { size: 'normal' })
    if (!icon.isEmpty()) {
      return icon
    }
  } catch {
    // Some platforms or files have no icon; the drag still needs a non-empty image.
  }
  return getFallbackIcon()
}

// Starts a native file drag from the given window, so that the files can be
// dropped into other web contents (e.g. a simple browser page) and other applications.
export const startDrag = async (browserWindowId: number, paths: unknown): Promise<void> => {
  if (!isStringArray(paths) || paths.length === 0) {
    throw new TypeError('expected paths to be a non-empty array of strings')
  }
  const browserWindow = GetWindowById.getWindowById(browserWindowId)
  if (!browserWindow) {
    return
  }
  const icon = await getDragIcon(paths[0])
  if (browserWindow.isDestroyed()) {
    return
  }
  browserWindow.webContents.startDrag({
    file: paths[0],
    files: [...paths],
    icon,
  })
}
