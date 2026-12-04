/** Typed endpoint namespace; workflow and shared state belong outside this layer. */
export function useAuthApi() {
  return useNuxtApp().$repositories.auth
}
