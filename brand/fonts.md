# Brand Typography

Both families are loaded from Google Fonts via `next/font/google` in `src/app/[locale]/layout.tsx` (self-hosted at build time, `display: swap`, `latin` and `latin-ext` subsets) and distributed under the **SIL Open Font License (OFL)**.

## Font Families

| Family              | Role                                            | CSS Variable                             | Fallback Stack                                                    | Licence                   |
| ------------------- | ----------------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------- | ------------------------- |
| **Fraunces**        | Display headlines, section titles, subheadings  | `--font-fraunces` (`--font-display`)     | `ui-serif, Georgia, 'Times New Roman', serif`                     | SIL Open Font License 1.1 |
| **Instrument Sans** | Body copy, navigation, buttons, forms, captions | `--font-instrument-sans` (`--font-sans`) | `ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif` | SIL Open Font License 1.1 |

## Scale and Token Rules (`src/app/globals.css`)

- **Display (`--text-display`)**: `clamp(2.75rem, 6vw, 5.75rem)`, line-height `1.05`, letter-spacing `-0.015em`, word-spacing `0.06em`, weight `400`.
- **Title / h2 (`--text-title`)**: `clamp(1.875rem, calc(var(--text-display) * 0.6), 3.45rem)`, line-height `1.08`, letter-spacing `-0.012em`, word-spacing `0.03em`, weight `400`.
- **Heading / h3 (`--text-heading`)**: `clamp(1.375rem, calc(var(--text-display) * 0.36), 2.125rem)`, line-height `1.15`, letter-spacing `-0.008em`, word-spacing `0.03em`, weight `500`.
- **Optical sizing cap**: `.font-display` sets `font-optical-sizing: none` and `font-variation-settings: 'opsz' 72` so Fraunces never stretches its stroke contrast into hairline territory at large display sizes.
- **Lead / Body / Small / Eyebrow**: Instrument Sans from `0.75rem` eyebrow (`0.16em` tracking, uppercase) through `1rem` body (`1.6` line-height) up to `clamp(1.0625rem, 0.98rem + 0.4vw, 1.375rem)` lead.
