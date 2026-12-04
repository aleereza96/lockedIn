/** Typed endpoint namespace; workflow and shared state belong outside this layer. */
export function useProfileApi() {
  return useNuxtApp().$repositories.profile
}
