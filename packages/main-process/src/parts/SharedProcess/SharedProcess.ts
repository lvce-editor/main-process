import * as IpcChildType from '../IpcChildType/IpcChildType.ts'
import * as LaunchSharedProcess from '../LaunchSharedProcess/LaunchSharedProcess.ts'
import * as SharedProcessState from '../SharedProcessState/SharedProcessState.ts'

export const getOrCreate = async ({
  env = {},
  method,
}: {
  readonly env?: NodeJS.ProcessEnv
  readonly method: number
}): ReturnType<typeof LaunchSharedProcess.launchSharedProcess> => {
  if (!SharedProcessState.state.promise) {
    SharedProcessState.state.promise = LaunchSharedProcess.launchSharedProcess({ env, method })
  }
  return SharedProcessState.state.promise
}

export const send = async (method, ...params) => {
  const rpc = await getOrCreate({
    method: IpcChildType.ElectronUtilityProcess,
  })
  rpc.send(method, ...params)
}

export const invoke = async (method, ...params) => {
  const rpc = await getOrCreate({
    method: IpcChildType.ElectronUtilityProcess,
  })
  return rpc.invoke(method, ...params)
}

export const invokeAndTransfer = async (method, ...params) => {
  const rpc = await getOrCreate({
    method: IpcChildType.ElectronUtilityProcess,
  })
  return rpc.invokeAndTransfer(method, ...params)
}
