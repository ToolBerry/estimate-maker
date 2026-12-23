import { describe, expect, it } from 'vitest'

import { $t, inLocale } from '../lib/i18n'
import { computeInvoiceTax, invoiceTotal, linesSubtotal } from '../lib/lineTotal'
import { SAMPLES } from './samples'
import { TOOL_CURRENCIES } from './tools.currency'
import {
  addDays,
  buildDocumentHtml,
  computeToolTotals,
  draftFromSample,
  emptyParty,
  withDocumentType,
} from './tools.document'
import type { ToolDocumentDraft, ToolLine, ToolSampleDocument } from './tools.types'

const line = (change: Partial<ToolLine>): ToolLine => ({
  id: 'x',
  description: 'Work',
  quantity: 1,
  unitPrice: 1000,
  lineKind: 'labor',
  taxable: false,
  ...change,
})

const FORMAT = { locale: 'en' }

/** A fixed document, so the money checks do not depend on the sample copy. Subtotal $406.75. */
const SAMPLE: ToolSampleDocument = {
  businessName: $t`Test business`,
  clientName: $t`Test customer`,
  clientAddress: '1 Test St',
  lines: [
    { description: $t`Work`, quantity: 3, unitPrice: 13000, lineKind: 'labor', taxable: false },
    { description: $t`Parts`, quantity: 1, unitPrice: 1675, lineKind: 'materials', taxable: true },
  ],
  taxRate: 8,
  notes: $t`Thank you.`,
}

const sampleDraft = (): ToolDocumentDraft =>
  draftFromSample(SAMPLE, { type: 'invoice', today: '2026-09-19', currency: 'USD' })

describe('computeToolTotals', () => {
  it('uses the line money math, including discounts and taxable lines', () => {
    const lines = [
      line({ quantity: 3.5, unitPrice: 7500 }),
      line({ unitPrice: 4299, lineKind: 'materials', taxable: true }),
      line({ unitPrice: 1000, lineKind: 'discount', taxable: true }),
    ]
    const totals = computeToolTotals({ lines, taxRate: 8.25, currency: 'USD' })
    const subtotal = linesSubtotal(lines)
    const tax = computeInvoiceTax(lines, 8.25)
    expect(totals).toEqual({ subtotal, tax, total: invoiceTotal(subtotal, tax) })
    expect(totals.subtotal).toBe(26250 + 4299 - 1000)
  })

  it('has no tax without a rate', () => {
    const lines = [line({ taxable: true })]
    expect(computeToolTotals({ lines, taxRate: null, currency: 'USD' }).tax).toBeNull()
  })
})

describe('draft helpers', () => {
  it('builds a dated draft from a sample', () => {
    const draft = sampleDraft()
    expect(draft.issueDate).toBe('2026-09-19')
    expect(draft.dueDate).toBe('2026-10-03')
    expect(draft.lines.length).toBe(SAMPLE.lines.length)
  })

  it('switching to an estimate resets the number and validity date', () => {
    const estimate = withDocumentType(sampleDraft(), 'estimate')
    expect(estimate.number).toBe('EST-0001')
    expect(estimate.dueDate).toBe('2026-10-19')
    expect(estimate.lines).toEqual(
      sampleDraft().lines.map((l) => ({ ...l, id: expect.any(String) })),
    )
  })

  it('keeps a number the visitor typed, and replaces a default one from any language', () => {
    const typed = { ...sampleDraft(), number: '2026-118' }
    expect(withDocumentType(typed, 'estimate').number).toBe('2026-118')
    const spanish = { ...sampleDraft(), number: 'FAC-0001' }
    expect(withDocumentType(spanish, 'estimate').number).toBe('EST-0001')
  })

  it('adds days across month ends', () => {
    expect(addDays('2026-01-25', 14)).toBe('2026-02-08')
  })
})

