/** Typed endpoint namespace; workflow and shared state belong outside this layer. */
export function useSettingsApi() {
  return useNuxtApp().$repositories.settings
}
