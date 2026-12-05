import type {Thing, WithContext} from 'schema-dts';

import {serializeJsonLd} from '@/lib/jsonld';

type JsonLdProps<T extends Thing> = {
  data: WithContext<T>;
};

/**
 * Renders structured JSON-LD metadata using a native <script> tag as
 * recommended by Next.js. `serializeJsonLd` escapes `<` and line separators.
 */
export function JsonLd<T extends Thing>({data}: JsonLdProps<T>) {
  return (
    <script
      type="application/ld+json"
      // Safe serialized JSON-LD with `<` escaped via serializeJsonLd().
      dangerouslySetInnerHTML={{__html: serializeJsonLd(data)}}
    />
  );
}
