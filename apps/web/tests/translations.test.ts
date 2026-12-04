import { describe, expect, it } from 'vitest'
import { baseCompile } from '@intlify/message-compiler'
import messages from '../i18n/locales/en.json'
function entries(value: object, prefix = ''): [string, string][] {
  return Object.entries(value).flatMap(([key, message]) => typeof message === 'string' ? [[`${prefix}${key}`, message] as [string, string]] : entries(message, `${prefix}${key}.`))
}
describe('template translation syntax', () => {
  it.each(entries(messages))('compiles %s', (_key, message) => {
    const errors: unknown[] = []
    baseCompile(message, { onError: error => { errors.push(error) } })
    expect(errors).toEqual([])
  })
})
