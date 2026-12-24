export default defineNuxtPlugin((nuxtApp) => {
  if (useRuntimeConfig().public.desktop || import.meta.dev || !window.isSecureContext || !('serviceWorker' in navigator)) return

  nuxtApp.hook('app:mounted', () => {
    void navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
      console.warn('intenti could not enable its offline screen.', error)
    })
  })
})
