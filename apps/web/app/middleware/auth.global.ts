import { useAuth } from '../composables/auth/useAuth'
import { afterAuthentication, safeReturnTo } from '../utils/auth/navigation'

export default defineNuxtRouteMiddleware(async to => {
  if (to.path === '/connection') return
  if (['/auth/forgot-password', '/auth/reset-password', '/auth/request-verification', '/auth/verify-email'].includes(to.path)) {
    if (useRuntimeConfig().public.desktop) return navigateTo('/auth/login', { replace: true })
    return
  }
  const landing = to.path === '/' && !useRuntimeConfig().public.desktop
  const auth = useAuth()
  if (auth.pending.value) return false
  try { await auth.restore() }
  catch {
    if (landing && !auth.user.value) return
    return navigateTo({ path: '/connection', query: { returnTo: to.fullPath } }, { replace: true })
  }
  if (!auth.user.value) {
    if (landing || to.meta.guestOnly) return
    const returnTo = safeReturnTo(to.fullPath)
    return navigateTo({ path: '/auth/login', query: returnTo && returnTo !== '/' ? { returnTo } : {} }, { replace: true })
  }
  if (to.meta.guestOnly || to.path === '/') {
    return navigateTo(afterAuthentication(Boolean(auth.user.value.plan), to.query.returnTo), { replace: true })
  }
  if (!auth.user.value.plan && to.path !== '/onboarding') {
    const returnTo = safeReturnTo(to.fullPath)
    return navigateTo(afterAuthentication(false, returnTo), { replace: true })
  }
  if (auth.user.value.plan && to.path === '/onboarding') {
    return navigateTo(afterAuthentication(true, to.query.returnTo), { replace: true })
  }
})
