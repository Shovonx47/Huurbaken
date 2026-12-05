import {defineConfig, devices} from '@playwright/test';

/**
 * Per-process overrides so the browser tests never touch real mail, real Supabase
 * or the values in `.env.local`. Next.js reads `.env.local` but never overwrites an
 * environment variable that is already set, so these win at runtime.
 */
export const TEST_ENV: Record<string, string> = {
  LEAD_STORAGE: 'file',
  LEAD_DATA_DIR: '.data/e2e',
  EMAIL_TRANSPORT: 'capture',
  SEND_CONFIRMATION_EMAIL: 'true',
  LEAD_FROM_EMAIL: 'hallo@huurbaken.nl',
  LEAD_NOTIFY_EMAIL: 'team@huurbaken.nl',
  IP_HASH_SECRET: 'e2e-test-ip-hash-secret-value-0123456789',
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
  TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA',
  LEAD_WEBHOOK_URL: 'http://127.0.0.1:4100/hook',
  LEAD_WEBHOOK_SECRET: 'e2e-webhook-secret-value',
};

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 2,
  retries: 0,
  timeout: 90_000,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:3000',
    trace: 'off',
    launchOptions: {
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
      ],
    },
  },
  projects: [
    {
      name: 'chromium',
      use: {...devices['Desktop Chrome']},
    },
  ],
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 --port 3000',
    url: 'http://127.0.0.1:3000/en',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {...(process.env as Record<string, string>), ...TEST_ENV},
  },
});
