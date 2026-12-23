<script setup lang="ts">
/**
 * The line items. Every change is a function applied to the draft's current lines, so several
 * edits in one tick (autofill) all survive.
 */
import { lineKindOptions, signedLineTotal } from '../lib/lineTotal'
import { moneyStep } from '../lib/money'
import { centsToMoneyInput, formatToolMoney, moneyInputToCents } from '../tools/tools.currency'
import { emptyLine } from '../tools/tools.document'
import type { ToolLine } from '../tools/tools.types'
import { toolsUi } from '../tools/tools.ui.content'
import NumberInput from './NumberInput.vue'

const props = defineProps<{
  lines: ToolLine[]
  currency: string
  locale: string
}>()

const emit = defineEmits<{ change: [(lines: ToolLine[]) => ToolLine[]] }>()

const doc = toolsUi.document
const text = {
  heading: doc.linesHeading(),
  description: doc.description(),
  quantity: doc.quantity(),
  unitPrice: doc.unitPrice(),
  kind: doc.kind(),
  taxable: doc.taxable(),
  addLine: doc.addLine(),
}
const kinds = lineKindOptions()

function patch(id: string, change: Partial<ToolLine>) {
  emit('change', (lines) => lines.map((line) => (line.id === id ? { ...line, ...change } : line)))
}

const field = (event: Event): HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null =>
  event.target instanceof HTMLInputElement ||
  event.target instanceof HTMLTextAreaElement ||
  event.target instanceof HTMLSelectElement
    ? event.target
    : null

// A negative quantity is 0: with a negative price it would add to the total.
const setQuantity = (id: string, quantity: number | null): void =>
  patch(id, { quantity: Math.max(0, quantity ?? 0) })

function setKind(id: string, event: Event) {
  const value = field(event)?.value
  const kind = kinds.find((option) => option.id === value)?.id
  if (kind) patch(id, { lineKind: kind })
}

function setTaxable(id: string, event: Event) {
  if (event.target instanceof HTMLInputElement) patch(id, { taxable: event.target.checked })
}

function move(id: string, delta: -1 | 1) {
  emit('change', (lines) => {
    const index = lines.findIndex((line) => line.id === id)
    const target = index + delta
    if (index < 0 || target < 0 || target >= lines.length) return lines
    const next = [...lines]
    const [moved] = next.splice(index, 1)
    if (!moved) return lines
    next.splice(target, 0, moved)
    return next
  })
}

const lineTotal = (line: ToolLine): string =>
  formatToolMoney(signedLineTotal(line, moneyStep(props.currency)), props.currency, props.locale)
</script>

<template>
  <fieldset class="pick">
    <legend>{{ text.heading }}</legend>
    <ol class="items">
      <li v-for="(line, index) in lines" :key="line.id" data-testid="tool-line-row">
        <label class="desc">
          <span class="vh">{{ text.description }}</span>
          <textarea
            rows="1"
            :placeholder="text.description"
            :value="line.description"
            data-testid="tool-line-description"
            @input="patch(line.id, { description: field($event)?.value ?? '' })"
          />
        </label>
        <button
          type="button"
          class="x"
          :aria-label="doc.removeLine({ line: index + 1 })"
          data-testid="tool-line-remove-btn"
          @click="emit('change', (all) => all.filter((item) => item.id !== line.id))"
        >
          &times;
        </button>
        <div class="calc">
          <label>
            <span>{{ text.quantity }}</span>
            <NumberInput
              :model-value="line.quantity"
              :locale="locale"
              data-testid="tool-line-qty"
              @update:model-value="setQuantity(line.id, $event)"
            />
          </label>
          <label>
            <span>{{ text.unitPrice }}</span>
            <NumberInput
              :model-value="centsToMoneyInput(line.unitPrice)"
              :locale="locale"
              data-testid="tool-line-price"
              @update:model-value="patch(line.id, { unitPrice: moneyInputToCents($event) })"
            />
          </label>
          <b class="amt" data-testid="tool-line-total">{{ lineTotal(line) }}</b>
        </div>
        <div class="opts">
          <label>
            <span>{{ text.kind }}</span>
            <select
              :value="line.lineKind"
              data-testid="tool-line-kind"
              @change="setKind(line.id, $event)"
            >
              <option v-for="kind in kinds" :key="kind.id" :value="kind.id">
                {{ kind.name }}
              </option>
            </select>
          </label>
          <label class="chk">
            <input
              type="checkbox"
              :checked="line.taxable"
              data-testid="tool-line-taxable"
              @change="setTaxable(line.id, $event)"
            />
            <span>{{ text.taxable }}</span>
          </label>
          <span class="mv">
            <button
              type="button"
              :disabled="index === 0"
              :aria-label="doc.moveUp({ line: index + 1 })"
              @click="move(line.id, -1)"
            >
              &uarr;
            </button>
            <button
              type="button"
              :disabled="index === lines.length - 1"
              :aria-label="doc.moveDown({ line: index + 1 })"
              @click="move(line.id, 1)"
            >
              &darr;
            </button>
          </span>
        </div>
      </li>
    </ol>
    <button
      type="button"
      class="lnk addline"
      data-testid="tool-line-add-btn"
      @click="emit('change', (all) => [...all, emptyLine()])"
    >
      + {{ text.addLine }}
    </button>
  </fieldset>
</template>
