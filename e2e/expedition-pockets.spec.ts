import { test, expect, type Page } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Loop } from '../src/engine/loop';
import type { Title } from '../src/ui/title';
import {newSave,type SaveData} from '../src/game/save';

type W = Window & { __game: Game; __loop: Loop };
const pockets = [
  { room: 'l_aqueduct', name: 'silt', x: 39, floor: 65, key: 'ArrowLeft', frames: 100, jump: true, amount: 35 },
  { room: 'l_shore', name: 'watermark', x: 81, floor: 48, key: 'ArrowRight', frames: 45, jump: true, amount: 35 },
  { room: 'l_cliffs', name: 'survey', x: 13, floor: 12, key: 'ArrowLeft', frames: 48, jump: true, amount: 45 },
  { room: 'l_cliffs', name: 'lower', x: 81, floor: 63, key: 'ArrowRight', frames: 100, jump: true, amount: 30 },
  { room: 'l_village', name: 'cellar', x: 17, floor: 29, key: 'ArrowLeft', frames: 100, jump: true, amount: 40 },
  { room: 'v_foot', name: 'depot', x: 75, floor: 29, key: 'ArrowRight', frames: 57, jump: true, amount: 25 },
  { room: 'v_river', name: 'float', x: 79, floor: 48, key: 'ArrowRight', frames: 57, jump: true, amount: 30 },
  { room: 'v_road_canopies', name: 'awning', x: 49, floor: 23, key: 'ArrowLeft', frames: 57, jump: true, amount: 45 },
  { room: 'v_gorge', name: 'scree', x: 13.5, floor: 27, key: 'ArrowLeft', frames: 32, dash: true, amount: 30 },
  { room: 'c_tower', name: '18,13', x: 51, floor: 11, key: 'ArrowRight', frames: 52, jump: true, amount: 20 },
  { room: 'c_sewer', name: '1,13', x: 7.5, floor: 11, key: 'ArrowLeft', frames: 50, jump: true, amount: 15 },
  { room: 'c_laundry_walkways', name: '1,1', x: 8, floor: 31, key: 'ArrowRight', frames: 59, jump: true, amount: 15 },
  { room: 'c_night_yard', name: 'masonry', x: 22.5, floor: 11, key: 'ArrowRight', frames: 52, jump: true, amount: 15 },
  { room: 'c_address_storehouse', name: 'paint', x: 10, floor: 11, key: 'ArrowLeft', frames: 52, jump: true, amount: 25 },
  { room: 'c_rating_ramp', name: 'old_plate', x: 79, floor: 28, key: 'ArrowRight', frames: 72, jump: true, amount: 35 },
  { room: 'c_underpass', name: 'fare', x: 51, floor: 12, key: 'ArrowRight', frames: 55, jump: true, amount: 25 },
  { room: 'c_depot', name: 'service_locker', x: 10, floor: 11, key: 'ArrowLeft', frames: 55, jump: true, amount: 15 },
  { room: 'c_dispatch_practice', name: 'splice', x: 9, floor: 12, key: 'ArrowRight', frames: 33, jump: true, amount: 12 },
  { room: 'c_market', name: 'spice', x: 10, floor: 12, key: 'ArrowLeft', frames: 60, jump: true, amount: 10 },
  { room: 'c_dispatch_yard', name: 'night', x: 52.5, floor: 10, key: 'ArrowRight', frames: 30, drop: true, amount: 30 },
  { room: 'c_last_call', name: 'glass', x: 52, floor: 22, key: 'ArrowRight', frames: 57, jump: true, amount: 15 },
];

