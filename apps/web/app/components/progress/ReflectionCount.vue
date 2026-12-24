<script setup lang="ts">
import { useAuthStore } from '../../stores/auth.store'

const account = useAuthStore()
const { $repositories } = useNuxtApp()
const { n, t } = useI18n()
const count = ref<number | null>(null)
const controller = new AbortController()
onScopeDispose(() => controller.abort())
watch(() => account.generation, () => {
  controller.abort()
  count.value = null
})
onMounted(async () => {
  const result = await $repositories.features.reflectionCount(controller.signal)
  if (!controller.signal.aborted) count.value = result
})
</script>
<template>
  <p v-if="count !== null" class="mt-1 text-sm text-slate-400">{{ t('progress.reflectionCount', { count: n(count) }, count) }}</p>
</template>
