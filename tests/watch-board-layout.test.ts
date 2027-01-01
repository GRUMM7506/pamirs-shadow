import './helpers/quiet-passages';
import { expect, test, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { PamirWatchRoute } from '../src/game/entities/pamir-watch-route';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import { DialogModal } from '../src/ui/dialog';
import {
  makeWatchBoard, WATCH_BOARD_GATE, WATCH_BOARD_LAYOUT as a, WATCH_BOARD_MASK, WATCH_BOARD_LEGACY_MASK, isAuthoredWatchBoard,
} from '../src/world/expedition-watch-board';
import { WATCH_ROUTE as W } from '../src/world/pamir-watch-route';
import { boundaries, checkRoomShape, mapAnchor, ownsCell, parseRoom } from '../src/world/room';
import { mask, run, TestHost } from './helpers';

// Stub rendering surfaces only: the real Player, input and DialogModal run below.
vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_t, key) => key === Symbol.toPrimitive ? () => 0 : key === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas ??= sink;
});

test('the installed body reserves only the real Turn seam, and the two work stations have dry support', () => {
  for (const link of [false, true]) {
    const room = makeWatchBoard(link), { map, ents } = parseRoom(room), open = [];
    expect(room.footprint).toEqual(WATCH_BOARD_MASK);
    expect(checkRoomShape(room)).toEqual([]);
    for (const d of boundaries(room)) for (let i = 0; i < d.length; i++) {
      const x = d.x + (d.dy ? i : 0), y = d.y + (d.dx ? i : 0);
      if (map.get(x, y) !== T.SOLID) open.push([x, y]);
    }
    expect(open).toEqual(link ? [23, 24, 25, 26, 27].map(y => [59, y]) : []);
    expect(ents.filter(e => e.type === 'gate').map(e => e.flag)).toEqual(link ? [WATCH_BOARD_GATE] : []);
    expect(ents.filter(e => e.type === 'pamirWatchRoute').map(e => [e.x, e.y, e.part])).toEqual([
      [...a.ledger, 'ledger'], [...a.handle, 'handle'],
    ]);
    expect(ents.some(e => ['coins', 'secret', 'save', 'shrine', 'anchor'].includes(e.type))).toBe(false);
    expect(map.data.includes(T.WATER)).toBe(false);
    for (const [x,y] of [a.ledger, a.handle]) {
      expect(map.get(x, y - 1)).toBe(T.EMPTY);
      expect(map.get(x, y)).toBe(T.EMPTY);
      expect(map.get(x, y + 1)).toBe(x === a.ledger[0] ? T.SOLID : T.ONEWAY);
    }
  }
});

test('native dry route to the ledger and elevated handle has ordinary approaches and a return without Hook', () => {
  const host = new TestHost(parseRoom(makeWatchBoard(true)).map);
  const p = new Player();
  const tick = (n: number, ...keys: Parameters<typeof mask>) => run(p, host, n, () => mask(...keys));
  const at = () => p.cx / TILE;
  const feet = () => p.bottom / TILE;
  const stand = (f: number) => expect([feet(), p.onGround, p.inWater], 'x=' + at()).toEqual([f, true, false]);
  const walk = (to: number) => {
    for (let i = 0; i < 100; i++) {
      const delta = to - at();
      if (Math.abs(delta) < .3) return;
      tick(Math.max(1, Math.min(70, Math.floor((Math.abs(delta) - .28) * 6))), delta > 0 ? 'right' : 'left');
      tick(7);
    }
    throw Error('cannot walk to ' + to + ' from ' + at() + '/' + feet());
  };
  const hop = (dir: 'left' | 'right', n: number) => {
    tick(10, 'jump'); tick(n, dir, 'jump'); tick(40);
  };
  p.place(57 * TILE - p.body.w / 2, 28 * TILE - p.body.h); tick(5); stand(28);
  walk(16.5); stand(28);
  walk(31.4); tick(34, 'jump'); tick(10); stand(25);
  hop('right', 30); stand(22);
  walk(38.5); stand(22);
  tick(2, 'down', 'jump'); tick(33); stand(28);
  walk(48.1); tick(34, 'jump'); tick(10); stand(25);
  walk(44.8); hop('left', 30); stand(22);
  tick(2, 'down', 'jump'); tick(33); stand(28);
  walk(57); stand(28);
  expect(host.events.filter(e => ['hazard', 'deep', 'drown'].includes(e))).toEqual([]);
});

