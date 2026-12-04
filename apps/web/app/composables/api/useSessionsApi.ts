/** Typed endpoint namespace; workflow and shared state belong outside this layer. */
export function useSessionsApi() {
  return useNuxtApp().$repositories.sessions
}
