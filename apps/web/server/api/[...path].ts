export default defineEventHandler((event) => {
	const config = useRuntimeConfig(event)
	return proxyRequest(
		event,
		`${config.apiBase.replace(/\/$/, '')}${event.path}`
	)
})
