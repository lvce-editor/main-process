export const withResolvers = <T = unknown>(): PromiseWithResolvers<T> => {
  return Promise.withResolvers<T>()
}
