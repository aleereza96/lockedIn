<script setup lang="ts">
import { useTopicsStore } from '../stores/topics.store'
const topics = useTopicsStore()
const route = useRoute()
</script>
<template>
  <div class="min-h-dvh bg-bg lg:flex">
    <a href="#main-content" class="sr-only fixed left-4 top-4 z-50 rounded-md bg-accent-dark px-4 py-3 text-white focus:not-sr-only">{{ $t('navigation.skip') }}</a>
    <aside class="border-b border-border bg-surface p-4 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:border-r lg:border-b-0 lg:p-5">
      <div class="flex items-center justify-between gap-4 lg:block">
        <NuxtLink to="/map" class="inline-flex min-h-11 items-center rounded font-mono text-sm tracking-widest text-white">lockedIn</NuxtLink>
        <div class="lg:mt-4"><AuthAccountMenu /></div>
      </div>
      <nav :aria-label="$t('navigation.main')" class="mt-4 flex flex-wrap gap-2 lg:block">
        <NuxtLink to="/map" :aria-current="route.path === '/map' ? 'page' : undefined" class="flex min-h-11 items-center rounded-md px-3 text-sm" :class="route.path === '/map' ? 'bg-accent-soft text-accent' : 'text-slate-300 hover:bg-surface-raise'">{{ $t('navigation.map') }}</NuxtLink>
        <NuxtLink to="/history" :aria-current="route.path === '/history' ? 'page' : undefined" class="flex min-h-11 items-center rounded-md px-3 text-sm" :class="route.path === '/history' ? 'bg-accent-soft text-accent' : 'text-slate-300 hover:bg-surface-raise'">{{ $t('navigation.history') }}</NuxtLink>
        <NuxtLink to="/settings" :aria-current="route.path === '/settings' ? 'page' : undefined" class="flex min-h-11 items-center rounded-md px-3 text-sm" :class="route.path === '/settings' ? 'bg-accent-soft text-accent' : 'text-slate-300 hover:bg-surface-raise'">{{ $t('navigation.settings') }}</NuxtLink>
        <NuxtLink to="/progress" :aria-current="route.path === '/progress' ? 'page' : undefined" class="flex min-h-11 items-center rounded-md px-3 text-sm" :class="route.path === '/progress' ? 'bg-accent-soft text-accent' : 'text-slate-300 hover:bg-surface-raise'">{{ $t('navigation.progress') }}</NuxtLink>
      </nav>
      <nav v-if="topics.items.length" :aria-label="$t('navigation.topics')" class="mt-8 hidden min-h-0 overflow-y-auto lg:block">
        <h2 class="mb-3 text-xs font-medium uppercase tracking-widest text-slate-400">{{ $t('navigation.topics') }}</h2>
        <NuxtLink v-for="topic in topics.items" :key="topic.id" :to="{ path: '/map', query: { topic: topic.id } }" class="my-1 flex min-h-11 items-center gap-3 rounded-md px-3 text-sm hover:bg-surface-raise" :class="topics.selectedId === topic.id ? 'bg-surface-raise text-white' : 'text-slate-400'">
          <span class="size-2 shrink-0 rounded-full bg-accent" :style="topic.color ? { backgroundColor: topic.color } : undefined" aria-hidden="true" /><span class="truncate">{{ topic.label }}</span>
        </NuxtLink>
      </nav>
      <p class="mt-auto hidden pt-8 text-xs leading-5 text-slate-500 lg:block">{{ $t('map.sidebarNote') }}</p>
    </aside>
    <main id="main-content" tabindex="-1" class="min-w-0 flex-1"><SessionsRecoveryBanner /><slot /></main>
  </div>
</template>
