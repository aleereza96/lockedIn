<script setup lang="ts">
const props = defineProps<{ label: string; error?: string; hint?: string; required?: boolean }>()
const id = useId()
const describedBy = computed(() => props.error || props.hint ? `${id}-description` : undefined)
</script>

<template>
  <div class="grid min-w-0 gap-2">
    <label :for="id" class="[overflow-wrap:anywhere] text-sm font-medium text-text">{{ label }}<span v-if="required" aria-hidden="true"> *</span></label>
    <slot :id="id" :described-by="describedBy" :invalid="Boolean(error)" :required="required" />
    <p v-if="error || hint" :id="describedBy" class="text-sm" :class="error ? 'text-trash' : 'text-muted'" :role="error ? 'alert' : undefined">{{ error || hint }}</p>
  </div>
</template>
