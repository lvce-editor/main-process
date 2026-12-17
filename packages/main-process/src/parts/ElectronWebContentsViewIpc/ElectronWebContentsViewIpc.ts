import * as RpcRegistry from '@lvce-editor/rpc-registry'
import * as ElectronWebContentsViewState from '../ElectronWebContentsViewState/ElectronWebContentsViewState.ts'

export const send = (webContentsId: number, method: string, ...params: readonly unknown[]): void => {
  const connectionId = ElectronWebContentsViewState.getConnectionId(webContentsId)
  if (connectionId === undefined) {
    return
  }
  // RpcRegistry.get is typed non-null but returns undefined for unknown ids.
  const rpc = RpcRegistry.get(connectionId) as ReturnType<typeof RpcRegistry.get> | undefined
  if (!rpc) {
    return
  }
  rpc.send(method, ...params)
}
