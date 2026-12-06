import { defineConfig } from '@playwright/test';

// Используем установленный Chrome (channel: 'chrome'), чтобы ничего не скачивать за пределы проекта.
export default defineConfig({
  testDir: 'e2e',
  timeout: 240_000,
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  use: { channel: 'chrome', baseURL: 'http://localhost:4173', viewport: { width: 960, height: 540 } },
  webServer: { command: 'npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: true },
});
