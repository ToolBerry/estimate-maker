import './styles.css'

import { createApp } from 'vue'

import App from './App.vue'
import { isLocale, type Locale, setLocale } from './lib/i18n'

/** `?lang=` first, then the browser's language, then English. */
const pickLocale = (): Locale => {
  const asked = new URLSearchParams(window.location.search).get('lang')
  if (isLocale(asked)) return asked
  const browser = navigator.language.slice(0, 2)
  return isLocale(browser) ? browser : 'en'
}

const locale = pickLocale()
setLocale(locale)
document.documentElement.lang = locale
createApp(App).mount('#app')
