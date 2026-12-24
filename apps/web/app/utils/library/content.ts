import MarkdownIt from 'markdown-it'
import type { Detail } from '../../types/library/models'

const markdown = new MarkdownIt({ html: false, breaks: true })
markdown.disable('image')
export function webLink(value: string) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password
  } catch { return false }
}
markdown.validateLink = webLink
markdown.renderer.rules.link_open = (tokens, index, options, _env, self) => {
  tokens[index]!.attrSet('target', '_blank')
  tokens[index]!.attrSet('rel', 'noopener noreferrer')
  return self.renderToken(tokens, index, options)
}
export function renderBody(body: string) { return markdown.render(body) }
export function displayTitle(entry: Detail) {
  return entry.title || entry.body.trim().split('\n', 1)[0]!.replace(/^#{1,6}\s+/, '').trim()
}
export function readerText(entry: Detail) {
  return entry.title ? entry.body : entry.body.trimStart().split('\n').slice(1).join('\n')
}
export function exportText(entry: Detail) {
  const title = entry.title ? '# ' + entry.title + '\n\n' : ''
  const sources = entry.sources.map(s => '- ' + (s.title ? s.title + ' ' : '') + '<' + s.url + '>')
  return title + entry.body + (sources.length ? '\n\n## Sources\n\n' + sources.join('\n') : '')
}
export function fileStem(entry: Detail) {
  return Array.from(displayTitle(entry).normalize().replace(/[^\p{L}\p{N} _-]/gu, '').trim()).slice(0, 48).join('').trim() || 'Note'
}
export async function downloadNote(entry: Detail, desktop: boolean) {
  const stem = fileStem(entry), content = exportText(entry)
  if (desktop) {
    const bridge = window as Window & typeof globalThis & { __TAURI__: { core: { invoke: (cmd: string, input: object) => Promise<string> } } }
    return bridge.__TAURI__.core.invoke('export_note', { stem, content })
  }
  const url = URL.createObjectURL(new Blob([content], { type: 'text/markdown;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.download = 'intenti - ' + stem + '.md'
  anchor.href = url
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
