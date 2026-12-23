import * as z from 'zod/mini'

import { LINE_KINDS } from '../lib/lineTotal'
import { isToolCurrency, TOOL_CURRENCIES, type ToolCurrency } from './tools.currency'
import { isLogoDataUrl } from './tools.logo'
import type { ToolDocumentDraft } from './tools.types'

// Per-browser conveniences only. Every read and write is wrapped: storage can be missing or throw
// (private mode, blocked site data), and the tool must work the same without it.

const DRAFT_KEY = 'estimate-maker:draft:v1'
const CURRENCY_KEY = 'estimate-maker:currency:v1'
const LOGO_KEY = 'estimate-maker:logo:v1'

const partySchema = z.object({
  name: z.string(),
  phone: z.string(),
  email: z.string(),
  address: z.string(),
})

const lineSchema = z.object({
  id: z.string(),
  description: z.string(),
  quantity: z.number(),
  // Not `z.int()`: it refuses a price above 90 trillion, and then the whole draft is lost.
  unitPrice: z.number().check(z.refine((cents) => Number.isInteger(cents))),
  lineKind: z.enum(LINE_KINDS),
  taxable: z.boolean(),
})

const draftSchema = z.object({
  version: z.literal(1),
  example: z.boolean(),
  type: z.enum(['invoice', 'estimate']),
  number: z.string(),
  issueDate: z.string(),
  dueDate: z.string(),
  currency: z.enum(TOOL_CURRENCIES),
  from: partySchema,
  client: partySchema,
  lines: z.array(lineSchema),
  taxRate: z.nullable(z.number()),
  notes: z.string(),
})

const readJson = (key: string): unknown => {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

const writeJson = (key: string, value: unknown): void => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Quota or blocked storage: the value just isn't remembered.
  }
}

const remove = (key: string): void => {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Nothing stored to clear.
  }
}

export const readDraft = (): ToolDocumentDraft | null => {
  const parsed = draftSchema.safeParse(readJson(DRAFT_KEY))
  return parsed.success ? parsed.data : null
}

export const writeDraft = (draft: ToolDocumentDraft): void => writeJson(DRAFT_KEY, draft)

export const clearDraft = (): void => remove(DRAFT_KEY)

/** The logo only ever lives here, in this browser. */
export const readLogo = (): string | null => {
  const value = readJson(LOGO_KEY)
  return isLogoDataUrl(value) ? value : null
}

export const writeLogo = (dataUrl: string): void => writeJson(LOGO_KEY, dataUrl)

export const clearLogo = (): void => remove(LOGO_KEY)

/** The last currency picked, for the next document. A saved draft keeps its own. */
export const readCurrency = (): ToolCurrency | null => {
  const value = readJson(CURRENCY_KEY)
  return isToolCurrency(value) ? value : null
}

export const writeCurrency = (currency: ToolCurrency): void => writeJson(CURRENCY_KEY, currency)
