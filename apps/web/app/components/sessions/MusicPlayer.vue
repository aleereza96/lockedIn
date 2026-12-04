<script setup lang="ts">
import { musicEmbed } from '../../utils/sessions/session'
const input = ref(''), source = ref<string | null>(null), invalid = ref(false)
function load() { source.value = musicEmbed(input.value.trim()); invalid.value = !source.value }
</script>
<template>
  <details class="rounded-xl border border-border bg-surface p-4"><summary class="min-h-11 cursor-pointer py-2 text-sm text-slate-300">{{ $t('session.music.title') }}</summary><div class="mt-4 grid gap-3"><p class="text-xs leading-5 text-slate-400">{{ $t('session.music.privacy') }}</p><iframe v-if="source" :src="source" :title="$t('session.music.player')" class="h-44 w-full rounded-lg border-0" allow="autoplay; encrypted-media" sandbox="allow-scripts allow-same-origin allow-presentation" /><form class="flex flex-wrap gap-2" @submit.prevent="load"><UiField v-slot="field" :label="$t('session.music.url')" class="min-w-0 flex-1"><UiInput :id="field.id" v-model="input" type="url" /></UiField><UiButton type="submit" variant="secondary" class="self-end">{{ $t('session.music.load') }}</UiButton><UiButton v-if="source" variant="secondary" class="self-end" @click="source = null">{{ $t('common.close') }}</UiButton></form><UiAlert v-if="invalid" tone="error">{{ $t('session.music.invalid') }}</UiAlert></div></details>
</template>