for (const pocket of pockets) {
  test(`Expedition pocket • ${pocket.room}:${pocket.name} keyboard entry and one-time purse`, async ({
    page,
  }) => {
    await page.goto('/?world=expedition&ab=dash&hd=1&room=c_roof');
    await page.waitForFunction(() => !!(window as unknown as W).__loop);
    await page.evaluate(() => (window as unknown as W).__loop.stop());
    const tick = (n: number) =>
      page.evaluate((n) => {
        for (let i = 0; i < n; i++) (window as unknown as W).__game.update();
      }, n);
    const stand = () =>
      page.evaluate(({ room, x, floor }) => {
        const p = (window as unknown as W).__game.scene as Play;
        // Fixtures stop at a real nearby ledge. Movement into the pocket uses keyboard input only.
        p.loadRoom(room, { x: x * 16 - 5, y: floor * 16 - 20 });
        return {
          solid: p.map.solidRect(p.player.x, p.player.y, p.player.body.w, p.player.body.h),
          hp: p.hp,
          ground: p.player.body.onGround(p.map),
          coins: p.save.coins,
          collected: [...p.save.collected],
        };
      }, pocket);
    if ('jump' in pocket || 'drop' in pocket || 'dash' in pocket) {
      await stand();
      await tick(3);
      await page.keyboard.down(pocket.key);
      // Stop before the shaft drops the player onto spikes and triggers a respawn.
      await tick(pocket.room === 'v_road_canopies' ? 26 : pocket.frames);
      await page.keyboard.up(pocket.key);
      const walking = await page.evaluate(() => [...((window as unknown as W).__game.scene as Play).save.collected]);
      expect(walking).not.toContain(`secret:${pocket.room}:${pocket.name}`);
      expect(walking).not.toContain(`coins:${pocket.room}:${pocket.name}`);
    }
    const before = await stand();
    expect(before.solid).toBe(false);
    expect(before.ground).toBe(true);
    const secret = `secret:${pocket.room}:${pocket.name}`;
    const purse = `coins:${pocket.room}:${pocket.name}`;
    expect(before.collected).not.toContain(secret);
    expect(before.collected).not.toContain(purse);
    const approach = async () => {
      await tick(3);
      if ('drop' in pocket && pocket.drop) {
        await page.keyboard.down('ArrowDown');
        await page.keyboard.down('Space');
        await tick(1);
        await page.keyboard.up('Space');
        await page.keyboard.up('ArrowDown');
      }
      await page.keyboard.down(pocket.key);
      if ('dash' in pocket) {
        await tick(3);
        await page.keyboard.down('KeyC');
        await tick(2);
        await page.keyboard.up('KeyC');
      }
      if ('jump' in pocket && pocket.jump) await page.keyboard.down('Space');
      await tick(pocket.frames);
      if ('jump' in pocket && pocket.jump) await page.keyboard.up('Space');
      await page.keyboard.up(pocket.key);
      await tick(8);
      return page.evaluate(() => {
        const p = (window as unknown as W).__game.scene as Play;
        return {
          coins: p.save.coins,
          collected: [...p.save.collected],
          room: p.def.id,
          hp: p.hp,
          x: p.player.cx / 16,
          y: p.player.bottom / 16,
        };
      });
    };
    const found = await approach();
    expect(found, JSON.stringify(found)).toMatchObject({
      room: pocket.room,
      hp: before.hp,
      coins: before.coins + pocket.amount,
    });
    expect(found.collected).toContain(secret);
    expect(found.collected).toContain(purse);
    await stand();
    const repeated = await approach();
    expect(repeated.coins).toBe(found.coins);
    expect(repeated.collected.filter((k) => k === secret)).toHaveLength(1);
    expect(repeated.collected.filter((k) => k === purse)).toHaveLength(1);
  });
}

