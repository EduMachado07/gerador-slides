import { defineConfig } from '@playwright/test';
import { TARGET } from './tests/e2e/helpers/targets';

// CUIDADO: use sempre o canal `chrome`. O Chromium do Playwright não tem encoder H.264 (regra 11).
const servers = [
  { command: 'node tests/e2e/servers/v51-server.mjs 4174', url: 'http://localhost:4174/', reuseExistingServer: !process.env.CI },
];
if (TARGET === 'app') {
  servers.push(
    { command: 'npm run build && npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/', reuseExistingServer: !process.env.CI },
    { command: 'npx vite --port 5173 --strictPort', url: 'http://localhost:5173/', reuseExistingServer: !process.env.CI },
  );
}

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 180_000,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    channel: 'chrome',
    viewport: { width: 1400, height: 900 },
    acceptDownloads: true,
    launchOptions: { args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  webServer: servers,
});
