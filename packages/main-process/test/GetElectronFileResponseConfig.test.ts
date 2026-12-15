import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { scheme } from '../src/parts/Platform/Platform.ts'

const indexHtml = '<html><head><title>Lvce</title>\n<script id="Config" type="application/json">{"platform":"electron"}</script>\n</head></html>'
const scriptContent = 'console.log("app")'

let directory = ''
let linkedPaths = false

jest.unstable_mockModule('../src/parts/GetOrCreateConfig/GetOrCreateConfig.ts', () => ({
  getOrCreateConfig: () => ({
    files: { '/f61cdf6/app.js': 1, '/index.html': 0 },
    headers: [{ 'Content-Type': 'text/html', Etag: 'W/"f61cdf6"' }, { 'Content-Type': 'text/javascript' }],
  }),
}))

// The IPC bridge loads Electron APIs, which the remote /remote path under test never reaches.
jest.unstable_mockModule('../src/parts/GetElectronFileResponseIpc/GetElectronFileResponseIpc.ts', () => ({
  getElectronFileResponseIpc: jest.fn(),
}))

jest.unstable_mockModule('../src/parts/HasLinkedPaths/HasLinkedPaths.ts', () => ({
  hasLinkedPaths: () => linkedPaths,
}))

jest.unstable_mockModule('../src/parts/GetAbsolutePath/GetAbsolutePath.ts', () => ({
  getAbsolutePath: (relative: string) => join(directory, relative),
}))

const { getElectronFileResponseConfig } = await import('../src/parts/GetElectronFileResponseConfig/GetElectronFileResponseConfig.ts')
const { getElectronFileResponseIpc } = await import('../src/parts/GetElectronFileResponseIpc/GetElectronFileResponseIpc.ts')

const createRequest = (url: string) => ({ headers: {}, url })

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'lvce-main-process-config-'))
  await writeFile(join(directory, 'index.html'), indexHtml)
  await mkdir(join(directory, 'f61cdf6'))
  await writeFile(join(directory, 'f61cdf6', 'app.js'), scriptContent)
})

afterEach(async () => {
  linkedPaths = false
  jest.mocked(getElectronFileResponseIpc).mockReset()
  await rm(directory, { force: true, recursive: true })
})

test('getElectronFileResponseConfig - injects the window workspace into the app index', async () => {
  const workspaceUri = 'file:///home/simon/second-window'
  const url = `${scheme}://-/?workspace=${encodeURIComponent(workspaceUri)}`

  const response = await getElectronFileResponseConfig(url, createRequest(url))
  const body = await response.text()

  expect(response.headers.get('Content-Type')).toBe('text/html')
  expect(body).toContain(`"workspaceUri": "${workspaceUri}"`)
  expect(body).toContain('"platform": "electron"')
})

test('getElectronFileResponseConfig - serves the prebuilt index unchanged without a workspace', async () => {
  const url = `${scheme}://-/`

  const response = await getElectronFileResponseConfig(url, createRequest(url))

  expect(await response.text()).toBe(indexHtml)
})

test('getElectronFileResponseConfig - ignores a workspace that is not a uri', async () => {
  const url = `${scheme}://-/?workspace=${encodeURIComponent('not a uri')}`

  const response = await getElectronFileResponseConfig(url, createRequest(url))

  expect(await response.text()).toBe(indexHtml)
})

test('getElectronFileResponseConfig - does not change other bundled files', async () => {
  const workspaceUri = 'file:///home/simon/second-window'
  const url = `${scheme}://-/f61cdf6/app.js?workspace=${encodeURIComponent(workspaceUri)}`

  const response = await getElectronFileResponseConfig(url, createRequest(url))

  expect(await response.text()).toBe(scriptContent)
})

test('getElectronFileResponseConfig - lets the shared process add linked worker paths to the app index', async () => {
  linkedPaths = true
  const sharedProcessResponse = new Response('linked index')
  jest.mocked(getElectronFileResponseIpc).mockResolvedValue(sharedProcessResponse)
  const workspaceUri = 'file:///home/simon/second-window'
  const url = `${scheme}://-/?workspace=${encodeURIComponent(workspaceUri)}`
  const request = createRequest(url)

  const response = await getElectronFileResponseConfig(url, request)

  expect(response).toBe(sharedProcessResponse)
  expect(getElectronFileResponseIpc).toHaveBeenCalledWith(url, request)
})

test('getElectronFileResponseConfig - serves the linked app index for test pages', async () => {
  linkedPaths = true
  const sharedProcessResponse = new Response('linked index')
  jest.mocked(getElectronFileResponseIpc).mockResolvedValue(sharedProcessResponse)
  const url = `${scheme}://-/tests/sample.hello-world.html?trace=1`
  const request = createRequest(url)

  const response = await getElectronFileResponseConfig(url, request)

  expect(response).toBe(sharedProcessResponse)
  expect(getElectronFileResponseIpc).toHaveBeenCalledWith(`${scheme}://-/?trace=1`, request)
})

test('getElectronFileResponseConfig - serves other bundled files directly with linked paths', async () => {
  linkedPaths = true
  const url = `${scheme}://-/f61cdf6/app.js`

  const response = await getElectronFileResponseConfig(url, createRequest(url))

  expect(await response.text()).toBe(scriptContent)
  expect(getElectronFileResponseIpc).not.toHaveBeenCalled()
})
