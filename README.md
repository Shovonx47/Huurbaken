# Huurbaken

Huurbaken is a fictional company built for the 24-hour challenge.

It is structured as a German residential buyer that acquires rented homes and
buildings directly from their owners: no broker, no viewing tours, and a
notarised sale with the tenancy in place.

**Current scope.** Only `/` and `/[locale]/styleguide` exist. The header and
footer already link to `/how-it-works`, `/why-huurbaken`, `/faq`, `/about`,
`/get-an-offer`, `/privacy` and `/impressum`; those routes arrive next.

## Run

```bash
npm install
npm run dev        # http://localhost:3000 → redirects to /nl (or your language)
```

Node 22.13+ or Node 24 LTS. Package manager: npm (no pnpm on this machine).

### Scripts

| Script               | What it does                                                        |
| -------------------- | ------------------------------------------------------------------- |
| `npm run dev`        | Development server (Turbopack).                                     |
| `npm run build`      | Production build; `prebuild` runs lint, typecheck and `i18n:check`. |
| `npm run start`      | Serve the production build.                                         |
| `npm run lint`       | ESLint flat config, including the i18n import guards.               |
| `npm run typecheck`  | `tsc --noEmit` (strict).                                            |
| `npm run format`     | Prettier, with Tailwind class sorting.                              |
| `npm run i18n:check` | Translation completeness, key parity and ICU parity.                |

## Brand

The canonical brand deliverable lives in **[`brand/`](brand/)**:

- **[`brand/logo/`](brand/logo/)**: the three core logo SVGs (`huurbaken-logo.svg`, `huurbaken-logo-dark.svg`, `huurbaken-symbol.svg`).
- **[`brand/favicon/`](brand/favicon/)**: browser and app icons (`icon.svg`, `favicon.ico`, `apple-icon.png`, `icon-192.png`, `icon-512.png`).
- **[`brand/colors.md`](brand/colors.md)**: colour tokens, hex values, usage roles and WCAG contrast notes.
- **[`brand/fonts.md`](brand/fonts.md)**: Fraunces and Instrument Sans type specification (Google Fonts, SIL Open Font License).

`public/brand/` and `src/app/` hold the web copies served by the application (including `huurbaken-symbol-dark.svg`). The mark is an "H-house": the walls and the crossbar form an H, and the window is lit amber. All wordmark letterforms are outlined paths with no `<text>` elements or font dependencies.

| File                                     | Use                                                                                                              |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `src/app/icon.svg`                       | Browser icon (`<link rel="icon">`), 64×64.                                                                       |
| `src/app/favicon.ico`                    | Legacy favicon.                                                                                                  |
| `src/app/apple-icon.png`                 | iOS home screen icon.                                                                                            |
| `public/icons/icon-192.png`              | Manifest icon, 192 px.                                                                                           |
| `public/icons/icon-512.png`              | Manifest icon, 512 px.                                                                                           |
| `public/brand/huurbaken-logo.svg`        | Horizontal lockup for light backgrounds.                                                                         |
| `public/brand/huurbaken-logo-dark.svg`   | Horizontal lockup for ink backgrounds (paper + amber).                                                           |
| `public/brand/huurbaken-symbol.svg`      | Symbol only, for light backgrounds.                                                                              |
| `public/brand/huurbaken-symbol-dark.svg` | Symbol only on ink; derived from the symbol by swapping the ink fills to paper, exactly as the dark lockup does. |

The shipped set was the only set that passed every check: fills `#10303A`
(ink) and `#E9A23B` (amber) plus paper for the dark lockup, correct artwork in
the `.ico`/`.png` derivatives, and no stray text or font references.

### Colour

Tokens live in `src/app/globals.css` under `@theme`. The values were read from
the logo SVG fills and match the brief.

| Token        | Hex       | Role                                      | Contrast checked                     |
| ------------ | --------- | ----------------------------------------- | ------------------------------------ |
| `ink`        | `#10303A` | Text, dark sections                       | 12.37:1 on paper · 8.37:1 on stone   |
| `ink-2`      | `#1C4452` | Secondary headings, supporting copy       | 9.32:1 on paper · 8.45:1 on paper-2  |
| `paper`      | `#F5F1E8` | Page background                           | 12.37:1 on ink · 9.32:1 on ink-2     |
| `paper-2`    | `#ECE6D8` | Alternating bands                         | 11.21:1 with ink · 8.45:1 with ink-2 |
| `stone`      | `#CFC8B8` | Hairline borders, dividers                | 8.37:1 on ink (borders are non-text) |
| `muted`      | `#5B6B70` | Captions, metadata                        | 4.93:1 on paper (AA)                 |
| `amber`      | `#E9A23B` | CTAs, highlights, the lit window          | 6.44:1 with ink (button label)       |
| `amber-deep` | `#B97A14` | Non-text accent only                      | 3.18:1 on paper — never used as text |
| `brick`      | `#B5543A` | Errors, critical notices (borders, icons) | 4.34:1 on paper — never body text    |

