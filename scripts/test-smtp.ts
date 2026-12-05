/**
 * SMTP connectivity & test email verification script.
 * Usage: `npm run smtp:test`
 * Loads `.env.local` without ever logging SMTP_PASS or credentials.
 */

import {existsSync} from 'node:fs';
import {join} from 'node:path';

import nodemailer from 'nodemailer';

function loadEnvLocal() {
  const envPath = join(process.cwd(), '.env.local');
  if (existsSync(envPath) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envPath);
  }
}

async function main() {
  loadEnvLocal();

  const host = process.env.SMTP_HOST?.trim();
  const port = Number.parseInt(process.env.SMTP_PORT?.trim() ?? '', 10);
  const secure = (process.env.SMTP_SECURE?.trim() ?? 'true') === 'true';
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  const from = process.env.LEAD_FROM_EMAIL?.trim();
  const to = process.env.LEAD_NOTIFY_EMAIL?.trim();

  if (!host || !Number.isFinite(port) || !user || !pass || !from || !to) {
    console.error(
      'SMTP test aborted: required SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, LEAD_FROM_EMAIL or LEAD_NOTIFY_EMAIL is missing.',
    );
    process.exitCode = 1;
    return;
  }

  if (from.toLowerCase() !== user.toLowerCase()) {
    console.error('SMTP test aborted: LEAD_FROM_EMAIL must equal SMTP_USER for Gmail SMTP.');
    process.exitCode = 1;
    return;
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {user, pass},
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  try {
    await transporter.verify();
    await transporter.sendMail({
      from: `"Huurbaken" <${from}>`,
      to,
      subject: 'Huurbaken SMTP verification',
      text: 'Huurbaken SMTP transport verification passed cleanly.',
    });
    console.log('OK');
  } catch (err) {
    const safeMsg = err instanceof Error ? err.message : 'SMTP verification failed';
    // Ensure password is never echoed even if present inside an error detail
    const sanitized = pass ? safeMsg.split(pass).join('[REDACTED]') : safeMsg;
    console.error(`SMTP verification failed: ${sanitized}`);
    process.exitCode = 1;
  } finally {
    transporter.close();
  }
}

main();
