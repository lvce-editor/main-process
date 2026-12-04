import type { MessagePortMain } from 'electron'
import * as Assert from '../Assert/Assert.ts'
import * as HandleMessagePortForSharedProcess from '../HandleMessagePortForSharedProcess/HandleMessagePortForSharedProcess.ts'

// TODO reverse order of parameters: make ports first
// TODO when sending transferrables, remove them from parameters
export const createMessagePort = async (ipcId: number, port: MessagePortMain, webContentsId: number): Promise<number> => {
  Assert.number(ipcId)
  Assert.object(port)
  await HandleMessagePortForSharedProcess.handlePort(port, ipcId)
  return webContentsId
}
