import { expect, test } from '@jest/globals'
import * as AddWorkspaceUriToIndexHtml from '../src/parts/AddWorkspaceUriToIndexHtml/AddWorkspaceUriToIndexHtml.ts'

const configPattern = /<script\b[^>]*\bid=["']Config["'][^>]*>([\s\S]*?)<\/script>/iu

const createHtml = (config: object): string => {
  return `<html><head><title>Lvce</title>\n<script id="Config" type="application/json">${JSON.stringify(config)}</script>\n</head></html>`
}

const readConfig = (html: string): Record<string, unknown> => {
  const configElement = configPattern.exec(html)
  return JSON.parse(configElement?.[1] ?? '{}')
}

test('addWorkspaceUriToIndexHtml - writes the workspace uri into the Config element', () => {
  const html = createHtml({ assetDir: '/f61cdf6', platform: 'electron' })

  const result = AddWorkspaceUriToIndexHtml.addWorkspaceUriToIndexHtml(html, 'file:///home/simon/project')

  expect(readConfig(result)).toStrictEqual({
    assetDir: '/f61cdf6',
    platform: 'electron',
    workspaceUri: 'file:///home/simon/project',
  })
})

test('addWorkspaceUriToIndexHtml - escapes HTML-sensitive characters in the workspace uri', () => {
  const html = createHtml({ platform: 'electron' })
  const workspaceUri = 'remote-ssh://user@example.com/home/project?name=<script>&'

  const result = AddWorkspaceUriToIndexHtml.addWorkspaceUriToIndexHtml(html, workspaceUri)

  expect(result).toContain('"workspaceUri": "remote-ssh://user@example.com/home/project?name=\\u003cscript\\u003e\\u0026"')
  expect(readConfig(result)).toMatchObject({ workspaceUri })
})

test('addWorkspaceUriToIndexHtml - keeps the document unchanged without a Config element', () => {
  const html = '<html><head><title>Lvce</title></head></html>'

  expect(AddWorkspaceUriToIndexHtml.addWorkspaceUriToIndexHtml(html, 'file:///home/simon/project')).toBe(html)
})
