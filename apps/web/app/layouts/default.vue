<script setup lang="ts">
import { useTopicsStore } from '../stores/topics.store'
const topics = useTopicsStore()
const route = useRoute()
const collapsed = ref(false)
const search = ref('')
const account = ref<HTMLDetailsElement>()
const links = [
  { name: 'map', path: 'M7 7l10 4M7 17l10-4M7 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M7 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M22 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0' },
  { name: 'library', path: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14' },
  { name: 'history', path: 'M3 4v5h5M3 9a9 9 0 1 1 1 8M12 7v5l3 2' },
  { name: 'progress', path: 'M4 19V9m8 10V4m8 15v-7' },
]
const filtered = computed(() => {
  const query = search.value.trim().toLowerCase()
  return topics.items.filter(topic => topic.label.toLowerCase().includes(query))
})
function closeMenu() { if (account.value) account.value.open = false }
function outsideMenu(event: Event) {
  if (account.value?.open && !event.composedPath().includes(account.value)) closeMenu()
}
onMounted(() => {
  document.addEventListener('pointerdown', outsideMenu)
  document.addEventListener('focusin', outsideMenu)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', outsideMenu)
  document.removeEventListener('focusin', outsideMenu)
})
watch(() => route.fullPath, closeMenu)
</script>
<template>
  <div class="flex h-full flex-col bg-bg lg:flex-row">
    <a href="#main-content" class="sr-only fixed left-4 top-4 z-50 rounded-md bg-accent-dark px-4 py-3 text-white focus:not-sr-only">{{ $t('navigation.skip') }}</a>
    <aside class="relative z-30 flex shrink-0 items-center justify-between border-b border-border bg-surface px-4 py-2 lg:flex-col lg:items-stretch lg:justify-start lg:border-r lg:border-b-0 lg:px-3 lg:py-4"
      :class="collapsed ? 'lg:w-20' : 'lg:w-60'">
      <div class="flex items-center justify-between">
        <NuxtLink to="/map" class="inline-flex min-h-11 items-center rounded lg:pl-2" :class="{ 'lg:hidden': collapsed }"><BrandLogo /></NuxtLink>
        <button class="hidden size-11 items-center justify-center self-center rounded-md text-muted hover:bg-surface-raise lg:flex" :class="{ 'lg:mx-auto': collapsed }"
          :aria-expanded="!collapsed" :title="$t(collapsed ? 'navigation.expand' : 'navigation.collapse')" @click="collapsed = !collapsed">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/></svg>
        </button>
      </div>
      <nav :aria-label="$t('navigation.main')" class="fixed inset-x-0 bottom-0 grid grid-cols-4 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:static lg:mt-6 lg:shrink-0 lg:grid-cols-1 lg:gap-1 lg:border-0 lg:pb-0">
        <NuxtLink v-for="link in links" :key="link.name" :to="'/' + link.name" :title="$t('navigation.' + link.name)"
          class="flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium lg:h-11 lg:flex-row lg:gap-3 lg:rounded-md lg:text-sm"
          :class="[route.path === '/' + link.name ? 'bg-accent-soft text-accent' : 'text-slate-300 hover:bg-surface-raise', collapsed ? '' : 'lg:justify-start lg:px-3']">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="link.path"/></svg>
          <span :class="{ 'lg:sr-only': collapsed }">{{ $t('navigation.' + link.name) }}</span>
        </NuxtLink>
      </nav>
      <nav v-if="topics.items.length && !collapsed" :aria-label="$t('navigation.topics')" class="mt-6 hidden min-h-0 flex-col border-t border-border pt-5 lg:flex">
        <h2 class="mb-3 px-3 text-xs font-medium uppercase tracking-widest text-muted">{{ $t('navigation.topics') }}</h2>
        <div class="relative mx-1 mb-2">
          <input v-model="search" class="w-full py-2 pr-9 pl-2 text-sm" :placeholder="$t('navigation.search')" :aria-label="$t('navigation.search')" @keydown.esc="search = ''">
          <button v-if="search" class="absolute inset-y-0 right-0 w-9" :aria-label="$t('navigation.clear')" @click="search = ''">×</button>
        </div>
        <div class="overflow-y-auto p-1">
          <p v-if="!filtered.length" class="p-2 text-sm text-muted">{{ $t('navigation.none') }}</p>
          <NuxtLink v-for="topic in filtered" :key="topic.id" :to="{ path: '/map', query: { topic: topic.id } }" class="flex min-h-11 items-center gap-3 rounded-md px-2 text-sm hover:bg-surface-raise" :class="route.path === '/map' && topics.selectedId === topic.id ? 'bg-surface-raise text-white' : 'text-slate-400'">
            <span class="size-2 shrink-0 rounded-full bg-accent" :style="topic.color ? { backgroundColor: topic.color } : undefined" aria-hidden="true" /><span class="truncate">{{ topic.label }}</span>
          </NuxtLink>
        </div>
      </nav>
      <div class="lg:mt-auto lg:border-t lg:border-border lg:pt-2">
        <NuxtLink to="/settings" class="hidden min-h-11 items-center gap-3 rounded-md px-3 text-sm hover:bg-surface-raise lg:flex" :class="{ 'justify-center': collapsed }" active-class="bg-accent-soft text-accent" :title="$t('navigation.settings')">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/></svg>
          <span :class="{ 'lg:sr-only': collapsed }">{{ $t('navigation.settings') }}</span>
        </NuxtLink>
        <details ref="account" class="relative" @keydown.esc="closeMenu">
          <summary class="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-md px-3 text-sm hover:bg-surface-raise" :class="{ 'lg:justify-center': collapsed }" :title="$t('navigation.account')">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/></svg>
            <span :class="{ 'lg:sr-only': collapsed }">{{ $t('navigation.account') }}</span>
          </summary>
          <div class="absolute right-0 top-full w-64 rounded-xl border border-border bg-surface-raise p-4 shadow-xl lg:top-auto lg:bottom-full lg:left-0">
            <NuxtLink to="/settings" class="flex min-h-11 items-center text-sm text-accent lg:hidden">{{ $t('navigation.settings') }}</NuxtLink>
            <AuthAccountMenu />
          </div>
        </details>
      </div>
    </aside>
    <main id="main-content" tabindex="-1" class="mb-16 min-h-0 min-w-0 flex-1 overflow-y-auto lg:mb-0" :class="{ 'flex flex-col': ['/map', '/library'].includes(route.path) }">
      <SessionsRecoveryBanner class="shrink-0" />
      <slot />
    </main>
  </div>
</template>