test('real ledger modal and handle preserve old keys and write once, never on airborne or premature Up', () => {
  const def = makeWatchBoard(true), player = new Player(), host = new TestHost(parseRoom(def).map);
  const flags: Record<string, number> = { [WATCH_BOARD_GATE]: 1 };
  const saves: Record<string, number>[] = [];
  const toasts: string[] = [];
  const context = {
    def, player, save: { flags }, input: host.input, modal: null as DialogModal | null,
    autosave: () => saves.push({ ...flags }), toastMsg: (msg: string) => toasts.push(msg),
  };
  const p = context as unknown as Play;
  const ledger = new PamirWatchRoute(...a.ledger, 'ledger');
  const handle = new PamirWatchRoute(...a.handle, 'handle');
  const place = (ent: PamirWatchRoute, airborne = false) => {
    player.place(ent.cx - player.body.w / 2, ent.y + TILE - player.body.h - Number(airborne) * 6);
    run(player, host, airborne ? 1 : 3, () => 0);
  };
  function tap(ent: PamirWatchRoute) {
    host.input.feed(0);
    host.input.feed(mask('up'));
    ent.update(p);
  }
  place(handle); tap(handle);
  place(ledger); tap(ledger);
  expect(toasts).toHaveLength(2);
  expect(context.modal).toBe(null);
  expect(saves).toEqual([]);

  // Owning the rear flag does not perform the Gully's genuine pogo action.
  flags[W.clear] = 1;
  place(ledger, true); tap(ledger);
  expect(context.modal).toBe(null);
  place(ledger); tap(ledger);
  let dialog = context.modal as DialogModal | null;
  expect(dialog?.script).toHaveLength(4);
  expect(flags[W.call]).toBeUndefined();
  // Abandoning the conversation and re-entering never grants its durable result.
  context.modal = null;
  tap(ledger);
  dialog = context.modal as DialogModal | null;
  if (!dialog) throw Error('ledger did not restart');
  for (let i = 0; i < dialog.script.length; i++) {
    dialog.shown = 1000; host.input.feed(0); host.input.feed(mask('jump'));
    dialog.update(p);
    expect(Boolean(flags[W.call])).toBe(i === dialog.script.length - 1);
  }
  expect(saves).toEqual([{ [WATCH_BOARD_GATE]: 1, [W.clear]: 1, [W.call]: 1 }]);
  context.modal = null;
  tap(ledger);
  expect(context.modal).toBe(null);
  place(handle); tap(handle); tap(handle);
  expect(saves).toEqual([
    { [WATCH_BOARD_GATE]: 1, [W.clear]: 1, [W.call]: 1 },
    { [WATCH_BOARD_GATE]: 1, [W.clear]: 1, [W.call]: 1, [W.ready]: 1 },
  ]);
  expect(toasts.at(-1)).toMatch(/площадку справа|Platform on the right|аз рост/i);
});


test('live Board adds only the dry secret postal collar; old ledger, handle and Turn/Gully faces are unchanged', async () => {
  const {EXPEDITION}=await import('../src/world/expedition');
  const {PAMIR_MAILBAG_ENTRY_GATE}=await import('../src/world/mailbag-route');
  const {mailbagLinked}=await import('../src/story/expedition-mailbag-route');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const old=makeWatchBoard(true,true),live=EXPEDITION.find(r=>r.id==='p_watch_board')!,mailbag=EXPEDITION.find(r=>r.id==='p_mailbag')!;
  const om=parseRoom(old).map,lm=parseRoom(live).map;
  expect(mailbag.secret).toBe(true);
  expect(mailbagLinked(mailbag,live,'board')).toBe(true);
  expect(mailbagLinked(mailbag,old,'board')).toBe(false);
  const added: number[][]=[];
  for(const d of boundaries(live))for(let i=0;i<d.length;i++){
    const x=d.x+(d.dy?i:0),y=d.y+(d.dx?i:0);
    if(lm.get(x,y)!==om.get(x,y))added.push([x,y]);
  }
  expect(added).toEqual([40,41,42,43,44].map(y=>[59,y]));
  for(let y=40;y<=44;y++)expect([om.get(59,y),lm.get(59,y),lm.get(58,y)]).toEqual([T.SOLID,T.EMPTY,T.EMPTY]);
  expect([lm.get(59,45),lm.get(58,45)]).toEqual([T.SOLID,T.SOLID]);
  expect(live.ents?.filter(e=>e.flag!==PAMIR_MAILBAG_ENTRY_GATE)).toEqual(old.ents);
  expect(live.ents?.filter(e=>e.flag===PAMIR_MAILBAG_ENTRY_GATE)).toEqual([{type:'gate',x:59,y:40,w:1,h:5,flag:PAMIR_MAILBAG_ENTRY_GATE,style:'stone'}]);
  expect(previewOpenings(live,mailbag,2,2)).toEqual([]);
  const reverse=previewOpenings(mailbag,live,-1,0);
  expect(reverse.map(o=>[o.x,o.y,o.w,o.h])).toEqual([6,7,8,9].map(y=>[-1,y,2,2]));
  expect(reverse.every(o=>!o.verticalTravel&&o.gates.join('|')===PAMIR_MAILBAG_ENTRY_GATE)).toBe(true);
});


