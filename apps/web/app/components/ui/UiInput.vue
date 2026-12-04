<script setup lang="ts">
const modelValue = defineModel<string>({ default: '' })
</script>
<template>
  <input v-model="modelValue" class="min-h-12 w-full rounded-md border border-border bg-bg px-3 py-2.5 text-base text-text placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-trash" />
</template>
