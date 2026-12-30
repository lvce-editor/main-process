import * as ElectronBrowserViewFaviconState from '../ElectronBrowserViewFaviconState/ElectronBrowserViewFaviconState.ts'
import * as ElectronWebContentsEventType from '../ElectronWebContentsEventType/ElectronWebContentsEventType.ts'

const maxFaviconBytes = 1024 * 1024
const faviconFetchTimeout = 2000

export const key = ElectronWebContentsEventType.PageFaviconUpdated

export const attach = (webContents, listener): void => {
  webContents.on(ElectronWebContentsEventType.PageFaviconUpdated, listener)
}

export const detach = (webContents, listener): void => {
  webContents.off(ElectronWebContentsEventType.PageFaviconUpdated, listener)
}

export interface FaviconData {
  readonly bytes: Uint8Array
  readonly mimeType: string
  readonly url: string
}

const getFaviconData = async (fetcher, favicon: string, signal: AbortSignal): Promise<FaviconData | undefined> => {
  try {
    const response = await fetcher(favicon, { signal })
    if (!response.ok) {
      return undefined
    }
    const contentLength = Number(response.headers.get('content-length'))
    if (contentLength > maxFaviconBytes) {
      return undefined
    }
    const bytes = new Uint8Array(await response.arrayBuffer())
    if (bytes.byteLength > maxFaviconBytes) {
      return undefined
    }
    const contentType = response.headers.get('content-type') || 'image/x-icon'
    const mimeType = contentType.split(';', 1)[0].trim()
    if (mimeType !== 'application/octet-stream' && !mimeType.startsWith('image/')) {
      return undefined
    }
    return { bytes, mimeType, url: favicon }
  } catch {
    return undefined
  }
}

const resolveWithFetcher = async (fetcher, favicons: readonly string[], signal: AbortSignal): Promise<FaviconData | undefined> => {
  for (const favicon of favicons) {
    const data = await getFaviconData(fetcher, favicon, signal)
    if (data) {
      return data
    }
  }
  return undefined
}

const resolveWithTimeout = async (fetcher, favicons: readonly string[]): Promise<FaviconData | undefined> => {
  const controller = new AbortController()
  let timeout: NodeJS.Timeout | undefined
  const timeoutPromise = new Promise<FaviconData | undefined>((resolve) => {
    timeout = setTimeout(() => {
      controller.abort()
      resolve(undefined)
    }, faviconFetchTimeout)
  })
  try {
    return await Promise.race([resolveWithFetcher(fetcher, favicons, controller.signal), timeoutPromise])
  } finally {
    clearTimeout(timeout)
  }
}

// The workbench CSP allows only https: and data: image sources, so unfetched plain http candidates would be blocked.
const isRendererLoadableFavicon = (favicon: string): boolean => favicon.startsWith('https://') || favicon.startsWith('data:')

const resolveFavicon = async (webContents, favicons: readonly string[]): Promise<readonly (string | FaviconData)[]> => {
  const dataUrl = favicons.find((favicon) => favicon.startsWith('data:'))
  if (dataUrl) {
    const data = await resolveWithTimeout((url, options) => fetch(url, options), [dataUrl])
    return data ? [data] : [dataUrl]
  }
  const sessionFavicon = await resolveWithTimeout((url, options) => webContents.session.fetch(url, options), favicons)
  if (sessionFavicon) {
    return [sessionFavicon]
  }
  const networkFavicons = await resolveNetworkFavicon(favicons)
  return networkFavicons.length > 0 ? networkFavicons : favicons.filter(isRendererLoadableFavicon)
}

export const resolveNetworkFavicon = async (favicons: readonly string[]): Promise<readonly (string | FaviconData)[]> => {
  const dataUrl = favicons.find((favicon) => favicon.startsWith('data:'))
  if (dataUrl) {
    const data = await resolveWithTimeout((url, options) => fetch(url, options), [dataUrl])
    return data ? [data] : [dataUrl]
  }
  const networkFavicon = await resolveWithTimeout((url, options) => fetch(url, options), favicons)
  return networkFavicon ? [networkFavicon] : []
}

export const handler = async (
  _event,
  favicons: readonly string[],
  _webContentsId,
  webContents,
): Promise<{ messages: readonly (readonly unknown[])[]; result: undefined }> => {
  const pageUrl = webContents.getURL()
  if (favicons.length > 0) {
    ElectronBrowserViewFaviconState.set(webContents, pageUrl)
  }
  const resolvedFavicons = await resolveFavicon(webContents, favicons)
  return {
    messages: webContents.getURL() === pageUrl ? [['handlePageFaviconUpdated', resolvedFavicons]] : [],
    result: undefined,
  }
}
