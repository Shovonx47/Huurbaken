# Huurbaken Project Rules

These rules apply across every phase of the site.

1. **Real-company voice on the public site**: Never mention fiction, test data, placeholders, demos, lorem ipsum, or build phases in messages, components, metadata, Open Graph tags, or JSON-LD. The single sentence in `README.md` is the only exception.
2. **Centralized company facts**: Legal name (Huurbaken GmbH, Berlin), address, phone, email, commercial-register and VAT details, offer turnaround, closing window, and commission live only in `src/content/company.ts`. Inject them into translated messages as ICU variables; never hardcode numbers or contact details inside `messages/*.json` or components.
3. **Plain, human copy**: Write naturally in formal register (`u`, `Sie`, `vous`, `Lei`, `usted`) using concrete numbers and German property terms (`Mietvertrag`, `Notar`, `Grundbuch`, `Nettokaltmiete`, `Eigentumswohnung`, `Mehrfamilienhaus`) and the statutory succession rule `§ 566 BGB` (non-breaking spaces after `§` and before the code, injected through `{section}`). Never use em dashes (U+2014), filler words, or stock phrases (`seamless`, `tailor`, `tailored`, `journey`, `unlock`, `elevate`, `leverage`, `hassle-free`, `game-changing`, `cutting-edge`, `whether you are`). `npm run i18n:check` enforces the banned-term and em-dash guards across all six locales.
4. **Logo restraint**: Keep the Huurbaken logo and symbol strictly in the header, footer, and favicon (plus the internal styleguide documentation). Never repeat the symbol as a hero illustration, card icon, or decorative tile.
5. **Photography and alt text**: Store photography in `public/images/`, resized cleanly under 500 KB, and import images statically with `next/image`. Add no photo credits, captions, or attribution files anywhere. Every image has natural, descriptive alt text in the `images` namespace across all six `messages/*.json` files.
6. **Centralized i18n and design tokens**: Keep locales, metadata, and route definitions in `src/i18n/config.ts` and design tokens in `src/app/globals.css`. Run `npm run lint`, `npm run typecheck`, `npm run i18n:check`, and `npm run build` before committing.
7. **Motion and 3D restraint**: Animate strictly `transform`, `opacity`, and `clip-path` (never `width`, `height`, `top`, or `left`). Every animation and 3D canvas needs a full reduced-motion path (honouring both OS `prefers-reduced-motion` and the footer Reduce motion toggle). No animation without an architectural purpose tied to "the light left on". Keep GSAP for timelines/scroll/text splitting, `motion` for UI component state, and R3F `useFrame` with `maath` damping strictly inside lazy 3D chunks; never mix two libraries on the same property. Keep initial route JS within ~60 KB gzip of the Phase 2 baseline (`three`, R3F, `drei`, and postprocessing load strictly in lazy chunks).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
