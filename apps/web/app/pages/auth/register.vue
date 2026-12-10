<script setup lang="ts">
definePageMeta({ layout: 'blank', guestOnly: true })
const { t } = useI18n()
useHead({ title: () => `${t('auth.registerTitle')} · intenti` })
</script>
<template><AuthForm mode="register" /></template>
