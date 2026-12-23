/**
 * What a line is worth, and the tax it carries. For a currency with cents this is the math of the
 * ToolBerry app, so a document made here and the same document in the app agree to the cent.
 *
 * `step` is the smallest amount the currency shows, in cents (`moneyStep`). It is 100 for a currency
 * without cents: Chilean pesos round to whole pesos here, so the printed lines add up. The app keeps
 * hundredths of a peso, so there the total can differ.
 *
 * Money is integer minor units (cents). `unitPrice` is an integer and `quantity` may be fractional,
 * so each line is ROUNDED on its own and only then summed: the per-line figure is what the customer
 * sees printed, and summing first would give a different answer for fractional quantities.
 *
 * Discounts are a line kind. A discount line always reduces the total, whether its price is typed
 * positive or negative.
 */
import { $t } from './i18n'

/** The line kinds. `discount` always subtracts; the others subtract only at a negative price. */
export const LINE_KINDS = ['materials', 'labor', 'shipping', 'discount', 'other'] as const
export type LineKind = (typeof LINE_KINDS)[number]

/** The kinds as translated select options, in display order. */
export const lineKindOptions = (): { id: LineKind; name: string }[] => [
  { id: 'materials', name: $t`Materials`() },
  { id: 'labor', name: $t`Labor`() },
  { id: 'shipping', name: $t`Shipping`() },
  { id: 'discount', name: $t`Discount`() },
  { id: 'other', name: $t`Other`() },
]

/** Display label for a line kind (`'materials'` -> `Materials`); undefined when unset. */
export const lineKindLabel = (kind: LineKind | null | undefined): string | undefined =>
  kind == null ? undefined : lineKindOptions().find((option) => option.id === kind)?.name

/** The line fields the money math reads. */
export type PricedLine = {
  quantity: number
  unitPrice: number
  lineKind?: LineKind | null
  taxable?: boolean | null
}

/** A discount line: `lineKind` decides when set, otherwise a negative price. */
export const isDiscountLine = (line: Pick<PricedLine, 'lineKind' | 'unitPrice'>): boolean =>
  line.lineKind ? line.lineKind === 'discount' : line.unitPrice < 0

/** Decimals a line total is snapped to before it is rounded to whole cents. */
export const MONEY_SNAP_DECIMALS = 6

/**
 * Round a money product to whole cents, half AWAY from zero: `166.5 -> 167`, `-166.5 -> -167`
 * (`Math.round` gives -166). It snaps to {@link MONEY_SNAP_DECIMALS} decimals first, because a
 * decimal half often lands just below .5 as a double: 0.29 x 750 is 217.49999999999997, and the
 * customer's 217.5 must still round to 218.
 */
export const roundHalfAway = (n: number, step = 1): number => {
  const snapped = Number((n / step).toFixed(MONEY_SNAP_DECIMALS))
  return Math.sign(snapped) * Math.round(Math.abs(snapped)) * step
}

/** What one line is worth, in cents. A discount is negative however its price was typed. */
export const signedLineTotal = (line: PricedLine, step = 1): number => {
  const magnitude = roundHalfAway(line.quantity * line.unitPrice, step)
  // `0 -` and not a minus sign: an empty discount is 0, never -0, which prints as "-$0.00".
  return isDiscountLine(line) ? 0 - Math.abs(magnitude) : magnitude
}

/** Signed subtotal of a set of lines, in cents (discounts reduce it). */
export const linesSubtotal = (lines: PricedLine[], step = 1): number =>
  lines.reduce((sum, line) => sum + signedLineTotal(line, step), 0)

/** The taxable base: the signed subtotal of the lines marked `taxable`. */
export const taxableBase = (lines: PricedLine[], step = 1): number =>
  lines.reduce((sum, line) => (line.taxable ? sum + signedLineTotal(line, step) : sum), 0)

/** `taxRate` is a PERCENT (`8.25` for 8.25%). */
export const TAX_RATE_SCALE = 100

/**
 * Tax in cents for a taxable base and a percent rate. A null rate means "no tax" and gives null.
 * A negative base gives negative tax; {@link computeInvoiceTax} clamps it.
 *
 * Tax rounds the raw double without the snap `roundHalfAway` applies, exactly like the ToolBerry
 * app, so both land on the same cent.
 */
export const computeTax = (
  base: number,
  taxRate: number | null | undefined,
  step = 1,
): number | null => {
  if (taxRate == null) return null
  const tax = (base * taxRate) / TAX_RATE_SCALE / step
  return Math.sign(tax) * Math.round(Math.abs(tax)) * step
}

/** Tax on the TAXABLE base, with the base clamped to 0: you never owe negative sales tax. */
export const computeInvoiceTax = (
  lines: PricedLine[],
  taxRate: number | null | undefined,
  step = 1,
): number | null => computeTax(Math.max(0, taxableBase(lines, step)), taxRate, step)

/** Grand total = signed subtotal + tax (0 when untaxed). */
export const invoiceTotal = (subtotal: number, tax: number | null | undefined): number =>
  subtotal + (tax ?? 0)
