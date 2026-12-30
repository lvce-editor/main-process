import { expect, jest, test } from '@jest/globals'
import * as ElectronBrowserViewEventListenerPageFaviconUpdated from '../src/parts/ElectronBrowserViewEventListenerPageFaviconUpdated/ElectronBrowserViewEventListenerPageFaviconUpdated.ts'

test('forwards favicon bytes without encoding them as a data url', async () => {
  const favicons = ['https://example.com/icon-32.png', 'https://example.com/icon-16.png']
  const fetch = jest.fn<(url: string, options?: unknown) => Promise<unknown>>(async () => ({
    arrayBuffer: async () => Uint8Array.from([0, 1, 2]).buffer,
    headers: {
      get(key: string) {
        return key === 'content-type' ? 'image/png' : '3'
      },
    },
    ok: true,
  }))
  const event = {}
  const webContents = { getURL: () => 'https://example.com', session: { fetch } }

  await expect(ElectronBrowserViewEventListenerPageFaviconUpdated.handler(event, favicons, 12, webContents)).resolves.toStrictEqual({
    messages: [['handlePageFaviconUpdated', [{ bytes: Uint8Array.from([0, 1, 2]), mimeType: 'image/png', url: 'https://example.com/icon-32.png' }]]],
    result: undefined,
  })
  expect(fetch).toHaveBeenCalledWith('https://example.com/icon-32.png', { signal: expect.any(AbortSignal) })
})

test('tries the next favicon candidate when the first request fails', async () => {
  const favicons = ['https://example.com/missing.png', 'https://example.com/favicon.ico']
  const fetch = jest
    .fn<(url: string) => Promise<unknown>>()
    .mockResolvedValueOnce({ ok: false })
    .mockResolvedValueOnce({
      arrayBuffer: async () => Uint8Array.from([3, 4, 5]).buffer,
      headers: { get: () => null },
      ok: true,
    })
  const event = {}
  const webContents = { getURL: () => 'https://example.com', session: { fetch } }

  await expect(ElectronBrowserViewEventListenerPageFaviconUpdated.handler(event, favicons, 12, webContents)).resolves.toStrictEqual({
    messages: [
      ['handlePageFaviconUpdated', [{ bytes: Uint8Array.from([3, 4, 5]), mimeType: 'image/x-icon', url: 'https://example.com/favicon.ico' }]],
    ],
    result: undefined,
  })
})

test('preserves favicon candidates when they cannot be fetched', async () => {
  const favicons = ['https://example.com/favicon.ico']
  const fetch = jest.fn<(url: string) => Promise<unknown>>(async () => {
    throw new Error('Failed to fetch')
  })
  const event = {}
  const webContents = { getURL: () => 'https://example.com', session: { fetch } }
  const networkFetch = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => {
    throw new Error('Failed to fetch')
  })

  try {
    await expect(ElectronBrowserViewEventListenerPageFaviconUpdated.handler(event, favicons, 12, webContents)).resolves.toStrictEqual({
      messages: [['handlePageFaviconUpdated', favicons]],
      result: undefined,
    })
  } finally {
    networkFetch.mockRestore()
  }
})

test('does not forward unfetched http favicon candidates that the renderer CSP blocks', async () => {
  const favicons = ['http://localhost:5173/vscode-memory-leak-finder/blog/favicon.svg', 'http://localhost:5173/favicon.ico']
  const fetch = jest.fn<(url: string) => Promise<unknown>>(async () => {
    throw new Error('Failed to fetch')
  })
  const event = {}
  const webContents = { getURL: () => 'http://localhost:5173/vscode-memory-leak-finder/blog/', session: { fetch } }
  const networkFetch = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => {
    throw new Error('Failed to fetch')
  })

  try {
    await expect(ElectronBrowserViewEventListenerPageFaviconUpdated.handler(event, favicons, 12, webContents)).resolves.toStrictEqual({
      messages: [['handlePageFaviconUpdated', []]],
      result: undefined,
    })
  } finally {
    networkFetch.mockRestore()
  }
})

test('keeps https favicon candidates but drops http ones when they cannot be fetched', async () => {
  const favicons = ['http://localhost:5173/favicon.svg', 'https://example.com/favicon.png']
  const fetch = jest.fn<(url: string) => Promise<unknown>>(async () => {
    throw new Error('Failed to fetch')
  })
  const event = {}
  const webContents = { getURL: () => 'https://example.com', session: { fetch } }
  const networkFetch = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => {
    throw new Error('Failed to fetch')
  })

  try {
    await expect(ElectronBrowserViewEventListenerPageFaviconUpdated.handler(event, favicons, 12, webContents)).resolves.toStrictEqual({
      messages: [['handlePageFaviconUpdated', ['https://example.com/favicon.png']]],
      result: undefined,
    })
  } finally {
    networkFetch.mockRestore()
  }
})

test('falls back to the network when the session fetch does not settle', async () => {
  jest.useFakeTimers()
  const favicons = ['https://www.reddit.com/favicon.ico']
  const fetch = jest.fn<() => Promise<unknown>>(() => new Promise(() => {}))
  const event = {}
  const webContents = { getURL: () => 'https://www.reddit.com', session: { fetch } }
  const networkFetch = jest.spyOn(globalThis, 'fetch').mockImplementation(
    async () =>
      ({
        arrayBuffer: async () => Uint8Array.from([6, 7, 8]).buffer,
        headers: { get: () => 'image/vnd.microsoft.icon' },
        ok: true,
      }) as unknown as Response,
  )

  try {
    const result = ElectronBrowserViewEventListenerPageFaviconUpdated.handler(event, favicons, 12, webContents)
    await jest.advanceTimersByTimeAsync(2000)
    await expect(result).resolves.toStrictEqual({
      messages: [
        [
          'handlePageFaviconUpdated',
          [{ bytes: Uint8Array.from([6, 7, 8]), mimeType: 'image/vnd.microsoft.icon', url: 'https://www.reddit.com/favicon.ico' }],
        ],
      ],
      result: undefined,
    })
    expect(networkFetch).toHaveBeenCalledWith('https://www.reddit.com/favicon.ico', { signal: expect.any(AbortSignal) })
  } finally {
    networkFetch.mockRestore()
    jest.useRealTimers()
  }
})

test('does not forward a favicon after the page navigates', async () => {
  let pageUrl = 'https://example.com/one'
  const fetch = jest.fn<(url: string) => Promise<unknown>>(async () => {
    pageUrl = 'https://example.com/two'
    return {
      arrayBuffer: async () => Uint8Array.from([0, 1, 2]).buffer,
      headers: { get: () => 'image/png' },
      ok: true,
    }
  })
  const event = {}
  const webContents = { getURL: () => pageUrl, session: { fetch } }

  await expect(
    ElectronBrowserViewEventListenerPageFaviconUpdated.handler(event, ['https://example.com/favicon.png'], 12, webContents),
  ).resolves.toStrictEqual({
    messages: [],
    result: undefined,
  })
})
