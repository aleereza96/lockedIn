<script setup lang="ts">
const { desktop } = useRuntimeConfig().public
import { useAuth } from '../../composables/auth/useAuth'
import { useApiError } from '../../composables/api/useApiError'
const auth = useAuth(), failures = useApiError(), router = useRouter()
const error = ref<string | null>(null)
async function logout() {
  error.value = null
  try { if (await auth.logout()) await router.replace('/auth/login') }
  catch (failure) { error.value = failures.message(failure) }
}
</script>
<template>
  <div class="grid gap-2">
    <div class="flex items-center justify-between gap-4 text-sm">
      <span class="truncate text-slate-400">{{ auth.user.value?.username }}</span>
      <button type="button" class="min-h-11 shrink-0 rounded px-2 text-slate-300 hover:text-white disabled:opacity-50" :disabled="auth.pending.value" :aria-busy="auth.pending.value" @click="logout">{{ $t('auth.logout') }}</button>
    </div>
    <p v-if="auth.user.value?.emailVerifiedAt" class="text-xs text-emerald-400">{{ $t('accountRecovery.verifiedStatus') }}</p>
    <NuxtLink v-else-if="!desktop" to="/auth/request-verification" class="inline-flex min-h-11 items-center rounded text-xs text-accent hover:underline">{{ $t('accountRecovery.unverifiedStatus') }}</NuxtLink>
    <UiAlert v-if="error" tone="error">{{ error }}</UiAlert>
  </div>
</template>
