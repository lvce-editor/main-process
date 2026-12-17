import * as RpcRegistry from '@lvce-editor/rpc-registry'
import * as IpcId from '../IpcId/IpcId.ts'

export const invoke = (method, ...params) => {
  // RpcRegistry.get is typed non-null but returns undefined for unknown ids.
  const rpc = RpcRegistry.get(IpcId.EmbedsProcess) as ReturnType<typeof RpcRegistry.get> | undefined
  if (!rpc) {
    return
  }
  return rpc.invoke(method, ...params)
}

export const send = (method, ...params) => {
  // RpcRegistry.get is typed non-null but returns undefined for unknown ids.
  const rpc = RpcRegistry.get(IpcId.EmbedsProcess) as ReturnType<typeof RpcRegistry.get> | undefined
  if (!rpc) {
    return
  }
  return rpc.send(method, ...params)
}
