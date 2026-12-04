/** Typed endpoint namespace; workflow and shared state belong outside this layer. */
export function useReflectionsApi() {
  return useNuxtApp().$repositories.reflections
}
