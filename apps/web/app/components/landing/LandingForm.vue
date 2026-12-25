<script setup lang="ts">
import { normalizeApiError } from '../../utils/api/errors'
const props = defineProps<{ feedback?: boolean }>()
const { $api } = useNuxtApp()
const value = ref('')
const busy = ref(false)
const sent = ref(false)
const error = ref('')
async function submit() {
  if (busy.value || sent.value) return
  const text = value.value.trim()
  if (!text) {
    error.value = 'Please enter a message.'
    return
  }
  busy.value = true
  error.value = ''
  try {
    const receipt = await $api.request<{ received: boolean }>(
      props.feedback ? '/beta/feedback' : '/beta/requests',
      {
        method: 'POST',
        body: props.feedback ? { message: text } : { email: text },
      },
    )
    if (receipt?.received !== true) throw new Error('Missing receipt')
    sent.value = true
    value.value = ''
  } catch (e) {
    const { kind } = normalizeApiError(e)
    error.value =
      kind === 'throttled'
        ? 'Too many attempts. Please try again in 15 minutes.'
        : kind === 'validation'
          ? props.feedback
            ? 'Check your message and try again.'
            : 'Check your email address and try again.'
          : 'We couldn’t confirm delivery. Your entry is still here. Please try again.'
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <div>
    <div role="status">
      <p v-if="sent">
        {{
          feedback
            ? 'Thank you. Your feedback reached the team.'
            : 'Request received. If selected, you’ll get an invitation code by email.'
        }}
      </p>
    </div>
    <form v-if="!sent" :aria-busy="busy" @submit.prevent="submit">
      <label v-if="feedback"
        >Message · Please leave out sensitive information.
        <textarea v-model="value" maxlength="2000" required rows="4" :disabled="busy" />
      </label>
      <input
        v-else
        v-model="value"
        type="email"
        required
        maxlength="254"
        autocomplete="email"
        placeholder="Email address"
        aria-label="Email address"
        :disabled="busy"
      />
      <button :disabled="busy" type="submit">
        {{ busy ? 'Sending…' : feedback ? 'Send feedback' : 'Request beta access ↗' }}
      </button>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
  </div>
</template>
<style scoped>
form {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}
label {
  width: 100%;
  color: #c0bdcc;
}
input,
textarea {
  padding: 16px;
  background: #0c0d15;
  border: 1px solid #777587;
  border-radius: 9px;
  color: white;
  max-width: 100%;
  width: 290px;
}
textarea {
  display: block;
  width: 100%;
  margin-top: 12px;
}
button {
  cursor: pointer;
  background: #c6b0ff;
  color: #191126;
  border-radius: 9px;
  font-weight: 600;
  padding: 16px 23px;
}
button:hover {
  background: #d5c6ff;
}
button:disabled {
  cursor: wait;
  opacity: 0.8;
}
p {
  color: #dcceff;
  margin: 16px auto;
  line-height: 1.5;
}
[role='alert'] {
  color: #ffbcb6;
}
@media (max-width: 620px) {
  input,
  button {
    width: 100%;
  }
}
</style>
