<script setup lang="ts">
definePageMeta({ layout: 'blank', guestOnly: true })
const { t } = useI18n()
useHead({ title: () => `${t('auth.registerTitle')} · lockedIn` })
</script>
<template><AuthForm mode="register" /></template>
