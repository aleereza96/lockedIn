/** Typed endpoint namespace; workflow and shared state belong outside this layer. */
export function useDumpsApi() {
  return useNuxtApp().$repositories.dumps
}
