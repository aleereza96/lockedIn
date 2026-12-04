<script setup lang="ts">
withDefaults(defineProps<{ label: string; error?: string; hint?: string; autocomplete: 'current-password' | 'new-password'; name: string; disabled?: boolean }>(), { disabled: false })
const model = defineModel<string>({ default: '' })
defineEmits<{ blur: [] }>()
const visible = ref(false)
</script>
<template>
  <UiField v-slot="field" :label="label" :error="error" :hint="hint" required>
    <div class="relative">
      <UiInput :id="field.id" v-model="model" :name="name" :type="visible ? 'text' : 'password'" :autocomplete="autocomplete" :aria-describedby="field.describedBy" :aria-invalid="field.invalid" :disabled="disabled" required class="pr-20" @blur="$emit('blur')" />
      <button type="button" class="absolute inset-y-0 right-0 min-w-16 rounded-r-md px-3 text-xs font-medium text-slate-300 hover:text-white" :aria-label="visible ? $t('auth.hidePassword') : $t('auth.showPassword')" :aria-pressed="visible" :disabled="disabled" @click="visible = !visible">
        {{ visible ? $t('auth.hide') : $t('auth.show') }}
      </button>
    </div>
  </UiField>
</template>
