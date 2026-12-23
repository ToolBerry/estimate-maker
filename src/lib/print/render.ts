/**
 * Renders a layout and its data to HTML. Every label and value goes through `escapeHtml`, and a
 * colour only reaches a style attribute when it is plain hex, so the output is safe for v-html.
 */
import { escapeHtml, isRecord, safeHexColor } from '../utils'
import { type FormatOptions, formatValue } from './format'
import {
  groupSectionsIntoRows,
  type PrintLayoutDefinition,
  type PrintLayoutSection,
  type PrintSlot,
  type PrintTableColumn,
  type PrintTemplateConfig,
} from './types'

/** A dot-delimited path read from the data; undefined for a missing segment. */
export const resolvePath = (data: Record<string, unknown>, path: string): unknown => {
  let current: unknown = data
  for (const segment of path.split('.')) {
    if (!isRecord(current)) return undefined
    current = current[segment]
  }
  return current
}

type PrintRowGroup = { key: string; rows: Record<string, unknown>[] }

/** Rows grouped by `groupBy`, in first-seen order, with the ungrouped rows first. */
export const groupPrintRows = (
  rows: Record<string, unknown>[],
  groupBy: string,
): PrintRowGroup[] => {
  const groups: PrintRowGroup[] = []
  const index = new Map<string, number>()
  for (const row of rows) {
    const raw = row[groupBy]
    const key = typeof raw === 'string' ? raw.trim() : ''
    const at = index.get(key)
    if (at === undefined) {
      index.set(key, groups.length)
      groups.push({ key, rows: [row] })
    } else {
      groups[at]!.rows.push(row)
    }
  }
  return groups.sort((a, b) => (a.key === '' ? -1 : b.key === '' ? 1 : 0))
}

const ALIGN_CLASS: Record<string, string> = { center: 'rc-center', right: 'rc-right' }

// `align` may come from JSON, so it maps through an allowlist and is never interpolated.
const alignClass = (align: string | undefined): string | undefined =>
  align === undefined ? undefined : ALIGN_CLASS[align]

const classAttr = (...names: (string | undefined)[]): string => {
  const kept = names.filter((name): name is string => !!name)
  return kept.length > 0 ? ` class="${kept.join(' ')}"` : ''
}

const colorStyle = (raw: unknown): string => {
  const color = typeof raw === 'string' ? safeHexColor(raw, '') : ''
  return color ? ` style="color:${color}"` : ''
}

const cell = (
  slot: PrintSlot,
  data: Record<string, unknown>,
  options: FormatOptions,
  cols: number,
): string => {
  const value = formatValue(resolvePath(data, slot.field), slot.format, options)
  const style = colorStyle(slot.colorField ? resolvePath(data, slot.colorField) : undefined)
  const span = Math.min(Math.max(Math.trunc(slot.printSpan ?? 1), 1), cols)
  const spanClass = span > 1 ? `rc-span-${span}` : undefined
  return `<div${classAttr('rc-field', spanClass, alignClass(slot.align))}><dt>${escapeHtml(slot.label)}</dt><dd${style}>${escapeHtml(value)}</dd></div>`
}

const renderFieldsetHtml = (
  section: PrintLayoutSection,
  data: Record<string, unknown>,
  options: FormatOptions,
): string => {
  const slots = (section.slots ?? []).filter(
    (slot) =>
      !slot.hidden &&
      (!section.hideEmptySlots ||
        formatValue(resolvePath(data, slot.field), slot.format, options) !== ''),
  )
  if (slots.length === 0) return ''
  const cols = Math.min(Math.max(section.printCols ?? 2, 1), 4)
  const body = slots.map((slot) => cell(slot, data, options, cols)).join('')
  const inline = section.inlineLabels ? ' rc-inline' : ''
  return `<section class="rc-section${inline}"><h2>${escapeHtml(section.label)}</h2><dl class="rc-grid rc-cols-${cols}">${body}</dl></section>`
}

const dataRow = (
  columns: PrintTableColumn[],
  row: Record<string, unknown>,
  options: FormatOptions,
): string => {
  const cells = columns
    .map((col) => {
      const value = formatValue(row[col.field], col.format, options)
      const style = colorStyle(col.colorField ? row[col.colorField] : undefined)
      return `<td${classAttr(alignClass(col.align))}${style}>${escapeHtml(value)}</td>`
    })
    .join('')
  return `<tr>${cells}</tr>`
}

const renderTableHtml = (
  section: PrintLayoutSection,
  data: Record<string, unknown>,
  options: FormatOptions,
): string => {
  const columns = section.columns ?? []
  const raw = section.dataPath ? resolvePath(data, section.dataPath) : undefined
  const rows = Array.isArray(raw) ? raw.filter(isRecord) : []
  if (columns.length === 0 || rows.length === 0) return ''

  const head = columns
    .map((col) => `<th${classAttr(alignClass(col.align))}>${escapeHtml(col.label)}</th>`)
    .join('')
  const span = columns.length
  const groups = section.groupBy ? groupPrintRows(rows, section.groupBy) : [{ key: '', rows }]
  const body = groups
    .map((group) => {
      const header = group.key
        ? `<tr class="rc-group"><td colspan="${span}">${escapeHtml(group.key)}</td></tr>`
        : ''
      return header + group.rows.map((row) => dataRow(columns, row, options)).join('')
    })
    .join('')

  return `<section class="rc-section"><h2>${escapeHtml(section.label)}</h2><table class="rc-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></section>`
}

const renderSectionHtml = (
  section: PrintLayoutSection,
  data: Record<string, unknown>,
  options: FormatOptions,
): string =>
  section.type === 'table'
    ? renderTableHtml(section, data, options)
    : renderFieldsetHtml(section, data, options)

export const renderLayoutHtml = (input: {
  layout: PrintLayoutDefinition
  data: Record<string, unknown>
  format?: FormatOptions
}): string => {
  const options: FormatOptions = input.format ?? {}
  return groupSectionsIntoRows(input.layout.sections)
    .map((row) => {
      const rendered = row.map((section) => renderSectionHtml(section, input.data, options))
      const filled = rendered.filter((html) => html.length > 0)
      if (filled.length === 0) return ''
      if (filled.length === 1) return filled[0]!
      return `<div class="rc-row rc-row-${filled.length}">${filled.join('')}</div>`
    })
    .join('')
}

/** The document's colours and base type size, as CSS custom properties for a style attribute. */
export const documentThemeCss = (template?: PrintTemplateConfig): string => {
  const primary = safeHexColor(template?.primaryColor, '#1f2933')
  const accent = safeHexColor(template?.accentColor, '#5b6b7a')
  const base = Math.min(Math.max(template?.fontSize ?? 10, 8), 22)
  return `--rc-primary:${primary};--rc-accent:${accent};--rc-base:${base}px`
}
