<script setup lang="ts">
import type { Topic } from '../../types/domain/models'
import type { TopicInput } from '../../types/api/contracts'
import { parentCandidates, pickerColor } from '../../utils/topics/management'
const props = defineProps<{ topic?: Topic; topics: Topic[]; pending: boolean; error: string | null; first?: boolean }>()
const emit = defineEmits<{ submit: [input: TopicInput]; cancel: [] }>()
const label = ref(props.topic?.label ?? ''), color = ref<string | null>(props.topic?.color ?? null), parentId = ref(props.topic?.parentId ?? '')
const submitted = ref(false), input = ref<HTMLInputElement | null>(null)
const { t } = useI18n()
const candidates = computed(() => parentCandidates(props.topics, props.topic?.id))
const validation = computed(() => submitted.value && (!label.value.trim() || Array.from(label.value.trim()).length > 200) ? t('topics.required') : undefined)
const palette = ['#7C6FE8', '#4CAF82', '#E8A84C', '#E85555', '#4FA9DC']
function submit() {
  if (props.pending) return
  submitted.value = true
  if (validation.value) { input.value?.focus(); return }
  const parent = parentId.value === '' ? null : Number(parentId.value)
  emit('submit', { label: label.value.trim(), color: color.value, parentId: parent })
}
</script>
<template>
  <form class="grid gap-5" :aria-busy="pending" novalidate @submit.prevent="submit">
    <UiField v-slot="field" :label="$t('topics.label')" :error="validation" :hint="$t('topics.hint')" required>
      <input :id="field.id" ref="input" v-model="label" name="topic" :maxlength="200" :disabled="pending" :aria-invalid="field.invalid" :aria-describedby="field.describedBy" required :autofocus="Boolean(topic)" class="min-h-12 w-full rounded-md bg-bg px-3 py-2.5 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" />
    </UiField>
    <fieldset :disabled="pending" class="grid gap-3">
      <legend class="mb-2 text-sm font-medium">{{ $t('topics.color') }}</legend>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" class="min-h-11 rounded-md border px-3 text-xs" :class="color === null ? 'border-accent text-white' : 'border-border text-slate-400'" :aria-pressed="color === null" @click="color = null">{{ $t('topics.defaultColor') }}</button>
        <button v-for="(value, index) in palette" :key="value" type="button" class="flex size-11 items-center justify-center rounded-md border" :class="color?.toUpperCase() === value ? 'border-accent' : 'border-border'" :aria-label="t('topics.palette', { color: t(`topics.colors.${index}`) })" :aria-pressed="color?.toUpperCase() === value" @click="color = value"><span class="size-5 rounded-full" :style="{ backgroundColor: value }" /></button>
      </div>
      <label class="flex items-center gap-3 text-sm text-slate-400"><input type="color" :value="pickerColor(color)" :disabled="pending" class="h-11 w-12 cursor-pointer p-1" @input="color = ($event.target as HTMLInputElement).value" /><span>{{ $t('topics.customColor') }}</span></label>
    </fieldset>
    <UiField v-if="topics.length" v-slot="field" :label="$t('topics.parent')" :hint="$t('topics.parentHint')">
      <select :id="field.id" v-model="parentId" name="parent" :disabled="pending" :aria-describedby="field.describedBy" class="min-h-12 w-full rounded-md border border-border bg-bg px-3 text-base text-text">
        <option value="">{{ $t('topics.noParent') }}</option><option v-for="candidate in candidates" :key="candidate.id" :value="candidate.id">{{ candidate.label }}</option>
      </select>
    </UiField>
    <UiAlert v-if="error" tone="error">{{ error }}</UiAlert>
    <div class="flex flex-wrap gap-3"><UiButton type="submit" :pending="pending" class="flex-1">{{ $t(pending ? 'topics.saving' : topic ? 'common.save' : 'topics.create') }}</UiButton><UiButton v-if="!first" variant="secondary" :disabled="pending" @click="emit('cancel')">{{ $t('common.cancel') }}</UiButton></div>
  </form>
</template>
