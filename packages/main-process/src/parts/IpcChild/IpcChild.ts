import * as IpcChildModule from '../IpcChildModule/IpcChildModule.ts'

export const listen = async ({ method, ...params }) => {
  const module = IpcChildModule.getModule(method) as unknown as {
    readonly listen: (params: unknown) => Promise<unknown>
    readonly signal?: (ipc: unknown) => void
    readonly wrap: (ipc: unknown) => unknown
  }

  const rawIpc = await module.listen(params)

  if (module.signal) {
    module.signal(rawIpc)
  }
  const ipc = module.wrap(rawIpc)
  return ipc
}
