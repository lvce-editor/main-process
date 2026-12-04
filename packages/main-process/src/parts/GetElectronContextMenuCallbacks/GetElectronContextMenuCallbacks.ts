import type { MenuItem } from 'electron'

export const getElectronCallbacks = () => {
  const { promise, resolve } = Promise.withResolvers<
    { readonly data: MenuItem; readonly type: 'click' } | { readonly data: undefined; readonly type: 'close' }
  >()
  const handleClick = (menuItem: MenuItem): void => {
    resolve({
      data: menuItem,
      type: 'click',
    })
  }
  const handleClose = () => {
    resolve({
      data: undefined,
      type: 'close',
    })
  }
  return {
    handleClick,
    handleClose,
    promise,
  }
}
