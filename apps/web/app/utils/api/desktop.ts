import type { ApiFetcher } from './client'

type DesktopBridge = {
  __TAURI__: {
    core: {
      invoke(command: string, args: object): Promise<{ status: number, data: unknown }>
    }
  }
}

export const desktopFetch: ApiFetcher = async (path, { method, query, body, signal }) => {
  signal?.throwIfAborted()
  const bridge = (window as Window & typeof globalThis & DesktopBridge).__TAURI__
  const result = await bridge.core.invoke('api', { request: { path, method, query, body } })
  signal?.throwIfAborted()
  if (result.status >= 400) throw Object.assign(new Error('Desktop API request failed'), result)
  return result.data
}
