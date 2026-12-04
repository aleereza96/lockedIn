// https://nuxt.com/docs/api/configuration/nuxt-config

import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
	compatibilityDate: '2025-07-15',
	devtools: { enabled: true },
	runtimeConfig: {
		apiBase: 'http://localhost:3001',
		public: { apiBase: '/api' }
	},
	modules: ['@pinia/nuxt', '@nuxtjs/i18n'],
	typescript: { strict: true },
	i18n: {
		defaultLocale: 'en',
		strategy: 'no_prefix',
		detectBrowserLanguage: false,
		locales: [{ code: 'en', language: 'en-US', file: 'en.json' }],
		vueI18n: './i18n.config.ts',
	},
	css: ['~/assets/css/main.css'],

	vite: {
		plugins: [tailwindcss()]
	},
	app: {
		head: {
			title: 'lockedIn',
			link: [
				{
					rel: 'stylesheet',
					href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;700&display=swap'
				},
				{
					rel: 'stylesheet',
					href: 'https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css'
				}
			]
		}
	}
})
