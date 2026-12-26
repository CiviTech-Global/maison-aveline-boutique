import { defineConfig, devices } from '@playwright/test';

// Two shops are tested: the full one (API and storefront from one server, embedded Postgres), and the
// browse-only copy that GitHub Pages serves under /<repo>. Build both first: npm run build:e2e
const FULL = 'http://localhost:4100', PAGES = 'http://localhost:4200/maison-aveline-boutique/';
export default defineConfig({
  testDir: 'e2e', fullyParallel: true, retries: process.env.CI ? 1 : 0, workers: 2, timeout: 40_000, reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'line',
  // CI uses Playwright's own browser. Locally, PW_CHANNEL=chrome uses the installed one.
  use: { trace: 'retain-on-failure', channel: process.env.PW_CHANNEL || undefined, launchOptions: { args: ['--enable-unsafe-swiftshader'] } },
  projects: [
    { name: 'full', testMatch: /(shop|account)\.spec/, use: { ...devices['Desktop Chrome'], baseURL: FULL } },
    { name: 'full-phone', testMatch: /shop\.spec/, use: { ...devices['Pixel 7'], baseURL: FULL } },
    { name: 'pages', testMatch: /pages\.spec/, use: { ...devices['Desktop Chrome'], baseURL: PAGES } },
    { name: 'quality', testMatch: /quality\.spec/, use: { ...devices['Desktop Chrome'], baseURL: FULL } },
  ],
  // Set E2E_SERVERS_UP when both servers are already running, to run several projects at the same time.
  webServer: process.env.E2E_SERVERS_UP ? undefined : [
    { command: 'node e2e/shop-server.ts', url: `${FULL}/api/health`, reuseExistingServer: !process.env.CI },
    { command: 'node e2e/static-server.mjs apps/web/dist-pages /maison-aveline-boutique 4200', url: PAGES, reuseExistingServer: !process.env.CI },
  ],
});