test('the four wholly solid owned cells are contour only, not four rooms or playable decks', () => {
  // Exact official a207e5e4 builder rows and ents in turn/gully/mailbag boolean order.
  const rows = ["52250377a9085eeac940d3c5d3809d3ec1cca65a6f66cb5aaf15caa67efff8fb", "b086b3f67363b35267de99577ce4b51499f190c9293b35a67a52db1f0814637a", "a0eb79249f4278b3a0388f8ddd1146b991a7376cdabd37833544582fc1fd9a9e", "2f2cd2ea0d6d9cf2576b7ae00cc05d6c5c9cc56692280a6700932a1bac4bde33", "ff2659cedd4c56496ff33089c685b2fc42f643e55b319e77259fadfd53bcb7ad", "d4543d03db041e79adac278f812fffcf6a88750926589269c16c60298f96aa50", "e82a5e9ca42882b8b5b0231079b8251a86da0ab8be4700a173340bd09a2c6503", "4c35f3f442be064f3bd593a9f86a903ce10e2fd3ec3b4d30bd49f504ac608a39"];
  const ents = ["c13c917868d6fa0e73784c86c9dd087751fddc7b239757bf55a963372d2d146c", "7d263d12128bad43bfb2aaad3c318476b8d3615183febbf46e7d34455154ca02", "c13c917868d6fa0e73784c86c9dd087751fddc7b239757bf55a963372d2d146c", "7d263d12128bad43bfb2aaad3c318476b8d3615183febbf46e7d34455154ca02", "cf9370c0e189a45430e76726e977cf21473563e7154e5616940626aebc8fe9b9", "a2629bb535231df713d2ed4d1b6960fd67a3037c5a0840c5eb1d445f6cb5fa93", "cf9370c0e189a45430e76726e977cf21473563e7154e5616940626aebc8fe9b9", "a2629bb535231df713d2ed4d1b6960fd67a3037c5a0840c5eb1d445f6cb5fa93"];
  const hash = (value: string) => createHash('sha256').update(value).digest('hex');
  const clear = (r: ReturnType<typeof makeWatchBoard>) => {
    const apertures:string[]=[];
    for(const b of boundaries(r))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dx?0:i), y=b.y+(b.dy?0:i);
      if(r.rows[y][x]!=='#')apertures.push(x+','+y);
    }
    return apertures.sort();
  };
  for(const t of [false,true])for(const g of [false,true])for(const m of [false,true]){
    const i=4*Number(t)+2*Number(g)+Number(m);
    const next=makeWatchBoard(t,g,m),old={...next,footprint:[...WATCH_BOARD_LEGACY_MASK]};
    expect(next.footprint).toEqual(['01','11','01','00','00']);
    expect(hash(next.rows.join('\n'))).toBe(rows[i]);expect(hash(JSON.stringify(next.ents))).toBe(ents[i]);
    expect(checkRoomShape(next)).toEqual([]);
    expect([isAuthoredWatchBoard(next),isAuthoredWatchBoard(old)]).toEqual([true,true]);
    expect(isAuthoredWatchBoard({...next,footprint:['11','11','01','00','00']})).toBe(false);
    expect(isAuthoredWatchBoard({...next,x:next.x+1})).toBe(false);
    expect(isAuthoredWatchBoard({...next,h:3})).toBe(false);
    const map=parseRoom(next).map;
    expect(map.data).toEqual(parseRoom(old).map.data);
    expect(mapAnchor(next)).toEqual([1.5,2.5]);expect(mapAnchor(next)).toEqual(mapAnchor(old));
    const removed:number[][]=[];
    for(let y=0;y<next.h;y++)for(let x=0;x<next.w;x++)if(ownsCell(old,x,y)&&!ownsCell(next,x,y)){
      removed.push([x,y]);
      for(let j=y*17;j<(y+1)*17;j++){
        expect(next.rows[j].slice(x*30,(x+1)*30)).toBe('#'.repeat(30));
        expect(Array.from({length:30},(_,k)=>map.get(x*30+k,j))).toEqual(Array(30).fill(T.SOLID));
      }
    }
    expect(removed).toEqual([[0,0],[0,3],[1,3],[1,4]]);
    expect(clear(next)).toEqual(clear(old));
    expect(clear(next)).toHaveLength(5*(Number(t)+Number(g)+Number(m)));
    expect(next.rows[16].slice(46,51)).toBe('.....');
    expect(next.ents!.every(e=>ownsCell(next,Math.floor(e.x/30),Math.floor(e.y/17)))).toBe(true);
  }
});
