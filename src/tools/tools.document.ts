import { $t, inLocale, LOCALES } from '../lib/i18n'
import {
  computeInvoiceTax,
  invoiceTotal,
  lineKindLabel,
  linesSubtotal,
  signedLineTotal,
} from '../lib/lineTotal'
import { moneyStep } from '../lib/money'
import { renderLayoutHtml } from '../lib/print/render'
import type { PrintLayoutDefinition, PrintSlot } from '../lib/print/types'
import { escapeHtml, toISODate } from '../lib/utils'
import type { ToolCurrency } from './tools.currency'
import { isLogoDataUrl } from './tools.logo'
import type {
  ToolDocumentDraft,
  ToolDocumentType,
  ToolLine,
  ToolParty,
  ToolSampleDocument,
  ToolTotals,
} from './tools.types'
import { toolsUi } from './tools.ui.content'

const INVOICE_DUE_DAYS = 14
const ESTIMATE_VALID_DAYS = 30

let lineSeq = 0
export const newLineId = (): string => {
  lineSeq += 1
  return `l${Date.now().toString(36)}${lineSeq}`
}

export const addDays = (iso: string, days: number): string => {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return toISODate(new Date(y, m - 1, d + days))
}

export const defaultDueDays = (type: ToolDocumentType): number =>
  type === 'invoice' ? INVOICE_DUE_DAYS : ESTIMATE_VALID_DAYS

export const documentNumber = (type: ToolDocumentType, seq = 1): string => {
  const prefix =
    type === 'invoice' ? toolsUi.document.invoicePrefix() : toolsUi.document.estimatePrefix()
  return `${prefix}-${String(seq).padStart(4, '0')}`
}

export const emptyParty = (): ToolParty => ({ name: '', phone: '', email: '', address: '' })

export const emptyLine = (): ToolLine => ({
  id: newLineId(),
  description: '',
  quantity: 1,
  unitPrice: 0,
  lineKind: 'labor',
  taxable: false,
})

/** A fresh, filled draft from a sample, dated today. */
export const draftFromSample = (
  sample: ToolSampleDocument,
  options: { type: ToolDocumentType; today: string; currency: ToolCurrency },
): ToolDocumentDraft => ({
  version: 1,
  example: true,
  type: options.type,
  number: documentNumber(options.type),
  issueDate: options.today,
  dueDate: addDays(options.today, defaultDueDays(options.type)),
  currency: options.currency,
  from: { ...emptyParty(), name: sample.businessName() },
  client: { ...emptyParty(), name: sample.clientName(), address: sample.clientAddress },
  lines: sample.lines.map((line) => ({
    id: newLineId(),
    description: line.description(),
    quantity: line.quantity,
    unitPrice: line.unitPrice,
    lineKind: line.lineKind,
    taxable: line.taxable,
  })),
  taxRate: sample.taxRate,
  notes: sample.notes(),
})

/** True for a number nobody typed: the default one for the type, in any language. */
const isDefaultNumber = ({ type, number }: ToolDocumentDraft): boolean =>
  LOCALES.some((locale) => inLocale(locale, () => documentNumber(type)) === number)

/** Switching Invoice | Estimate keeps the content and a typed number, and resets the due date. */
export const withDocumentType = (
  draft: ToolDocumentDraft,
  type: ToolDocumentType,
): ToolDocumentDraft =>
  draft.type === type
    ? draft
    : {
        ...draft,
        type,
        number: isDefaultNumber(draft) ? documentNumber(type) : draft.number,
        dueDate: addDays(draft.issueDate, defaultDueDays(type)),
      }

export const computeToolTotals = ({
  lines,
  taxRate,
  currency,
}: Pick<ToolDocumentDraft, 'lines' | 'taxRate' | 'currency'>): ToolTotals => {
  const step = moneyStep(currency)
  const subtotal = linesSubtotal(lines, step)
  const tax = computeInvoiceTax(lines, taxRate, step)
  return { subtotal, tax, total: invoiceTotal(subtotal, tax) }
}

const money = (field: string, label: string): PrintSlot => ({
  field,
  label,
  format: 'currency',
  align: 'right',
})

/**
 * The document layout. Built on every call: the labels translate in the active locale.
 */
