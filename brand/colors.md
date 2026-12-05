# Brand Colours

All colour tokens live in `src/app/globals.css` under `@theme` and match the fills in the logo SVGs (`brand/logo/`).

| Name       | Hex       | CSS Token            | Role                                                    | Contrast Notes                                                                                       |
| ---------- | --------- | -------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Ink        | `#10303A` | `--color-ink`        | Primary text, headings, dark band backgrounds           | 12.37:1 on `paper` (AAA), 11.21:1 on `paper-2` (AAA), 8.37:1 with `stone`                            |
| Ink 2      | `#1C4452` | `--color-ink-2`      | Secondary headings and supporting body copy             | 9.32:1 on `paper` (AAA), 8.45:1 on `paper-2` (AAA)                                                   |
| Paper      | `#F5F1E8` | `--color-paper`      | Primary page background and text on `ink`               | 12.37:1 on `ink` (AAA)                                                                               |
| Paper 2    | `#ECE6D8` | `--color-paper-2`    | Alternating band and quiet surface background           | 11.21:1 with `ink` (AAA), 8.45:1 with `ink-2` (AAA)                                                  |
| Stone      | `#CFC8B8` | `--color-stone`      | 1px hairline borders, dividers, secondary text on `ink` | 8.37:1 on `ink` (AAA); 1.48:1 on `paper` (non-text structural hairline only)                         |
| Muted      | `#5B6B70` | `--color-muted`      | Captions, labels, metadata on `paper`                   | 4.93:1 on `paper` (AA normal text); 4.46:1 on `paper-2` (below 4.5:1, avoid small text on `paper-2`) |
| Amber      | `#E9A23B` | `--color-amber`      | Primary CTAs, focus highlight, lit window accent        | 6.44:1 with `ink` (AA large & normal); 1.92:1 on `paper` (never use as text on light backgrounds)    |
| Amber Deep | `#B97A14` | `--color-amber-deep` | Non-text accents and indicators                         | 3.18:1 on `paper` (passes 3:1 UI/large threshold, never use for body text)                           |
| Brick      | `#B5543A` | `--color-brick`      | Error borders, critical indicators, icons               | 4.34:1 on `paper` (non-text/borders only, pair with `ink` for error copy)                            |

## Keyboard Focus Ring

The `:focus-visible` rule draws a `2px` `amber` outline with a `2px` offset filled by an `ink` box-shadow (`#10303A`). Because `ink` carries `12.37:1` against `paper` and `amber` carries `6.44:1` against `ink`, the combined focus indicator clears WCAG 2.2 AA (`3:1`) against every surface.
