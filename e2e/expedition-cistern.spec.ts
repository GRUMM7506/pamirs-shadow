import { quietPassages } from './quiet-passages';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Hopper } from '../src/game/entities/enemies';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';
quietPassages();

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const inside='r_sogd_gate_inside', cistern='r_sogd_cistern', cloth='r_sogd_cloth', names='r_sogd_names';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', up='ArrowUp', jump='Space';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim', 'light'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function cisternJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = [], options:{collected?:string[];hearts?:number;lang?:'ru'|'tg'|'en'}={}) {
  await page.addInitScript(({ abilities, slot, spawn, flags, bosses, options }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if(options.lang) localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:options.lang}));
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({
      version: 3, room: spawn, saveId: spawn,
      abilities, coins:41, collected:options.collected??[],heartShards:options.hearts??0, visited:['l_village','l_cave','r_crypt',spawn],
      flags: { l_supply_live: 1, l_lantern_lit: 1, v_float_line: 1, q_old_inlet_note: 1, ...flags },
      bosses, difficulty:'normal', amulets:[], equipped:[],
    }));
  }, { abilities, slot, spawn, flags, bosses, options });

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
      hp: p.hp, deaths: p.save.deaths,
      oxygen: p.player.air, wet: p.player.inWater, grounded: p.player.onGround,
      flags: p.save.flags, coins: p.save.coins, collected: p.save.collected, bosses: p.save.bosses,
      visited: p.save.visited, abilities: p.save.abilities,
      heartShards:p.save.heartShards,
      toast:p.toast?.raw ?? p.toast?.text ?? null,
      saveRoom:p.save.room, locale:p.game.settings.lang,
      modal:!!p.modal,
      words:(p.modal as null|{script?:{who:string;text:string}[]})?.script?.map(l=>l.text).join(' '),
      readerTitle:(p.modal as null|{script?:{speakerName:string}[]})?.script?.[0]?.speakerName,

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
      if((g.scene as Play).def)return true;
      g.update();
      return !!(g.scene as Play).def;
    });
    return read();
  };
  const through = async (dir: Direction, target: string, limit = 140, extra: string[] = []) => {
    for (const k of [dir, ...extra]) await page.keyboard.down(k);
    try {
      await page.evaluate(({ target, limit }) => {
        const g = (window as unknown as W).__game;
        for (let i = 0; i < limit && (g.scene as Play).def.id !== target; i++) g.update();
      }, { target, limit });
    } finally { for (const k of [dir, ...extra]) await page.keyboard.up(k); }
    await updates(8);
    return read();
  };
  const picture = async (info: TestInfo, name: string) => {
    await page.evaluate(() => {
      const g = (window as unknown as W).__game;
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
    return { neighbor: a?.current?.room.id, visited: p.save.visited };
  });
  const resumed = await continueSlot();
  return { resumed, updates, keys, read, continueSlot, through, picture, walk, preview };
}

type Journey = Awaited<ReturnType<typeof cisternJourney>>;
async function feet(j: Journey, room: string, y: number) {
  const s = await j.read();
  expect(s, JSON.stringify(s)).toMatchObject({ room, y, grounded: true, wet: false });
  return s;
}





const earlier={ [lifted]:1,[witness]:1,'crypt:open':1,r_sogd_shutters:1 };
const withoutLight=kit.filter(a=>a!=='light');
const oldHeart='heart:r_deep:5,3';
const raw=(page:Page)=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as {
  flags:Record<string,number>; abilities:string[]; room:string; saveId:string; coins:number; bosses:string[];
  collected:string[];heartShards:number;
},slot);
// Same physical stance in High and Low. Screenshots are visual acceptance
// artifacts for review, not a substitute for the existing route assertions.
async function wayfindingPictures(j:Journey,page:Page,info:TestInfo,stem:string,signX:number,copy:string){
  const sign=await page.evaluate(signX=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.flatMap(e=>'show' in e&&'text' in e&&Math.abs(e.x-(signX*16+1))<1&&e.y===10*16
      ?[{text:e.text,show:e.show}]:[]);
  },signX);
  expect(sign).toHaveLength(1);
  expect(sign[0]?.text).toEqual(expect.stringContaining(copy));
  expect(Number(sign[0]?.show)).toBeGreaterThan(.05);
  const previous=await page.evaluate(()=>(window as unknown as W).__game.settings.quality);
  try{
    for(const quality of [3,1]){
      await page.evaluate(quality=>{
        const g=(window as unknown as W).__game;
        g.settings.quality=quality;
        g.onQuality?.();
      },quality);
      expect(await page.evaluate(()=>(window as unknown as W).__game.settings.quality)).toBe(quality);
      await j.picture(info,stem+(quality===3?'-high':'-low'));
    }
  }finally{
    await page.evaluate(quality=>{
      const g=(window as unknown as W).__game;
      g.settings.quality=quality;
      g.onQuality?.();
    },previous);
  }
}
async function previewOpen(j:Journey,room:string){
  const known=(await j.read()).visited.includes(room);
  const p=await j.preview();
  expect(p.neighbor).toBe(room);
  expect(p.visited.includes(room)).toBe(known);
}

