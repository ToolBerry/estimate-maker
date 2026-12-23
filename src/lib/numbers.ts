/** Numbers as people type them: a point or a comma as the decimal mark, in every language. */

import { TOOL_CURRENCIES } from '../tools/tools.currency'

const CODE = `[A-Z]{1,3}(?=\\$)|${TOOL_CURRENCIES.join('|')}`
/** The letters of a currency before or after the number: `CA$12.50`, `R$ 1.234,56`, `USD 99`. */
const CURRENCY_LETTERS = new RegExp(`^(\\s*[-+(]?\\s*)(?:${CODE})|(?:${CODE})(?=\\$?\\s*\\)?\\s*$)`)

/** The text without the letters of a currency, for a pasted price. */
const stripCurrencyLetters = (text: string): string => text.replace(CURRENCY_LETTERS, '$1')

/** Whether a key or a paste may land in a number field: no letters, except those of a currency. */
export const isNumberInput = (text: string): boolean =>
  !/[^\d.,\s'$€£¥%()+-]/.test(stripCurrencyLetters(text))

/** The mark a locale writes between thousands: `,` in English, `.` in German, a space in French. */
const groupMark = (locale: string): string | undefined =>
  new Intl.NumberFormat(locale).formatToParts(1234567).find((part) => part.type === 'group')?.value

/** Marks with no meaning for the number. `'` is one only between thousands: `1'234`, not `12'6`. */
const NOISE = /[\s$€£¥%]|'(?=\d{3}(?!\d))/g
/** `-50`, `+50`, or `(50)`: the way accounting text writes minus 50. A full stop may follow. */
const SIGNED = /^(\(?)([-+]?)([\d.,]+)(\)?)[.,]?$/
/** A longer number is a typing mistake, and it would turn a total into `$∞`. */
const TOO_LARGE = 1e21
/** Whole digits, grouped in threes or not, and at most one fraction, which may still be empty. */
const NUMBER_SHAPE = /^(?:\d+|\d{1,3}(?:[.,]\d{3})+)(?:[.,]\d*)?$/

/** Text with no mark, or with 2 marks or more: `1500`, `1,234.56`, `1.234.567`. */
const parseGrouped = (text: string): number | null => {
  if (!NUMBER_SHAPE.test(text)) return null
  const marks = text.replace(/\d/g, '')
  const last = marks.slice(-1)
  const thousands = new Set(marks.slice(0, -1))
  if (thousands.size > 1) return null
  // The last mark is the decimal one, unless it is one more thousands mark.
  if (last === '' || thousands.has(last)) return Number(text.replace(/[.,]/g, ''))
  return Number(text.replace(/[.,](?=.*[.,])/g, '').replace(last, '.'))
}

type ReadOptions = { locale: string; under1000?: boolean }

/** Digits and marks, with no sign. */
const parseDigits = (text: string, { locale, under1000 = false }: ReadOptions): number | null => {
  const oneMark = /^(\d*)([.,])(\d*)$/.exec(text)
  if (!oneMark) return parseGrouped(text)
  const [, whole = '', mark = '', rest = ''] = oneMark
  const canGroup = !under1000 && /^[1-9]\d{0,2}$/.test(whole) && rest.length === 3
  const groups = canGroup && (locale.startsWith('es') || mark === groupMark(locale))
  const value = Number(text.replace(mark, groups ? '' : '.'))
  return Number.isFinite(value) ? value : null
}

/**
 * The number in a text field, or null when the text is not a number (yet). It reads unfinished
 * text too (`10.`, `.5`), so a total follows every key.
 *
 * One mark followed by exactly 3 digits is the only unclear case. It is a thousand when the page
 * language writes thousands that way: `1,234` is 1234 in English and 1.234 in German. On a Spanish
 * page it is always a thousand, because Mexico writes 1,234 and Colombia 1.234. `under1000` is for
 * a field that never holds 1000 or more, such as a tax rate: there `8,875` is always 8.875.
 */
export function parseTypedNumber(raw: string, options: ReadOptions): number | null {
  const text = stripCurrencyLetters(raw).replace(NOISE, '')
  const [, open = '', sign = '', digits = '', close = ''] = SIGNED.exec(text) ?? []
  // `(50` is not finished: read as 50, a credit would be a charge until the last key.
  if ((open === '(') !== (close === ')')) return null
  // The last mark of `12.50.` is a full stop.
  const value = parseDigits(digits, options) ?? parseDigits(digits.replace(/[.,]$/, ''), options)
  if (value === null || value >= TOO_LARGE) return null
  return open || sign === '-' ? -value : value
}

/** A number as a field shows it: the decimal mark of the page, and no thousands marks. */
export const formatTypedNumber = (value: number | null, locale: string): string =>
  value?.toLocaleString(locale, { useGrouping: false, maximumFractionDigits: 10 }) ?? ''
