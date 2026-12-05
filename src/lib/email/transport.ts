import 'server-only';

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

import nodemailer, { type Transporter } from 'nodemailer';
import type Mail from 'nodemailer/lib/mailer';
import type SMTPPool from 'nodemailer/lib/smtp-pool';

import { COMPANY } from '@/content/company';
import type { ValidatedServerEnv } from '@/lib/env';
import { stripHeaderControlChars } from '@/lib/leads/security';
import { resolveDataDirectory } from '@/lib/leads/storage';

let pooledTransporter: Transporter<SMTPPool.SentMessageInfo> | null = null;
let cachedTransportKey = '';

function getSmtpTransporter(
  env: ValidatedServerEnv,
): Transporter<SMTPPool.SentMessageInfo> {
  const cacheKey = `${env.smtpHost}:${env.smtpPort}:${String(env.smtpSecure)}:${env.smtpUser}`;
  if (!pooledTransporter || cachedTransportKey !== cacheKey) {
    pooledTransporter = nodemailer.createTransport({
      pool: true,
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
    cachedTransportKey = cacheKey;
  }
  return pooledTransporter;
}

export type EmailDispatchInput = {
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
  reference: string;
  kind: 'notification' | 'confirmation';
};

/**
 * Dispatches transactional mail via pooled Gmail/SMTP in Node.js runtime, or captures
 * structured JSON messages to `.data/outbox/` when `EMAIL_TRANSPORT=capture` (test-only).
 */
export async function sendMail(
  input: EmailDispatchInput,
  env: ValidatedServerEnv,
): Promise<void> {
  const message: Mail.Options = {
    from: `"${COMPANY.brandName}" <${stripHeaderControlChars(env.leadFromEmail)}>`,
    to: stripHeaderControlChars(input.to),
    ...(input.replyTo ? { replyTo: stripHeaderControlChars(input.replyTo) } : {}),
    subject: stripHeaderControlChars(input.subject),
    html: input.html,
    text: input.text,
  };

  if (env.emailTransport === 'capture') {
    // Test-only transport: serialize email via nodemailer's jsonTransport to disk without sending real mail.
    const jsonTransport = nodemailer.createTransport({ jsonTransport: true });
    const info = await jsonTransport.sendMail(message);
    const outboxDir = path.join(resolveDataDirectory(env), 'outbox');
    await fs.mkdir(outboxDir, { recursive: true });
    const fileName = `${Date.now()}-${input.reference}-${input.kind}-${crypto.randomUUID().slice(0, 8)}.json`;
    const record = {
      capturedAt: new Date().toISOString(),
      kind: input.kind,
      reference: input.reference,
      envelope: info.envelope,
      message: typeof info.message === 'string' ? JSON.parse(info.message) : info.message,
    };
    await fs.writeFile(path.join(outboxDir, fileName), JSON.stringify(record, null, 2), 'utf8');
    console.info(`Email captured (${input.kind}, ${input.reference})`);
    return;
  }

  const transporter = getSmtpTransporter(env);
  await transporter.sendMail(message);
  console.info(`Email sent (${input.kind}, ${input.reference})`);
}
