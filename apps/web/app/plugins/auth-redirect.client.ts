import { safeReturnTo } from '../utils/auth/navigation'

export default defineNuxtPlugin(() => {
  const router = useRouter()
  const expired = useState<boolean>('auth:expired', () => false)
  watch(expired, value => {
    const route = router.currentRoute.value
    if (!value || route.meta.guestOnly || route.path === '/connection') return
    const returnTo = safeReturnTo(route.fullPath)
    void router.replace({ path: '/auth/login', query: returnTo ? { returnTo } : {} })
  }, { immediate: true })
})
