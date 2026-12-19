<template>
  <div class="min-h-full bg-bg">
    <a href="#main-content" class="sr-only fixed left-4 top-4 z-50 rounded-md bg-accent-dark px-4 py-3 text-white focus:not-sr-only">{{ $t('navigation.skip') }}</a>
    <main id="main-content" tabindex="-1"><slot /></main>
  </div>
</template>
