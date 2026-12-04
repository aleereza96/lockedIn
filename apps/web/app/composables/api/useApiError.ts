import { normalizeApiError } from '../../utils/api/errors'

/** Translate shared failures; feature composables handle actionable conflicts. */
export function useApiError() {
  const { t } = useI18n()
  function message(error: unknown): string | null {
    const normalized = normalizeApiError(error)
    return normalized.kind === 'cancelled' ? null : t(`errors.${normalized.kind}`)
  }
  return { message }
}
