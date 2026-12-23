/** The money contract: signed line totals with first-class discounts, and percent tax. */
import { assert, describe, it } from 'vitest'

import {
  TAX_RATE_SCALE,
  computeInvoiceTax,
  computeTax,
  invoiceTotal,
  isDiscountLine,
  lineKindLabel,
  lineKindOptions,
  linesSubtotal,
  roundHalfAway,
  signedLineTotal,
  taxableBase,
} from './lineTotal'

describe('line kinds', () => {
  it('labels every pickable kind', () => {
    for (const { id, name } of lineKindOptions()) assert.equal(lineKindLabel(id), name)
    assert.equal(lineKindLabel('discount'), 'Discount')
    assert.equal(lineKindLabel(null), undefined)
  })
})

describe('isDiscountLine', () => {
  it('lineKind decides when present, over the sign', () => {
    assert.equal(isDiscountLine({ lineKind: 'discount', unitPrice: 2_000 }), true)
    assert.equal(isDiscountLine({ lineKind: 'materials', unitPrice: -2_000 }), false)
  })

  it('falls back to a negative price for legacy lines with no lineKind', () => {
    assert.equal(isDiscountLine({ unitPrice: -2_000 }), true)
    assert.equal(isDiscountLine({ unitPrice: 2_000 }), false)
    assert.equal(isDiscountLine({ lineKind: null, unitPrice: -2_000 }), true)
  })
})

describe('signedLineTotal', () => {
  it('a charge is its price times quantity', () => {
    assert.equal(signedLineTotal({ quantity: 3, unitPrice: 10_000 }), 30_000)
  })

  it('a first-class discount (positive amount) is negative', () => {
    assert.equal(signedLineTotal({ quantity: 1, unitPrice: 20_000, lineKind: 'discount' }), -20_000)
  })

  it('an empty discount is 0, not -0', () => {
    assert.isTrue(
      Object.is(signedLineTotal({ quantity: 1, unitPrice: 0, lineKind: 'discount' }), 0),
    )
  })

  it('a legacy negative-price discount is negative too (idempotent across conventions)', () => {
    assert.equal(signedLineTotal({ quantity: 1, unitPrice: -20_000 }), -20_000)
    // and identical whether or not the legacy line is later labelled a discount
    assert.equal(
      signedLineTotal({ quantity: 1, unitPrice: -20_000, lineKind: 'discount' }),
      -20_000,
    )
  })

  it('rounds per line for a fractional quantity', () => {
    // 2.5 * 333 = 832.5 -> 833 (round half away), not truncated
    assert.equal(signedLineTotal({ quantity: 2.5, unitPrice: 333 }), 833)
  })

  it('rounds an exact-half product half-away, as the ToolBerry app does', () => {
    // 0.5 * 333 = 166.5 -> 167 (half-away), never 166 (half-even)
    assert.equal(signedLineTotal({ quantity: 0.5, unitPrice: 333 }), 167)
    // a legacy negative-price line: -166.5 -> magnitude 167, discount -> -167 (not -166)
    assert.equal(signedLineTotal({ quantity: 0.5, unitPrice: -333 }), -167)
  })
})

describe('a currency without cents', () => {
  it('rounds each line, the tax and the total to whole units', () => {
    // 0.5 x 333 pesos is 166.5: printed as 167 twice, so the subtotal is 334 and not 333.
    const lines = [
      { quantity: 0.5, unitPrice: 33_300, taxable: true },
      { quantity: 0.5, unitPrice: 33_300, taxable: true },
    ]
    assert.equal(signedLineTotal({ quantity: 0.5, unitPrice: 33_300 }, 100), 16_700)
    assert.equal(linesSubtotal(lines, 100), 33_400)
    assert.equal(computeInvoiceTax(lines, 19, 100), 6_300) // 63.46 pesos
  })
})

