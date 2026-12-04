<script setup lang="ts">
defineProps<{ title: string; pending?: boolean }>()
const emit = defineEmits<{ cancel: [] }>()
const dialog = ref<HTMLDialogElement | null>(null), titleId = useId()
let previousFocus: HTMLElement | null = null
let previousOverflow = ''
onMounted(() => { previousOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null; dialog.value?.showModal() })
onBeforeUnmount(() => { document.body.style.overflow = previousOverflow; dialog.value?.close(); if (previousFocus?.isConnected) previousFocus.focus() })
</script>
<template>
  <dialog ref="dialog" :aria-labelledby="titleId" aria-modal="true" class="m-auto max-h-[85dvh] w-[calc(100vw_-_2rem)] max-w-lg overflow-y-auto rounded-xl border border-border bg-surface p-5 text-text shadow-2xl backdrop:bg-black/75 sm:p-7" @cancel.prevent="!pending && emit('cancel')">
    <header class="mb-5 flex items-start justify-between gap-4"><h2 :id="titleId" class="min-w-0 break-words text-xl font-semibold text-white">{{ title }}</h2><button type="button" class="-mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded text-slate-400 hover:text-white disabled:opacity-40" :aria-label="$t('common.close')" :disabled="pending" @click="emit('cancel')">×</button></header>
    <slot />
  </dialog>
</template>
