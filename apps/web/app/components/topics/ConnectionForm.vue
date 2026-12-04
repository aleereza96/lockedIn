<script setup lang="ts">
import type { Topic, Edge } from '../../types/domain/models'
import type { EdgeInput } from '../../types/api/contracts'
import { connectionExists } from '../../utils/topics/management'
const props = defineProps<{ topic: Topic; topics: Topic[]; connections: Edge[]; pending: boolean; error: string | null }>()
const emit = defineEmits<{ submit: [value: EdgeInput]; cancel: [] }>()
const direction = ref<'outgoing' | 'incoming'>('outgoing'), otherId = ref('')
const candidates = computed(() => props.topics.filter(topic => topic.id !== props.topic.id).sort((a, b) => a.label.localeCompare(b.label)))
const endpoints = computed(() => direction.value === 'outgoing' ? { fromTopicId: props.topic.id, toTopicId: Number(otherId.value) } : { fromTopicId: Number(otherId.value), toTopicId: props.topic.id })
const duplicate = computed(() => connectionExists(props.connections, endpoints.value.fromTopicId, endpoints.value.toTopicId))
</script>
<template>
  <form class="grid gap-5" :aria-busy="pending" @submit.prevent="!pending && otherId && !duplicate && emit('submit', endpoints)">
    <p class="text-sm leading-6 text-slate-400">{{ $t('topics.connectionHint') }}</p>
    <UiField v-slot="field" :label="$t('topics.direction')"><select :id="field.id" v-model="direction" :disabled="pending" class="min-h-12 w-full rounded-md border border-border bg-bg px-3 text-base"><option value="outgoing">{{ $t('topics.outgoingDirection', { topic: topic.label }) }}</option><option value="incoming">{{ $t('topics.incomingDirection', { topic: topic.label }) }}</option></select></UiField>
    <UiField v-slot="field" :label="$t('topics.otherTopic')"><select :id="field.id" v-model="otherId" :disabled="pending" required class="min-h-12 w-full rounded-md border border-border bg-bg px-3 text-base"><option value="" disabled>{{ $t('topics.chooseTopic') }}</option><option v-for="candidate in candidates" :key="candidate.id" :value="String(candidate.id)">{{ candidate.label }}</option></select></UiField>
    <UiAlert v-if="duplicate">{{ $t('topics.errors.duplicate') }}</UiAlert><UiAlert v-if="error" tone="error">{{ error }}</UiAlert>
    <div class="flex gap-3"><UiButton type="submit" :pending="pending" :disabled="!otherId || duplicate || !candidates.length" class="flex-1">{{ $t('topics.connect') }}</UiButton><UiButton variant="secondary" :disabled="pending" @click="emit('cancel')">{{ $t('common.cancel') }}</UiButton></div>
  </form>
</template>
