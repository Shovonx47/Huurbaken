import {defineConfig} from '@playwright/test';

import {TEST_ENV} from './playwright.config';

/**
 * Cross-browser smoke suite. It uses its own build data directory so it can
 * run next to (or after) the main and Phase 4 suites without sharing leads.
 *
 * Usage: npm run test:cross-browser
 */
export default defineConfig({
  testDir: './tests',
  testMatch: /cross-browser\.spec\.ts/,
  fullyParallel: false,
  // One at a time: the form has a signed 3-second minimum fill time, and a
  // loaded server can resolve the start token late when six browsers race.
  workers: 1,
  retries: 0,
  timeout: 120_000,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:3001',
    trace: 'off',
  },
  projects: [
    {
      name: 'chromium-desktop',
      use: {browserName: 'chromium', viewport: {width: 1440, height: 900}},
    },
    {
      name: 'firefox-desktop',
      use: {browserName: 'firefox', viewport: {width: 1440, height: 900}},
    },
    {
      name: 'webkit-desktop',
      use: {browserName: 'webkit', viewport: {width: 1440, height: 900}},
    },
    {
      name: 'chromium-mobile',
      use: {
        browserName: 'chromium',
        viewport: {width: 390, height: 844},
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      },
    },
    {
      name: 'firefox-mobile',
      use: {
        browserName: 'firefox',
        viewport: {width: 390, height: 844},
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      },
    },
    {
      name: 'webkit-mobile',
      use: {
        browserName: 'webkit',
        viewport: {width: 390, height: 844},
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      },
    },
  ],
  webServer: {
    // Its own port so it never reuses a main-suite server with a different
    // data directory.
    command: 'npm run start -- --hostname 127.0.0.1 --port 3001',
    url: 'http://127.0.0.1:3001/en',
    reuseExistingServer: false,
    timeout: 120_000,
    env: {...(process.env as Record<string, string>), ...TEST_ENV, LEAD_DATA_DIR: '.data/cross-browser'},
  },
});
