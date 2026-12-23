import { formatCents } from '../money'
import { isRecord } from '../utils'
import type { PrintSlotFormat } from './types'

type AddressLike = { line1: string; line2?: string; city: string; state?: string; zip?: string }

const isAddressLike = (v: unknown): v is AddressLike =>
  isRecord(v) && typeof v.line1 === 'string' && typeof v.city === 'string'

export type FormatOptions = {
  currency?: string
  locale?: string
  timeZone?: string
  /** `symbol` keeps CAD, MXN, COP and USD apart where the reader picks the currency. */
  currencyDisplay?: 'narrowSymbol' | 'symbol'
}

const formatBoolean = (value: unknown): string => (value ? 'Yes' : 'No')

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

// A calendar date (`YYYY-MM-DD`) is read and shown in UTC, so it never shifts a day.
const zoneFor = (options: FormatOptions, value: unknown): Intl.DateTimeFormatOptions => {
  if (typeof value === 'string' && DATE_ONLY.test(value)) return { timeZone: 'UTC' }
  return options.timeZone ? { timeZone: options.timeZone } : {}
}

const isValidDate = (date: Date): boolean => !Number.isNaN(date.getTime())

const readDate = (value: unknown): Date | null => {
  if (value instanceof Date) return isValidDate(value) ? value : null
  if (typeof value !== 'string') return null
  const date = new Date(value)
  return isValidDate(date) ? date : null
}

/** What a date slot prints when its value is not a date: the text as written, never "Invalid Date". */
const unreadable = (value: unknown): string => (value instanceof Date ? '' : String(value))

const localeDate = (
  date: Date,
  locale: string | undefined,
  zone: Intl.DateTimeFormatOptions,
  withTime: boolean,
): string => {
  const render = (opts: Intl.DateTimeFormatOptions): string =>
    withTime ? date.toLocaleString(locale, opts) : date.toLocaleDateString(locale, opts)
  try {
    return render(zone)
  } catch {
    // An unknown time zone throws: render without it rather than fail the document.
    return render({})
  }
}

const dateFormatter =
  (withTime: boolean, style: Intl.DateTimeFormatOptions = {}) =>
  (value: unknown, options: FormatOptions = {}): string => {
    if (!value) return ''
    const date = readDate(value)
    if (!date) return unreadable(value)
    return localeDate(date, options.locale, { ...zoneFor(options, value), ...style }, withTime)
  }

const formatAddress = (value: unknown): string => {
  if (!value) return ''
  if (typeof value === 'string') return value
  if (!isAddressLike(value)) return ''
  return [value.line1, value.line2, value.city, value.state, value.zip].filter(Boolean).join(', ')
}

const formatCurrency = (value: unknown, options: FormatOptions = {}): string => {
  if (value == null) return ''
  const num = Number(value)
  if (isNaN(num)) return String(value)
  return formatCents(num, {
    currency: options.currency,
    locale: options.locale,
    ...(options.currencyDisplay ? { currencyDisplay: options.currencyDisplay } : {}),
  })
}

const formatNumber = (value: unknown, options: FormatOptions = {}): string => {
  if (value == null) return ''
  const num = Number(value)
  if (isNaN(num)) return String(value)
  return num.toLocaleString(options.locale)
}

const formatters: Record<PrintSlotFormat, (value: unknown, options: FormatOptions) => string> = {
  text: (v) => (v == null ? '' : String(v)),
  boolean: formatBoolean,
  date: dateFormatter(false),
  dateLong: dateFormatter(false, { dateStyle: 'medium' }),
  datetime: dateFormatter(true),
  time: (v) => (v ? String(v) : ''),
  currency: formatCurrency,
  number: formatNumber,
  address: formatAddress,
  phone: (v) => (v ? String(v) : ''),
  email: (v) => (v ? String(v) : ''),
}

/** A raw value formatted for the document. Without a format hint it prints as text. */
export const formatValue = (
  value: unknown,
  format?: PrintSlotFormat,
  options: FormatOptions = {},
): string => {
  if (value == null) return ''
  const formatter = format ? formatters[format] : undefined
  if (formatter) return formatter(value, options)
  if (isAddressLike(value)) return formatAddress(value)
  if (typeof value === 'object') return ''
  return String(value)
}
