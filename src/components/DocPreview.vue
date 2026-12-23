<script setup lang="ts">
/**
 * The live document and its print. Desktop prints a hidden sheet teleported to <body>; phones
 * open the document as its own page, since iOS Safari may not open the print dialog.
 */
import { computed, onMounted, ref } from 'vue'

import { documentThemeCss } from '../lib/print/render'
import { formatToolMoney } from '../tools/tools.currency'
import { buildDocumentHtml, computeToolTotals, isPrintableLine } from '../tools/tools.document'
import { ensureDocumentCss, TOOL_PRINTABLE_CSS } from '../tools/tools.print'
import type { ToolDocumentDraft } from '../tools/tools.types'
import { toolsUi } from '../tools/tools.ui.content'

const props = defineProps<{
  draft: ToolDocumentDraft
  locale: string
  logo: string | null
}>()

const doc = toolsUi.document
const text = {
  preview: doc.preview(),
  total: doc.total(),
  print: doc.print(),
  printHint: doc.printHint(),
  printHintMobile: doc.printHintMobile(),
  noLines: doc.noLinesHint(),
  keep: toolsUi.page.keepInToolBerry(),
}
const theme = documentThemeCss()

// Safe for v-html: buildDocumentHtml escapes every value the visitor typed.
const html = computed(() =>
  buildDocumentHtml(props.draft, { locale: props.locale, logo: props.logo }),
)

const total = computed(() =>
  formatToolMoney(computeToolTotals(props.draft).total, props.draft.currency, props.locale),
)

// The same predicate the document uses, so Print is never on for an empty page.
const canPrint = computed(() => props.draft.lines.some(isPrintableLine))

const mounted = ref(false)
// A user agent test for phones (iPadOS reports a Mac with touch). Good enough to pick between
// window.print() and a standalone page; both print the same document.
const mobile = ref(false)
onMounted(() => {
  ensureDocumentCss()
  mounted.value = true
  mobile.value =
    /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
})

const hint = computed(() => {
  if (!canPrint.value) return text.noLines
  return mobile.value ? text.printHintMobile : text.printHint
})

/** The document as its own page: a tap on a phone always lands somewhere printable. */
function openPrintable() {
  const sheet = `<!doctype html><html lang="${props.locale}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${text.preview}</title>
<style>${TOOL_PRINTABLE_CSS}</style></head>
<body><div class="tool-print-sheet" style="${theme}">${html.value}</div>
<script>window.addEventListener('load', function () { setTimeout(function () { window.print() }, 300) })</${'script'}>
</body></html>`

  const opened = window.open('', '_blank')
  if (opened) {
    opened.document.write(sheet)
    opened.document.close()
    return
  }
  // Popup blocked: hand the same document to this tab instead.
  const url = URL.createObjectURL(new Blob([sheet], { type: 'text/html' }))
  window.location.assign(url)
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

function printDocument() {
  if (mobile.value) openPrintable()
  else window.print()
}
</script>

<template>
  <div id="doc-preview" class="out docout">
    <div class="docbar">
      <h2>{{ text.preview }}</h2>
      <span
        >{{ text.total }}: <strong data-testid="tool-total">{{ total }}</strong></span
      >
    </div>
    <div class="desk docdesk">
      <div class="tool-print-root" :style="theme" data-testid="tool-preview" v-html="html" />
    </div>
    <Teleport v-if="mounted" to="body">
      <div class="tool-print-sheet" :style="theme" aria-hidden="true" v-html="html" />
    </Teleport>
    <div class="acts">
      <button
        type="button"
        class="btn"
        :disabled="!canPrint"
        data-testid="tool-print-btn"
        @click="printDocument"
      >
        {{ text.print }}
      </button>
      <a class="lnk" href="https://toolberry.net/" data-testid="tool-keep-link">{{ text.keep }}</a>
    </div>
    <p class="fine">{{ hint }}</p>
  </div>
</template>
