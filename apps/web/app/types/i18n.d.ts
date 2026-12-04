import type messages from '../../i18n/locales/en.json'
declare module 'vue-i18n' {
  export interface DefineLocaleMessage extends Readonly<typeof messages> {}
}
export {}
