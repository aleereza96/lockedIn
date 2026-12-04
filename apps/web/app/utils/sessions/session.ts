export function entityId(value: unknown): number | null {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 && id <= 2147483647 ? id : null
}
export function clockText(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds)), hours = Math.floor(total / 3600)
  const minutes = Math.floor(total / 60) % 60, secs = total % 60
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}` : `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}
export function manualTarget(minutes: string): number | null {
  const value = Number(minutes)
  return minutes.trim() && Number.isInteger(value) && value >= 1 && value <= 1440 ? value * 60 : null
}
export function musicEmbed(value: string): string | null {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
    if (['soundcloud.com', 'www.soundcloud.com', 'm.soundcloud.com'].includes(url.hostname) && url.pathname.split('/').filter(Boolean).length >= 2) return `https://w.soundcloud.com/player/?url=${encodeURIComponent(url.href)}&auto_play=false&visual=false`
    const parts = url.pathname.split('/').filter(Boolean)
    const id = url.hostname === 'youtu.be' ? parts[0] : ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(url.hostname) ? (url.pathname === '/watch' ? url.searchParams.get('v') : ['shorts', 'embed'].includes(parts[0] ?? '') ? parts[1] : null) : null
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null
  } catch { return null }
}
