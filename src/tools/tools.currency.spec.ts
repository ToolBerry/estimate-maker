import { describe, expect, it } from 'vitest'

import { formatToolMoney, moneyInputToCents } from './tools.currency'

describe('formatToolMoney', () => {
  it('distinguishes every dollar currency the picker offers', () => {
    const shown = ['USD', 'CAD', 'MXN', 'COP', 'CLP', 'ARS'].map((c) =>
      formatToolMoney(4900, c, 'en'),
    )
    expect(new Set(shown).size).toBe(shown.length)
    expect(shown).toEqual([
      '$49.00',
      'CA$49.00',
      'MX$49.00',
      // Newer ICU data (Node 22.23) gives COP 0 decimals; older gives 2.
      expect.stringMatching(/^COP\u00a049(\.00)?$/),
      'CLP\u00a049',
      'ARS\u00a049.00',
    ])
  })

  it('keeps the familiar symbols where they are unambiguous', () => {
    expect(formatToolMoney(4900, 'EUR', 'en')).toBe('\u20ac49.00')
    expect(formatToolMoney(4900, 'GBP', 'en')).toBe('\u00a349.00')
    expect(formatToolMoney(4900, 'BRL', 'en')).toBe('R$49.00')
  })

  it('follows the page locale', () => {
    expect(formatToolMoney(4900, 'EUR', 'fr')).toContain('49,00')
  })
})

describe('moneyInputToCents', () => {
  it('keeps a minus sign, and is a plain 0 for an empty or invalid field', () => {
    expect(moneyInputToCents(-50)).toBe(-5000)
    expect(moneyInputToCents(12.5)).toBe(1250)
    for (const empty of [null, undefined, '', 'x', -0]) expect(moneyInputToCents(empty)).toBe(0)
  })
})