describe('buildDocumentHtml', () => {
  it('labels the customer', () => {
    const html = buildDocumentHtml(sampleDraft(), FORMAT)
    expect(html).toContain('<dt>Customer</dt>')
  })

  it('escapes everything the user typed', () => {
    const draft = {
      ...sampleDraft(),
      from: { name: '<script>alert(1)</script>', phone: '', email: '', address: '' },
      lines: [line({ description: '<img src=x onerror=alert(1)>' })],
    }
    const html = buildDocumentHtml(draft, FORMAT)
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;script&gt;')
  })

  it('shows subtotal, tax and total', () => {
    const html = buildDocumentHtml(
      { ...sampleDraft(), lines: [line({ unitPrice: 12345, taxable: true })], taxRate: 10 },
      FORMAT,
    )
    expect(html).toContain('$123.45')
    expect(html).toContain('$12.35')
    expect(html).toContain('$135.80')
  })

  it('prints the line kind as a translated label', () => {
    const html = buildDocumentHtml(
      { ...sampleDraft(), lines: [line({ lineKind: 'materials' })] },
      FORMAT,
    )
    expect(html).toContain('Materials')
    expect(html).not.toContain('materials')
    const spanish = inLocale('es', () =>
      buildDocumentHtml({ ...sampleDraft(), lines: [line({ lineKind: 'materials' })] }, FORMAT),
    )
    expect(spanish).toContain('Materiales')
  })

  it('prints an uploaded logo and ignores a tampered one', () => {
    const png = 'data:image/png;base64,iVBORw0KGgo='
    const withLogo = buildDocumentHtml(sampleDraft(), { ...FORMAT, logo: png })
    expect(withLogo).toContain(`src="${png}"`)
    expect(withLogo).not.toContain('rc-logo-slot')

    const tampered = buildDocumentHtml(sampleDraft(), {
      ...FORMAT,
      logo: 'javascript:alert(1)',
    })
    expect(tampered).not.toContain('javascript:')
    expect(tampered).toContain('rc-logo-slot')
  })

  it('labels an estimate as an estimate', () => {
    const html = buildDocumentHtml(withDocumentType(sampleDraft(), 'estimate'), FORMAT)
    expect(html).toContain('Estimate')
    expect(html).toContain('Valid until')
    expect(html).not.toContain('Due date')
  })
})

describe('currency', () => {
  it('names the currency picked, not a bare dollar sign', () => {
    // narrowSymbol renders CAD, MXN, COP, CLP and ARS all as "$".
    const html = buildDocumentHtml({ ...sampleDraft(), currency: 'MXN' }, FORMAT)
    expect(html).toContain('MX$406.75')
  })

  it.each(TOOL_CURRENCIES)('prints %s lines, tax and total that add up', (currency) => {
    // Every printed amount as a number, in the order of the document.
    const printed = (html: string): number[] =>
      [...html.matchAll(/<(?:td|dd)[^>]*>([^<]*\d[^<]*)</g)]
        .map((match) => match[1] ?? '')
        .filter((text) => /[^\d.,-]/.test(text) && !text.includes('/'))
        .map((text) => Number(text.replace(/[^\d.-]/g, '')))
    for (let i = 0; i < 300; i++) {
      const lines = [0.5, 1.25, 0.333, 0.75].map((quantity, n) =>
        line({
          description: 'Work',
          quantity,
          unitPrice: 33_300 + i * 7 + n * 50,
          lineKind: n === 3 ? 'discount' : 'labor',
          taxable: true,
        }),
      )
      const draft = { ...sampleDraft(), client: emptyParty(), notes: '', currency, lines }
      const html = buildDocumentHtml({ ...draft, taxRate: 8.25 }, FORMAT)
      const amounts = printed(html)
      const [subtotal = 0, tax = 0, total = 0] = amounts.slice(-3)
      const totals = amounts.slice(-11, -3).filter((_, at) => at % 2 === 1)
      expect(totals).toHaveLength(4)
      expect(totals.reduce((sum, amount) => sum + amount, 0)).toBeCloseTo(subtotal, 6)
      expect(subtotal + tax).toBeCloseTo(total, 6)
    }
  })

  it('prints an empty discount as zero, never as minus zero', () => {
    const lines = [line({ lineKind: 'discount', unitPrice: 0 })]
    const html = buildDocumentHtml({ ...sampleDraft(), lines }, FORMAT)
    expect(html).toContain('$0.00')
    expect(html).not.toContain('-$0.00')
  })

  it('leaves USD as a bare dollar sign', () => {
    expect(buildDocumentHtml(sampleDraft(), FORMAT)).toContain('$406.75')
  })
})

describe('trade samples', () => {
  it('every trade sample has priced lines', () => {
    for (const sample of Object.values(SAMPLES)) {
      expect(sample.lines.length).toBeGreaterThan(0)
      for (const sampleLine of sample.lines) {
        expect(Number.isInteger(sampleLine.unitPrice)).toBe(true)
        expect(sampleLine.quantity).toBeGreaterThan(0)
      }
    }
  })
})
