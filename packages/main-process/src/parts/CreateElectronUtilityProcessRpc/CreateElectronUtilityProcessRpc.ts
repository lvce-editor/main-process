import type { Rpc } from '@lvce-editor/rpc'
import type { UtilityProcess } from 'electron'
import { ElectronUtilityProcessRpcParent } from '@lvce-editor/rpc'
import * as StartupCpuProfile from '../StartupCpuProfile/StartupCpuProfile.ts'
import * as TrackUtilityProcess from '../TrackUtilityProcess/TrackUtilityProcess.ts'

export interface UtilityRpc extends Rpc {
  readonly ipc: {
    readonly _rawIpc: UtilityProcess
  }
}

export const createElectronUtilityProcessRpc = async (options: Parameters<typeof ElectronUtilityProcessRpcParent.create>[0]): Promise<UtilityRpc> => {
  const rpc = await StartupCpuProfile.createUtility(options, (profileOptions) => ElectronUtilityProcessRpcParent.create(profileOptions))
  const rpcWithRawIpc = rpc as UtilityRpc
  TrackUtilityProcess.trackUtilityProcess(rpcWithRawIpc.ipc?._rawIpc, options.name)
  return rpcWithRawIpc
}
