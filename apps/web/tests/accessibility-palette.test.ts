import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
const stylesheet = readFileSync(new URL('../app/assets/css/main.css', import.meta.url), 'utf8')
function color(token: string) {
  const value = stylesheet.match(new RegExp(`--color-${token}:\\s*(#[0-9a-fA-F]{6})`))?.[1]
  if (!value) throw new Error(`Missing design token: ${token}`)
  return value
}
function luminance(hex: string) {
  const rgb = [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return rgb[0]! * 0.2126 + rgb[1]! * 0.7152 + rgb[2]! * 0.0722
}
function contrast(first: string, second: string) { const a = luminance(first), b = luminance(second); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) }
describe('shared interface color accessibility', () => {
  it.each(['text', 'muted', 'dim', 'accent', 'trash'])('keeps %s text readable on application surfaces', token => {
    for (const background of ['bg', 'surface', 'surface-raise']) expect(contrast(color(token), color(background))).toBeGreaterThanOrEqual(4.5)
  })
  it('keeps small primary and destructive button labels readable', () => {
    expect(contrast('#ffffff', color('accent-dark'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(color('bg'), color('trash'))).toBeGreaterThanOrEqual(4.5)
  })
})