describe('roundHalfAway', () => {
  it('rounds halves away from zero (not Math.round on negatives)', () => {
    assert.equal(roundHalfAway(166.5), 167)
    assert.equal(roundHalfAway(-166.5), -167) // Math.round(-166.5) would be -166
    assert.equal(roundHalfAway(2.5), 3)
    assert.equal(roundHalfAway(-2.5), -3)
    assert.equal(roundHalfAway(166.4), 166)
    assert.equal(roundHalfAway(0), 0)
  })

  it('rounds a decimal half up even when the double lands just below it', () => {
    assert.equal(0.29 * 750, 217.49999999999997)
    assert.equal(signedLineTotal({ quantity: 0.29, unitPrice: 750 }), 218)
    assert.equal(signedLineTotal({ quantity: 0.29, unitPrice: -750 }), -218)
    assert.equal(signedLineTotal({ quantity: 0.29, unitPrice: 750, lineKind: 'discount' }), -218)
    assert.equal(computeTax(41_000, 6.35), 2603) // tax stays unsnapped, like the ToolBerry app
  })

  it('matches exact decimal math for every 2-decimal quantity to 10 and price to 10,000 cents', () => {
    const misses: string[] = []
    for (let hundredths = 1; hundredths <= 1_000; hundredths++) {
      for (let price = 1; price <= 10_000; price++) {
        const exact = Math.floor((hundredths * price + 50) / 100)
        const line = { quantity: hundredths / 100, unitPrice: price }
        if (signedLineTotal(line) !== exact) misses.push(`${line.quantity} x ${price}`)
        if (price <= 1_000 && signedLineTotal({ ...line, unitPrice: -price }) !== -exact) {
          misses.push(`${line.quantity} x -${price}`)
        }
      }
    }
    assert.deepEqual(misses.slice(0, 5), [])
  })
})

describe('linesSubtotal / taxableBase', () => {
  const lines = [
    { quantity: 1, unitPrice: 100_000, taxable: true }, // taxable charge
    { quantity: 1, unitPrice: 40_000, taxable: false }, // non-taxable charge
    { quantity: 1, unitPrice: 20_000, taxable: true, lineKind: 'discount' as const }, // taxable discount
  ]

  it('subtotal nets discounts off all lines', () => {
    assert.equal(linesSubtotal(lines), 100_000 + 40_000 - 20_000)
  })

  it('taxable base sums only taxable lines and nets the taxable discount', () => {
    assert.equal(taxableBase(lines), 100_000 - 20_000)
  })
})

describe('computeTax', () => {
  it('null rate means no tax', () => {
    assert.equal(computeTax(100_000, null), null)
    assert.equal(computeTax(100_000, undefined), null)
  })

  it('applies a percent rate (8.25% of $100.00 = $8.25)', () => {
    // base 10_000 minor units ($100.00), rate 8.25 (percent)
    assert.equal(computeTax(10_000, 8.25), 825)
    assert.equal(TAX_RATE_SCALE, 100)
  })

  it('rounds the tax to minor units', () => {
    // 8.375% of $100.00 = $8.375 -> 838 minor units
    assert.equal(computeTax(10_000, 8.375), 838)
  })

  it('yields negative tax on a net-negative taxable base (raw, un-clamped)', () => {
    assert.equal(computeTax(-10_000, 8.25), -825)
  })
})

describe('computeInvoiceTax', () => {
  it('taxes only the taxable base', () => {
    const lines = [
      { quantity: 1, unitPrice: 10_000, taxable: true },
      { quantity: 1, unitPrice: 5_000, taxable: false },
    ]
    assert.equal(computeInvoiceTax(lines, 8.25), 825) // 8.25% of the $100 taxable line only
  })

  it('nets a taxable discount out of the base before taxing', () => {
    const lines = [
      { quantity: 1, unitPrice: 10_000, taxable: true },
      { quantity: 1, unitPrice: 2_000, taxable: true, lineKind: 'discount' as const },
    ]
    assert.equal(computeInvoiceTax(lines, 10), 800) // 10% of ($100 - $20)
  })

  it('clamps a net-negative taxable base to 0 (no negative sales tax)', () => {
    const lines = [
      { quantity: 1, unitPrice: 10_000, taxable: true },
      { quantity: 1, unitPrice: 30_000, taxable: true, lineKind: 'discount' as const },
    ]
    assert.equal(computeInvoiceTax(lines, 8.25), 0)
  })

  it('is null when there is no rate', () => {
    assert.equal(computeInvoiceTax([{ quantity: 1, unitPrice: 10_000, taxable: true }], null), null)
  })
})

describe('invoiceTotal', () => {
  it('is subtotal plus tax, and just subtotal when untaxed', () => {
    assert.equal(invoiceTotal(120_000, 825), 120_825)
    assert.equal(invoiceTotal(120_000, null), 120_000)
  })
})
