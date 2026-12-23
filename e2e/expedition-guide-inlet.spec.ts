import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { T } from '../src/engine/tilemap';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const cave = 'l_cave', inlet = 'l_guide_inlet';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
type Direction = typeof left | typeof right;

async function inletJourney(page: Page, abilities: string[], spawn: string, completed = false, quality?:number) {
  await page.addInitScript(({ abilities, slot, spawn, completed, quality }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if(quality!==undefined)localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({quality,music:0,sfx:0,flashes:false}));
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({
      version: 3, room: spawn, saveId: spawn,
      abilities, coins: 41, visited: ['l_village', 'l_pier', spawn],
      flags: { l_supply_live: 1, l_lantern_lit: 1, v_float_line: 1, q_old_inlet_note: 1, ...(completed ? { l_guide_done: 1 } : {}) },
      bosses: [],
    }));
  }, { abilities, slot, spawn, completed, quality });

  const updates = (n: number) => page.evaluate(n => {
    const g = (window as unknown as W).__game;
    for (let i = 0; i < n; i++) g.update();
  }, n);
  const keys = async (inputs: string[], frames: number, settle = 0) => {
    for (const k of inputs) await page.keyboard.down(k);
    try { await updates(frames); } finally { for (const k of inputs) await page.keyboard.up(k); }
    if (settle) await updates(settle);
  };
  const read = () => page.evaluate(() => {
    const p = (window as unknown as W).__game.scene as Play;
    return {
      room: p.def.id, x: p.player.cx / 16, y: p.player.bottom / 16,
      hp: p.hp, deaths: p.save.deaths, grounded: p.player.onGround,
      wallDir: p.player.wallDir, wallLock: p.player.wallLock, wallStick: p.player.wallStick,
      light: p.light, oxygen: p.player.air, wet: p.player.inWater,
      vy: p.player.body.vy,
      state: p.player.state, dashAvail: p.player.dashAvail,
      abilities: p.save.abilities, flags: p.save.flags, collected: p.save.collected,
      coins: p.save.coins, modal: !!p.modal, locked: p.lockedDoors, visited: p.save.visited,
      heartShards: p.save.heartShards, maxHp: p.save.maxHp, saveRoom: p.save.room, saveId: p.save.saveId,
    };
  });
  const continueSlot = async () => {
    await page.goto('/?world=expedition');
    await page.waitForFunction(() => !!(window as unknown as W).__loop);
    await updates(15);
    expect(await page.evaluate(() => ((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
    await keys(['Enter'], 3, 2);
    const mode = await page.evaluate(() => ((window as unknown as W).__game.scene as Title).page);
    if (mode === 'news') await keys(['Escape'], 2, 2);
    await keys(['Enter'], 2, 70);
    await page.waitForFunction(() => {
      const g = (window as unknown as W).__game;
      g.update();
      return !!(g.scene as Play).def;
    });
    return read();
  };
  const stand = async (room: string, x: number, y: number, hp = 5, light = 3) => {
    await page.evaluate(({ room, x, y, hp, light }) => {
      const p = (window as unknown as W).__game.scene as Play;
      p.loadRoom(room, { x: x * 16 - p.player.body.w / 2, y: y * 16 - p.player.body.h });
      p.hp = hp;
      p.light = light;
    }, { room, x, y, hp, light });
    await updates(10);
  };
  const through = async (dir: Direction, target: string, limit = 140) => {
    await page.keyboard.down(dir);
    try {
      await page.evaluate(({ target, limit }) => {
        const g = (window as unknown as W).__game;
        for (let i = 0; i < limit && (g.scene as Play).def.id !== target; i++) g.update();
      }, { target, limit });
    } finally { await page.keyboard.up(dir); }
    await updates(8);
    return read();
  };
  const picture = async (info: TestInfo, name: string) => {
    await page.evaluate(() => {
      const g = (window as unknown as W).__game;
      (g.scene as Play).banner = null;
      g.render(1);
    });
    await page.screenshot({ path: info.outputPath(name + '.png') });
  };
  const walk = async (x: number, tolerance = .16) => {
    for (let i = 0; i < 38; i++) {
      const s = await read();
      if (Math.abs(x - s.x) < tolerance) return s;
      await keys([s.x < x ? right : left], Math.max(1, Math.min(75, Math.floor((Math.abs(s.x - x) - tolerance) * 6))), 7);
    }
    throw new Error('Could not reach x=' + x + ': ' + JSON.stringify(await read()));
  };
  const preview = () => page.evaluate(() => {
    const g = (window as unknown as W).__game;
    const p = g.scene as Play;
    g.render(1);
    const a = (p as unknown as { adjacent?: { current?: { room: { id: string } }; image?: HTMLCanvasElement } }).adjacent;
    return { neighbor: a?.current?.room.id, previewHeight: a?.image?.height, visited: p.save.visited, y: p.cam.ry(1) };
  });
  const along = async (inputs: string[], target: string, limit: number) => {
    for (const key of inputs) await page.keyboard.down(key);
    try {
      await page.evaluate(({ target, limit }) => {
        const g = (window as unknown as W).__game;
        for (let i = 0; i < limit && (g.scene as Play).def.id !== target; i++) g.update();
      }, { target, limit });
    } finally {
      for (const key of inputs) await page.keyboard.up(key);
    }
    await updates(12);
    return read();
  };
  const cue = () => page.evaluate(() => {
    const p = (window as unknown as W).__game.scene as Play;
    return p.ents
      .filter((e): e is typeof e & { text: string; dir: string; show: number } => 'text' in e && 'show' in e && 'dir' in e)
      .map(e => ({ text: e.text, dir: e.dir, show: e.show }))
      .filter(e => e.show > .65);
  });
  const resumed = await continueSlot();
  return { resumed, updates, keys, read, continueSlot, stand, through, picture, walk, preview, along, cue };
}

test('Бухта: несовместимый старый слот восстанавливает самовар Пещеры без выдачи плавания', async ({ page }, info) => {
  const j = await inletJourney(page, ['dash', 'pogo'], inlet);
  const old = { coins: 41, abilities: ['dash', 'pogo'], flags: { l_lantern_lit: 1, q_old_inlet_note: 1 } };
  expect(j.resumed).toMatchObject({ ...old, room: cave, saveRoom: cave, saveId: cave, y: 11, hp: 5, wet: false });
  expect(j.resumed.visited).toContain(inlet);
  expect(j.resumed.flags.l_guide_done).toBeFalsy();
  const stored = await page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}'), slot);
  expect(stored).toMatchObject({ ...old, room: cave, saveId: cave });
  expect(await j.continueSlot()).toMatchObject({ ...old, room: cave, saveRoom: cave, saveId: cave });
  await j.picture(info, 'recovered-dry-cave');
});

test('Бухта: без плавания обе решётки физически закрыты и скрывают соседний берег', async ({ page }, info) => {
  const j = await inletJourney(page, ['dash', 'pogo'], cave);
  // Test each otherwise unreachable side of an imported old checkpoint
  // separately. These positions are dry and wholly in front of the grilles.
  await j.stand(cave, 4.5, 11);
  const caveSide = await j.through(left, inlet, 75);
  expect(caveSide).toMatchObject({ room: cave, hp: 5, y: 11 });
  expect(caveSide.x).toBeLessThan(3);
  expect(caveSide.x).toBeGreaterThan(1);
  expect((await j.preview()).neighbor).toBeUndefined();

  await j.stand(inlet, 56.5, 28);
  const inletSide = await j.through(right, cave, 75);
  expect(inletSide).toMatchObject({ room: inlet, hp: 5, y: 28 });
  expect(inletSide.x).toBeGreaterThan(58);
  expect(inletSide.x).toBeLessThan(59);
  expect((await j.preview()).neighbor).toBeUndefined();
  await j.picture(info, 'closed-inlet-egress');
});

test('Бухта: с даром пловца можно нырнуть от Пещеры, вдохнуть и вернуться по сухой полке', async ({ page }, info) => {
  const j = await inletJourney(page, ['dash', 'pogo', 'swim'], cave);
  await j.stand(cave, 4.5, 11);
  const arriving = await j.through(left, inlet);
  expect(arriving).toMatchObject({ room: inlet, y: 28, hp: 5, wet: false });
  expect(arriving.flags.l_guide_done).toBeFalsy();
  expect(arriving.collected).not.toContain('coins:l_guide_inlet:keel');

  await j.walk(43.6);
  await j.keys(['Space'], 39, 12);
  expect(await j.read()).toMatchObject({ room: inlet, y: 26, grounded: true, hp: 5 });
  await j.keys(['Space'], 10);
  await j.keys([left, 'Space'], 20, 15);
  expect(await j.read()).toMatchObject({ room: inlet, y: 24, grounded: true, hp: 5 });
  await j.walk(41.5);
  await j.updates(16);
  expect(await j.cue()).toEqual(expect.arrayContaining([
    expect.objectContaining({ dir: 'left', text: expect.stringContaining('За ним колокол') }),
  ]));
  await j.picture(info, 'inlet-before-the-bell');

  await j.walk(37.5, .32);
  await j.keys(['ArrowDown'], 24, 6);
  const submerged = await j.read();
  expect(submerged).toMatchObject({ room: inlet, hp: 5, wet: true });
  expect(submerged.oxygen).toBeLessThan(arriving.oxygen);
  await j.picture(info, 'inlet-dive-on-actual-air');
  await j.keys(['ArrowUp'], 45, 10);
  const surfaced = await j.read();
  expect(surfaced.oxygen).toBeGreaterThan(submerged.oxygen);
  expect(surfaced.oxygen).toBe(arriving.oxygen);
  expect(surfaced.hp).toBe(5);
  await j.picture(info, 'inlet-surface-air-recovered');

  await j.walk(38.8, .30);
  await j.keys([right, 'Space'], 29, 12);
  const shelf = await j.read();
  expect(shelf, JSON.stringify(shelf)).toMatchObject({ room: inlet, hp: 5, wet: false, y: 24 });
  const egress = await j.through(right, cave, 180);
  expect(egress).toMatchObject({ room: cave, y: 11, hp: 5, deaths: 0, wet: false });
  expect(egress.flags.l_guide_done).toBeFalsy();
  expect(egress.collected).not.toContain('coins:l_guide_inlet:keel');
});

test('Бухта: старый звон сохраняется, подсказка ведёт домой, а не на повторный квест', async ({ page }, info) => {
  const j = await inletJourney(page, ['dash', 'pogo', 'swim'], inlet, true);
  expect(j.resumed).toMatchObject({ room: inlet, saveRoom: inlet, coins: 41, flags: { l_guide_done: 1 } });
  // Isolate the history-dependent sign at its actual observation point.
  await j.stand(inlet, 41.5, 24);
  await j.updates(20);
  expect(await j.cue()).toEqual(expect.arrayContaining([
    expect.objectContaining({ dir: 'right', text: expect.stringContaining('Звонок прозвучал') }),
  ]));
  expect((await j.cue()).some(sign => sign.dir === 'left')).toBe(false);
  await j.picture(info, 'inlet-completed-return-cue');
  expect(await j.through(right, cave, 170)).toMatchObject({ room: cave, hp: 5, coins: 41, flags: { l_guide_done: 1 } });
  expect((await j.continueSlot()).flags.l_guide_done).toBe(1);
});


for(const [quality,label] of [[1,'Low'],[3,'High']] as const)
test('Бухта: подводные шипы не вырезают сухой квадрат, но ранят при настоящем погружении ('+label+')', async ({page},info) => {
  // Established saved Inlet samovar and owned Swim; no warp, hp or breath edits.
  const j=await inletJourney(page,['swim'],inlet,true,quality);
  const up='ArrowUp',down='ArrowDown';
  expect(j.resumed).toMatchObject({room:inlet,y:28,hp:5,wet:false,abilities:['swim']});
  await j.walk(43.6);
  await j.keys(['Space'],39,12);
  expect(await j.read()).toMatchObject({room:inlet,y:26,grounded:true,hp:5});
  await j.keys(['Space'],10);
  await j.keys([left,'Space'],20,15);
  expect(await j.read()).toMatchObject({room:inlet,y:24,grounded:true,hp:5});
  await j.walk(37.5,.32);
  await j.keys([down],24,6);
  expect(await j.read()).toMatchObject({room:inlet,hp:5,wet:true});
  const sample=await page.evaluate(({water,spike,rock})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    // Inspect the real baked body/back used in Play, not a second generator.
    // At the rock-adjacent bottom the spike-tip cell stays a hazard tile;
    // composition fills that cell's transparent surrounding water separately.
    type Chunk = {x:number;y:number;w:number;h:number;body:HTMLCanvasElement;back:HTMLCanvasElement|null};
    const liquid=p.liquids as unknown as {chunks:Chunk[]};
    const at=(x:number,y:number)=>{
      const found=liquid.chunks.find(c=>x>=c.x&&x<c.x+c.w&&y>=c.y&&y<c.y+c.h);
      const alpha=(canvas:HTMLCanvasElement|null|undefined)=>!found||!canvas?0:
        canvas.getContext('2d')!.getImageData(x-found.x,y-found.y,1,1).data[3];
      return {body:alpha(found?.body),back:alpha(found?.back)};
    };
    const x=32,y=32;
    g.render(1);
    return {preset:g.settings.quality,floor:p.map.get(x,y)===spike,beneath:p.map.get(x,y+1)===rock,above:p.map.get(x,y-1)===water,
      spikeCell:at(x*16+2,y*16+3),aboveCell:at(x*16+2,(y-1)*16+3)};
  },{water:T.WATER,spike:T.SPIKE,rock:T.SOLID});
  expect(sample).toMatchObject({preset:quality,floor:true,beneath:true,above:true});
  expect(sample.aboveCell.body).toBeGreaterThan(0);expect(sample.aboveCell.back).toBeGreaterThan(0);
  expect(sample.spikeCell.body).toBeGreaterThan(0);expect(sample.spikeCell.back).toBeGreaterThan(0);
  await page.screenshot({path:info.outputPath('wet-spike-bed-no-dry-pixel-hole.png')});

  const swim=async(inputs:string[],until:'above-bed'|'switch-lane'|'contact'|'surface')=>{
    for(const k of inputs)await page.keyboard.down(k);
    try{
      return await page.evaluate(({until,water})=>{
        const g=(window as unknown as W).__game,p=g.scene as Play,q=p.player;
        const pose=()=>({x:q.cx/16,feet:q.bottom/16,hp:p.hp,wet:q.inWater,headWet:p.map.at(q.cx,q.y+2)===water,
          collision:p.map.spikeHit(q.body.x+1,q.body.y+2,q.body.w-2,q.body.h-2),air:q.air,deaths:p.save.deaths,room:p.def.id});
        let s=pose(),minAir=s.air;
        const met=()=>until==='above-bed'?s.feet<=29.6:until==='switch-lane'?s.x<=32.7:until==='contact'?s.hp<5:
          !s.headWet&&s.air===600&&s.hp===4;
        for(let i=0;i<190&&!met();i++){g.update();s=pose();minAir=Math.min(minAir,s.air);}
        return {...s,minAir,met:met()};
      },{until,water:T.WATER});
    }finally{for(const k of inputs)await page.keyboard.up(k);}
  };
  await swim([up],'above-bed');  // surface enough for a clean sideways crossing above the real tips
  const over=await swim([left],'switch-lane');
  expect(over).toMatchObject({met:true,hp:5,wet:true,collision:false});
  expect(over.feet).toBeLessThan(32);
  const hit=await swim([down],'contact');
  expect(hit).toMatchObject({met:true,hp:4,wet:true,collision:true,deaths:0,room:inlet});
  expect(hit.minAir).toBeLessThan(600);
  const recover=await swim([up],'surface');
  expect(recover).toMatchObject({met:true,hp:4,air:600,deaths:0,room:inlet});
});
