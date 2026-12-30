/** Verify the shipped browser shell, entry bundle and worker agree about this exact build. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(path, 'utf8');
const html=read('dist/index.html'), sw=read('dist/sw.js');
const cache=/name="pamir-cache" content="(pamir-[a-f0-9]{10})"/.exec(html)?.[1];
const entry=/src="\.\/(assets\/[\w.-]+\.js)"/.exec(html)?.[1];
assert.ok(cache && entry, 'missing shell cache marker or entry point');
assert.ok(sw.includes("const CACHE = '"+cache+"';") && sw.includes(JSON.stringify('./'+entry)), 'worker does not belong to this shell');
const bundle=read('dist/'+entry);
const {version}=JSON.parse(read('package.json')) as {version:string};
const sha=process.env.GITHUB_SHA;
assert.ok(sha && /^[a-f0-9]{40}$/.test(sha), 'expected exact GitHub source SHA');
const stamp=/\bbuild:\{version:(['"`])([^'"`]+)\1,commit:(['"`])([0-9a-f]{7})\3\}/.exec(bundle);
assert.ok(stamp, 'missing emitted performance build identity');
assert.equal(stamp[2], version, 'wrong release version');
assert.equal(stamp[4], sha.slice(0,7), 'wrong release source stamp');
console.log(version+' @ '+sha+'; '+cache+'; '+entry);
