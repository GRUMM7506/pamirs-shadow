import { defineConfig } from '@playwright/test';

// Используем установленный Chrome (channel: 'chrome'), чтобы ничего не скачивать за пределы проекта.
// E2E_PORT — свой порт для параллельных прогонов из разных рабочих копий (иначе чужой сервер «переиспользуется»).
const PORT = Number(process.env.E2E_PORT ?? 4173);
const BASE = `http://localhost:${PORT}`;
// Редактор игры в сборку не входит: его тесты идут на сервере разработки (порт рядом),
// а «сохранить в игру» пишет во временный файл, не в src/mod/game.json.
const EDITOR_PORT = PORT + 1000;
process.env.EDITOR_URL = `http://127.0.0.1:${EDITOR_PORT}`;
process.env.PAMIR_PACK_FILE ??= `test-results/game-${EDITOR_PORT}.json`;
export default defineConfig({
  testDir: 'e2e',
  timeout: 240_000,
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  use: { channel: 'chrome', baseURL: BASE, viewport: { width: 960, height: 540 } },
  webServer: [
    {
      command: `npx vite preview --port ${PORT} --strictPort`,
      port: PORT,
      reuseExistingServer: true,
    },
    {
      command: `npx vite --host 127.0.0.1 --port ${EDITOR_PORT} --strictPort`,
      url: `http://127.0.0.1:${EDITOR_PORT}/editor.html`,
      reuseExistingServer: true,
      env: { PAMIR_PACK_FILE: process.env.PAMIR_PACK_FILE },
    },
  ],
});
