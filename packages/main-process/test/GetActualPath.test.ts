import { expect, test } from '@jest/globals'
import { getActualPath } from '../src/parts/GetActualPath/GetActualPath.ts'

test('maps the root path to index.html', () => {
  expect(getActualPath('/')).toBe('/index.html')
})

test('keeps other paths unchanged', () => {
  expect(getActualPath('/static/main.js')).toBe('/static/main.js')
  expect(getActualPath('/index.html')).toBe('/index.html')
})

test('maps individual test pages to index.html', () => {
  expect(getActualPath('/tests/sample.hello-world.html')).toBe('/index.html')
})

test('does not map the all-tests page or nested test paths', () => {
  expect(getActualPath('/tests/_all.html')).toBe('/tests/_all.html')
  expect(getActualPath('/tests/nested/sample.html')).toBe('/tests/nested/sample.html')
  expect(getActualPath('/tests/')).toBe('/tests/')
  expect(getActualPath('/tests/sample.js')).toBe('/tests/sample.js')
})
