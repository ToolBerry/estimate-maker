<script setup lang="ts">
/**
 * The estimate and invoice maker: the form on the left, the live document beside it. The draft and
 * the logo live in this browser (localStorage) and nowhere else.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { inLocale, LOCALES, type Locale } from '../lib/i18n'
import { toISODate } from '../lib/utils'
import { type SampleTrade, SAMPLES } from '../tools/samples'
import { defaultCurrencyForLocale, formatToolMoney, TOOL_CURRENCIES } from '../tools/tools.currency'
import {
  computeToolTotals,
  draftFromSample,
  emptyParty,
  withDocumentType,
} from '../tools/tools.document'
import { type LogoError, logoFromFile } from '../tools/tools.logo'
import {
  clearDraft,
  clearLogo,
  readCurrency,
  readDraft,
  readLogo,
  writeCurrency,
  writeDraft,
  writeLogo,
} from '../tools/tools.storage'
import type {
  ToolDocumentDraft,
  ToolDocumentType,
  ToolLine,
  ToolParty,
  ToolSampleDocument,
} from '../tools/tools.types'
import { toolsUi } from '../tools/tools.ui.content'
import DocLines from './DocLines.vue'
import DocPreview from './DocPreview.vue'
import ExampleNote from './ExampleNote.vue'
import NumberInput from './NumberInput.vue'

const SAVE_DELAY_MS = 400

const props = defineProps<{ locale: Locale }>()
/** The trade whose sample "Start over" shows. */
const trade = defineModel<SampleTrade>('trade', { required: true })

const doc = toolsUi.document

const todayIso = (): string => toISODate(new Date())
const firstDraft = (): ToolDocumentDraft =>
  draftFromSample(SAMPLES[trade.value], {
    type: 'estimate',
    today: todayIso(),
    currency: readCurrency() ?? defaultCurrencyForLocale(props.locale),
  })

const draft = ref<ToolDocumentDraft>(firstDraft())
const logo = ref<string | null>(null)
const logoBusy = ref(false)
const logoError = ref<string | null>(null)
const logoInput = ref<HTMLInputElement | null>(null)
const startOverDialog = ref<HTMLDialogElement | null>(null)
let nextTrade = trade.value
let loadedDraft: ToolDocumentDraft | null = null
let saveTimer: ReturnType<typeof setTimeout> | undefined

const text = {
  invoice: doc.invoice(),
  estimate: doc.estimate(),
  typeLabel: doc.typeLabel(),
  number: doc.number(),
  issueDate: doc.issueDate(),
  dueDate: doc.dueDate(),
  validUntil: doc.validUntil(),
  from: doc.fromHeading(),
  billTo: doc.billToHeading(),
  businessName: doc.businessName(),
  clientName: doc.clientName(),
  phone: doc.phone(),
  email: doc.email(),
  address: doc.address(),
  taxRate: doc.taxRate(),
  notes: doc.notes(),
  currency: doc.currency(),
  total: doc.total(),
  preview: doc.preview(),
  startOver: doc.startOver(),
  startOverPrompt: doc.startOverPrompt(),
  keepDraft: doc.keepDraft(),
  savedHint: doc.savedHint(),
  exampleNote: toolsUi.example.note(),
  exampleClear: toolsUi.example.clear(),
  logoHeading: doc.logoHeading(),
  logoUpload: doc.logoUpload(),
  logoReplace: doc.logoReplace(),
  logoRemove: doc.logoRemove(),
  logoStoredHint: doc.logoStoredHint(),
}

const logoErrors: Record<LogoError, string> = {
  type: doc.logoErrorType(),
  size: doc.logoErrorSize(),
  read: doc.logoErrorRead(),
}

const partyFields = [
  { key: 'phone', label: text.phone, type: 'tel' },
  { key: 'email', label: text.email, type: 'email' },
  { key: 'address', label: text.address, type: 'text' },
] as const

