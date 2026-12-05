import 'server-only';

import {createEnv} from '@t3-oss/env-nextjs';
import {z} from 'zod';

const optionalTrimmed = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : undefined;
  });

const booleanString = (fallback: boolean) =>
  z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? fallback : value === 'true'));

const serverSchema = {
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  SMTP_HOST: optionalTrimmed,
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_SECURE: booleanString(true),
  SMTP_USER: optionalTrimmed,
  SMTP_PASS: optionalTrimmed,
  LEAD_FROM_EMAIL: optionalTrimmed,
  LEAD_NOTIFY_EMAIL: optionalTrimmed,
  SEND_CONFIRMATION_EMAIL: booleanString(true),
  EMAIL_TRANSPORT: z.enum(['smtp', 'capture']).default('smtp'),
  LEAD_STORAGE: z.enum(['file', 'supabase']).default('file'),
  LEAD_DATA_DIR: optionalTrimmed,
  IP_HASH_SECRET: optionalTrimmed,
  TURNSTILE_SECRET_KEY: optionalTrimmed,
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: optionalTrimmed,
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: optionalTrimmed,
  LEAD_WEBHOOK_URL: z.string().url().optional(),
  LEAD_WEBHOOK_SECRET: optionalTrimmed,
};

const clientSchema = {
  // Optional canonical origin; never required, so a missing value cannot fail a build.
  NEXT_PUBLIC_SITE_URL: optionalTrimmed,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: optionalTrimmed,
  NEXT_PUBLIC_WHATSAPP_NUMBER: optionalTrimmed,
  NEXT_PUBLIC_GTM_ID: optionalTrimmed,
};

export type ValidatedServerEnv = {
  nodeEnv: 'development' | 'test' | 'production';
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
  leadFromEmail: string;
  leadNotifyEmail: string;
  sendConfirmationEmail: boolean;
  emailTransport: 'smtp' | 'capture';
  leadStorage: 'file' | 'supabase';
  leadDataDir?: string;
  ipHashSecret: string;
  turnstileSiteKey: string;
  turnstileSecretKey: string;
  supabaseUrl?: string;
  supabaseServiceRoleKey?: string;
  upstashRedisRestUrl?: string;
  upstashRedisRestToken?: string;
  leadWebhookUrl?: string;
  leadWebhookSecret?: string;
  whatsappNumber?: string;
  gtmId?: string;
  siteUrl?: string;
};

export type ServerEnvResult =
  | {ok: true; env: ValidatedServerEnv}
  | {ok: false; missingOrInvalid: string[]; reason: string};

function collectValidationFailure(issues: readonly {path?: readonly unknown[]}[]): string[] {
  const names = new Set<string>();
  for (const issue of issues) {
    const rawKey = issue.path?.[0];
    const key =
      typeof rawKey === 'object' && rawKey !== null && 'key' in rawKey
        ? (rawKey as {key: PropertyKey}).key
        : rawKey;
    if (key !== undefined && key !== null) {
      names.add(String(key));
    }
  }
  return [...names];
}

/**
 * Validates server and shared public environment variables using @t3-oss/env-nextjs + Zod.
 * Returns structured diagnostics naming keys only (never secret values) so handlers can fail closed gracefully.
 */
