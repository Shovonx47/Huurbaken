import {createEnv} from '@t3-oss/env-nextjs';
import {z} from 'zod';

const optionalTrimmed = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : undefined;
  });

/**
 * Public client-safe environment variables validated via @t3-oss/env-nextjs.
 * Optional integrations default cleanly to `undefined` when omitted.
 */
export const clientEnv = createEnv({
  client: {
    NEXT_PUBLIC_SITE_URL: optionalTrimmed,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: optionalTrimmed,
    NEXT_PUBLIC_WHATSAPP_NUMBER: optionalTrimmed,
    NEXT_PUBLIC_GTM_ID: optionalTrimmed,
  },
  experimental__runtimeEnv: {
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
    NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
    NEXT_PUBLIC_GTM_ID: process.env.NEXT_PUBLIC_GTM_ID,
  },
  emptyStringAsUndefined: true,
});