const publicProof='sogd_public:open', clothProof='sogd_cloth:open', edictProof='sogd_edict:open';
const won='boss:bronze', heart='heart:r_sogd_cistern:24,11';
const hatchX=14.5, forkX=74.45, shardX=83.5;

async function downTo(j:Journey,room:string,floor:number){
  await j.keys([down,jump],2,29);
  return feet(j,room,floor);
}
async function upTo(j:Journey,room:string,floor:number){
  await j.keys([jump],34,16);
  return feet(j,room,floor);
}
async function enterCistern(j:Journey,info?:TestInfo){
  await j.walk(85.4,.23);
  await feet(j,inside,11);
  await previewOpen(j,cistern);
  if(info)await j.picture(info,'cistern-true-east-preview-under-gate');
  const got=await j.through(right,cistern,103);
  expect(got,JSON.stringify(got)).toMatchObject({room:cistern,y:11,grounded:true,hp:5,wet:false,oxygen:600,deaths:0});
  if(info)await j.picture(info,'cistern-true-dry-arrival');
  return got;
}
async function leaveCistern(j:Journey,info?:TestInfo){
  await j.walk(3.5,.22);
  await previewOpen(j,inside);
  const got=await j.through(left,inside,100);
  expect(got,JSON.stringify(got)).toMatchObject({room:inside,y:11,grounded:true,wet:false,oxygen:600});
  if(info)await j.picture(info,'cistern-full-return-under-gate');
  return got;
}
async function approachClothHatch(j:Journey){
  await j.walk(25.65,.22);
  for(const f of [14,17,20,23])await downTo(j,cloth,f);
  await j.walk(22.5,.2);
  await feet(j,cloth,25);
  for(const f of [28,31])await downTo(j,cloth,f);
  await j.walk(hatchX,.18);
}

test('Двор: настоящий сухой проход под Воротами туда и обратно без двух свидетельств, Света и публичного решения',async({page},info)=>{
  const j=await cisternJourney(page,withoutLight,inside,earlier,['nahang','bronze'],{lang:'ru'});
  expect(j.resumed).toMatchObject({room:inside,y:11,hp:5,flags:{[won]:1},abilities:withoutLight});
  await enterCistern(j,info);
  await j.walk(38.45,.24);
  expect(await feet(j,cistern,11)).toMatchObject({hp:5,oxygen:600,heartShards:0});
  await j.picture(info,'cistern-dry-board-over-old-basin');
  await j.walk(44.5,.22);
  expect(await feet(j,cistern,11)).toMatchObject({hp:5,oxygen:600,heartShards:0});
  await j.updates(8);
  await wayfindingPictures(j,page,info,'cistern-dry-deposits-and-board',44,'водосбор сухой');
  const end=await leaveCistern(j,info);
  expect(end).toMatchObject({hp:5,heartShards:0,coins:41,collected:[],abilities:withoutLight});
  for(const flag of [clothProof,edictProof,publicProof])expect(end.flags[flag]).toBeFalsy();
  await j.walk(42.5,.19);
  await j.keys([up],2,17);
  const note=await j.read();
  expect(note).toMatchObject({room:inside,readerTitle:'Ворота изнутри'});
  expect(note.words).toMatch(/следы ладоней/iu);
});

