import { describe, expect, it } from 'vitest'

import { $t, inLocale, LOCALES, tx } from './i18n'

// Every source file as text, to find the `$t` strings the app shows.
const sources = import.meta.glob(['../**/*.ts', '../**/*.vue', '!../**/*.spec.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

const catalogs = import.meta.glob('../locales/*.json', { import: 'default', eager: true })

const keys = new Set(
  Object.values(sources).flatMap((text) =>
    typeof text === 'string' ? [...text.matchAll(/\$t`([^`\\]+)`/g)].map((m) => m[1] ?? '') : [],
  ),
)

describe('translations', () => {
  it('finds the strings', () => {
    expect(keys.size).toBeGreaterThan(100)
  })

  for (const locale of LOCALES.filter((code) => code !== 'en')) {
    it(`${locale} translates every string`, () => {
      const catalog = catalogs[`../locales/${locale}.json`]
      const missing = [...keys].filter(
        (key) => typeof catalog !== 'object' || catalog === null || !(key in catalog),
      )
      expect(missing).toEqual([])
    })
  }

  it('keeps every {argument} in every language', () => {
    const args = (text: string): string[] => (text.match(/\{\w+\}/g) ?? []).sort()
    for (const locale of LOCALES)
      for (const key of keys)
        expect(args(inLocale(locale, () => tx(key))), `${locale} ${key}`).toEqual(args(key))
  })

  it('falls back to English and switches locale on demand', () => {
    expect($t`Invoice`()).toBe('Invoice')
    expect(inLocale('es', () => $t`Invoice`())).toBe('Factura')
    expect($t`No such string, shown as written`()).toBe('No such string, shown as written')
  })
})
