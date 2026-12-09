import { beforeEach, expect, jest, test } from '@jest/globals'

const createImage = (empty: boolean) => ({ isEmpty: () => empty })
const fallbackIcon = createImage(false)
const startDrag = jest.fn()
let mockWindow:
  { readonly id: number; readonly isDestroyed: () => boolean; readonly webContents: { readonly startDrag: typeof startDrag } } | undefined

jest.unstable_mockModule('electron', () => {
  return {
    app: {
      getFileIcon: jest.fn(),
    },
    BrowserWindow: {
      fromId: jest.fn(),
    },
    nativeImage: {
      createFromDataURL: jest.fn(),
    },
  }
})

const electron = await import('electron')
const ElectronWindowDrag = await import('../src/parts/ElectronWindowDrag/ElectronWindowDrag.ts')

beforeEach(() => {
  jest.resetAllMocks()
  mockWindow = {
    id: 1,
    isDestroyed: () => false,
    webContents: { startDrag },
  }
  jest.mocked(electron.BrowserWindow.fromId).mockImplementation((windowId: number) => {
    if (!mockWindow || mockWindow.id !== windowId) {
      return null
    }
    return mockWindow as unknown as Electron.BrowserWindow
  })
  jest.mocked(electron.nativeImage.createFromDataURL).mockReturnValue(fallbackIcon as unknown as Electron.NativeImage)
})

test('starts a native drag of the files with their file icon', async () => {
  const fileIcon = createImage(false)
  jest.mocked(electron.app.getFileIcon).mockResolvedValue(fileIcon as unknown as Electron.NativeImage)
  await ElectronWindowDrag.startDrag(1, ['/workspace/a.txt', '/workspace/b.txt'])
  expect(electron.app.getFileIcon).toHaveBeenCalledWith('/workspace/a.txt', { size: 'normal' })
  expect(startDrag).toHaveBeenCalledWith({
    file: '/workspace/a.txt',
    files: ['/workspace/a.txt', '/workspace/b.txt'],
    icon: fileIcon,
  })
})

test('uses a fallback icon when the file icon is empty', async () => {
  jest.mocked(electron.app.getFileIcon).mockResolvedValue(createImage(true) as unknown as Electron.NativeImage)
  await ElectronWindowDrag.startDrag(1, ['/workspace/a.txt'])
  expect(startDrag).toHaveBeenCalledWith({ file: '/workspace/a.txt', files: ['/workspace/a.txt'], icon: fallbackIcon })
  expect(jest.mocked(electron.nativeImage.createFromDataURL).mock.calls[0][0]).toMatch(/^data:image\/png;base64,/)
})

test('uses a fallback icon when the file icon cannot be loaded', async () => {
  jest.mocked(electron.app.getFileIcon).mockRejectedValue(new Error('no icon'))
  await ElectronWindowDrag.startDrag(1, ['/workspace/a.txt'])
  expect(startDrag).toHaveBeenCalledWith({ file: '/workspace/a.txt', files: ['/workspace/a.txt'], icon: fallbackIcon })
})

test('ignores windows that no longer exist', async () => {
  await ElectronWindowDrag.startDrag(2, ['/workspace/a.txt'])
  expect(electron.app.getFileIcon).not.toHaveBeenCalled()
  expect(startDrag).not.toHaveBeenCalled()
})

test('does not start dragging from a window destroyed while loading the icon', async () => {
  let destroyed = false
  mockWindow = { ...mockWindow!, isDestroyed: () => destroyed }
  jest.mocked(electron.app.getFileIcon).mockImplementation(async () => {
    destroyed = true
    return createImage(false) as unknown as Electron.NativeImage
  })
  await ElectronWindowDrag.startDrag(1, ['/workspace/a.txt'])
  expect(startDrag).not.toHaveBeenCalled()
})

test.each([[[]], [['']], [[1]], ['/workspace/a.txt'], [undefined]])('rejects invalid paths: %j', async (paths) => {
  await expect(ElectronWindowDrag.startDrag(1, paths)).rejects.toThrow(new TypeError('expected paths to be a non-empty array of strings'))
  expect(startDrag).not.toHaveBeenCalled()
})
