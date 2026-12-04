<script setup lang="ts">
import { entityId } from '../../../utils/sessions/session'
definePageMeta({ layout: 'blank' })
const id = entityId(useRoute().params.topicId)
await navigateTo({ path: '/map', query: id ? { topic: id } : {} }, { replace: true })
</script>
<template><p role="status">{{ $t('common.loading') }}</p></template>
