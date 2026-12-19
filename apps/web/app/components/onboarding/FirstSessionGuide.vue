<script setup lang="ts">
defineProps<{ step: 'topic' | 'start' | 'focus' | 'reflect' | 'progress' }>()
defineEmits<{ dismiss: [] }>()
const headingId = useId()
</script>

<template>
  <section :aria-labelledby="headingId" class="rounded-xl border border-accent/30 bg-accent-soft p-4 sm:p-5">
    <div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div class="min-w-0 flex-1 basis-60">
        <h2 :id="headingId" class="text-base font-semibold text-white">{{ $t(`firstSessionGuide.${step}.title`) }}</h2>
        <p class="mt-1 text-sm leading-6 text-slate-300">{{ $t(`firstSessionGuide.${step}.body`) }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <slot />
        <UiButton variant="secondary" @click="$emit('dismiss')">
          {{ $t(step === 'progress' ? 'firstSessionGuide.done' : 'firstSessionGuide.skip') }}
        </UiButton>
      </div>
    </div>
  </section>
</template>
