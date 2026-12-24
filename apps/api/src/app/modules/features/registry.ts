export const modes = ['off', 'testers', 'everyone'] as const
export type Mode = (typeof modes)[number]
interface Definition {
	key: string
	description: string
	defaultMode: Mode
}

export function register<T extends Definition>(entries: readonly T[]) {
	const keys = new Set<string>()
	for (const entry of entries) {
		if (keys.has(entry.key))
			throw new Error('Duplicate feature key: ' + entry.key)
		if (
			!/^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)+$/.test(entry.key) ||
			!entry.description.trim() ||
			!modes.includes(entry.defaultMode)
		)
			throw new Error('Invalid feature definition: ' + entry.key)
		keys.add(entry.key)
		Object.freeze(entry)
	}
	return Object.freeze(entries)
}

export const registry = register([
	{
		key: 'progress.reflection-count',
		description: 'Show the signed-in user’s reflection count on Progress.',
		defaultMode: 'off'
	}
] as const)
export type FeatureKey = (typeof registry)[number]['key']

export function enabled(key: string, mode: unknown, tester: boolean) {
	const feature = registry.find((item) => item.key === key)
	if (!feature) return false
	const effective = mode === undefined ? feature.defaultMode : mode
	return effective === 'everyone' || (effective === 'testers' && tester)
}
