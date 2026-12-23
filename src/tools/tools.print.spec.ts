import { describe, expect, it } from 'vitest'

import { TOOL_DOCUMENT_CSS, TOOL_PRINTABLE_CSS, ensureDocumentCss } from './tools.print'

describe('TOOL_DOCUMENT_CSS', () => {
  it('styles the preview and the print sheet from one stylesheet', () => {
    expect(TOOL_DOCUMENT_CSS).toContain('.tool-print-root .rc-table')
    expect(TOOL_DOCUMENT_CSS).toContain('.tool-print-sheet .rc-table')
  })

  it('has no nested blocks: it is injected raw, with no preprocessor', () => {
    const opens = (TOOL_DOCUMENT_CSS.match(/\{/g) ?? []).length
    const closes = (TOOL_DOCUMENT_CSS.match(/\}/g) ?? []).length
    expect(opens).toBe(closes)
    // Every rule outside the print block must sit at the top level.
    const beforeMedia = TOOL_DOCUMENT_CSS.slice(0, TOOL_DOCUMENT_CSS.indexOf('@media'))
    expect(beforeMedia).not.toMatch(/\{[^}]*\{/)
  })

  it('drops the card chrome and the empty logo box on paper', () => {
    const print = TOOL_DOCUMENT_CSS.slice(TOOL_DOCUMENT_CSS.indexOf('@media print'))
    expect(print).toContain('.tool-print-sheet .rc-doc')
    expect(print).toContain('padding: 0')
    expect(print).toContain('.tool-print-sheet .rc-logo-slot')
    // Rows and sections must not be split across pages.
    expect(print).toContain('break-inside: avoid')
  })

  it('lets a long table start on page 1, with its heading', () => {
    const print = TOOL_DOCUMENT_CSS.slice(TOOL_DOCUMENT_CSS.indexOf('@media print'))
    expect(print).toMatch(/\.rc-section:has\(\.rc-table\) \{\s*break-inside: auto;/)
    expect(print).toMatch(/\.rc-section h2 \{\s*break-after: avoid;/)
  })
})

describe('TOOL_PRINTABLE_CSS', () => {
  it('carries the document rules, for a page opened on its own', () => {
    expect(TOOL_PRINTABLE_CSS).toContain('.tool-print-sheet .rc-doc')
    expect(TOOL_PRINTABLE_CSS).toContain('max-width: 760px')
  })
})

describe('ensureDocumentCss', () => {
  it('does nothing where there is no document, so prerender stays quiet', () => {
    // These specs run without a DOM; injection itself is covered in the browser.
    expect(() => ensureDocumentCss()).not.toThrow()
  })
})
