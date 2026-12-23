# Notes for AI coding tools

A Vue 3 + TypeScript + Vite single page app. No server, no backend calls. Use `pnpm`.

## Commands

- `pnpm install` - install
- `pnpm dev` - dev server
- `pnpm test` - unit tests (vitest, `src/**/*.spec.ts`)
- `pnpm build` - type check (`vue-tsc`) and production build to `dist/`

Run `pnpm test` and `pnpm build` after every change. Both must pass.

## Structure

- `src/main.ts` picks the language (`?lang=`, then the browser), then mounts `App.vue`.
- `src/components/DocumentMaker.vue` owns the draft. Every edit is a function applied to the
  current draft. The draft is saved to localStorage 400 ms after the last edit, or when the page is
  hidden. `draft.example` is true until the visitor's first edit; after it, a sample or "Start over"
  asks before it replaces the draft.
- `src/components/NumberInput.vue` is every number field. Never use `<input type="number">`: it
  drops a comma in some browsers. `src/lib/numbers.ts` reads and shows the numbers.
- `src/components/DocLines.vue` edits the line items. `DocPreview.vue` renders the document and
  prints it.
- `src/tools/tools.document.ts` builds the document: totals, the layout, and the HTML.
- `src/lib/lineTotal.ts` is the money math. Money is integer cents. Each line is rounded half away
  from zero before lines are summed. Tax applies to the taxable lines only, and never goes below 0.
  A currency without cents (CLP) rounds to whole units. Change it only with a test.
- `src/lib/print/` renders a layout and its data to HTML. Every value goes through `escapeHtml`, so
  the output is safe for `v-html`. Keep it that way.
- `src/tools/tools.storage.ts` reads and writes localStorage. Every read is validated with zod and
  every call is wrapped in try/catch.

## Translations

Write every visible string as `` $t`English text` `` (from `src/lib/i18n.ts`) and call it to get the
text. The English text is the key in `src/locales/<lang>.json`. `src/lib/i18n.spec.ts` fails when a
language file misses a key, so add the translation to all 5 files with the new string.

## Rules

- No em dashes in copy.
- No `any`.
- Nothing leaves the browser: no tracking, no network calls.
