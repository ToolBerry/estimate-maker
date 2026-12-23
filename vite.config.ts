import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  // Relative asset paths, so the build works from any folder on any static host.
  base: './',
  plugins: [vue()],
})
