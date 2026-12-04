/** Only local application destinations may survive an authentication redirect. */
export function localDestination(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null
  try {
    const decoded = decodeURIComponent(value)
    if (Array.from(decoded).some(char => char === '\\' || char.charCodeAt(0) <= 32 || char.charCodeAt(0) === 127) || decoded.startsWith('//')) return null
    const url = new URL(value, 'https://lockedin.invalid')
    return url.origin === 'https://lockedin.invalid' ? url.pathname + url.search + url.hash : null
  } catch { return null }
}
export function safeReturnTo(value: unknown): string | null {
  const destination = localDestination(value)
  return destination && !/^\/(auth|onboarding|connection)(\/|\?|#|$)/.test(decodeURIComponent(destination)) ? destination : null
}
export function afterAuthentication(hasPlan: boolean, returnTo: unknown): string {
  const destination = safeReturnTo(returnTo)
  if (hasPlan) return destination && destination !== '/' ? destination : '/map'
  return destination && destination !== '/' ? `/onboarding?returnTo=${encodeURIComponent(destination)}` : '/onboarding'
}
