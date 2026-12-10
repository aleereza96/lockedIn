<script setup lang="ts">
definePageMeta({ layout: 'blank', guestOnly: true })
const { t } = useI18n()
useHead({ title: () => `${t('auth.loginTitle')} · intenti` })
</script>
<template><AuthForm mode="login" /></template>
