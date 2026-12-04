import { afterEach, beforeEach, jest, test } from '@jest/globals'

beforeEach(() => {
  jest.resetModules()
})

afterEach(async () => {
  const sessionState = await import('../src/parts/ElectronSessionState/ElectronSessionState.ts')
  sessionState.set(undefined as unknown as Parameters<typeof sessionState.set>[0])
})

test.todo('get')

test.todo('get - error')

test.todo('handlePermissionCheck - allow writing to clipboard')

test.todo('handlePermissionRequests - allow reading from')
