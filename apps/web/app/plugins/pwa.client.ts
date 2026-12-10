export default defineNuxtPlugin((nuxtApp) => {
  if (import.meta.dev || !window.isSecureContext || !('serviceWorker' in navigator)) return

  nuxtApp.hook('app:mounted', () => {
    void navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
      console.warn('lockedIn could not enable its offline screen.', error)
    })
  })
})
