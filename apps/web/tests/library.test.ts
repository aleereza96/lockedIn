import { describe, expect, it, vi } from 'vitest'
import { downloadNote, displayTitle, exportText, fileStem, readerText, renderBody, webLink } from '../app/utils/library/content'
import type { Detail } from '../app/types/library/models'

const note: Detail = {
  kind: 'note', id: 'a', revision: '1', created: '', bookmarked: false,
  sessionId: null, topicId: null, topic: null, duration: null,
  title: null, body: '\n# Étude / α\nLine one\nLine two',
  sources: [{ title: 'Reference', url: 'https://example.org/' }],
}

describe('Library reader', () => {
  it('uses a fallback heading once and keeps the body intact for export', () => {
    expect(displayTitle(note)).toBe('Étude / α')
    expect(readerText(note)).toBe('Line one\nLine two')
    expect(fileStem(note)).toBe('Étude  α')
    expect(exportText(note)).toBe(note.body + '\n\n## Sources\n\n- Reference <https://example.org/>')
    const titled = { ...note, title: 'Draft' }
    expect(readerText(titled)).toBe(note.body)
    expect(exportText(titled)).toBe('# Draft\n\n' + exportText(note))
  })

  it('renders formatting without executable HTML, unsafe links or remote images', () => {
    const html = renderBody('**bold** <script>alert(1)</script> [bad](javascript:alert) ![pixel](https://example.org/a)')
    expect(html).toContain('<strong>bold</strong>')
    expect(html).not.toMatch(/<script|<img|href="javascript/i)
    expect(renderBody('[safe](https://example.org/)')).toContain('noopener noreferrer')
    expect(webLink('https://me:pass@example.org')).toBe(false)
    expect(webLink('file:///tmp/test')).toBe(false)
  })
})

it('exports locally through the native bridge without calling hosted services', async () => {
  const invoke = vi.fn().mockResolvedValue('intenti - Étude  α.md')
  const fetch = vi.fn().mockRejectedValue(new Error('Offline'))
  vi.stubGlobal('window', { __TAURI__: { core: { invoke } } })
  vi.stubGlobal('fetch', fetch)
  try {
    expect(await downloadNote(note, true)).toBe('intenti - Étude  α.md')
    expect(invoke).toHaveBeenCalledWith('export_note', { stem: fileStem(note), content: exportText(note) })
    expect(fetch).not.toHaveBeenCalled()
  } finally { vi.unstubAllGlobals() }
})