const parties = [
  { side: 'from', heading: text.from, nameLabel: text.businessName },
  { side: 'client', heading: text.billTo, nameLabel: text.clientName },
] as const

const total = computed(() =>
  formatToolMoney(computeToolTotals(draft.value).total, draft.value.currency, props.locale),
)

type SampleText = { businessName: string; clientName: string; notes: string; lines: string[] }

const sampleText = (sample: ToolSampleDocument): SampleText => ({
  businessName: sample.businessName(),
  clientName: sample.clientName(),
  notes: sample.notes(),
  lines: sample.lines.map((line) => line.description()),
})

/** Every sample in this language, next to the same sample in every language. */
const sampleTexts = Object.values(SAMPLES).map((sample) => ({
  here: sampleText(sample),
  all: LOCALES.map((locale) => inLocale(locale, () => sampleText(sample))),
}))

/**
 * A draft saved in another language keeps what the visitor typed, and shows this language's
 * sample words where it still holds sample text.
 */
function inPageLanguage(saved: ToolDocumentDraft): ToolDocumentDraft {
  const swap = (value: string, pick: (text: SampleText) => string): string => {
    if (!value) return value
    const found = sampleTexts.find((entry) => entry.all.some((text) => pick(text) === value))
    return found ? pick(found.here) : value
  }
  const swapLine = (value: string): string => {
    if (!value) return value
    for (const entry of sampleTexts) {
      const at = entry.all.map((text) => text.lines.indexOf(value)).find((i) => i >= 0)
      if (at !== undefined) return entry.here.lines[at] ?? value
    }
    return value
  }
  return {
    ...saved,
    from: { ...saved.from, name: swap(saved.from.name, (text) => text.businessName) },
    client: { ...saved.client, name: swap(saved.client.name, (text) => text.clientName) },
    lines: saved.lines.map((line) => ({ ...line, description: swapLine(line.description) })),
    notes: swap(saved.notes, (text) => text.notes),
  }
}

function load() {
  const saved = readDraft()
  if (saved) draft.value = inPageLanguage(saved)
  logo.value = readLogo()
  loadedDraft = draft.value
}

// Changes are functions applied to the current draft, so edits that land in the same tick
// (browser autofill) all survive.
function change(apply: (draft: ToolDocumentDraft) => ToolDocumentDraft) {
  draft.value = { ...apply(draft.value), example: false }
}

function clearExample() {
  change((d) => ({
    ...d,
    from: emptyParty(),
    client: emptyParty(),
    lines: [],
    taxRate: null,
    notes: '',
  }))
}

const inputValue = (event: Event): string =>
  event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement
    ? event.target.value
    : ''

const update = (patch: Partial<ToolDocumentDraft>): void => change((d) => ({ ...d, ...patch }))

// The type and the currency are settings: an example stays an example when they change.
function setType(type: ToolDocumentType) {
  draft.value = withDocumentType(draft.value, type)
}

function setParty(side: 'from' | 'client', field: keyof ToolParty, event: Event) {
  const value = inputValue(event)
  change((d) => ({ ...d, [side]: { ...d[side], [field]: value } }))
}

function setLines(apply: (lines: ToolLine[]) => ToolLine[]) {
  change((d) => ({ ...d, lines: apply(d.lines) }))
}

// A negative rate would give negative tax.
const setTaxRate = (rate: number | null): void =>
  update({ taxRate: rate === null ? null : Math.max(0, rate) })

function setCurrency(event: Event) {
  const next = TOOL_CURRENCIES.find(
    (code) => event.target instanceof HTMLSelectElement && code === event.target.value,
  )
  if (!next) return
  draft.value = { ...draft.value, currency: next }
  writeCurrency(next)
}

function setLogo(value: string | null) {
  logo.value = value
  if (value) writeLogo(value)
  else clearLogo()
}

