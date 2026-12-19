<script setup lang="ts">
import type { Topic } from '../../types/domain/models'
import type { TopicInput } from '../../types/api/contracts'
withDefaults(defineProps<{ pending: boolean; error: string | null; first: boolean; hideHeading?: boolean; topics?: Topic[] }>(), { topics: () => [] })
defineEmits<{ submit: [input: TopicInput]; cancel: [] }>()
</script>
<template>
  <section class="grid w-full max-w-md gap-4 rounded-xl border border-border bg-surface p-5 text-left sm:p-6"><h2 v-if="!hideHeading" class="text-lg font-medium text-white">{{ $t(first ? 'topics.firstTitle' : 'topics.createTitle') }}</h2><TopicsTopicForm :topics="topics" :pending="pending" :error="error" :first="first" @submit="$emit('submit', $event)" @cancel="$emit('cancel')" /></section>
</template>
