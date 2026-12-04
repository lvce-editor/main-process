import * as Callback from '../Callback/Callback.ts'
import { commandMapRef } from '../CommandMapRef/CommandMapRef.ts'
import * as JsonRpc from '../JsonRpc/JsonRpc.ts'
import * as PrettyError from '../PrettyError/PrettyError.ts'
import * as PrintPrettyError from '../PrintPrettyError/PrintPrettyError.ts'
import * as RequiresSocket from '../RequiresSocket/RequiresSocket.ts'

const execute = (method, ...params) => {
  const fn = commandMapRef[method]
  if (!fn) {
    throw new Error(`command not found: ${method}`)
  }
  return fn(...params)
}

const logError = (_error: unknown, prettyError?: Parameters<typeof PrintPrettyError.printPrettyError>[0]): void => {
  PrintPrettyError.printPrettyError(prettyError, '[main-process] ')
}

export const handleMessage = (event) => {
  // MessagePortRpcClient sends this once when it starts. It is a transport
  // signal, not a JSON-RPC message.
  if (event.data === 'ready') {
    return
  }
  return JsonRpc.handleJsonRpcMessage(
    event.target,
    event.data,
    execute,
    Callback.resolve,
    PrettyError.prepare,
    logError,
    RequiresSocket.requiresSocket,
  )
}