Pairs that are _not_ used as text: `muted` on `paper-2` (4.46:1), `brick` on
`paper` (4.34:1), `amber` on `paper` (1.92:1) and `amber-deep` on `paper`
(3.18:1). The keyboard focus ring is amber with a 2 px ink offset: the ink band
carries 12.37:1 against paper and the amber ring 6.44:1 against ink, so the
indicator as a whole clears the 3:1 requirement.

### Type

| Family          | Role                          | Loading                                          |
| --------------- | ----------------------------- | ------------------------------------------------ |
| Fraunces        | Headings (variable, `opsz`)   | `next/font/google`, self-hosted, `display: swap` |
| Instrument Sans | Body and interface (variable) | `next/font/google`, self-hosted, `display: swap` |

Subsets `latin` + `latin-ext`. Scale is fluid (`clamp()`), from 16 px body to
`clamp(2.75rem, 6vw, 5.75rem)` for display with Fraunces `opsz` capped at 72.
Radii stay at 2/4/6 px; separation is done with 1 px `stone` hairlines, never
with shadows. Motion uses `cubic-bezier(0.22, 1, 0.36, 1)` at 150/300/600 ms,
and every transition is disabled under `prefers-reduced-motion: reduce`.

## Languages

Six locales: `nl` (default), `en`, `de`, `fr`, `it`, `es`. Every page is
statically generated for all six, with hreflang alternates and `x-default`.
`src/i18n/config.ts` is the single source of truth for locales, language names,
routes, time zone and format presets.

Read **[docs/i18n.md](docs/i18n.md)** for the architecture, the rules, and how
to add a string, a language or a route. Core vocabulary is fixed in
**[docs/i18n-glossary.md](docs/i18n-glossary.md)**.

The German, French, Italian and Spanish copy is written natively but **needs a
native review** before launch.

## Stack

Only what phase 1 uses. No component kit with a recognisable default look: Base
UI is headless and every style here is ours.

| Package                                           | Role                              | Why it is here                                                                     |
| ------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------- |
| `next` 16.5.0                                     | Framework                         | App Router, React Server Components, per-locale static generation.                 |
| `react` / `react-dom` 19.3.1                      | UI runtime                        | Required by Next 16.                                                               |
| `next-intl` 4.16.3                                | i18n and locale routing           | The only i18n/routing library: routing, ICU messages, formatters, metadata, proxy. |
| `@base-ui/react` 1.9.0                            | Headless Menu and Dialog          | Accessible focus trap, ESC, scroll lock and keyboard navigation without a look.    |
| `class-variance-authority` 0.7.1                  | Variant API                       | Typed `primary`/`secondary`/`ghost` variants for buttons and sections.             |
| `clsx` 2.1.1                                      | Conditional classes               | Tiny, no runtime styling engine.                                                   |
| `tailwind-merge` 3.7.3                            | Class conflict resolution         | Lets components accept a `className` override safely.                              |
| `lucide-react` 1.87.0                             | Icons (globe, menu, close, check) | Tree-shakeable SVG icons; no icon font, no emoji.                                  |
| `tailwindcss` 4.3.3                               | Utility CSS + tokens              | Design tokens live in CSS via `@theme`, so the palette is one file.                |
| `@tailwindcss/turbopack` 4.3.3                    | Tailwind CSS loader for Turbopack | Next 16 builds with Turbopack; this wires Tailwind v4 in.                          |
| `typescript` 5                                    | Types                             | `strict: true`; missing locales and keys fail to compile.                          |
| `eslint` 10 + `eslint-config-next`                | Linting                           | Flat config with Next's rules.                                                     |
| `eslint-plugin-i18next` 6.1.5                     | `no-literal-string`               | Flags hardcoded JSX text before it reaches a review.                               |
| `prettier` 3 + `prettier-plugin-tailwindcss`      | Formatting                        | One class order across the codebase.                                               |
| `tsx` 4.23                                        | Runs TypeScript scripts           | `scripts/check-i18n.ts` without a build step.                                      |
| `@formatjs/icu-messageformat-parser`              | ICU AST parser                    | Compares variables, tags and plural structure across locales.                      |
| `@types/node`, `@types/react`, `@types/react-dom` | Type packages                     | Required for TypeScript.                                                           |

## Structure

```
brand/              logo/, favicon/, colors.md, fonts.md
messages/           nl|en|de|fr|it|es.json
docs/               i18n.md, i18n-glossary.md
public/images/      static residential architecture photographs
scripts/            check-i18n.ts, i18n-allow-same.json
src/content/        company.ts (single source of truth for company facts)
src/app/[locale]/   layout.tsx, page.tsx, styleguide/page.tsx
src/app/            globals.css, icon.svg, favicon.ico, apple-icon.png
src/components/     Header, MobileMenu, LanguageSwitcher, Footer, Button, TextLink,
                    Container, Section, Eyebrow, Heading, Logo
src/i18n/           config, routing, navigation, messages, request, metadata
src/lib/            nav, site, color, utils
```
