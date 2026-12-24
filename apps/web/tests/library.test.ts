import { describe, expect, it } from 'vitest'
import { displayTitle, exportText, fileStem, readerText, renderBody, webLink } from '../app/utils/library/content'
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
