export const hasStaticPrefix = (filePath) => {
  return (
    filePath.startsWith('css') ||
    filePath.startsWith('file-icons') ||
    filePath.startsWith('config') ||
    filePath.startsWith('fonts') ||
    filePath.startsWith('icons') ||
    filePath.startsWith('js') ||
    filePath.startsWith('lib-css') ||
    filePath.startsWith('themes')
  )
}
