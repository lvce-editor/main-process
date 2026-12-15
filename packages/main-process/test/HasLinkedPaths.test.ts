import { expect, test } from '@jest/globals'
import { hasLinkedPaths } from '../src/parts/HasLinkedPaths/HasLinkedPaths.ts'

test('detects a separate --link argument', () => {
  expect(hasLinkedPaths(['lvce', '--link', '/tmp/workers-view'])).toBe(true)
})

test('detects an inline --link argument', () => {
  expect(hasLinkedPaths(['lvce', '--link=/tmp/workers-view'])).toBe(true)
})

test('ignores other arguments', () => {
  expect(hasLinkedPaths(['lvce', '--linked=/tmp/workers-view', '/tmp/--link', '--no-sandbox'])).toBe(false)
})
