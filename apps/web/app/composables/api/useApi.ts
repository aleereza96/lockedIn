/** Generic transport. Feature API composables should use repositories instead. */
export function useApi() {
  return useNuxtApp().$api
}
