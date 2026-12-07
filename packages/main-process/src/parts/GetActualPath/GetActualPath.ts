// Electron test pages load the workbench, which then runs the matching test module.
const testPagePattern = /^\/tests\/[^/]+\.html$/u
const allTestsPage = '/tests/_all.html'

const isTestPage = (relative: string): boolean => {
  return relative !== allTestsPage && testPagePattern.test(relative)
}

export const getActualPath = (relative: string) => {
  if (relative === '/' || isTestPage(relative)) {
    return '/index.html'
  }
  return relative
}
