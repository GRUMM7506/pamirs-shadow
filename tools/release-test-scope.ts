/** Historical diagnostics are a positive, reviewed list, not "whatever failed".
 * Unlisted tests (including new tests) always belong to the public release suite. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

interface Scope { native: string[]; browser: [string, string][]; mustRemainPublic: [string, string][] }
const scope = JSON.parse(readFileSync(new URL('./release-fixtures/archived-169-test-scope.json', import.meta.url), 'utf8')) as Scope;
const [category, population, ...rest] = process.argv.slice(2);
assert(['native', 'browser', 'native-inventory', 'browser-inventory'].includes(category ?? ''), 'Choose native, browser or either inventory');
assert(['public', 'archive169'].includes(population ?? ''), 'Choose public or archive169');
assert.equal(new Set(scope.native).size, scope.native.length);
assert.equal(new Set(scope.browser.map(([id]) => id)).size, scope.browser.length);
assert.equal(new Set(scope.browser.map(([, selector]) => selector)).size, scope.browser.length);
assert(scope.native.length && scope.browser.length && scope.mustRemainPublic.length);
for (const file of scope.native) {
  assert(/^tests\/[A-Za-z0-9-]+\.test\.ts$/.test(file) && existsSync(file), file);
  assert.match(readFileSync(file, 'utf8'), /^import '.\/helpers\/archive169';/m, file + ': not an explicit archive fixture');
}
const historicalIDs = new Set(scope.browser.map(([id]) => id));
const historicalNames = new Set(scope.browser.map(([, name]) => name));
for (const [id, name] of scope.mustRemainPublic) assert(!historicalIDs.has(id) && !historicalNames.has(name), name);
const forbidden = ['--exclude', '--test-list', '--test-list-invert', '--grep', '--grep-invert', '--project', '--passWithNoTests'];
assert(!rest.some(arg => forbidden.includes(arg.split('=')[0])), 'Cannot override the declared population');
const directory = mkdtempSync(join(tmpdir(), 'pamir-scope-'));
const vitest = resolve('node_modules/vitest/vitest.mjs');
const playwright = resolve('node_modules/playwright/cli.js');
const listed = (args: string[]): string[] => {
  const output = join(directory, 'vitest-file-list.json');
  const run = spawnSync(process.execPath, [vitest, 'list', '--filesOnly', '--json', output, ...args], {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
  assert.equal(run.status, 0, run.error?.message ?? run.stderr);
  const rows = JSON.parse(readFileSync(output, 'utf8')) as (string | {file: string})[];
  return rows.map(row => {
    const file = typeof row === 'string' ? row : row.file;
    return relative(process.cwd(), resolve(file)).replaceAll('\\', '/');
  }).sort();
};
interface BrowserSuite { suites?: BrowserSuite[]; specs?: { id: string; tests: {projectId: string}[] }[] }
const browserIDs = (args: string[]): string[] => {
  const output = join(directory, 'browser-file-list.json');
  rmSync(output, {force: true});
  const run = spawnSync(process.execPath, [playwright, 'test', '--list', '--reporter=json', ...args], {
    encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: {...process.env, PLAYWRIGHT_JSON_OUTPUT_FILE: output},
  });
  const report = existsSync(output) ? JSON.parse(readFileSync(output, 'utf8')) as BrowserSuite & {errors?: unknown[]} : undefined;
  assert.equal(run.status, 0, JSON.stringify(report?.errors) + (run.error?.message ?? run.stderr));
  assert(report && !report.errors?.length, 'Playwright collection failed');
  const flatten = (suite: BrowserSuite): string[] => [
    ...(suite.specs ?? []).map(spec => {
      assert.equal(spec.tests.length, 1, 'A new Playwright project requires review of the archival ID ledger');
      return spec.id;
    }),
    ...(suite.suites ?? []).flatMap(flatten),
  ];
  const rows = flatten(report).sort();
  assert.equal(new Set(rows).size, rows.length, 'Duplicate Playwright ID');
  return rows;
};
const archive = [...scope.native].sort();
const withoutArchive = archive.flatMap(file => ['--exclude', file]);
try {
  const selector = join(directory, 'archived169-tests.txt');
  writeFileSync(selector, scope.browser.map(([, description]) => description).join('\n') + '\n');
  if (category === 'browser-inventory') {
    const all = browserIDs([]);
    const archived = browserIDs(['--test-list', selector]);
    const playable = browserIDs(['--test-list-invert', selector]);
    assert.deepEqual(archived, [...historicalIDs].sort(), 'Unknown, renamed, or silently missing archived case');
    assert.equal(new Set([...archived, ...playable]).size, archived.length + playable.length, 'The selections overlap');
    assert.deepEqual([...archived, ...playable].sort(), all, 'Every discovered scenario must run somewhere');
    for (const [id, name] of scope.mustRemainPublic) assert(playable.includes(id), name + ': mixed-file public case lost');
    console.log('Browser cases:', all.length, '=', playable.length, 'public +', archived.length, 'historical; disjoint and exhaustive');
  } else if (category === 'native-inventory') {
    const all = listed([]);
    const publicFiles = listed(withoutArchive);
    const historicFiles = listed(archive);
    assert.deepEqual(historicFiles, archive, 'Archive selectors must pick only those exact files');
    assert.equal(new Set([...publicFiles, ...historicFiles]).size, publicFiles.length + historicFiles.length, 'Duplicate file');
    assert.deepEqual([...publicFiles, ...historicFiles].sort(), all, 'Do not drop any discovered native suite');
    assert(publicFiles.includes('tests/world.test.ts'), 'The actual Classic95 world must stay public');
    console.log('Native files:', all.length, '=', publicFiles.length, 'public +', historicFiles.length, 'historical; disjoint and exhaustive');
  } else {
    const cmd = category === 'native'
      ? [vitest, 'run', ...(population === 'archive169' ? archive : withoutArchive), ...rest]
      : [playwright, 'test', population === 'archive169' ? '--test-list' : '--test-list-invert', selector, ...rest];
    const run = spawnSync(process.execPath, cmd, {stdio: 'inherit'});
    if (run.error) throw run.error;
    process.exitCode = run.status ?? 1;
  }
} finally {
  rmSync(directory, {recursive: true, force: true});
}
