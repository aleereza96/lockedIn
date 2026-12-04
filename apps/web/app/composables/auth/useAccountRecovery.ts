import { useAuth } from './useAuth'
import { useAuthStore } from '../../stores/auth.store'
import { useAuthApi } from '../api/useAuthApi'
import { useApiError } from '../api/useApiError'
import { normalizeApiError } from '../../utils/api/errors'
import { registrationErrors } from '../../utils/auth/validation'
export type AccountRecoveryMode = 'forgot-password' | 'reset-password' | 'request-verification' | 'verify-email'
export function useAccountRecovery(mode: AccountRecoveryMode) {
  const auth = useAuth(), account = useAuthStore(), generation = account.generation
  const api = useAuthApi(), failures = useApiError(), { t } = useI18n()
  const email = ref(''), password = ref(''), confirmation = ref(''), token = ref(''), pending = ref(false), success = ref(false), error = ref<string | null>(null), submitted = ref(false)
  let alive = true
  const consumesToken = mode === 'reset-password' || mode === 'verify-email'
  const validToken = computed(() => /^[a-f0-9]{64}$/.test(token.value))
  const validation = computed(() => {
    if (mode === 'reset-password') {
      const errors = registrationErrors({ username: 'unused', email: 'unused@example.com', password: password.value, confirmPassword: confirmation.value })
      return errors.password ? t(`auth.validation.${errors.password}`) : errors.confirmPassword ? t(`auth.validation.${errors.confirmPassword}`) : null
    }
    return !consumesToken && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? t('auth.validation.email') : null
  })
  onMounted(() => {
    if (!consumesToken) return
    token.value = new URLSearchParams(window.location.hash.slice(1)).get('token') ?? ''
    if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
  })
  onScopeDispose(() => { alive = false; token.value = ''; password.value = ''; confirmation.value = '' })
  async function submit() {
    if (pending.value || success.value) return false
    submitted.value = true; error.value = null
    if ((consumesToken && !validToken.value) || validation.value) return false
    pending.value = true
    try {
      if (mode === 'reset-password') await api.resetPassword({ token: token.value, password: password.value, confirmPassword: confirmation.value })
      else if (mode === 'verify-email') await api.verifyEmail({ token: token.value })
      else if (mode === 'forgot-password') await api.requestPasswordReset({ email: email.value.trim().toLowerCase() })
      else await api.requestVerification({ email: email.value.trim().toLowerCase() })
      if (!alive || generation !== account.generation) return false
      if (mode === 'reset-password') {
        try { await auth.logout() } catch { if (generation === account.generation) auth.clear() }
        if (!alive) return false
      }
      if (mode === 'verify-email' && account.authenticated) {
        try { await auth.restore(true) } catch { /* Verification committed; account refresh can retry on next visit. */ }
        if (!alive) return false
      }
      success.value = true; token.value = ''; password.value = ''; confirmation.value = ''
      return true
    } catch (failure) {
      if (alive) error.value = consumesToken && normalizeApiError(failure).kind === 'validation' ? t('accountRecovery.invalidLink') : failures.message(failure)
      return false
    } finally { pending.value = false }
  }
  return { mode, email, password, confirmation, consumesToken, validToken, pending, success, error, submitted, validation, submit }
}