export function getServerEnv(): ServerEnvResult {
  const invalidKeys: string[] = [];

  let rawEnv: ReturnType<typeof createEnv<typeof serverSchema, typeof clientSchema>>;
  try {
    rawEnv = createEnv({
      server: serverSchema,
      client: clientSchema,
      experimental__runtimeEnv: {
        NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
        NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
        NEXT_PUBLIC_GTM_ID: process.env.NEXT_PUBLIC_GTM_ID,
      },
      emptyStringAsUndefined: true,
      onValidationError(issues) {
        invalidKeys.push(...collectValidationFailure(issues));
        throw new Error(`Invalid environment configuration: ${invalidKeys.join(', ')}`);
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Environment schema validation failed';
    return {
      ok: false,
      missingOrInvalid: invalidKeys,
      reason: message,
    };
  }

  const missing: string[] = [];
  if (!rawEnv.IP_HASH_SECRET) missing.push('IP_HASH_SECRET');
  if (!rawEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY) missing.push('NEXT_PUBLIC_TURNSTILE_SITE_KEY');
  if (!rawEnv.TURNSTILE_SECRET_KEY) missing.push('TURNSTILE_SECRET_KEY');

  if (rawEnv.LEAD_STORAGE === 'supabase') {
    if (!rawEnv.SUPABASE_URL) missing.push('SUPABASE_URL');
    if (!rawEnv.SUPABASE_SERVICE_ROLE_KEY) missing.push('SUPABASE_SERVICE_ROLE_KEY');
  }

  const usesSmtp = rawEnv.EMAIL_TRANSPORT === 'smtp';
  if (usesSmtp) {
    if (!rawEnv.SMTP_HOST) missing.push('SMTP_HOST');
    if (!rawEnv.SMTP_PORT) missing.push('SMTP_PORT');
    if (!rawEnv.SMTP_USER) missing.push('SMTP_USER');
    if (!rawEnv.SMTP_PASS) missing.push('SMTP_PASS');
    if (!rawEnv.LEAD_FROM_EMAIL) missing.push('LEAD_FROM_EMAIL');
    if (!rawEnv.LEAD_NOTIFY_EMAIL) missing.push('LEAD_NOTIFY_EMAIL');
  }

  // Gmail SMTP sends strictly as the authenticated account: enforce matching address.
  if (
    usesSmtp &&
    rawEnv.SMTP_USER &&
    rawEnv.LEAD_FROM_EMAIL &&
    rawEnv.LEAD_FROM_EMAIL.toLowerCase() !== rawEnv.SMTP_USER.toLowerCase()
  ) {
    missing.push('LEAD_FROM_EMAIL_MUST_MATCH_SMTP_USER');
  }

  if (missing.length > 0) {
    return {
      ok: false,
      missingOrInvalid: missing,
      reason: `Missing or inconsistent server env configuration: ${missing.join(', ')}`,
    };
  }

  return {
    ok: true,
    env: {
      nodeEnv: rawEnv.NODE_ENV,
      smtpHost: rawEnv.SMTP_HOST ?? 'localhost',
      smtpPort: rawEnv.SMTP_PORT ?? 465,
      smtpSecure: rawEnv.SMTP_SECURE,
      smtpUser: rawEnv.SMTP_USER ?? 'capture@huurbaken.de',
      smtpPass: rawEnv.SMTP_PASS ?? '',
      leadFromEmail: rawEnv.LEAD_FROM_EMAIL ?? rawEnv.SMTP_USER ?? 'hallo@huurbaken.de',
      leadNotifyEmail: rawEnv.LEAD_NOTIFY_EMAIL ?? 'hallo@huurbaken.de',
      sendConfirmationEmail: rawEnv.SEND_CONFIRMATION_EMAIL,
      emailTransport: rawEnv.EMAIL_TRANSPORT,
      leadStorage: rawEnv.LEAD_STORAGE,
      leadDataDir: rawEnv.LEAD_DATA_DIR,
      ipHashSecret: rawEnv.IP_HASH_SECRET!,
      turnstileSiteKey: rawEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY!,
      turnstileSecretKey: rawEnv.TURNSTILE_SECRET_KEY!,
      supabaseUrl: rawEnv.SUPABASE_URL,
      supabaseServiceRoleKey: rawEnv.SUPABASE_SERVICE_ROLE_KEY,
      upstashRedisRestUrl: rawEnv.UPSTASH_REDIS_REST_URL,
      upstashRedisRestToken: rawEnv.UPSTASH_REDIS_REST_TOKEN,
      leadWebhookUrl: rawEnv.LEAD_WEBHOOK_URL,
      leadWebhookSecret: rawEnv.LEAD_WEBHOOK_SECRET,
      whatsappNumber: rawEnv.NEXT_PUBLIC_WHATSAPP_NUMBER,
      gtmId: rawEnv.NEXT_PUBLIC_GTM_ID,
      siteUrl: rawEnv.NEXT_PUBLIC_SITE_URL,
    },
  };
}
