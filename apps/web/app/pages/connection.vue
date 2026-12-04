<script setup lang="ts">
import { useAuth } from '../composables/auth/useAuth'
import { localDestination } from '../utils/auth/navigation'
const auth = useAuth(), route = useRoute(), router = useRouter()
const pending = ref(false), failed = ref(false)
// This retry may return to a public auth page; validate origin but preserve that path.
function destination() {
  const path = localDestination(route.query.returnTo)
  return path && !/^\/connection(\/|\?|#|$)/.test(path) ? path : '/'
}
async function retry() {
  if (pending.value) return
  pending.value = true; failed.value = false
  try { await auth.restore(true); await router.replace(destination()) }
  catch { failed.value = true }
  finally { pending.value = false }
}
definePageMeta({ layout: 'blank' })
</script>
<template>
  <section class="w-full max-w-md rounded-xl border border-border bg-surface p-8 text-center">
    <p class="font-mono text-xs tracking-widest text-slate-400">lockedIn</p>
    <h1 class="mt-6 text-2xl font-semibold text-white">{{ $t('connection.title') }}</h1>
    <p class="mt-3 text-sm leading-6 text-slate-400">{{ $t('connection.body') }}</p>
    <UiAlert v-if="failed" tone="error" class="mt-5 text-left">{{ $t('connection.failed') }}</UiAlert>
    <UiButton class="mt-6 w-full" :pending="pending" @click="retry">{{ $t(pending ? 'common.loading' : 'common.retry') }}</UiButton>
  </section>
</template>
