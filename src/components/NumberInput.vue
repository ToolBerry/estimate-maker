<script setup lang="ts">
/**
 * Every number field. It keeps the typed text while the visitor types: a field that writes the
 * parsed number back on each key turns "10.0" into "10", so 10.05 becomes 105. It is a text field,
 * because `type="number"` drops a comma in some browsers. When the visitor leaves the field, it
 * shows the number the document uses.
 */
import { nextTick, ref, watch } from 'vue'

import { formatTypedNumber, isNumberInput, parseTypedNumber } from '../lib/numbers'

const props = defineProps<{
  modelValue: number | null
  locale: string
  /** The field never holds 1000 or more, so "8,875" is 8.875 in every language. */
  under1000?: boolean
}>()

/** On every key: the number so far, or null for an empty field. */
const emit = defineEmits<{ 'update:modelValue': [value: number | null] }>()

/** The visitor's own text, or null while the field shows the document's number. */
const typed = ref<string | null>(null)
let typing = false

/** What the field showed before the visitor edited it. */
let shown = ''
/**
 * The mark in the text comes from the shown number, so it is a decimal mark. A Spanish page shows
 * 2.125 as `2,125`, which reads as 2125 when it is typed new.
 */
let shownMark = false

function onInput(event: Event) {
  if (!(event.target instanceof HTMLInputElement)) return
  const text = event.target.value
  const hasMark = /[.,]/.test(text)
  if (typed.value === null) {
    shown = formatTypedNumber(props.modelValue, props.locale)
    shownMark = /[.,]/.test(shown)
  }
  // A paste brings its own mark. The shown text itself always means the shown number.
  const edited = event instanceof InputEvent && !event.inputType.startsWith('insertFrom')
  shownMark = hasMark && (text === shown || (shownMark && edited))
  typed.value = text
  const under1000 = props.under1000 || shownMark
  const value = parseTypedNumber(text, { locale: props.locale, under1000 })
  // Text that is not a number yet ("-") leaves the last number in place.
  if (value === null && text.trim() !== '') return
  typing = true
  emit('update:modelValue', value)
  void nextTick(() => (typing = false))
}

// Letters never land in the field: typed, pasted or dropped. A paste may carry a currency.
function onBeforeInput(event: Event) {
  if (!(event instanceof InputEvent) || !event.data) return
  if (!isNumberInput(event.data)) event.preventDefault()
}

// A sample or "Start over" sets another number: the typed text is out of date.
watch(
  () => props.modelValue,
  () => {
    if (!typing) typed.value = null
  },
)
</script>

<template>
  <input
    type="text"
    inputmode="decimal"
    autocomplete="off"
    :value="typed ?? formatTypedNumber(modelValue, locale)"
    @beforeinput="onBeforeInput"
    @input="onInput"
    @change="typed = null"
    @blur="typed = null"
  />
</template>
