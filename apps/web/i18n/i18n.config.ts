export default defineI18nConfig(() => ({
  legacy: false,
  fallbackLocale: 'en',
  numberFormats: { en: { decimal: { style: 'decimal' } } },
  datetimeFormats: { en: { short: { dateStyle: 'medium' } } },
}))
