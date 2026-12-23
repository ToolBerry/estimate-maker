// A document layout: sections of label/value fields and tables, rendered to HTML by render.ts.

/** Format hint for rendering a value. */
export type PrintSlotFormat =
  | 'text'
  | 'date'
  | 'dateLong'
  | 'datetime'
  | 'time'
  | 'currency'
  | 'boolean'
  | 'address'
  | 'phone'
  | 'email'
  | 'number'

/** A field in a fieldset section: a data path and its label. */
export type PrintSlot = {
  field: string
  label: string
  printSpan?: number
  hidden?: boolean
  format?: PrintSlotFormat
  colorField?: string
  align?: 'left' | 'center' | 'right'
}

/** A column of a table section. */
export type PrintTableColumn = {
  field: string
  label: string
  width?: 'auto' | '*' | number
  align?: 'left' | 'center' | 'right'
  format?: PrintSlotFormat
  colorField?: string
}

/** A section of the layout: a fieldset (label and value grid) or a table. */
export type PrintLayoutSection = {
  type: 'fieldset' | 'table'
  name: string
  label: string
  hidden?: boolean
  /** Consecutive sections with the same rowGroup render side by side. */
  rowGroup?: string
  /** Drop slots whose value is empty instead of printing a bare label. */
  hideEmptySlots?: boolean
  /** One line per slot, label left and value right. */
  inlineLabels?: boolean
  /** Columns of a fieldset (1-4, default 2). */
  printCols?: number
  /** Ordered field slots (fieldset only). */
  slots?: PrintSlot[]
  /** Path to the row array in the data (table only). */
  dataPath?: string
  /** Column definitions (table only). */
  columns?: PrintTableColumn[]
  /** Field to group rows by: a group header row before each group (table only). */
  groupBy?: string
}

export type PrintLayoutDefinition = {
  version: number
  entity: string
  sections: PrintLayoutSection[]
}

/** Type guard for a layout read from JSON. */
export const isPrintLayoutDefinition = (value: unknown): value is PrintLayoutDefinition => {
  if (typeof value !== 'object' || value === null) return false
  if (!('version' in value) || !('sections' in value)) return false
  return Array.isArray(value.sections)
}

/** Colours and type size of the document. */
export type PrintTemplateConfig = {
  primaryColor?: string
  accentColor?: string
  fontSize?: number
}

/**
 * Group consecutive sections by rowGroup into rows. Sections sharing a rowGroup render side by
 * side. Hidden sections are skipped.
 */
export const groupSectionsIntoRows = <T extends { rowGroup?: string; hidden?: boolean }>(
  sections: T[],
): T[][] => {
  const rows: T[][] = []
  let currentGroup: string | undefined
  let currentRow: T[] = []

  for (const section of sections) {
    if (section.hidden) continue

    if (section.rowGroup && section.rowGroup === currentGroup) {
      currentRow.push(section)
    } else {
      if (currentRow.length > 0) rows.push(currentRow)
      currentRow = [section]
      currentGroup = section.rowGroup
    }
  }
  if (currentRow.length > 0) rows.push(currentRow)
  return rows
}
