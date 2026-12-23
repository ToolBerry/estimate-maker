/**
 * The HTML renderer. The escaping and colour tests are the load-bearing ones: the output goes
 * into v-html.
 */
import { assert, describe, it } from 'vitest'

import { documentThemeCss, renderLayoutHtml } from './render'
import { escapeHtml } from '../utils'
import { isPrintLayoutDefinition, type PrintLayoutDefinition } from './types'

const layout = (sections: PrintLayoutDefinition['sections']): PrintLayoutDefinition => ({
  version: 1,
  entity: 'test',
  sections,
})

/**
 * Layouts reach the renderer as persisted JSON, validated only at the top
 * level, which is exactly why field values cannot be trusted as their declared
 * union. Parsing here reproduces that rather than asserting a bad value into
 * the type.
 */
const layoutFromJson = (json: string): PrintLayoutDefinition => {
  const parsed: unknown = JSON.parse(json)
  if (!isPrintLayoutDefinition(parsed)) throw new Error('fixture is not a layout')
  return parsed
}

describe('print HTML renderer - escaping', () => {
  it('escapes values, labels and group keys', () => {
    const html = renderLayoutHtml({
      layout: layout([
        {
          type: 'fieldset',
          name: 'business',
          label: '<script>alert(1)</script>',
          slots: [{ field: 'business.name', label: 'Name' }],
        },
      ]),
      data: { business: { name: 'Kestrel & Sons <b>Ltd</b>' } },
    })

    assert.equal(html.includes('<script>'), false, 'a label must not open a tag')
    assert.equal(html.includes('<b>Ltd</b>'), false, 'a value must not open a tag')
    assert.equal(html.includes('Kestrel &amp; Sons'), true)
    assert.equal(html.includes('&lt;script&gt;'), true)
  })

  it('escapes the five characters that break out of text or an attribute', () => {
    assert.equal(escapeHtml(`&<>"'`), '&amp;&lt;&gt;&quot;&#39;')
  })

  it('escapes table cells and headers', () => {
    const html = renderLayoutHtml({
      layout: layout([
        {
          type: 'table',
          name: 'items',
          label: 'Items',
          dataPath: 'items',
          columns: [{ field: 'description', label: '<em>Description</em>' }],
        },
      ]),
      data: { items: [{ description: '"><script>x</script>' }] },
    })

    assert.equal(html.includes('<script>'), false)
    assert.equal(html.includes('<em>Description</em>'), false)
  })
})

describe('print HTML renderer - colours reaching CSS', () => {
  it('drops a colour that is not plain hex', () => {
    // colorField is data landing inside a style attribute.
    const html = renderLayoutHtml({
      layout: layout([
        {
          type: 'fieldset',
          name: 'f',
          label: 'F',
          slots: [{ field: 'v', label: 'V', colorField: 'bad' }],
        },
      ]),
      data: { v: 'x', bad: 'red;background:url(https://evil.test)' },
    })

    assert.equal(html.includes('evil.test'), false)
    assert.equal(html.includes('style='), false, 'no style attribute at all when not hex')
  })

  it('keeps a plain hex colour', () => {
    const html = renderLayoutHtml({
      layout: layout([
        {
          type: 'fieldset',
          name: 'f',
          label: 'F',
          slots: [{ field: 'v', label: 'V', colorField: 'ok' }],
        },
      ]),
      data: { v: 'x', ok: '#a1b2c3' },
    })

    assert.equal(html.includes('style="color:#a1b2c3"'), true)
  })

  it('falls back when a template colour is not hex, and clamps the font size', () => {
    const css = documentThemeCss({ primaryColor: 'javascript:alert(1)', fontSize: 400 })

    assert.equal(css.includes('javascript'), false)
    assert.equal(css.includes('--rc-primary:#1f2933'), true)
    // 22 is the largest size allowed; clamping lower would ignore a
    // size someone legitimately chose.
    assert.equal(css.includes('--rc-base:22px'), true)
  })

  it('rejects hex lengths CSS does not accept', () => {
    for (const bad of ['#12345', '#1234567']) {
      assert.equal(documentThemeCss({ primaryColor: bad }).includes(bad), false, bad)
    }
    for (const good of ['#abc', '#abcd', '#a1b2c3', '#a1b2c3d4']) {
      assert.equal(documentThemeCss({ primaryColor: good }).includes(good), true, good)
    }
  })
})

