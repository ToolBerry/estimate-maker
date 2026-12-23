// Money is integer minor units (cents).

// Banker's rounding (half-even).
const roundHalfEven = (n: number): number => {
  const floor = Math.floor(n)
  const diff = n - floor
  if (diff < 0.5) return floor
  if (diff > 0.5) return floor + 1
  return floor % 2 === 0 ? floor : floor + 1
}

/** Dollars (a number or typed string) as cents, half-even rounded; null for empty or non-numeric input. */
export const toCents = (dollars: number | string | null | undefined): number | null => {
  if (dollars == null || dollars === '') return null
  const num = typeof dollars === 'string' ? Number(dollars) : dollars
  if (!Number.isFinite(num)) return null
  return roundHalfEven(num * 100)
}

const NON_CENTS_CURRENCY_CODES = [
  'BHD',
  'BIF',
  'CLP',
  'DJF',
  'GNF',
  'IQD',
  'ISK',
  'JOD',
  'JPY',
  'KMF',
  'KRW',
  'KWD',
  'LYD',
  'MGA',
  'OMR',
  'PYG',
  'RWF',
  'TND',
  'UGX',
  'VND',
  'VUV',
  'XAF',
  'XOF',
  'XPF',
]

const hasCents = (currency: string): boolean =>
  !NON_CENTS_CURRENCY_CODES.includes(currency.toUpperCase())

/** The smallest amount a currency shows, in cents: 1, or 100 where it has no cents (CLP). */
export const moneyStep = (currency: string): number => (hasCents(currency) ? 1 : 100)

const storedCentsDigits = (cents: number, currency: string): Intl.NumberFormatOptions =>
  cents % 100 === 0 || !hasCents(currency)
    ? {}
    : { minimumFractionDigits: 2, maximumFractionDigits: 2 }

/** Cents as a locale currency string; empty for null. */
export const formatCents = (
  cents: number | null | undefined,
  options: { locale?: string; currency?: string; currencyDisplay?: 'narrowSymbol' | 'symbol' } = {},
): string => {
  if (cents == null) return ''
  const { locale = 'en-US', currency = 'USD' } = options
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    // `narrowSymbol` shows a bare "$"; `symbol` keeps currencies that share a sign apart.
    currencyDisplay: options.currencyDisplay ?? 'narrowSymbol',
    ...storedCentsDigits(cents, currency),
  }).format(cents / 100)
}