// The accepted rooftop rework kept both legacy receipt IDs and payouts,
// not the old geometry/proximity triggers. These two cases use the actual
// normal-slot checkpoint and native keyboard path, rather than teleporting
// to the old nonexistent x17/f22 ledge or the discarded western Moon stash.
const ROOF_SLOT='expedition4:pamir_shadow_slot_0',ROOF_LAST='expedition4:pamir_shadow_last';
const R='ArrowRight',L='ArrowLeft',J='Space',D='ArrowDown',A='KeyX',C='KeyC';
const LETTER=['secret:c_roof:letter','coins:c_roof:letter'];
const MOON=['secret:c_roof:moon','coins:c_roof:moon'];
const RIDGE='coins:c_roof:ridge';
const roofDry={room:'c_roof',hp:5,deaths:0,ground:true,wet:false,slot:0,preview:false};
async function roofPocket(page:Page,initial:SaveData){
  await page.addInitScript(({initial,slot,last})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    if(!localStorage.getItem(slot)){localStorage.setItem(slot,JSON.stringify(initial));localStorage.setItem(last,'0');}
  },{initial,slot:ROOF_SLOT,last:ROOF_LAST});
  const read=()=>page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play|Title,q=(p as Play).player,live=p as Play;
    return {scene:p.id,menu:(p as Title).page,room:live.def?.id,x:q?q.cx/16:null,feet:q?q.bottom/16:null,
      ground:q?.onGround,wet:q?.inWater,hp:live.hp,deaths:live.save?.deaths,abilities:live.save?.abilities,
      slot:live.slot,preview:live.disposablePreview,coins:live.save?.coins,picked:live.save?.collected,checkpoint:live.save?.saveId};
  });
  const step=async(n:number,keys:string[]=[])=>{
    for(const key of keys)await page.keyboard.down(key);
    try{await page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update();},n);}
    finally{for(const key of keys)await page.keyboard.up(key);}
    return read();
  };
  const move=async(...parts:[number,string[]?][])=>{
    for(const [n,keys] of parts)await step(n,keys??[]);return read();
  };
  const press=async(key:string,settle=5)=>move([1,[key]],[settle]);
  const durable=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!) as SaveData,ROOF_SLOT);
  const boot=async()=>{
    await page.goto('/?world=expedition&hd=1');await page.waitForFunction(()=>!!(window as unknown as W).__loop);
    await step(40);let s=await press('Enter');if(s.menu==='news')s=await press('Enter');
    expect(s).toMatchObject({scene:'Title',menu:'main'});
    expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
    s=await press('Enter',65);
    expect(s).toMatchObject({...roofDry,scene:'Play',x:39.5,feet:24,checkpoint:'c_roof',abilities:initial.abilities});
    return s;
  };
  return {read,move,step,boot,durable};
}

function once(picked:readonly string[]|undefined,keys:readonly string[]){
  for(const key of keys)expect(picked?.filter(k=>k===key)).toHaveLength(1);
}

test('Expedition pocket • c_roof:letter keyboard entry and one-time purse',async({browser,baseURL})=>{
  const context=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
    const page=await context.newPage();
    const j=await roofPocket(page,{...newSave(),saveId:'c_roof',coins:73,abilities:['dash'],visited:['c_roof','c_market','c_bazaar','c_shrine']});
    const kit={...roofDry,abilities:['dash']};
    expect(await j.boot()).toMatchObject({...kit,coins:73,picked:[]});
    const seek=async()=>{
      const shoulder=await j.move([36,[L]],[8,[L,J]],[20,[L]],[10]);
      expect(shoulder).toMatchObject({...kit,feet:23});expect(shoulder.x).toBeGreaterThan(30);expect(shoulder.x).toBeLessThan(31);
      const pillar=await j.move([18,[L,J]],[11,[L,C]],[6,[L]],[40]);
      expect(pillar).toMatchObject({...kit,feet:24});expect(pillar.x).toBeGreaterThan(22);expect(pillar.x).toBeLessThan(25);
      const found=await j.move([18,[L,J]],[11,[L,C]],[24,[L]],[40],[20,[L]],[20]);
      expect(found).toMatchObject({...kit,feet:22,coins:98});expect(found.x).toBeGreaterThan(10);expect(found.x).toBeLessThan(13);
      once(found.picked,LETTER);for(const key of MOON)expect(found.picked).not.toContain(key);
      return found;
    };
    const back=async()=>{
      // The repaired lower escape plate is real collision. No Dash or other
      // ability is used here, even though the archive owns Dash.
      const plate=await j.move([8],[48,[R]],[40]);
      expect(plate).toMatchObject({...kit,coins:98,feet:27});expect(plate.x).toBeGreaterThan(18);expect(plate.x).toBeLessThan(20);
      expect(await j.move([31,[R,J]],[45])).toMatchObject({...kit,feet:24});
      expect(await j.move([29,[R,J]],[40])).toMatchObject({...kit,feet:25});
      expect(await j.move([33,[R,J]],[50])).toMatchObject({...kit,feet:23});
      expect(await j.move([40,[R]],[10])).toMatchObject({...kit,feet:24,coins:98});
    };
    await seek();const saved=await j.durable();expect(saved.coins).toBe(98);once(saved.collected,LETTER);
    await back();expect(await j.boot()).toMatchObject({...kit,coins:98});
    await seek();await back();const repeated=await j.durable();expect(repeated.coins).toBe(98);once(repeated.collected,LETTER);
    for(const key of MOON)expect(repeated.collected).not.toContain(key);
  }finally{await context.close();}
});

