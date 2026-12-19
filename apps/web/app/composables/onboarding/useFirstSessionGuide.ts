import { useAuthStore } from '../../stores/auth.store'

type GuideProgress = number | 'dismissed' | null

export function useFirstSessionGuide() {
  const account = useAuthStore()
  const progressByAccount = useState<Record<string, GuideProgress>>('first-session-guide', () => ({}))
  const accountId = computed(() => account.user?.id)
  const storageKey = (id: string) => `lockedin:first-session-guide:${id}`

  onMounted(() => {
    watch(accountId, (id) => {
      if (!id || Object.hasOwn(progressByAccount.value, id)) return

      let progress: GuideProgress = null
      try {
        const stored = localStorage.getItem(storageKey(id))
        const topicId = Number(stored)
        if (stored === 'dismissed') progress = stored
        else if (Number.isSafeInteger(topicId) && topicId > 0) progress = topicId
      } catch { /* The guide can still run for this visit. */ }
      progressByAccount.value[id] = progress
    }, { immediate: true })
  })

  const progress = computed(() => {
    const id = accountId.value
    return id ? progressByAccount.value[id] : undefined
  })

  function remember(value: Exclude<GuideProgress, null>) {
    const id = accountId.value
    if (!id) return
    progressByAccount.value[id] = value
    try { localStorage.setItem(storageKey(id), String(value)) }
    catch { /* Keep the choice in memory when storage is unavailable. */ }
  }

  return {
    enabled: computed(() => progress.value !== undefined && progress.value !== 'dismissed'),
    topicId: computed(() => typeof progress.value === 'number' ? progress.value : null),
    followTopic: (id: number) => remember(id),
    dismiss: () => remember('dismissed'),
  }
}
