import { defineConfig } from '@playwright/test';

// Используем установленный Chrome (channel: 'chrome'), чтобы ничего не скачивать за пределы проекта.
// E2E_PORT — свой порт для параллельных прогонов из разных рабочих копий (иначе чужой сервер «переиспользуется»).
const PORT = Number(process.env.E2E_PORT ?? 4173);
const BASE = `http://localhost:${PORT}`;
export default defineConfig({
  testDir: 'e2e',
  timeout: 240_000,
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  use: { channel: 'chrome', baseURL: BASE, viewport: { width: 960, height: 540 } },
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: true,
  },
});