describe('print HTML renderer - layout features', () => {
  it('maps alignment through an allowlist rather than interpolating it', () => {
    // `align` comes from persisted layout JSON, which is not runtime-validated
    // beyond its top-level shape.
    const html = renderLayoutHtml({
      layout: layoutFromJson(
        JSON.stringify({
          version: 1,
          entity: 'test',
          sections: [
            {
              type: 'fieldset',
              name: 'f',
              label: 'F',
              slots: [
                { field: 'v', label: 'V', align: 'right' },
                { field: 'v', label: 'W', align: '"><script>x</script>' },
              ],
            },
          ],
        }),
      ),
      data: { v: 'x' },
    })

    assert.equal(html.includes('<script>'), false)
    assert.equal(html.includes('class="rc-field rc-right"'), true, 'one class attribute, not two')
    assert.equal(/class="[^"]*"\s+class=/.test(html), false, 'never two class attributes')
  })

  it('honours printSpan', () => {
    const html = renderLayoutHtml({
      layout: layout([
        {
          type: 'fieldset',
          name: 'f',
          label: 'F',
          printCols: 3,
          slots: [{ field: 'v', label: 'V', printSpan: 3 }],
        },
      ]),
      data: { v: 'x' },
    })

    assert.equal(html.includes('rc-span-3'), true)
  })

  it('colours table cells from colorField', () => {
    const html = renderLayoutHtml({
      layout: layout([
        {
          type: 'table',
          name: 'items',
          label: 'Items',
          dataPath: 'items',
          columns: [{ field: 'description', label: 'Description', colorField: 'tint' }],
        },
      ]),
      data: { items: [{ description: 'Callout', tint: '#c0ffee' }] },
    })

    assert.equal(html.includes('style="color:#c0ffee"'), true)
  })

  it('renders dates in the given timezone', () => {
    // A UTC-midnight instant shows as the previous day west of Greenwich; the
    // a fixed timezone keeps an issued document from drifting.
    const html = renderLayoutHtml({
      layout: layout([
        {
          type: 'fieldset',
          name: 'i',
          label: 'I',
          slots: [{ field: 'issuedAt', label: 'Paid', format: 'date' }],
        },
      ]),
      data: { issuedAt: '2026-05-01T00:00:00.000Z' },
      format: { locale: 'en-US', timeZone: 'America/Los_Angeles' },
    })

    assert.equal(html.includes('4/30/2026'), true, `expected the frozen zone, got ${html}`)
  })

  it('does not shift a calendar payment date into the frozen timezone', () => {
    // `paymentDate` is a date-only string, not an instant. Converting it would
    // print a document claiming the payment happened the day before.
    const html = renderLayoutHtml({
      layout: layout([
        {
          type: 'fieldset',
          name: 'p',
          label: 'P',
          slots: [{ field: 'payment.paymentDate', label: 'Date paid', format: 'date' }],
        },
      ]),
      data: { payment: { paymentDate: '2026-05-01' } },
      format: { locale: 'en-US', timeZone: 'America/Los_Angeles' },
    })

    assert.equal(html.includes('5/1/2026'), true, `date must not shift, got ${html}`)
    assert.equal(html.includes('4/30/2026'), false)
  })

  it('still renders when the frozen timezone is not a real zone', () => {
    // A timezone may be free text and reaches Intl unvalidated, where an
    // unknown zone throws; one bad field must not fail the whole document.
    const html = renderLayoutHtml({
      layout: layout([
        {
          type: 'fieldset',
          name: 'p',
          label: 'P',
          slots: [{ field: 'issuedAt', label: 'Issued', format: 'date' }],
        },
      ]),
      data: { issuedAt: '2026-05-01T12:00:00.000Z' },
      format: { locale: 'en-US', timeZone: 'Mars/Olympus_Mons' },
    })

    assert.equal(html.includes('2026'), true, `expected a rendered date, got ${html}`)
  })
})

describe('print HTML renderer - layout semantics', () => {
  it('skips hidden slots and hidden sections', () => {
    const html = renderLayoutHtml({
      layout: layout([
        {
          type: 'fieldset',
          name: 'shown',
          label: 'Shown',
          slots: [
            { field: 'a', label: 'Kept' },
            { field: 'b', label: 'Dropped', hidden: true },
          ],
        },
        {
          type: 'fieldset',
          name: 'gone',
          label: 'Gone',
          hidden: true,
          slots: [{ field: 'a', label: 'x' }],
        },
      ]),
      data: { a: '1', b: '2' },
    })

    assert.equal(html.includes('Kept'), true)
    assert.equal(html.includes('Dropped'), false)
    assert.equal(html.includes('Gone'), false)
  })

  it('omits a table with no rows rather than printing an empty header', () => {
    const html = renderLayoutHtml({
      layout: layout([
        {
          type: 'table',
          name: 'items',
          label: 'Items',
          dataPath: 'items',
          columns: [{ field: 'description', label: 'Description' }],
        },
      ]),
      data: { items: [] },
    })

    assert.equal(html, '')
  })

  it('groups rows with ungrouped first', () => {
    const html = renderLayoutHtml({
      layout: layout([
        {
          type: 'table',
          name: 'items',
          label: 'Items',
          dataPath: 'items',
          groupBy: 'groupKey',
          columns: [{ field: 'description', label: 'Description' }],
        },
      ]),
      data: {
        items: [{ description: 'grouped', groupKey: 'Labour' }, { description: 'loose' }],
      },
    })

    assert.equal(html.indexOf('loose') < html.indexOf('Labour'), true)
  })

  it('puts sections sharing a rowGroup side by side', () => {
    const html = renderLayoutHtml({
      layout: layout([
        {
          type: 'fieldset',
          name: 'a',
          label: 'A',
          rowGroup: 'top',
          slots: [{ field: 'a', label: 'A' }],
        },
        {
          type: 'fieldset',
          name: 'b',
          label: 'B',
          rowGroup: 'top',
          slots: [{ field: 'b', label: 'B' }],
        },
      ]),
      data: { a: '1', b: '2' },
    })

    assert.equal(html.includes('rc-row rc-row-2'), true)
  })

  it('formats values through the shared formatter using the frozen currency', () => {
    const html = renderLayoutHtml({
      layout: layout([
        {
          type: 'fieldset',
          name: 'totals',
          label: 'Totals',
          slots: [{ field: 'totals.total', label: 'Total', format: 'currency' }],
        },
      ]),
      data: { totals: { total: 2500 } },
      format: { currency: 'EUR', locale: 'en-US' },
    })

    assert.equal(/[€]|EUR/.test(html), true, `expected a euro amount, got ${html}`)
  })
})
