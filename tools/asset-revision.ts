import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Весь src, включая helpers генераторов и shipped pack: старые PNG не подменяют новый код. */
export function assetRevision(root = process.cwd()): string {
  const hash = createHash('sha256').update('pamir-sprites-v1\0');
  const files: string[] = [];
  function walk(dir: string): void {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(dir, e.name);
      if (e.isDirectory()) walk(path);
      else if (e.name.endsWith('.ts') || e.name.endsWith('.json')) files.push(path);
    }
  }
  // Generated PNG находятся в public/generated и сюда не попадают. Версии инструментов
  // и код экспорта также участвуют в ключе; случайные переменные окружения — нет.
  walk(join(root, 'src'));
  files.push(...['package-lock.json', 'tools/asset-revision.ts', 'tools/bake-entry.ts', 'tools/bake-assets.ts'].map((path) => join(root, path)));
  for (const path of files) { hash.update(relative(root, path).replaceAll('\\', '/')); hash.update(readFileSync(path)); }
  return hash.digest('hex').slice(0, 20);
}
