import {notFound} from 'next/navigation';

/**
 * Any path below a known locale that matches no page renders the localized
 * `not-found.tsx` with the locale layout (header, footer, correct `lang`, 404).
 * Without this catch-all Next.js falls back to the global 404.
 */
export default function CatchAllPage() {
  notFound();
}
