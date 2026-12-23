/**
 * Translation in a few lines. Every string in the code is written as `$t\`English text\``, and the
 * English text is the key: `src/locales/<lang>.json` maps it to the translation. A missing key
 * shows the English text, so English needs no file.
 */
import { IntlMessageFormat } from 'intl-messageformat'

import de from '../locales/de.json'
import es from '../locales/es.json'
import fr from '../locales/fr.json'
import it from '../locales/it.json'
import pt from '../locales/pt.json'

export const LOCALES = ['en', 'es', 'pt', 'fr', 'it', 'de'] as const
export type Locale = (typeof LOCALES)[number]

export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
  pt: 'Português',
  fr: 'Français',
  it: 'Italiano',
  de: 'Deutsch',
}

type Catalog = Record<string, string>
const CATALOGS: Record<Locale, Catalog> = { en: {}, es, pt, fr, it, de }

/** A label that translates when it is called, in the locale active at that moment. */
export type Translate = { (values?: Record<string, unknown>): string; source: string }

let active: Locale = 'en'

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && LOCALES.some((locale) => locale === value)

export const setLocale = (locale: Locale): void => {
  active = locale
}

export const getLocale = (): Locale => active

/** Runs `fn` with `locale` active, then puts the previous locale back. */
export const inLocale = <T>(locale: Locale, fn: () => T): T => {
  const previous = active
  active = locale
  try {
    return fn()
  } finally {
    active = previous
  }
}

// No em or en dashes in the copy.
const DASHES = new RegExp('[\\u2014\\u2013]', 'g')
const normalizeDashes = (text: string): string => text.replace(DASHES, '-')

/** Translates `key` in the active locale, filling any `{name}` ICU arguments from `values`. */
export const tx = (key: string, values?: Record<string, unknown>): string => {
  const raw = normalizeDashes(CATALOGS[active][key] || key)
  if (!raw.includes('{') && !raw.includes("'")) return raw
  try {
    return String(new IntlMessageFormat(raw, active).format(values))
  } catch {
    return raw
  }
}

export function $t(strings: TemplateStringsArray): Translate {
  const source = strings.join('')
  return Object.assign((values?: Record<string, unknown>) => tx(source, values), { source })
}