test('Двор: старый настоящий публичный флаг открывает люк Сводов в обе стороны без нового дарования',async({page},info)=>{
  const j=await cisternJourney(page,withoutLight,cloth,{...earlier,[publicProof]:1},['nahang','bronze']);
  expect(j.resumed).toMatchObject({room:cloth,y:11,grounded:true,abilities:withoutLight});
  await approachClothHatch(j);
  await previewOpen(j,cistern);
  await j.picture(info,'cistern-cloth-authored-public-hatch-open');
  const got=await j.through(down,cistern,105);
  expect(got,JSON.stringify(got)).toMatchObject({room:cistern,y:2,grounded:true,hp:5,wet:false,oxygen:600});
  expect(got.flags[clothProof]).toBeFalsy();
  expect(got.flags[edictProof]).toBeFalsy();
  await j.walk(hatchX,.19);
  for(const f of [5,8,11])await downTo(j,cistern,f);
  for(const f of [8,5,2])await upTo(j,cistern,f);
  await previewOpen(j,cloth);
  await j.picture(info,'cistern-public-roof-open-without-light');
  await j.keys([jump],38,17);
  const back=await j.read();
  expect(back,JSON.stringify(back)).toMatchObject({room:cloth,grounded:true,hp:5,wet:false,oxygen:600});
  expect(back.flags[publicProof]).toBe(1);
  expect(back.flags[clothProof]).toBeFalsy();
  expect(back.flags[edictProof]).toBeFalsy();
  expect(await raw(page)).toMatchObject({flags:{[publicProof]:1},coins:41,collected:[],abilities:withoutLight});
  await j.picture(info,'cistern-public-hatch-real-return-cloth');
});

test('Двор: оба свидетельства не подменяют публичное решение на обратной стороне люка',async({page},info)=>{
  const j=await cisternJourney(page,kit,inside,{...earlier,[clothProof]:1,[edictProof]:1},['nahang','bronze']);
  await enterCistern(j);
  await j.walk(hatchX,.19);
  for(const f of [8,5])await upTo(j,cistern,f);
  await j.keys([jump],37,16);
  const hit=await feet(j,cistern,5);
  expect((await j.preview()).neighbor).toBeUndefined();
  expect(hit.visited).not.toContain(cloth);
  expect(hit.flags[publicProof]).toBeFalsy();
  expect(hit.flags).toMatchObject({[clothProof]:1,[edictProof]:1});
  await j.picture(info,'cistern-other-side-raw-public-shutter');
  for(const f of [8,11])await downTo(j,cistern,f);
  await leaveCistern(j);
});

test('Двор: зал имён доступен с сухой дороги и обратно при ранее оглашённых именах',async({page},info)=>{
  const flags={...earlier,[publicProof]:1,[clothProof]:1,[edictProof]:1,k_trail_rope:1};
  const j=await cisternJourney(page,[...kit,'double','wall','hook'],inside,flags,['nahang','bronze']);
  await enterCistern(j);
  await j.walk(85.4,.22);
  await previewOpen(j,names);
  const s=await j.through(right,names,103);
  expect(s).toMatchObject({room:names,y:28,grounded:true,hp:5});
  expect(s.visited).toContain(names);
  await previewOpen(j,cistern);
  expect(await j.through(left,cistern,103)).toMatchObject({room:cistern,y:11,grounded:true,hp:5});
  expect((await j.read()).flags[publicProof]).toBe(1);
  await j.picture(info,'cistern-real-names-return');
  await leaveCistern(j,info);
});

