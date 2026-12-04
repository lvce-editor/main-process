import * as IpcParentModule from '../IpcParentModule/IpcParentModule.ts'

/**

@param {*} param0
@returns {Promise<any>}
@deprecated
*/
export const create = async ({ method, ...options }) => {
  const module = (await IpcParentModule.getModule(method)) as unknown as {
    readonly create: (options: unknown) => Promise<unknown>
    readonly effects?: (options: unknown) => void
    readonly wrap: (ipc: unknown) => unknown
  }
  const rawIpc = await module.create(options)

  if (module.effects) {
    module.effects({
      rawIpc,
      ...options,
    })
  }
  if (options.noReturn) {
    return undefined
  }

  const ipc = module.wrap(rawIpc)
  return ipc
}
