<script setup lang="ts">
const props = defineProps<{ text: string; term: string }>()
const parts = computed(() => {
  const term = props.term.trim().toLowerCase()
  const index = term ? props.text.toLowerCase().indexOf(term) : -1
  return index < 0 ? [props.text] : [props.text.slice(0, index), props.text.slice(index, index + term.length), props.text.slice(index + term.length)]
})
</script>
<template><span>{{ parts[0] }}<mark v-if="parts[1]" class="rounded-sm bg-accent/35 text-white">{{ parts[1] }}</mark>{{ parts[2] }}</span></template>
