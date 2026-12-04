import * as ErrorCodes from '../ErrorCodes/ErrorCodes.ts'

export class CommandNotFoundError extends Error {
  constructor(id) {
    super(`command ${id} not found`)
    this.name = 'CommandNotFoundError'
    Object.assign(this, { code: ErrorCodes.E_COMMAND_NOT_FOUND })
  }
}
