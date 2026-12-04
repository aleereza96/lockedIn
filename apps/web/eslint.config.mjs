import js from '@eslint/js'
import ts from 'typescript-eslint'
import vue from 'eslint-plugin-vue'
import vueParser from 'vue-eslint-parser'

export default ts.config(
  { ignores: ['.nuxt/**', '.output/**', 'node_modules/**', 'coverage/**'] },
  ...vue.configs['flat/essential'],
  {
    files: ['app/**/*.{ts,vue}', 'server/**/*.ts', 'tests/**/*.ts'],
    languageOptions: { parser: ts.parser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
    plugins: { '@typescript-eslint': ts.plugin },
    rules: {
      ...js.configs.recommended.rules,
      'no-undef': 'off', // Nuxt globals are checked by vue-tsc.
      'no-unused-vars': 'off',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { disallowTypeAnnotations: false }],
    },
  },
  {
    files: ['app/**/*.vue'],
    languageOptions: { parser: vueParser, parserOptions: { parser: ts.parser } },
  },
  { files: ['app/pages/**/*.vue', 'app/layouts/**/*.vue'], rules: { 'vue/multi-word-component-names': 'off' } },
  {
    files: ['app/components/**/*.vue', 'app/pages/**/*.vue', 'app/layouts/**/*.vue', 'app/stores/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ group: ['~/repositories/*', '**/repositories', '**/repositories/**', '~/utils/api/client', '**/utils/api/client', 'ofetch', 'axios'], message: 'Use a feature/API composable; transport belongs in repositories.' }] }],
      'no-restricted-globals': ['error', ...['$fetch', 'fetch', 'useFetch', 'useRequestFetch'].map(name => ({ name, message: 'Use a feature/API composable.' }))],
    },
  },
)
