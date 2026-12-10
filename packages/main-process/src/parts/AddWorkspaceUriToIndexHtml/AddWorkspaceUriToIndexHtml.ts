// Packaged builds serve prebuilt index pages without runtime injection, so the
// window's workspace from its load URL is written into the Config element here.
const configElementPattern = /(<script\b[^>]*\bid=["']Config["'][^>]*>)([\s\S]*?)(<\/script>)/iu

const serializeConfig = (config: object): string => {
  return JSON.stringify(config, null, 2).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e').replaceAll('&', '\\u0026')
}

export const addWorkspaceUriToIndexHtml = (html: string, workspaceUri: string): string => {
  const configElement = configElementPattern.exec(html)
  if (!configElement) {
    return html
  }
  const existingConfig = JSON.parse(configElement[2])
  const mergedConfig = { ...existingConfig, workspaceUri }
  return html.replace(configElementPattern, (_match, openingTag: string, _config: string, closingTag: string) => {
    return `${openingTag}\n${serializeConfig(mergedConfig)}\n${closingTag}`
  })
}