async function pickLogo(event: Event) {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return
  const file = target.files?.[0]
  // Cleared at once so picking the same file again still fires a change.
  target.value = ''
  if (!file) return
  logoBusy.value = true
  logoError.value = null
  try {
    setLogo(await logoFromFile(file))
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'read'
    logoError.value = reason === 'type' || reason === 'size' ? logoErrors[reason] : logoErrors.read
  } finally {
    logoBusy.value = false
  }
}

function startOver() {
  clearTimeout(saveTimer)
  saveTimer = undefined
  clearDraft()
  const { type, currency } = draft.value
  draft.value = draftFromSample(SAMPLES[nextTrade], { type, currency, today: todayIso() })
  loadedDraft = draft.value
  trade.value = nextTrade
}

/** Shows a trade's sample. An example has nothing to lose; the visitor's own draft asks first. */
function askStartOver(next: SampleTrade = trade.value) {
  nextTrade = next
  if (draft.value.example) startOver()
  else startOverDialog.value?.showModal()
}
defineExpose({ askStartOver })

/** Writes an edit that still waits for its timer. */
function savePending() {
  if (saveTimer === undefined) return
  clearTimeout(saveTimer)
  writeDraft(draft.value)
  // Last: Firefox can stop the write on `pagehide`, and then `visibilitychange` writes it again.
  saveTimer = undefined
}
// A phone may close a hidden tab without `pagehide`, so hiding the page saves too.
const LEAVING = ['pagehide', 'visibilitychange'] as const

onMounted(() => {
  load()
  watch(draft, (value) => {
    if (value === loadedDraft) return
    clearTimeout(saveTimer)
    saveTimer = setTimeout(savePending, SAVE_DELAY_MS)
  })
  for (const event of LEAVING) window.addEventListener(event, savePending)
})
onBeforeUnmount(() => {
  savePending()
  for (const event of LEAVING) window.removeEventListener(event, savePending)
})
</script>

