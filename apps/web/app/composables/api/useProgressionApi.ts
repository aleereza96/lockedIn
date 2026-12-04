/** Typed endpoint namespace; workflow and shared state belong outside this layer. */
export function useProgressionApi() {
  return useNuxtApp().$repositories.progression
}