async function hopper(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter(e=>'mobLook' in e&&e.mobLook==='hopper'&&!e.dead).map(e=>{
      const h=e as Hopper;
      return {x:h.cx/16,y:h.cy/16,state:h.state,windup:h.windup,vx:h.vx,vy:h.vy};
    });
  });
}
async function activeHeart(page:Page){
  return page.evaluate(key=>((window as unknown as W).__game.scene as Play).ents
    .filter(e=>'key'in e&&e.key===key&&!e.dead).length,heart);
}
async function lowerCistern(j:Journey,top=11){
  await j.walk(forkX,.21);
  for(const floor of [14,17,20,23,26].filter(f=>f>top))await downTo(j,cistern,floor);
  await j.keys([down,jump],2,29);
  const settling=await j.read();
  if(!settling.grounded){
    // A real Hopper hit on a later landing can put the hero briefly back in
    // the air. Wait for the native knockback to settle, never change HP/pose.
    expect(settling.hp).toBeLessThan(5);
    expect(settling.deaths).toBe(0);
    await j.updates(22);
  }
  return feet(j,cistern,29);
}
async function climbCistern(j:Journey){
  await j.walk(forkX,.21);
  for(const floor of [26,23,20,17,14,11])await upTo(j,cistern,floor);
}
async function observeAndEvadeHopper(j:Journey,page:Page,info?:TestInfo){
  await j.walk(forkX,.21);
  for(const floor of [14,17,20,23,26])await downTo(j,cistern,floor);
  const tell=await page.evaluate(()=>{
    const g=(window as unknown as W).__game;
    const p=g.scene as Play;
    const h=p.ents.find(e=>'mobLook'in e&&e.mobLook==='hopper'&&!e.dead) as Hopper;
    for(let n=0;n<170&&h.state!==1;n++)g.update();
    return {state:h.state,windup:h.windup,x:h.cx/16,hp:p.hp};
  });
  expect(tell).toMatchObject({state:1,hp:5});
  expect(tell.windup).toBeGreaterThan(0);
  expect(tell.windup).toBeLessThanOrEqual(24);
  if(info)await j.picture(info,'cistern-native-hopper-tell-on-lower-route');
  await page.keyboard.down(jump);
  let leap;
  try{
    leap=await page.evaluate(()=>{
      const g=(window as unknown as W).__game;
      const p=g.scene as Play;
      const h=p.ents.find(e=>'mobLook'in e&&e.mobLook==='hopper'&&!e.dead) as Hopper;
      let moved=false;
      for(let n=0;n<37;n++){
        g.update();
        moved ||=h.state===2&&Math.abs(h.vx)>0;
      }
      return {moved,hp:p.hp};
    });
  }finally{await page.keyboard.up(jump);}
  await j.updates(14);
  expect(leap).toEqual({moved:true,hp:5});
  expect(await feet(j,cistern,23)).toMatchObject({hp:5});
  if(info)await j.picture(info,'cistern-natural-jump-escaped-hopper');
}
test('Двор: живой прыгун предупреждает, прыжок даёт уйти наверх; исходный осколок сохраняется ровно один раз',async({page},info)=>{
  const j=await cisternJourney(page,withoutLight,inside,earlier,['nahang','bronze']);
  await enterCistern(j);
  expect(await activeHeart(page)).toBe(1);
  expect(await hopper(page)).toHaveLength(1);
  await observeAndEvadeHopper(j,page,info);
  await lowerCistern(j,23);
  await j.walk(shardX,.23);
  expect(await feet(j,cistern,29)).toMatchObject({heartShards:1});
  expect(await activeHeart(page)).toBe(0);
  const once=await raw(page);
  expect(once.heartShards).toBe(1);
  expect(once.collected.filter(k=>k===heart)).toEqual([heart]);
  await j.picture(info,'cistern-legacy-heart-collected-once');
  await climbCistern(j);
  await leaveCistern(j);
  expect((await j.continueSlot()).room).toBe(inside);
  await enterCistern(j);
  expect(await activeHeart(page)).toBe(0);
  await observeAndEvadeHopper(j,page);
  await lowerCistern(j,23);
  // This entire interval overlaps the old 10px collectible with the
  // courier's real hitbox; don't force a subpixel stop by a live enemy.
  await j.walk(shardX,.45);
  expect((await j.read()).heartShards).toBe(1);
  expect((await raw(page)).collected.filter(k=>k===heart)).toEqual([heart]);
  await climbCistern(j);
  await leaveCistern(j,info);
});

