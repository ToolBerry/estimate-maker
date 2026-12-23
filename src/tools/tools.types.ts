import type { Translate } from '../lib/i18n'
import type { LineKind } from '../lib/lineTotal'
import type { ToolCurrency } from './tools.currency'

export type ToolDocumentType = 'invoice' | 'estimate'

/** One editable line. Money is integer cents. */
export type ToolLine = {
  id: string
  description: string
  quantity: number
  unitPrice: number
  lineKind: LineKind
  taxable: boolean
}

export type ToolParty = {
  name: string
  phone: string
  email: string
  address: string
}

export type ToolDocumentDraft = {
  version: 1
  /** True while the form shows a sample, false from the visitor's first edit. */
  example: boolean
  type: ToolDocumentType
  number: string
  /** YYYY-MM-DD */
  issueDate: string
  /** YYYY-MM-DD: due date for an invoice, valid-until date for an estimate. */
  dueDate: string
  currency: ToolCurrency
  from: ToolParty
  client: ToolParty
  lines: ToolLine[]
  /** Percent (8.25 = 8.25%), null = no tax. */
  taxRate: number | null
  notes: string
}

export type ToolTotals = {
  subtotal: number
  tax: number | null
  total: number
}

/** A sample line. Prices are whole cents. */
export type ToolSampleLine = {
  description: Translate
  quantity: number
  unitPrice: number
  lineKind: LineKind
  taxable: boolean
}

export type ToolSampleDocument = {
  businessName: Translate
  clientName: Translate
  /** Placeholder street address, kept out of translation. */
  clientAddress: string
  lines: ToolSampleLine[]
  taxRate: number | null
  notes: Translate
}
