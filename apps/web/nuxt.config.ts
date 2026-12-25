// https://nuxt.com/docs/api/configuration/nuxt-config

import tailwindcss from '@tailwindcss/vite'

const desktop = (globalThis as typeof globalThis & { process: { env: Record<string, string> } }).process.env.LOCKEDIN_DESKTOP === '1'

export default defineNuxtConfig({
	ssr: !desktop,
	compatibilityDate: '2025-07-15',
	devtools: { enabled: false },
	runtimeConfig: {
		apiBase: 'http://localhost:3001',
		public: { apiBase: '/api', desktop, desktopRelease: '' }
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
			title: 'intenti',
			meta: [
				{ name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
				{ name: 'theme-color', content: '#0B0D11' }
			],
			link: [
				{ rel: 'icon', href: '/icons/intenti-favicon.ico', type: 'image/x-icon', sizes: '16x16 32x32 48x48' },
				{ rel: 'manifest', href: '/manifest.webmanifest' },
				{ rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' },
				...desktop ? [] : [{
					rel: 'stylesheet' as const,
					href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;700&display=swap'
				}]
			]
		}
	},
	routeRules: {
		'/sw.js': { headers: { 'cache-control': 'no-cache' } },
		'/offline.html': { headers: { 'cache-control': 'no-cache' } },
		'/manifest.webmanifest': { headers: { 'content-type': 'application/manifest+json' } }
	}
})
