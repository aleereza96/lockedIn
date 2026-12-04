/** Per-Nuxt-app coordination, kept out of serialized Pinia state. */
export function createAuthRuntime() { return { restoring: null as Promise<void> | null } }
