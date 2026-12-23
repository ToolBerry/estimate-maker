import { describe, expect, it } from 'vitest'

import { LOCALES } from './i18n'
import { formatTypedNumber, isNumberInput, parseTypedNumber } from './numbers'

const components = import.meta.glob('../components/*.vue', {
  query: '?raw',
  import: 'default',
  eager: true,
})

/** What the field reads after each key. */
const keys = (text: string, locale: string): Array<number | null> =>
  [...text].map((_, i) => parseTypedNumber(text.slice(0, i + 1), { locale }))

/** The number a field holds after key by key typing: a refused key is not there, and text that is
 * not a number leaves the last number in place. */
const typeKeys = (text: string, locale: string, before = 0): number => {
  let field = ''
  let value = before
  for (const key of text) {
    if (!isNumberInput(key)) continue
    field += key
    value = parseTypedNumber(field, { locale }) ?? value
  }
  return value
}

describe('parseTypedNumber', () => {
  it.each(LOCALES)('reads a point and a comma as the decimal mark in %s', (locale) => {
    const cases: Array<[string, number]> = [
      ['10.05', 10.05],
      ['10,05', 10.05],
      ['1.05', 1.05],
      ['0.5', 0.5],
      ['.5', 0.5],
      ['12,50', 12.5],
      ['1,234.56', 1234.56],
      ['1.234,56', 1234.56],
      ['1,234,567', 1234567],
      ['1.234.567,8', 1234567.8],
      ['1 234,56', 1234.56],
      ['$1,234.56', 1234.56],
      ['1234.5678', 1234.5678],
      ['0,125', 0.125],
      ['-4,5', -4.5],
      ['1500', 1500],
    ]
    for (const [text, value] of cases)
      expect(parseTypedNumber(text, { locale }), `${locale} ${text}`).toBe(value)
  })

  it('reads past the letters of a currency', () => {
    const cases: Array<[string, number]> = [
      ['CA$12.50', 12.5],
      ['-CA$12.50', -12.5],
      ['US$ 1,234.56', 1234.56],
      ['R$ 1.234,56', 1234.56],
      ['R$\u00a01.234,56', 1234.56],
      ['USD 99', 99],
      ['99.95 USD', 99.95],
      ['12,50 CA$', 12.5],
    ]
    for (const [text, value] of cases)
      expect(parseTypedNumber(text, { locale: 'en' }), text).toBe(value)
    for (const text of ['10a', 'SKU 123', 'USD', '5 USD 9'])
      expect(parseTypedNumber(text, { locale: 'en' }), text).toBeNull()
  })

  it.each(LOCALES)(
    'reads signs, parentheses and a full stop, typed and pasted, in %s',
    (locale) => {
      const cases: Array<[string, number]> = [
        ['(50)', -50],
        ['(12,50)', -12.5],
        ['(1,234.56)', -1234.56],
        ['($12.50)', -12.5],
        ['$(12.50)', -12.5],
        ['(-50)', -50],
        ['+50', 50],
        ['¥50', 50],
        ['12.50.', 12.5],
        ['1,234.56.', 1234.56],
        ['(50).', -50],
        ["1'234.50", 1234.5],
        ["1'234'567", 1234567],
        ['50', 50],
        ['-50', -50],
      ]
      for (const [text, value] of cases) {
        expect(typeKeys(text, locale), `typed ${text}`).toBe(value)
        expect(isNumberInput(text), `pasted ${text}`).toBe(true)
        expect(parseTypedNumber(text, { locale }), `pasted ${text}`).toBe(value)
      }
      for (const text of ['(CA$12.50)', '(12.50 USD)', '+CA$12.50']) {
        expect(isNumberInput(text), text).toBe(true)
        expect(Math.abs(parseTypedNumber(text, { locale }) ?? 0), text).toBe(12.5)
      }
    },
  )

  it('reads a sign and parentheses with the same rule for 3 digits', () => {
    for (const locale of LOCALES)
      for (const text of ['1,234', '1.234']) {
        const value = parseTypedNumber(text, { locale }) ?? 0
        expect(parseTypedNumber(`-${text}`, { locale })).toBe(-value)
        expect(parseTypedNumber(`(${text})`, { locale })).toBe(-value)
        expect(parseTypedNumber(`+${text}`, { locale })).toBe(value)
      }
  })

  it('never turns a credit into a charge on the way to the last key', () => {
    // An empty field, then "(", "(5", "(50": no number yet, so the price stays 0.
    expect(keys('(50)', 'en')).toEqual([null, null, null, -50])
    expect(typeKeys('(50', 'en')).toBe(0)
  })

  it('reads one mark and 3 digits the way the page language writes thousands', () => {
    expect(parseTypedNumber('1,234', { locale: 'en' })).toBe(1234)
    expect(parseTypedNumber('1.234', { locale: 'en' })).toBe(1.234)
    expect(parseTypedNumber('1.234', { locale: 'de' })).toBe(1234)
    expect(parseTypedNumber('1,234', { locale: 'de' })).toBe(1.234)
    // French groups with a space, so both marks are decimal.
    for (const text of ['1.234', '1,234', '1.234 €'])
      expect(parseTypedNumber(text, { locale: 'fr' }), text).toBe(1.234)
    expect(parseTypedNumber('1,500', { locale: 'es' })).toBe(1500)
    expect(parseTypedNumber('1.500', { locale: 'es' })).toBe(1500)
  })

  it.each(LOCALES)('never reads a thousand in a field below 1000 in %s', (locale) => {
    for (const text of ['8.875', '8,875'])
      expect(parseTypedNumber(text, { locale, under1000: true })).toBe(8.875)
  })

  it('follows each key, so a total never jumps on the way to 10.05', () => {
    expect(keys('10.05', 'en')).toEqual([1, 10, 10, 10, 10.05])
    expect(keys('12,50', 'en')).toEqual([1, 12, 12, 12.5, 12.5])
    expect(keys('1,234.56', 'en')).toEqual([1, 1, 1.2, 1.23, 1234, 1234, 1234.5, 1234.56])
  })

  it('gives null for text that is not a number', () => {
    const wrong = [
      '',
      ' ',
      '.',
      ',',
      '-',
      'abc',
      '1.2.3',
      '12,34.56',
      '1,234.567,89',
      '9'.repeat(400),
    ]
    for (const text of [
      ...wrong,
      '(',
      '()',
      '(.)',
      '(50',
      '50)',
      '-(50)',
      '+-5',
      '+',
      '5-5',
      "12'6",
    ])
      expect(parseTypedNumber(text, { locale: 'en' }), text).toBeNull()
  })
})

describe('number fields', () => {
  it('are NumberInput, never a native number field', () => {
    const native = Object.entries(components).filter(([, text]) =>
      /<input[^>]*type="number"/.test(String(text)),
    )
    expect(Object.keys(components).length).toBeGreaterThan(3)
    expect(native.map(([file]) => file)).toEqual([])
  })
})

describe('formatTypedNumber', () => {
  it('shows the decimal mark of the page and no thousands marks', () => {
    expect(formatTypedNumber(1234.5, 'en')).toBe('1234.5')
    expect(formatTypedNumber(1234.5, 'de')).toBe('1234,5')
    expect(formatTypedNumber(null, 'en')).toBe('')
  })

  it.each(LOCALES)('shows text that reads back as the same number in %s', (locale) => {
    for (const value of [10.05, 0.5, 1234.56, 1500, 0.125, 0])
      expect(parseTypedNumber(formatTypedNumber(value, locale), { locale })).toBe(value)
  })
})