test('Expedition pocket • c_roof:moon keyboard entry and one-time purse',async({browser,baseURL})=>{
  const context=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
    const page=await context.newPage();
    // No owned skills; an old independently collected ridge is receipts-only
    // setup, so the repair fee remains isolated from unrelated route money.
    const j=await roofPocket(page,{...newSave(),saveId:'c_roof',coins:73,collected:[RIDGE],visited:['c_roof']});
    const noKit={...roofDry,abilities:[]};
    expect(await j.boot()).toMatchObject({...noKit,coins:73,picked:[RIDGE]});
    const enterBench=async(coins:number)=>{
      const hatch=await j.move([100,[R]],[1,[R,J]],[95,[R]],[10]);
      expect(hatch).toMatchObject({...noKit,feet:25,coins});expect(hatch.x).toBeGreaterThan(58);expect(hatch.x).toBeLessThan(62);
      // A real sword strike on the roof cannot repair through the hatch.
      expect(await j.move([1,[A]],[30])).toMatchObject({...noKit,feet:25,coins});
      const bench=await j.move([1,[D,J]],[40],[24,[L]],[6]);
      expect(bench).toMatchObject({...noKit,feet:29,coins});expect(bench.x).toBeGreaterThan(54);expect(bench.x).toBeLessThan(58);
      // Walking into the concealed bench and waiting cannot pay for repair.
      expect(await j.step(60)).toMatchObject({...noKit,feet:29,coins});
      return bench;
    };
    const leaveBench=async()=>{
      expect(await j.move([37,[R]],[6],[42,[J]],[10])).toMatchObject({...noKit,feet:27,coins:88});
      expect(await j.move([42,[J]],[10])).toMatchObject({...noKit,feet:25,coins:88});
    };
    const bench=await enterBench(73);for(const key of MOON)expect(bench.picked).not.toContain(key);
    const repaired=await j.move([1,[A]],[30]);expect(repaired).toMatchObject({...noKit,feet:29,coins:88});once(repaired.picked,[RIDGE,...MOON]);
    expect(repaired.picked).toHaveLength(3);for(const key of LETTER)expect(repaired.picked).not.toContain(key);
    const saved=await j.durable();expect(saved.coins).toBe(88);once(saved.collected,[RIDGE,...MOON]);
    const hitAgain=await j.move([1,[A]],[30]);expect(hitAgain).toMatchObject({...noKit,coins:88});once(hitAgain.picked,[RIDGE,...MOON]);
    await leaveBench();expect(await j.boot()).toMatchObject({...noKit,coins:88});
    await enterBench(88);expect(await j.move([1,[A]],[30])).toMatchObject({...noKit,coins:88});await leaveBench();
    const repeated=await j.durable();expect(repeated.coins).toBe(88);once(repeated.collected,[RIDGE,...MOON]);expect(repeated.collected).toHaveLength(3);
  }finally{await context.close();}
});
