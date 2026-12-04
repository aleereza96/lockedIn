<script setup lang="ts">
withDefaults(defineProps<{ tone?: 'info' | 'error' }>(), { tone: 'info' })
</script>

<template>
  <div :role="tone === 'error' ? 'alert' : 'status'" class="rounded-md border p-3 text-sm" :class="tone === 'error' ? 'border-trash text-trash' : 'border-border bg-surface text-text'">
    <slot />
  </div>
</template>