test('Двор: старый записанный осколок не появляется вновь на подлинной нижней ветке',async({page},info)=>{
  const j=await cisternJourney(page,withoutLight,cistern,{...earlier,q_old_cistern_note:5},['nahang','bronze'],{collected:[heart,oldHeart],hearts:2});
  expect(j.resumed).toMatchObject({room:cistern,saveRoom:cistern,y:11,grounded:true,wet:false,heartShards:2,collected:[heart,oldHeart]});
  expect(j.resumed.x).toBeCloseTo(21.5,1);
  expect(await activeHeart(page)).toBe(0);
  const before=await raw(page);
  await observeAndEvadeHopper(j,page);
  await lowerCistern(j,23);
  await j.walk(shardX,.45);
  expect(await feet(j,cistern,29)).toMatchObject({heartShards:2,collected:[heart,oldHeart]});
  await j.picture(info,'cistern-old-heart-position-unchanged-empty');
  await climbCistern(j);
  await leaveCistern(j,info);
  expect(await raw(page)).toEqual(before);
});

for(const [name,abilities,flags,bosses,target] of [
  ['без пловца',kit.filter(a=>a!=='swim'),earlier,['nahang','bronze'],'l_cave'],
  ['без Наҳанга',kit,earlier,['bronze'],'l_cave'],
  ['без свидетельства',kit,{[lifted]:1},['nahang','bronze'],'r_threshold_yard'],
  ['без ламп',kit,{[lifted]:1,[witness]:1,r_sogd_shutters:1},['nahang','bronze'],'r_crypt'],
  ['без ставней',kit,{[lifted]:1,[witness]:1,'crypt:open':1},['nahang','bronze'],'r_crypt'],
  ['без Бронзового',kit,earlier,['nahang'],'r_boss'],
] as const){
  test('Двор: Continue '+name+' сохраняет осколок и переносит на действительный сухой адрес',async({page})=>{
    const legacy={[publicProof]:1,[clothProof]:1,[edictProof]:1,q_old_cistern_note:5};
    const j=await cisternJourney(page,[...abilities],cistern,{...flags,...legacy},[...bosses],{collected:[heart,oldHeart],hearts:2});
    expect(j.resumed).toMatchObject({room:target,saveRoom:target,hp:5,grounded:true,wet:false,coins:41,heartShards:2,collected:[heart,oldHeart]});
    expect(await raw(page)).toMatchObject({room:target,saveId:target,coins:41,heartShards:2,collected:[heart,oldHeart],
      flags:{...legacy,q_old_inlet_note:1},abilities:[...abilities],bosses:[...bosses]});
    expect((await j.continueSlot()).room).toBe(target);
  });
}

test('Двор: один доверенный палец проходит сухой стык под Воротами и разворачивается с сухого борта',async({browser,baseURL},info)=>{
  test.setTimeout(60000);
  const mobile=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    const j=await cisternJourney(page,withoutLight,inside,earlier,['nahang','bronze'],{lang:'tg'});
    expect(j.resumed).toMatchObject({room:inside,y:11,hp:5,locale:'tg'});
    const menuKeys=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
    await page.evaluate(()=>(window as unknown as W).__loop.start());
    const t=new FannTouch(page,await mobile.newCDPSession(page));
    const pose=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return {room:p.def.id,hp:p.hp,f:p.player.bottom/16,ground:p.player.onGround,wet:p.player.inWater,air:p.player.air,
        opened:!!p.save.flags['sogd_public:open'],heartShards:p.save.heartShards};
    });
    await t.stick(32,0);await t.mask(BIT.right);
    await page.waitForFunction(({room,x})=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return p.def.id===room&&p.player.onGround&&p.player.cx/16>x;
    },{room:cistern,x:35.5},{timeout:26000});
    await t.release();
    expect(await pose()).toMatchObject({room:cistern,hp:5,f:11,ground:true,wet:false,air:600,opened:false,heartShards:0});
    await liveFrames(page,4);
    await page.screenshot({path:info.outputPath('cistern-one-thumb-dry-tank-tajik.png')});
    await t.stick(-32,0);await t.mask(BIT.left);
    await page.waitForFunction(room=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return p.def.id===room&&p.player.onGround;
    },inside,{timeout:20000});
    await t.release();
    expect(await pose()).toMatchObject({room:inside,hp:5,f:11,ground:true,wet:false,air:600,opened:false,heartShards:0});
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:menuKeys,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(2);
  }finally{
    await mobile.close();
  }
});
