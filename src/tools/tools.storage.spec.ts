import { afterEach, assert, beforeEach, describe, it, vi } from 'vitest'

import { parseTypedNumber } from '../lib/numbers'
import { moneyInputToCents } from './tools.currency'
import { readDraft, writeDraft } from './tools.storage'
import type { ToolDocumentDraft } from './tools.types'

const party = { name: 'A', phone: '', email: '', address: '' }
const draft: ToolDocumentDraft = {
  version: 1,
  example: false,
  type: 'estimate',
  number: 'EST-1',
  issueDate: '2026-12-01',
  dueDate: '2026-12-31',
  currency: 'MXN',
  from: party,
  client: party,
  lines: [
    {
      id: 'a',
      description: 'Labor',
      quantity: 1.5,
      unitPrice: 8500,
      lineKind: 'labor',
      taxable: false,
    },
  ],
  taxRate: null,
  notes: '',
}

describe('draft storage', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value),
        removeItem: (key: string) => store.delete(key),
      },
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('reads back the draft it wrote', () => {
    writeDraft(draft)
    assert.deepEqual(readDraft(), draft)
  })

  it('keeps a draft with a price above the largest safe whole number', () => {
    for (const typed of ['90071992547410', '99999999999999', '9'.repeat(400)]) {
      let price = 0
      for (let end = 1; end <= typed.length; end++)
        price = parseTypedNumber(typed.slice(0, end), { locale: 'en' }) ?? price
      assert.isAbove(price, 90_000_000_000_000)
      const unitPrice = moneyInputToCents(price)
      const big = { ...draft, lines: draft.lines.map((line) => ({ ...line, unitPrice })) }
      writeDraft(big)
      assert.deepEqual(readDraft(), big)
    }
  })

  it('rejects a stored draft in a currency the picker does not offer', () => {
    window.localStorage.setItem(
      'estimate-maker:draft:v1',
      JSON.stringify({ ...draft, currency: 'XYZ' }),
    )
    assert.equal(readDraft(), null)
  })

  it('rejects a stored draft with a fractional cent price or an unknown line kind', () => {
    const [line] = draft.lines
    for (const bad of [{ unitPrice: 85.5 }, { lineKind: 'bogus' }, { quantity: '1' }]) {
      const lines = [{ ...line, ...bad }]
      window.localStorage.setItem('estimate-maker:draft:v1', JSON.stringify({ ...draft, lines }))
      assert.equal(readDraft(), null)
    }
  })
})
