/** Typed endpoint namespace; workflow and shared state belong outside this layer. */
export function useTopicsApi() {
  return useNuxtApp().$repositories.topics
}
