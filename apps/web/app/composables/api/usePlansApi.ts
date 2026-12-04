/** Typed endpoint namespace; workflow and shared state belong outside this layer. */
export function usePlansApi() {
  return useNuxtApp().$repositories.plans
}
