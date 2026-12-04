<script setup lang="ts">
// Preserve old /auth links while keeping login and registration as separate views.
definePageMeta({ layout: 'blank', guestOnly: true })
const route = useRoute()
if (route.path === '/auth') await navigateTo({ path: '/auth/login', query: route.query }, { replace: true })
</script>
<template><NuxtPage /></template>