<template>
  <div class="docmaker">
    <div class="bench">
      <div class="calcform">
        <form class="sheet docsheet" data-testid="tool-doc-form" @submit.prevent>
          <ExampleNote
            v-if="draft.example"
            :note="text.exampleNote"
            :clear="text.exampleClear"
            @clear="clearExample"
          />
          <div class="seg">
            <span id="doc-type-label" class="cap">{{ text.typeLabel }}</span>
            <div
              class="pair"
              role="group"
              aria-labelledby="doc-type-label"
              data-testid="tool-doc-type-toggle"
            >
              <button
                v-for="option in ['estimate', 'invoice'] as const"
                :key="option"
                type="button"
                :aria-pressed="draft.type === option"
                @click="setType(option)"
              >
                {{ text[option] }}
              </button>
            </div>
          </div>

          <fieldset v-for="party in parties" :key="party.side" class="pick">
            <legend>{{ party.heading }}</legend>
            <label>
              <span>{{ party.nameLabel }}</span>
              <input
                type="text"
                :value="draft[party.side].name"
                :data-testid="`tool-${party.side}-name`"
                @input="setParty(party.side, 'name', $event)"
              />
            </label>
            <label v-for="field in partyFields" :key="field.key">
              <span>{{ field.label }}</span>
              <!-- The address wraps and grows, so a long one shows whole on a phone. -->
              <textarea
                v-if="field.key === 'address'"
                rows="1"
                :value="draft[party.side][field.key]"
                :data-testid="`tool-${party.side}-${field.key}`"
                @input="setParty(party.side, field.key, $event)"
              />
              <input
                v-else
                :type="field.type"
                :value="draft[party.side][field.key]"
                :data-testid="`tool-${party.side}-${field.key}`"
                @input="setParty(party.side, field.key, $event)"
              />
            </label>
          </fieldset>

          <fieldset class="pick doclogo">
            <legend>{{ text.logoHeading }}</legend>
            <div class="doclogo-row">
              <img v-if="logo" :src="logo" alt="" data-testid="tool-logo-preview" />
              <button
                type="button"
                class="lnk"
                :disabled="logoBusy"
                data-testid="tool-logo-upload-btn"
                @click="logoInput?.click()"
              >
                {{ logo ? text.logoReplace : text.logoUpload }}
              </button>
              <button
                v-if="logo"
                type="button"
                class="lnk"
                data-testid="tool-logo-remove-btn"
                @click="setLogo(null)"
              >
                {{ text.logoRemove }}
              </button>
              <input
                ref="logoInput"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                hidden
                data-testid="tool-logo-input"
                @change="pickLogo"
              />
            </div>
            <p v-if="logoError" class="docerr" role="alert" data-testid="tool-logo-error">
              {{ logoError }}
            </p>
            <p v-else class="cap">{{ text.logoStoredHint }}</p>
          </fieldset>

          <div class="docrow">
            <label>
              <span>{{ text.number }}</span>
              <input
                type="text"
                :value="draft.number"
                data-testid="tool-doc-number"
                @input="update({ number: inputValue($event) })"
              />
            </label>
            <label>
              <span>{{ text.currency }}</span>
              <select
                :value="draft.currency"
                data-testid="tool-currency-select"
                @change="setCurrency"
              >
                <option v-for="code in TOOL_CURRENCIES" :key="code" :value="code">
                  {{ code }}
                </option>
              </select>
            </label>
            <label>
              <span>{{ text.issueDate }}</span>
              <input
                type="date"
                :value="draft.issueDate"
                data-testid="tool-doc-issue-date"
                @input="update({ issueDate: inputValue($event) })"
              />
            </label>
            <label>
              <span>{{ draft.type === 'invoice' ? text.dueDate : text.validUntil }}</span>
              <input
                type="date"
                :value="draft.dueDate"
                data-testid="tool-doc-due-date"
                @input="update({ dueDate: inputValue($event) })"
              />
            </label>
          </div>

          <DocLines
            :lines="draft.lines"
            :currency="draft.currency"
            :locale="locale"
            @change="setLines"
          />

          <div class="docrow">
            <label>
              <span>{{ text.taxRate }}</span>
              <NumberInput
                :model-value="draft.taxRate"
                :locale="locale"
                under1000
                data-testid="tool-tax-rate"
                @update:model-value="setTaxRate"
              />
            </label>
            <p class="doctotal">
              <span>{{ text.total }}</span
              ><b>{{ total }}</b>
            </p>
          </div>
          <label>
            <span>{{ text.notes }}</span>
            <textarea
              rows="3"
              :value="draft.notes"
              data-testid="tool-doc-notes"
              @input="update({ notes: inputValue($event) })"
            />
          </label>
        </form>
        <div class="docmeta">
          <span>{{ text.savedHint }}</span>
          <button type="button" class="lnk" data-testid="tool-reset-btn" @click="askStartOver()">
            {{ text.startOver }}
          </button>
        </div>
        <dialog
          ref="startOverDialog"
          class="ask"
          aria-labelledby="start-over-prompt"
          data-testid="tool-reset-confirm"
        >
          <p id="start-over-prompt">{{ text.startOverPrompt }}</p>
          <!-- `method="dialog"`: each button closes the dialog, and so does Escape. -->
          <form method="dialog" class="acts">
            <button class="btn" data-testid="tool-reset-keep-btn">{{ text.keepDraft }}</button>
            <button class="lnk" data-testid="tool-reset-confirm-btn" @click="startOver">
              {{ text.startOver }}
            </button>
          </form>
        </dialog>
        <a class="dock" href="#doc-preview">
          <span class="dt"
            ><small>{{ text.total }}</small
            ><b>{{ total }}</b></span
          >
          <span class="dock-see">{{ text.preview }}</span>
        </a>
      </div>

      <DocPreview :draft="draft" :locale="locale" :logo="logo" />
    </div>
  </div>
</template>
