<script setup lang="ts">
defineProps<{ pending: boolean; error: string | null; first: boolean }>()
defineEmits<{ submit: [label: string]; cancel: [] }>()
const label = ref(''), submitted = ref(false)
const { t } = useI18n()
const validation = computed(() => submitted.value && !label.value.trim() ? t('topics.required') : undefined)
</script>
<template>
  <form class="grid w-full max-w-md gap-4 rounded-xl border border-border bg-surface p-5 text-left sm:p-6" :aria-busy="pending" novalidate @submit.prevent="submitted = true; !validation && !pending && $emit('submit', label)">
    <h2 class="text-lg font-medium text-white">{{ $t(first ? 'topics.firstTitle' : 'topics.createTitle') }}</h2>
    <UiField v-slot="field" :label="$t('topics.label')" :error="validation" :hint="$t('topics.hint')" required>
      <UiInput :id="field.id" v-model="label" name="topic" :maxlength="200" :disabled="pending" :aria-invalid="field.invalid" :aria-describedby="field.describedBy" required />
    </UiField>
    <UiAlert v-if="error" tone="error">{{ error }}</UiAlert>
    <div class="flex gap-3">
      <UiButton type="submit" :pending="pending" class="flex-1">{{ $t(pending ? 'topics.creating' : 'topics.create') }}</UiButton>
      <UiButton v-if="!first" variant="secondary" :disabled="pending" @click="$emit('cancel')">{{ $t('common.cancel') }}</UiButton>
    </div>
  </form>
</template>
