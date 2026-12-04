import type { UtilityProcess } from 'electron'
import * as Assert from '../Assert/Assert.ts'

export const state = {
  all: Object.create(null) as Record<number, { readonly name: string; readonly process: UtilityProcess }>,
}

export const add = (pid, process, name) => {
  Assert.number(pid)
  Assert.object(process)
  Assert.string(name)
  state.all[pid] = {
    name,
    process,
  }
}

export const remove = (pid) => {
  Assert.number(pid)
  delete state.all[pid]
}

export const getAll = () => {
  return Object.entries(state.all)
}

export const getByName = (name) => {
  for (const value of Object.values(state.all)) {
    if (value.name === name) {
      return value.process
    }
  }
  return undefined
}
