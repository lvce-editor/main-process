import { expect, test } from '@jest/globals'
import * as Developer from '../src/parts/ElectronDeveloper/ElectronDeveloper.ts'

test('getPerformanceEntries', () => {
  // see https://github.com/facebook/jest/issues/11629
  Object.assign(globalThis, {
    performance: {
      getEntries() {
        return []
      },
      timeOrigin: 78,
    },
  })
  expect(Developer.getPerformanceEntries()).toStrictEqual({
    entries: expect.any(Array),
    timeOrigin: expect.any(Number),
  })
})
