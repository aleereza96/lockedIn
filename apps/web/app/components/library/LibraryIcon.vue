<script setup lang="ts">
const paths = {
  note: 'M6 3h8l5 5v13H5V3h1m8 0v6h5M9 13h6M9 17h4',
  reflection: 'M4 20C2 10 9 5 21 3c-1 12-5 18-15 16M3 22 15 10',
  braindump: 'M6 16a5 5 0 0 1-1-9 7 7 0 0 1 13 1 4 4 0 0 1 0 8H6ZM6 20h1m-4 2h.2',
  bookmark: 'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  copy: 'M9 9h11v12H9zM15 6V3H4v12h2',
  edit: 'M4 15 16 3l5 5L9 20l-6 1zM14 5l5 5',
  link: 'M10 14l4-4M8 11l-3 3a4 4 0 0 0 6 6l3-3M16 13l3-3a4 4 0 0 0-6-6l-3 3',
  back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6 6 18', plus: 'M12 4v16M4 12h16',
  filters: 'M3 7h6m4 0h8M3 17h10m4 0h4M9 5h4v4H9zM13 15h4v4h-4z',
}
defineProps<{ name: keyof typeof paths; filled?: boolean }>()
</script>
<template>
  <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" :fill="filled ? 'currentColor' : 'none'" aria-hidden="true" class="shrink-0"><path :d="paths[name]" /></svg>
</template>
