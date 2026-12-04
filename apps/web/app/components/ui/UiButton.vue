<script setup lang="ts">
withDefaults(defineProps<{
  type?: 'button' | 'submit' | 'reset'
  variant?: 'primary' | 'secondary' | 'danger'
  pending?: boolean
  disabled?: boolean
}>(), { type: 'button', variant: 'primary', pending: false, disabled: false })

const variants = {
  primary: 'bg-accent-dark text-white hover:bg-[#5346b8]',
  secondary: 'border border-border bg-surface text-text hover:bg-surface-raise',
  danger: 'bg-trash text-bg hover:brightness-110',
} as const
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || pending"
    :aria-busy="pending"
    class="inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50"
    :class="variants[variant]"
  >
    <slot />
  </button>
</template>
