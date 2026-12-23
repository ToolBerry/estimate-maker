import { formatCents, toCents } from '../lib/money'

export const TOOL_CURRENCIES = [
  'USD',
  'CAD',
  'MXN',
  'COP',
  'CLP',
  'PEN',
  'ARS',
  'BRL',
  'EUR',
  'GBP',
] as const
export type ToolCurrency = (typeof TOOL_CURRENCIES)[number]

const LOCALE_DEFAULT_CURRENCY: Record<string, ToolCurrency> = {
  en: 'USD',
  es: 'USD',
  pt: 'BRL',
  fr: 'EUR',
  it: 'EUR',
  de: 'EUR',
}

export const isToolCurrency = (value: unknown): value is ToolCurrency =>
  typeof value === 'string' && TOOL_CURRENCIES.some((currency) => currency === value)

export const defaultCurrencyForLocale = (locale: string): ToolCurrency =>
  LOCALE_DEFAULT_CURRENCY[locale] ?? 'USD'

/**
 * Money typed into a form, as integer cents. Like the ToolBerry app, every currency is
 * held in hundredths, so a zero-decimal currency such as CLP is still stored
 * x100 and only displayed without decimals. Empty or invalid input is 0. A minus sign counts as
 * typed, so it never raises the total: a price of -50 takes 50 off.
 */
export const moneyInputToCents = (value: string | number | null | undefined): number =>
  // `||` and not `??`: "-0" is 0 too.
  toCents(value ?? null) || 0

/** Cents back to the plain decimal number a money input shows. */
export const centsToMoneyInput = (cents: number): number => cents / 100

/**
 * Money as the tools show it. `symbol` rather than `narrowSymbol`:
 * here the visitor PICKS the currency, and narrowSymbol renders CAD, MXN, COP,
 * CLP and ARS all as a bare "$", so choosing one looked like it did nothing.
 */
export const formatToolMoney = (cents: number, currency: string, locale: string): string =>
  formatCents(cents, { currency, locale, currencyDisplay: 'symbol' })
