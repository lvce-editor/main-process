import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import type { SerializedRequest } from '../SerializeRequest/SerializeRequest.ts'
import { addWorkspaceUriToIndexHtml } from '../AddWorkspaceUriToIndexHtml/AddWorkspaceUriToIndexHtml.ts'
import { getAbsolutePath } from '../GetAbsolutePath/GetAbsolutePath.ts'
import { getActualPath } from '../GetActualPath/GetActualPath.ts'
import { getElectronFileResponseIpc } from '../GetElectronFileResponseIpc/GetElectronFileResponseIpc.ts'
import { getFileResponse } from '../GetFileResponse/GetFileResponse.ts'
import { getNotFoundResponse } from '../GetNotFoundResponse/GetNotFoundResponse.ts'
import { getOrCreateConfig } from '../GetOrCreateConfig/GetOrCreateConfig.ts'
import { getRelativePath } from '../GetRelativePath/GetRelativePath.ts'
import { hasLinkedPaths } from '../HasLinkedPaths/HasLinkedPaths.ts'
import { scheme } from '../Platform/Platform.ts'

const isAppIndex = (relative: string): boolean => {
  return relative === '/' || relative === '/index.html'
}

// Each window's folder arrives in its own load URL; the renderer reads it from Config.workspaceUri.
const getWorkspaceUri = (url: string): string => {
  if (!URL.canParse(url)) {
    return ''
  }
  const workspaceUri = new URL(url).searchParams.get('workspace') || ''
  return URL.canParse(workspaceUri) ? workspaceUri : ''
}

// Test pages share the app index; the window keeps its own URL for the test runner.
const getAppIndexUrl = (url: string): string => {
  const search = URL.canParse(url) ? new URL(url).search : ''
  return `${scheme}://-/${search}`
}

export const getElectronFileResponseConfig = async (url: string, request: SerializedRequest): Promise<Response> => {
  const { files, headers } = getOrCreateConfig()
  const relative = getRelativePath(url)
  if (relative.startsWith('/remote')) {
    return getElectronFileResponseIpc(url, request)
  }
  const actual = getActualPath(relative)
  if (actual === '/index.html' && hasLinkedPaths()) {
    // The prebuilt index contains fixed worker URLs. The shared process adds the
    // worker URLs of linked packages, for example a local build under test.
    return getElectronFileResponseIpc(getAppIndexUrl(url), request)
  }
  if (!(actual in files)) {
    return getNotFoundResponse()
  }
  const match = files[actual]
  const responseHeaders = headers[match]
  const absolutePath = getAbsolutePath(actual)
  if (!existsSync(absolutePath)) {
    return getNotFoundResponse()
  }
  const workspaceUri = isAppIndex(relative) ? getWorkspaceUri(url) : ''
  if (workspaceUri) {
    const html = await readFile(absolutePath, 'utf8')
    return new Response(addWorkspaceUriToIndexHtml(html, workspaceUri), { headers: responseHeaders, status: 200 })
  }
  return getFileResponse(absolutePath, responseHeaders)
}
