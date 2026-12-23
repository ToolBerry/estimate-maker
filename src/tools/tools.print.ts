// The document's own CSS, as a string. Three surfaces need the same rules: the
// preview in the page, the sheet that prints, and the standalone page a phone
// opens. The markup comes from the print renderer (rc-* classes), so it
// cannot be scoped to a component.

/** The document, white like paper in either theme, under one scope. */
const documentRules = (scope: string): string => `
${scope} {
  font-family: system-ui, sans-serif;
  font-size: var(--rc-base, 10px);
  color: #1c1e21;
}
${scope} .rc-doc {
  background: #fff;
  border: 1px solid #e2e5e9;
  border-radius: 10px;
  padding: 24px;
  font-size: 1.4em;
  overflow-x: auto;
}
${scope} .rc-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin: 0 0 20px;
}
${scope} .rc-title {
  font-size: 1.8em;
  font-weight: 700;
  margin: 0 0 6px;
  color: var(--rc-primary);
}
${scope} .rc-from {
  display: flex;
  flex-direction: column;
  color: #5b6572;
  font-size: 0.95em;
}
${scope} .rc-from-name {
  margin: 0;
  font-weight: 700;
  color: #1c1e21;
}
${scope} .rc-logo {
  max-width: 200px;
  max-height: 72px;
  object-fit: contain;
}
${scope} .rc-logo-slot {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 120px;
  padding: 12px;
  border: 1.5px dashed #c5cbd3;
  border-radius: 8px;
  color: #5b6572;
  text-align: center;
}
${scope} .rc-logo-slot span {
  font-weight: 600;
}
${scope} .rc-logo-slot small {
  font-size: 0.8em;
}
${scope} .rc-section {
  margin: 0 0 20px;
}
${scope} .rc-section h2 {
  font-size: 1.1em;
  margin: 0 0 8px;
  color: var(--rc-accent);
}
${scope} .rc-row {
  display: flex;
  column-gap: 24px;
  flex-wrap: wrap;
}
${scope} .rc-row > * {
  flex: 1 1 240px;
}
${scope} .rc-grid {
  display: grid;
  grid-template-columns: repeat(var(--rc-cols, 1), minmax(0, 1fr));
  gap: 6px 16px;
  margin: 0;
}
${scope} .rc-cols-2 {
  --rc-cols: 2;
}
${scope} .rc-cols-3 {
  --rc-cols: 3;
}
${scope} .rc-cols-4 {
  --rc-cols: 4;
}
${scope} .rc-span-2 {
  grid-column: span 2;
}
${scope} .rc-span-3 {
  grid-column: span 3;
}
${scope} .rc-span-4 {
  grid-column: span 4;
}
${scope} .rc-field dt {
  font-size: 0.85em;
  color: #5b6572;
  margin: 0;
}
${scope} .rc-field dd {
  margin: 0;
  font-weight: 500;
  overflow-wrap: anywhere;
  white-space: pre-line;
}
${scope} .rc-table {
  width: 100%;
  border-collapse: collapse;
}
${scope} .rc-table th {
  text-align: left;
  font-size: 0.85em;
  color: #5b6572;
  border-bottom: 1px solid #e2e5e9;
  padding: 6px 8px;
}
${scope} .rc-table td {
  padding: 6px 8px;
  border-bottom: 1px solid #f0f2f4;
}
${scope} .rc-table th.rc-right,
${scope} .rc-table td.rc-right {
  text-align: right;
}
${scope} .rc-right {
  text-align: right;
}
${scope} .rc-center {
  text-align: center;
}
${scope} .rc-footer {
  margin: 16px 0 0;
  font-size: 0.85em;
  color: #5b6572;
}
${scope} .rc-footer a {
  color: inherit;
}
`

/**
 * What paper needs that a screen does not: no card chrome, no empty logo box,
 * a tighter type scale so an ordinary invoice lands on one sheet, and breaks
 * that fall between sections and rows rather than through them.
 */
const printRules = (scope: string): string => `
@media print {
  ${scope} .rc-doc {
    border: 0;
    padding: 0;
    font-size: 1.15em;
  }
  ${scope} .rc-logo-slot {
    display: none;
  }
  ${scope} .rc-head {
    margin: 0 0 12px;
  }
  ${scope} .rc-section {
    margin: 0 0 12px;
    break-inside: avoid;
  }
  /* A table breaks between its rows: kept whole, a long one left page 1 with the heading only. */
  ${scope} .rc-section:has(.rc-table) {
    break-inside: auto;
  }
  ${scope} .rc-section h2 {
    break-after: avoid;
  }
  ${scope} .rc-table tr {
    break-inside: avoid;
  }
  ${scope} .rc-table thead {
    display: table-header-group;
  }
}
`

/** The preview in the page and the sheet that prints. */
export const TOOL_DOCUMENT_CSS = `${documentRules('.tool-print-root')}${documentRules(
  '.tool-print-sheet',
)}${printRules('.tool-print-sheet')}`

/** A phone's standalone printable page: the document, centred on white. */
export const TOOL_PRINTABLE_CSS = `
body { margin: 0; background: #f6f7f9; }
.tool-print-sheet { max-width: 760px; margin: 0 auto; padding: 16px; }
@media print {
  body { background: #fff; }
  .tool-print-sheet { max-width: none; padding: 0; }
  .tool-print-sheet .rc-doc { border: 0; padding: 0; }
  .tool-print-sheet .rc-logo-slot { display: none; }
  @page { margin: 12mm; }
}
${TOOL_DOCUMENT_CSS}
`

/**
 * Screen-only chrome for the hidden print sheet, and the print-media switch. Hide the app
 * outright rather than with `visibility`, which kept the scrolled page's layout and printed
 * blank sheets after the invoice.
 */
const PRINT_SWITCH_CSS = `
.tool-print-sheet { display: none; }
@media print {
  html, body { background: #fff !important; }
  #app { display: none !important; }
  .tool-print-sheet { display: block !important; }
}
`

const STYLE_ID = 'tool-document-css'

/** Injected once, so the sheet and the preview share one stylesheet. */
export const ensureDocumentCss = (): void => {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = `${TOOL_DOCUMENT_CSS}${PRINT_SWITCH_CSS}`
  document.head.appendChild(style)
}
