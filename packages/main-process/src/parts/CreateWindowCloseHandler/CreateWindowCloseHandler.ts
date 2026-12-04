interface CloseEvent {
  preventDefault(): void
}

interface ClosableWindow {
  close(): void
  off(event: 'close', listener: (event: CloseEvent) => void): void
}

interface RendererRpc {
  invoke(method: 'Window.prepareClose' | 'Window.canClose'): Promise<unknown>
}

interface CloseOptions {
  readonly isRendererAvailable?: () => boolean
  readonly onCloseCancelled?: () => void
}

const closePreparationTimeout = 1000
const closeCallbackTimeout = 1000
const disposedRenderFrameError = 'Render frame was disposed before WebFrameMain could be accessed'

const isDisposedRenderFrameError = (error: unknown): boolean => {
  return error instanceof Error && error.message === disposedRenderFrameError
}

const prepareClose = async (rpc: RendererRpc): Promise<void> => {
  const { promise, reject } = Promise.withResolvers<never>()
  const timeout = setTimeout(() => {
    reject(new Error(`Timed out preparing window close after ${closePreparationTimeout}ms`))
  }, closePreparationTimeout)
  try {
    await Promise.race([rpc.invoke('Window.prepareClose'), promise])
  } finally {
    clearTimeout(timeout)
  }
}

const runCloseCallback = async (callback: () => Promise<void>): Promise<void> => {
  const { promise, reject } = Promise.withResolvers<never>()
  const timeout = setTimeout(() => {
    reject(new Error(`Timed out saving window state after ${closeCallbackTimeout}ms`))
  }, closeCallbackTimeout)
  try {
    await Promise.race([callback(), promise])
  } finally {
    clearTimeout(timeout)
  }
}

type CloseHandlerArguments = [
  window: ClosableWindow,
  rpc: RendererRpc,
  onError: (error: unknown) => void,
  dispose?: () => void,
  onClose?: () => Promise<void>,
  options?: CloseOptions,
]

export const createWindowCloseHandler = (
  ...[window, rpc, onError, dispose = (): void => {}, onClose = async (): Promise<void> => {}, options = {}]: CloseHandlerArguments
): ((event: CloseEvent) => void) => {
  const { isRendererAvailable = (): boolean => true, onCloseCancelled = (): void => {} } = options
  let closePending = false

  const handleWindowClose = (event: CloseEvent): void => {
    event.preventDefault()
    if (closePending) {
      return
    }
    closePending = true

    void (async (): Promise<void> => {
      const rendererAvailable = isRendererAvailable()
      // Keep user confirmation outside the bounded, best-effort state persistence.
      try {
        const allowed = rendererAvailable ? await rpc.invoke('Window.canClose') : true
        if (allowed === false) {
          closePending = false
          onCloseCancelled()
          return
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        const legacyRenderer = message === 'Command not found Window.canClose'
        if (!legacyRenderer && !isDisposedRenderFrameError(error)) {
          closePending = false
          onCloseCancelled()
          onError(error)
          return
        }
      }
      try {
        if (rendererAvailable) {
          await prepareClose(rpc)
        }
      } catch (error) {
        if (!isDisposedRenderFrameError(error)) {
          onError(error)
        }
      } finally {
        try {
          await runCloseCallback(onClose)
        } catch {
          // Window state storage is best-effort; continue closing the window.
        }
        try {
          dispose()
        } catch (error) {
          onError(error)
        }
        window.off('close', handleWindowClose)
        window.close()
      }
    })()
  }

  return handleWindowClose
}
