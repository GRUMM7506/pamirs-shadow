import { URL } from 'node:url';
import process from 'node:process';
import console from 'node:console';
// Read-only handoff for GitHub checkouts. No npm install or game imports required.
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';

const read = (name) => readFileSync(new URL('../docs/' + name, import.meta.url), 'utf8');
const journal = read('EXPEDITION_NEXT.md');
const current = journal.match(/^CURRENT: ([a-z0-9_]+|FINISH)\s*$/m)?.[1];
const status = journal.match(/^STATUS: (ready|working|verify|blocked|complete)\s*$/m)?.[1];
const queue = [...read('expedition-tasks/README.md').matchAll(/^- (\d{3}) .*?\]\(([a-z0-9_]+)\.md\)/gm)].map(
  (m) => m[2],
);
const ids = new Set(queue);
const card = (id) => read('expedition-tasks/' + id + '.md');
const atlas = () => JSON.parse(read('WORLD_4_EXPEDITION.json'));
const [command, arg] = process.argv.slice(2);
assert(
  status && (ids.has(current) || current === 'FINISH'),
  'Проверь CURRENT и STATUS в docs/EXPEDITION_NEXT.md',
);
assert.equal(status === 'complete', current === 'FINISH', 'FINISH и complete используются вместе');
if (command === '--check') {
  const p = atlas();
  const rooms = new Set(p.rooms.map((r) => r.id));
  assert.equal(queue.length, ids.size, 'Повтор ID');
  assert.equal(queue.length, 242, 'Проверь полноту исходного плана');
  const known = new Set([...rooms].filter((id) => !ids.has(id)));
  for (const [i, id] of queue.entries()) {
    assert(rooms.has(id), id + ' отсутствует в атласе');
    const text = card(id);
    const next = queue[i + 1] ?? 'FINISH';
    assert(text.includes('CURRENT: ' + next), id + ' → ' + next);
    assert(text.includes('CURRENT: ' + id), id + ' нет инструкции для продолжения');
    assert(!/undefined|\[object Object\]|�/.test(text), id + ' повреждён текст');
    const entry = p.edges.find(
      (e) =>
        !e.archiveOnly &&
        e.b === id &&
        known.has(e.a) &&
        text.includes(e.a + ' → ' + id + ' через ' + e.id + '.'),
    );
    assert(entry, id + ' проверь вход от предшественника');
    for (const a of p.actions.filter((a) => a.room === id)) assert(text.includes(a.key), id + ' ' + a.key);
    for (const e of p.edges.filter((e) => !e.archiveOnly && (e.a === id || e.b === id))) {
      assert(text.includes('- ' + e.id + ' · '), id + ' ' + e.id);
    }
    known.add(id);
  }
  console.log('Карточки, входы, действия и ссылки проверены:', ids.size, 'Текущий этап:', current, status);
} else {
  const id = (command === '--data' ? arg : command) ?? current;
  if (id === 'FINISH') {
    console.log('Проверь итоговую приёмку P13 и оставшиеся задачи журнала.');
  } else if (command === '--data') {
    const p = atlas();
    const room = p.rooms.find((r) => r.id === id);
    assert(room, 'Неизвестная комната');
    const brief = Object.fromEntries(
      Object.entries(room).filter(([key]) => !['archiveRows', 'archiveDoors', 'previous'].includes(key)),
    );

    const actions = p.actions.filter((a) => a.room === id);
    const edges = p.edges.filter((e) => !e.archiveOnly && (e.a === id || e.b === id));
    console.log(JSON.stringify({ brief, actions, edges }, null, 2));
  } else {
    assert(ids.has(id), 'Нет такой карточки. Для существующих комнат используй --data ID');
    if (!command) console.log(journal);
    console.log(card(id));
  }
}
