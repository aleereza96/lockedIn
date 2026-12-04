<script setup lang="ts">
import { useSessionDump } from '../../../composables/sessions/useSessionDump'
const { workspace, input, items, loading, pending, error, notice, removing, load, submit, remove } = useSessionDump()
const id = useId()
</script>
<template>
  <section class="grid gap-5">
    <p class="text-sm leading-6 text-slate-400">{{ $t('session.dump.hint') }}</p>
    <form v-if="workspace.active.value || input" class="grid gap-3" @submit.prevent="submit('save')"><label :for="id" class="text-sm font-medium">{{ $t('session.dump.prompt') }}</label><textarea :id="id" v-model="input" :maxlength="10000" :readonly="!workspace.active.value" :disabled="workspace.busy.value" class="min-h-36 rounded-xl border border-border bg-surface p-4 text-base leading-7 focus-visible:outline-2 focus-visible:outline-accent" @keydown.ctrl.enter.prevent="submit('save')" @keydown.meta.enter.prevent="submit('save')" /><UiAlert v-if="!workspace.active.value && input">{{ $t('session.dump.endedDraft') }}</UiAlert><div v-if="workspace.active.value" class="flex flex-wrap gap-3"><UiButton type="submit" :pending="pending" :disabled="!input.trim() || workspace.busy.value">{{ $t('session.dump.save') }}</UiButton><UiButton variant="secondary" :disabled="pending || workspace.busy.value || !input.trim()" @click="submit('trash')">{{ $t('session.dump.trash') }}</UiButton></div></form>
    <UiAlert v-if="notice">{{ notice }}</UiAlert><UiAlert v-if="error" tone="error">{{ error }} <button type="button" class="ml-2 rounded underline" :disabled="pending" @click="load">{{ $t('session.dump.refresh') }}</button></UiAlert>
    <h2 class="text-lg font-medium text-white">{{ $t('session.dump.savedTitle') }}</h2><p v-if="loading" role="status" class="text-sm text-slate-400">{{ $t('common.loading') }}</p><p v-else-if="!items.length" class="text-sm text-slate-400">{{ $t('session.dump.empty') }}</p>
    <ul class="grid gap-3"><li v-for="item in items" :key="item.id" class="flex items-start gap-3 rounded-lg border border-border bg-surface p-4"><p class="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm leading-6">{{ item.body }}</p><button type="button" class="flex size-11 shrink-0 items-center justify-center rounded text-slate-400 hover:text-trash" :disabled="workspace.busy.value" :aria-label="$t('session.dump.remove')" @click="removing = item">×</button></li></ul>
    <UiDialog v-if="removing" :title="$t('session.dump.removeTitle')" :pending="pending" @cancel="!pending && (removing = null)"><p class="mb-5 text-sm leading-6 text-slate-400">{{ $t('session.dump.removeHint') }}</p><UiAlert v-if="error" tone="error" class="mb-4">{{ error }}</UiAlert><div class="flex gap-3"><UiButton variant="danger" :pending="pending" @click="remove">{{ $t('common.delete') }}</UiButton><UiButton variant="secondary" :disabled="pending" @click="removing = null">{{ $t('common.cancel') }}</UiButton></div></UiDialog>
  </section>
</template>
