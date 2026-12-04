<script setup lang="ts">
import { useWorkspace } from '../../../composables/sessions/useWorkspace'
const workspace = useWorkspace()
const { notes, active, busy, recovered, notesError, notesSaving, dirty, storageFailed } = workspace
const id = useId()
</script>
<template>
  <section class="grid gap-3"><label :for="id" class="text-sm font-medium">{{ $t('session.notes.title') }}</label><textarea :id="id" v-model="notes" :maxlength="100000" :readonly="!active" :disabled="busy || recovered !== null" class="min-h-72 w-full resize-y rounded-xl border border-border bg-surface p-4 text-base leading-7 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60" :placeholder="$t('session.notes.placeholder')" @blur="workspace.saveNotes" /><p role="status" class="text-xs text-slate-400">{{ $t(notesSaving ? 'session.notes.saving' : dirty ? 'session.notes.unsaved' : 'session.notes.saved') }}</p><UiAlert v-if="notesError" tone="error">{{ notesError }} <button type="button" class="ml-2 rounded underline" :disabled="busy || notesSaving || !active" @click="workspace.saveNotes">{{ $t('common.retry') }}</button></UiAlert><UiAlert v-if="storageFailed">{{ $t('session.notes.storageFailed') }}</UiAlert></section>
</template>
