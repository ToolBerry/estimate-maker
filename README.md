# Estimate and invoice maker

[![CI](https://github.com/ToolBerry/estimate-maker/actions/workflows/ci.yml/badge.svg)](https://github.com/ToolBerry/estimate-maker/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Live demo](https://img.shields.io/badge/demo-toolberry.net-ff751f.svg)](https://toolberry.net/en/tools/estimate-generator/)
[![Languages: 6](https://img.shields.io/badge/languages-6-green.svg)](#features)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/ToolBerry/estimate-maker)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/ToolBerry/estimate-maker)

A free estimate and invoice maker for trade businesses: plumbers, electricians, HVAC techs,
cleaners, landscapers, handymen and other service pros. Fill in the job, see the document next to
the form, and print it or save it as a PDF from the browser.

![The form on the left and the finished estimate on the right](docs/screenshot.png)

It comes from the maker that runs on toolberry.net:

- Estimate generator: https://toolberry.net/en/tools/estimate-generator/
- Invoice generator: https://toolberry.net/en/tools/invoice-generator/

Built with Vue 3, TypeScript and Vite. MIT licensed.

## Features

- **Estimates and invoices** from one form. Switch between them and the number, the dates and the
  labels follow. A number you typed yourself stays.
- **Trade line items.** Each line has a description, quantity, unit price and a type: labor,
  materials, shipping, discount or other. The type prints as its own column, so the customer sees
  labor and materials apart.
- **Tax** on the lines you mark taxable, at your rate. Discounts you mark taxable reduce the
  taxable amount.
- **Money rounded to the cent on every line**, half away from zero, before the lines are added up.
  The printed line totals always add up to the printed subtotal, also in Chilean pesos, which have
  no cents.
- **Print to PDF from the browser.** No PDF library: the browser's own print window saves the PDF.
  On a phone the document opens on its own page, ready to share or print.
- **Your logo** on the document. It is scaled down and kept in the browser.
- **10 currencies** (USD, CAD, MXN, COP, CLP, PEN, ARS, BRL, EUR, GBP). Type a point or a comma as
  the decimal mark.
- **6 languages**: English, Spanish, Portuguese, French, Italian and German.
- **Sample documents for 10 trades**, plus a general one, so the first screen shows a finished
  estimate.
- **No server, no signup.** The draft, its currency and the logo are saved in the browser's
  localStorage. A new sample asks before it replaces your draft. Nothing is sent anywhere, and it
  keeps working when the connection drops.

## Run it locally

You need Node.js 20 or newer and [pnpm](https://pnpm.io/).

```bash
pnpm install
pnpm dev
```

Then open the address Vite prints, usually http://localhost:5173/.

Pick the language with `?lang=es` (or `pt`, `fr`, `it`, `de`). Without it, the page follows the
browser's language.

## Test

```bash
pnpm test
```

## Build

```bash
pnpm build
```

The finished site is in `dist/`: one HTML file, one script and one stylesheet.

## Deploy

`dist/` is a static site. Put it on any static host:

- **Vercel**: import the repository. Build command `pnpm build`, output directory `dist`.
- **Netlify**: build command `pnpm build`, publish directory `dist`.
- **GitHub Pages, Cloudflare Pages or your own server**: upload the contents of `dist/`. Asset
  paths are relative, so it works from any folder.

## Project layout

```
src/
  App.vue              page: title, trade sample and language pickers, footer
  components/          the maker form, the line items, the live document
  tools/               document, storage, currency, logo, print styles, samples
  lib/                 line money math, translation, the HTML document renderer
  locales/             translations (es, pt, fr, it, de)
```

## License

MIT. See [LICENSE](LICENSE).

## Made by ToolBerry

Made by [ToolBerry](https://toolberry.net/), a free field service app for trade businesses.
Keep your jobs, customers, estimates and invoices in one place, on your phone, free.
