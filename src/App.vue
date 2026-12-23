<script setup lang="ts">
import { ref } from 'vue'

import DocumentMaker from './components/DocumentMaker.vue'
import { getLocale, isLocale, LOCALE_NAMES, LOCALES } from './lib/i18n'
import { SAMPLE_TRADES, type SampleTrade } from './tools/samples'
import { toolsUi } from './tools/tools.ui.content'

const locale = getLocale()
const page = toolsUi.page
const text = {
  title: page.title(),
  lede: page.lede(),
  language: page.language(),
  sampleLabel: page.sampleLabel(),
  madeWith: page.madeWith(),
}
const trades = SAMPLE_TRADES.map((id) => ({
  id,
  name: toolsUi.trades[id](),
}))

const trade = ref<SampleTrade>('generic')
const maker = ref<InstanceType<typeof DocumentMaker> | null>(null)

function setTrade(event: Event) {
  const select = event.target
  if (!(select instanceof HTMLSelectElement)) return
  const found = trades.find((option) => option.id === select.value)
  // The picker moves when the sample shows. Whoever keeps their draft keeps the old choice too.
  select.value = trade.value
  if (found) maker.value?.askStartOver(found.id)
}

// A new language reloads the page: every label is read once, at start.
function setLanguage(event: Event) {
  const value = event.target instanceof HTMLSelectElement ? event.target.value : ''
  if (!isLocale(value)) return
  const url = new URL(window.location.href)
  url.searchParams.set('lang', value)
  window.location.assign(url)
}
</script>

<template>
  <main class="tool">
    <header class="thead">
      <h1>{{ text.title }}</h1>
      <p class="lede">{{ text.lede }}</p>
      <div class="pickers">
        <label>
          <span>{{ text.sampleLabel }}</span>
          <select :value="trade" data-testid="tool-trade-select" @change="setTrade">
            <option v-for="option in trades" :key="option.id" :value="option.id">
              {{ option.name }}
            </option>
          </select>
        </label>
        <label>
          <span>{{ text.language }}</span>
          <select :value="locale" data-testid="tool-language-select" @change="setLanguage">
            <option v-for="code in LOCALES" :key="code" :value="code">
              {{ LOCALE_NAMES[code] }}
            </option>
          </select>
        </label>
      </div>
    </header>
    <DocumentMaker ref="maker" v-model:trade="trade" :locale="locale" />
    <footer class="foot">
      <a href="https://toolberry.net/">{{ text.madeWith }}</a>
    </footer>
  </main>
</template>