export const toolLayout = (type: ToolDocumentType, hasTax: boolean): PrintLayoutDefinition => {
  const ui = toolsUi.document
  const number: PrintSlot = { field: 'doc.number', label: ui.number() }
  const issued: PrintSlot = { field: 'doc.issueDate', label: ui.issueDate(), format: 'date' }
  const due: PrintSlot = {
    field: 'doc.dueDate',
    label: type === 'invoice' ? ui.dueDate() : ui.validUntil(),
    format: 'date',
  }
  return {
    version: 1,
    entity: type,
    sections: [
      {
        type: 'fieldset',
        name: 'info',
        label: type === 'invoice' ? ui.invoice() : ui.estimate(),
        printCols: 2,
        hideEmptySlots: true,
        slots: type === 'invoice' ? [number, issued, due] : [number, due, issued],
      },
      {
        type: 'fieldset',
        name: 'client',
        label: ui.billToHeading(),
        printCols: 3,
        hideEmptySlots: true,
        slots: [
          { field: 'client.name', label: $t`Customer`() },
          { field: 'client.phone', label: $t`Phone`(), format: 'phone' },
          { field: 'client.email', label: $t`Email`(), format: 'email' },
          { field: 'client.address', label: $t`Address`(), format: 'address', printSpan: 3 },
        ],
      },
      {
        type: 'table',
        name: 'line-items',
        label: $t`Line Items`(),
        dataPath: 'items',
        columns: [
          { field: 'description', label: $t`Description`(), width: '*' },
          { field: 'lineKind', label: $t`Type`(), width: 'auto', format: 'text' },
          { field: 'quantity', label: $t`Qty`(), format: 'number', align: 'right' },
          { field: 'unitPrice', label: $t`Unit Price`(), format: 'currency', align: 'right' },
          { field: 'lineTotal', label: $t`Total`(), format: 'currency', align: 'right' },
        ],
      },
      {
        type: 'fieldset',
        name: 'totals',
        label: $t`Totals`(),
        printCols: 1,
        slots: [
          money('doc.subtotal', $t`Subtotal`()),
          ...(hasTax ? [money('doc.taxTotal', $t`Tax`())] : []),
          money('doc.total', $t`Total`()),
        ],
      },
      {
        type: 'fieldset',
        name: 'notes',
        label: ui.notes(),
        printCols: 1,
        hideEmptySlots: true,
        slots: [{ field: 'doc.notes', label: $t`Notes`() }],
      },
    ],
  }
}

/** A line only reaches the document when it says or charges something. */
export const isPrintableLine = (line: ToolLine): boolean =>
  line.description.trim() !== '' || line.unitPrice !== 0

const printData = (draft: ToolDocumentDraft, totals: ToolTotals): Record<string, unknown> => ({
  doc: {
    number: draft.number,
    issueDate: draft.issueDate,
    dueDate: draft.dueDate,
    notes: draft.notes,
    subtotal: totals.subtotal,
    taxTotal: totals.tax,
    total: totals.total,
  },
  client: draft.client,
  items: draft.lines.filter(isPrintableLine).map((line) => ({
    description: line.description,
    lineKind: lineKindLabel(line.lineKind),
    quantity: line.quantity,
    unitPrice: line.unitPrice,
    lineTotal: signedLineTotal(line, moneyStep(draft.currency)),
  })),
})

const fromBlock = (from: ToolParty): string => {
  const details = [from.address, from.phone, from.email]
    .filter((part) => part.trim() !== '')
    .map((part) => `<span>${escapeHtml(part)}</span>`)
    .join('')
  const name = from.name.trim() ? `<p class="rc-from-name">${escapeHtml(from.name)}</p>` : ''
  return details || name ? `<div class="rc-from">${name}${details}</div>` : ''
}

/**
 * The document as HTML. Every typed value goes through `escapeHtml` (here or inside
 * `renderLayoutHtml`), so the result is safe for v-html.
 */
export const buildDocumentHtml = (
  draft: ToolDocumentDraft,
  format: { locale: string; logo?: string | null },
): string => {
  const totals = computeToolTotals(draft)
  const layout = toolLayout(draft.type, totals.tax !== null && totals.tax !== 0)
  const body = renderLayoutHtml({
    layout,
    data: printData(draft, totals),
    // The document must name the same currency the totals above it do.
    format: { currency: draft.currency, locale: format.locale, currencyDisplay: 'symbol' },
  })
  const title = draft.type === 'invoice' ? toolsUi.document.invoice() : toolsUi.document.estimate()
  // Only an image data URL can reach `src`, so a tampered stored value cannot smuggle a
  // javascript: URL into the document.
  const logo = isLogoDataUrl(format.logo)
    ? `<img class="rc-logo" src="${escapeHtml(format.logo)}" alt="${escapeHtml(draft.from.name)}">`
    : `<div class="rc-logo-slot"><span>${escapeHtml(toolsUi.document.logoPlaceholder())}</span><small>${escapeHtml(toolsUi.document.logoHint())}</small></div>`
  return `<div class="rc-doc"><div class="rc-head"><div><h2 class="rc-title">${escapeHtml(title)}</h2>${fromBlock(draft.from)}</div>${logo}</div>${body}</div>`
}
