import { useAuth } from './useAuth'
import { useApiError } from '../api/useApiError'
import { normalizeApiError } from '../../utils/api/errors'
import { afterAuthentication, safeReturnTo } from '../../utils/auth/navigation'
import { registrationErrors } from '../../utils/auth/validation'
import type { AuthField, AuthValidationKey } from '../../utils/auth/validation'

export function useAuthForm(mode: 'login' | 'register') {
  const auth = useAuth(), errors = useApiError(), route = useRoute(), router = useRouter()
  const { t } = useI18n()
  const fields = reactive({ username: '', email: '', password: '', confirmPassword: '', invitation: '' })
  const touched = reactive<Partial<Record<AuthField, boolean>>>({})
  const submitted = ref(false), error = ref<string | null>(null)
  const returnTo = computed(() => safeReturnTo(route.query.returnTo))
  const validation = computed<Partial<Record<AuthField, AuthValidationKey>>>(() => mode === 'register' ? registrationErrors(fields) : {
    ...(!fields.username.trim() ? { username: 'required' as const } : {}),
    ...(!fields.password ? { password: 'required' as const } : {}),
  })
  function fieldError(field: AuthField) {
    const key = validation.value[field]
    return (submitted.value || touched[field]) && key ? t(`auth.validation.${key}`) : undefined
  }
  async function submit() {
    if (auth.pending.value) return false
    submitted.value = true; error.value = null
    if (Object.keys(validation.value).length) return false
    try {
      const accepted = mode === 'register'
        ? await auth.register({ username: fields.username.trim().toLowerCase(), email: fields.email.trim().toLowerCase(), password: fields.password, confirmPassword: fields.confirmPassword, ...(fields.invitation.trim() ? { invitation: fields.invitation.trim().toLowerCase() } : {}) })
        : await auth.login({ username: fields.username.trim(), password: fields.password })
      if (!accepted) return false
      fields.invitation = ''; fields.password = ''; fields.confirmPassword = ''
      await router.replace(afterAuthentication(Boolean(auth.user.value?.plan), returnTo.value))
      return true
    } catch (failure) {
      const normalized = normalizeApiError(failure)
      error.value = normalized.kind === 'unauthenticated' ? t('auth.invalidCredentials')
        : normalized.kind === 'forbidden' && mode === 'register' ? 'Check your invitation code and email address. Codes expire after seven days.'
        : normalized.kind === 'conflict' && mode === 'register' ? t('auth.registrationConflict')
        : errors.message(failure)
      return false
    }
  }
  return { fields, touched, fieldError, submit, error, pending: auth.pending, expired: auth.expired, returnTo }
}
