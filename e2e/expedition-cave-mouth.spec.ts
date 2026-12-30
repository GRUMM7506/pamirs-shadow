import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const cistern='r_sogd_cistern', names='r_sogd_names', cave='k_entry', drop='r_deep';
const crystal='k_crystal', bats='k_bats', paper='k_paper';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', up='ArrowUp', jump='Space',dash='KeyC',light='KeyV';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim', 'light'];
type Direction = typeof left | typeof right | typeof jump | 'ArrowDown' | 'ArrowUp';

async function caveJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = [], options:{collected?:string[];hearts?:number;lang?:'ru'|'tg'|'en';visited?:string[]}={}) {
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
      abilities, coins:41, collected:options.collected??[],heartShards:options.hearts??0, visited:options.visited??['l_village','l_cave','r_crypt',spawn],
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
      hp: p.hp, deaths: p.save.deaths, deathT:p.deathT, respawnT:p.respawnT,
      state:p.player.state,
      oxygen: p.player.air, wet: p.player.inWater, grounded: p.player.onGround,
      flags: p.save.flags, coins: p.save.coins, collected: p.save.collected, bosses: p.save.bosses,
      visited: p.save.visited, abilities: p.save.abilities,
      heartShards:p.save.heartShards,
      toast:p.toast?.raw ?? p.toast?.text ?? null,
      lighting:p.lighting,light:p.light,
      saveRoom:p.save.room, saveId:p.save.saveId, locale:p.game.settings.lang,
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

type Journey = Awaited<ReturnType<typeof caveJourney>>;
async function feet(j: Journey, room: string, y: number) {
  const s = await j.read();
  expect(s, JSON.stringify(s)).toMatchObject({ room, y, grounded: true, wet: false });
  return s;
}





const earlier={ [lifted]:1,[witness]:1,'crypt:open':1,r_sogd_shutters:1 };
const withoutLight=kit.filter(a=>a!=='light');
const oldHeart='heart:r_deep:5,3';
const raw=(page:Page)=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as {
  flags:Record<string,number>; abilities:string[]; room:string; saveId:string; coins:number; bosses:string[]; deaths:number;
  collected:string[];heartShards:number;visited:string[];dropped?:{room:string;amount:number};
},slot);
async function previewOpen(j:Journey,room:string){
  const known=(await j.read()).visited.includes(room);
  const p=await j.preview();
  expect(p.neighbor).toBe(room);
  expect(p.visited.includes(room)).toBe(known);
}

const publicProof='sogd_public:open',edictProof='sogd_edict:open',clothProof='sogd_cloth:open';
const lamp='lamp:r_sogd_names:23,14', lampCount='sogd_public',won='boss:bronze';
const both={...earlier,[edictProof]:1,[clothProof]:1};
const later={k_trail_rope:1,'boss:leopard':1,hisor_watch_kept:1,h_ledger_witnessed:1};
const fullKit=[...kit,'double','wall','hook'];
const mouthX=44.5,dropX=74.5,samovarX=24.5,sideLadderX=95.55;

async function enterCave(j:Journey,info?:TestInfo){
  await j.walk(85.4,.22);
  await feet(j,names,28);
  await previewOpen(j,cave);
  if(info)await j.picture(info,'cave-mouth-earned-east-preview');
  const s=await j.through(right,cave,111);
  expect(s,JSON.stringify(s)).toMatchObject({room:cave,y:11,hp:5,grounded:true,wet:false,oxygen:600,deaths:0});
  if(info)await j.picture(info,'cave-mouth-live-arrival-from-names');
  return s;
}
async function toNames(j:Journey,info?:TestInfo){
  await j.walk(4.4,.22);
  await previewOpen(j,names);
  const s=await j.through(left,names,111);
  expect(s,JSON.stringify(s)).toMatchObject({room:names,y:28,hp:5,grounded:true,wet:false,oxygen:600});
  if(info)await j.picture(info,'cave-mouth-real-return-to-names');
  return s;
}
async function upTo(j:Journey,room:string,f:number){
  await j.keys([jump],34,16);
  return feet(j,room,f);
}
async function downTo(j:Journey,room:string,f:number){
  await j.keys([down,jump],2,29);
  return feet(j,room,f);
}
async function aimJump(page:Page,j:Journey,dir:typeof left|typeof right,a:number,b:number){
  await page.keyboard.down(jump);
  try{
    await j.updates(a);
    await page.keyboard.down(dir);
    try{await j.updates(b);}finally{await page.keyboard.up(dir);}
  }finally{await page.keyboard.up(jump);}
  await j.updates(24);
}
async function enterNamesFromCourt(j:Journey){
  await j.walk(85.4,.21);
  await previewOpen(j,names);
  expect(await j.through(right,names,111)).toMatchObject({room:names,y:28,hp:5,grounded:true});
}
async function earnPublic(page:Page,j:Journey){
  await j.walk(37.5,.21);
  await upTo(j,names,25);
  await j.walk(40.43,.21);
  await aimJump(page,j,right,12,21);
  await feet(j,names,22);
  await j.walk(53.5,.21);
  expect((await raw(page)).flags[publicProof]).toBeFalsy();
  await page.keyboard.down(light);
  try{
    await j.updates(35);
    expect((await raw(page)).flags[publicProof]).toBeFalsy();
    await j.updates(1);
    expect((await raw(page)).flags).toMatchObject({[publicProof]:1,[lamp]:1,[lampCount]:1});
  }finally{await page.keyboard.up(light);}
  await j.updates(16);
  expect((await j.read()).words).toMatch(/Фируза.+укачивает/iu);
  for(let i=0;i<19&&(await j.read()).modal;i++)await j.keys(['Enter'],2,17);
  expect((await j.read()).modal).toBe(false);
}
async function actualRest(page:Page,j:Journey,x=samovarX){
  await j.walk(x,.21);
  await j.keys([up],2,21);
  await page.waitForFunction(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const m=p.modal as null|{sp?:{sitting:boolean};t?:number};
    if(!m?.sp?.sitting)return false;
    p.game.update();
    return (m.t??0)>=12;
  });
  const actual=(await raw(page)).saveId;
  expect(actual).toBe((await j.read()).room);
  return actual;
}
async function leaveTea(j:Journey){
  await j.keys(['Escape'],3,15);
  expect(await j.read()).toMatchObject({modal:false,state:'normal'});
}
async function lowerDrop(j:Journey){
  await j.walk(73.55,.2);
  await feet(j,drop,11);
  for(const f of [14,17,20,23,26,29])await downTo(j,drop,f);
  await j.walk(dropX,.19);
}
async function closedGates(page:Page,flag=publicProof){
  return page.evaluate(flag=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter(e=>'flag'in e&&e.flag===flag&&'solid'in e)
      .map(e=>({x:e.x/16,y:e.y/16,active:(e as unknown as {solid:{active:boolean}}).solid.active}));
  },flag);
}

test('Устье: подлинные имена у лампы открывают восточный ход, самовар сохраняет и возврат не требует новой записи',async({page},info)=>{
  const j=await caveJourney(page,kit,cistern,both,['nahang','bronze']);
  expect(j.resumed).toMatchObject({room:cistern,y:11,hp:5});
  await enterNamesFromCourt(j);
  await j.walk(85.45,.23);
  expect((await j.preview()).neighbor).toBeUndefined();
  expect(await closedGates(page)).toMatchObject([{x:88,active:true}]);
  await j.picture(info,'cave-mouth-names-east-before-public');
  await earnPublic(page,j);
  await enterCave(j,info);
  expect(await closedGates(page)).toMatchObject([{active:false},{active:false}]);
  await actualRest(page,j);
  expect(await raw(page)).toMatchObject({room:cave,saveId:cave,coins:41,collected:[],deaths:0,
    flags:{[edictProof]:1,[clothProof]:1,[lamp]:1,[publicProof]:1}});
  await j.picture(info,'cave-mouth-first-native-samovar');
  await leaveTea(j);
  await toNames(j,info);
  const loaded=await j.continueSlot();
  expect(loaded).toMatchObject({room:cave,saveRoom:cave,saveId:cave,y:11,hp:5,grounded:true,deaths:0});
  expect(loaded.x).toBeCloseTo(samovarX,1);
  expect((await raw(page)).flags[lampCount]).toBe(1);
});

test('Устье: нижний люк Провала и верх Устья обратимы со старым истинным оглашением',async({page},info)=>{
  const j=await caveJourney(page,withoutLight,drop,{...earlier,[publicProof]:1},['nahang','bronze']);
  expect(j.resumed).toMatchObject({room:drop,y:11,hp:5,flags:{[won]:1}});
  await lowerDrop(j);
  await downTo(j,drop,31);
  await previewOpen(j,cave);
  await j.picture(info,'cave-mouth-drop-hatch-after-public');
  const s=await j.through(down,cave,105);
  expect(s,JSON.stringify(s)).toMatchObject({room:cave,y:2,hp:5,grounded:true,wet:false,oxygen:600});
  await j.picture(info,'cave-mouth-physical-roof-arrival');
  await j.walk(mouthX,.19);
  for(const f of [5,8,11])await downTo(j,cave,f);
  for(const f of [8,5,2])await upTo(j,cave,f);
  await previewOpen(j,drop);
  await j.picture(info,'cave-mouth-true-reverse-roof-preview');
  await j.keys([jump],38,17);
  const back=await j.read();
  expect(back,JSON.stringify(back)).toMatchObject({room:drop,grounded:true,hp:5,wet:false});
  expect(back.flags[publicProof]).toBe(1);
  expect(back.flags[edictProof]).toBeFalsy();
  expect(back.flags[clothProof]).toBeFalsy();
  await j.picture(info,'cave-mouth-true-return-to-drop');
});

test('Устье: свидетельства, старый счёт лампы и поздние флаги не открывают ни западную, ни верхнюю створку',async({page},info)=>{
  const flags={...both,[lamp]:1,[lampCount]:4,...later};
  const j=await caveJourney(page,fullKit,names,flags,['nahang','bronze','leopard']);
  await j.walk(85.4,.22);
  expect(await closedGates(page)).toMatchObject([{x:88,active:true}]);
  expect((await j.preview()).neighbor).toBeUndefined();
  await j.keys([right,dash],3);
  const noWest=await j.through(right,cave,108);
  expect(noWest,JSON.stringify(noWest)).toMatchObject({room:names,y:28,hp:5,grounded:true});
  expect(noWest.x).toBeCloseTo(87.69,1);
  expect(noWest.visited).not.toContain(cave);
  await j.picture(info,'cave-mouth-all-other-flags-names-west-shut');
  // No legal Continue can reach inside the Cave in this negative state.
  // Isolate its two reciprocal collision faces without changing any flags.
  await page.evaluate(room=>{
    const p=(window as unknown as W).__game.scene as Play;
    p.loadRoom(room,{x:24.5*16-p.player.body.w/2,y:11*16-p.player.body.h});
  },cave);
  await j.updates(20);
  await feet(j,cave,11);
  expect(await closedGates(page)).toMatchObject([{active:true},{active:true}]);
  await j.walk(4.5,.19);
  const west=await j.through(left,names,110);
  expect(west,JSON.stringify(west)).toMatchObject({room:cave,y:11,hp:5,grounded:true});
  expect(west.x).toBeCloseTo(2.31,1);
  expect((await j.preview()).neighbor).toBeUndefined();
  await j.picture(info,'cave-mouth-west-return-physically-shut');
  await j.walk(mouthX,.18);
  for(const f of [8,5])await upTo(j,cave,f);
  await j.keys([jump],36,18);
  const roof=await feet(j,cave,5);
  expect((await j.preview()).neighbor).toBeUndefined();
  expect(roof.flags[publicProof]).toBeFalsy();
  expect(roof.visited).not.toContain(drop);
  await j.picture(info,'cave-mouth-reverse-roof-physically-shut');
});

test('Устье: старые неявные счётчики не пропускают из Провала в нижний люк',async({page},info)=>{
  const j=await caveJourney(page,fullKit,drop,{...both,[lamp]:1,[lampCount]:4,...later},['nahang','bronze','leopard']);
  await lowerDrop(j);
  await downTo(j,drop,31);
  expect(await closedGates(page)).toMatchObject([{x:73,active:true}]);
  const barred=await j.through(down,cave,105);
  expect(barred,JSON.stringify(barred)).toMatchObject({room:drop,y:32,hp:5,grounded:true});
  expect((await j.preview()).neighbor).toBeUndefined();
  expect(barred.visited).not.toContain(cave);
  expect(barred.flags[publicProof]).toBeFalsy();
  await j.picture(info,'cave-mouth-drop-hatch-before-public');
  await upTo(j,drop,29);
  expect((await j.read()).flags[publicProof]).toBeFalsy();
});

async function rise(page:Page,j:Journey){
  await j.walk(62.45,.21);
  await feet(j,cave,11);
  await aimJump(page,j,right,9,21);
  await feet(j,cave,9);
}
async function reachEastShelf(page:Page,j:Journey,info?:TestInfo){
  if((await j.read()).x<63)await rise(page,j);
  await j.walk(sideLadderX,.22);
  await feet(j,cave,11);
  for(const f of [14,17,20,23,26,28])await downTo(j,cave,f);
  if(info)await j.picture(info,'cave-mouth-safe-lower-promenade');
}
async function climbEastShelf(j:Journey){
  await j.walk(sideLadderX,.22);
  for(const f of [26,23,20,17,14,11])await upTo(j,cave,f);
}

test('Устье: Кристальный ход и Мышиный зал проходные, бумажный верх строго закрыт без свидетельства',async({page},info)=>{
  const j=await caveJourney(page,fullKit,names,{...both,[publicProof]:1,...later,h_ledger_witnessed:0},['nahang','bronze','leopard']);
  await enterCave(j);
  await rise(page,j);
  await j.walk(74.4,.22);
  await feet(j,cave,11);
  for(const f of [8,6,3])await upTo(j,cave,f);
  await j.keys([jump],30,29);
  expect(await feet(j,cave,3)).toMatchObject({hp:5});
  expect((await j.preview()).neighbor).toBeUndefined();
  await j.picture(info,'cave-mouth-hidden-paper-roof-strict-closed');
  for(const f of [6,8,11])await downTo(j,cave,f);
  await reachEastShelf(page,j,info);
  await j.walk(115.2,.22);
  await j.keys([right,dash],3);
  const east=await j.through(right,crystal,105);
  expect(east,JSON.stringify(east)).toMatchObject({room:crystal,y:28,grounded:true,hp:5});
  expect(await j.through(left,cave,105)).toMatchObject({room:cave,y:28,grounded:true,hp:5});
  await j.picture(info,'cave-mouth-return-from-crystal');
  await j.walk(104.5,.18);
  await feet(j,cave,28);
  const lower=await j.through(down,bats,105);
  expect(lower,JSON.stringify(lower)).toMatchObject({room:bats,y:3,grounded:true,hp:5});
  await j.picture(info,'cave-mouth-real-new-safe-bat-hatch');
  expect(await j.through(jump,cave,95)).toMatchObject({room:cave,y:28,grounded:true,hp:5});
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const grate=p.ents.find(e=>'flag'in e&&e.flag==='all:boss:leopard,hisor_watch_kept,h_ledger_witnessed'&&e.x===73*16&&e.y===0) as unknown as {solid:{active:boolean};isOpen(p:Play):boolean}|undefined;
    return {paper:Array.from({length:4},(_,i)=>p.map.get(73+i,0)),paperCold:!!grate&&grate.solid.active&&!grate.isOpen(p),
      bats:Array.from({length:4},(_,i)=>p.map.get(103+i,33)),
      secrets:p.ents.filter(e=>'key'in e&&/^(secret|coins):k_entry:/.test(String(e.key))).length};
  })).toEqual({paper:[0,0,0,0],paperCold:true,bats:[0,0,0,0],secrets:0});
  expect((await j.read()).visited).not.toContain(paper);
  await climbEastShelf(j);
  await j.walk(71.52,.24);
  await feet(j,cave,11);
  await aimJump(page,j,left,9,21);
  await feet(j,cave,9);
  await toNames(j);
});

test('Устье: бывшая нижняя ловушка теперь безопасно ведёт в Мышиный зал, старый самовар и вещи сохраняются',async({page},info)=>{
  const j=await caveJourney(page,withoutLight,names,{...earlier,[publicProof]:1},['nahang','bronze'],
    {collected:[oldHeart],hearts:1});
  await enterCave(j);
  await actualRest(page,j);
  expect(await raw(page)).toMatchObject({room:cave,saveId:cave,coins:41,collected:[oldHeart],heartShards:1,deaths:0});
  await leaveTea(j);
  await reachEastShelf(page,j);
  await j.walk(104.5,.19);
  await feet(j,cave,28);
  expect(await j.through(down,bats,105)).toMatchObject({room:bats,hp:5,y:3,grounded:true,deaths:0});
  await j.picture(info,'cave-mouth-settled-safe-drop-instead-of-retired-spikes');
  expect(await j.through(jump,cave,95)).toMatchObject({room:cave,hp:5,y:28,grounded:true,deaths:0});
  await climbEastShelf(j);
  await j.walk(71.52,.24);
  await feet(j,cave,11);
  await aimJump(page,j,left,9,21);
  await feet(j,cave,9);
  await j.walk(24.5,.22);
  await actualRest(page,j);
  expect(await raw(page)).toMatchObject({saveId:cave,room:cave,coins:41,deaths:0,collected:[oldHeart],heartShards:1});
  const reloaded=await j.continueSlot();
  expect(reloaded).toMatchObject({room:cave,hp:5,y:11,deaths:0,grounded:true,wet:false});
});
// The moved repeat-death and coin-drop regression uses a real live Bat in
// expedition-bats-native.spec.ts, since these exact trap tiles are now a door.

for(const [label,abilities,flags,bosses,target] of [
  ['без пловца',kit.filter(a=>a!=='swim'),earlier,['nahang','bronze'],'l_cave'],
  ['без Наҳанга',kit,earlier,['bronze'],'l_cave'],
  ['без свидетельства',kit,{[lifted]:1},['nahang','bronze'],'r_threshold_yard'],
  ['без ламп',kit,{[lifted]:1,[witness]:1,r_sogd_shutters:1},['nahang','bronze'],'r_crypt'],
  ['без ставней',kit,{[lifted]:1,[witness]:1,'crypt:open':1},['nahang','bronze'],'r_crypt'],
  ['без Бронзового',kit,earlier,['nahang'],'r_boss'],
  ['с двумя уликами, но без оглашения',kit,both,['nahang','bronze'],'r_sogd_names'],
] as const){
  test('Устье: Continue '+label+' не сажает в закрытой пещере и сохраняет старый слот',async({page})=>{
    const legacy={[lamp]:1,[lampCount]:3,q_old_cave_note:7,...later};
    const j=await caveJourney(page,[...abilities],cave,{...flags,...legacy},[...bosses],{collected:[oldHeart],hearts:1,
      visited:['l_village','r_market',cave]});
    expect(j.resumed).toMatchObject({room:target,saveRoom:target,saveId:target,hp:5,grounded:true,wet:false,coins:41,
      heartShards:1,collected:[oldHeart]});
    const saved=await raw(page);
    expect(saved).toMatchObject({room:target,saveId:target,coins:41,heartShards:1,collected:[oldHeart],
      flags:{...legacy,q_old_inlet_note:1},abilities:[...abilities],bosses:[...bosses]});
    expect(saved.visited).toContain(cave);
    expect(saved.flags[publicProof]).toBeFalsy();
    expect((await j.continueSlot()).room).toBe(target);
  });
}

test('Устье: историческое настоящее оглашение сохраняет пещерный адрес без требования повторять прежние сцены',async({page},info)=>{
  const j=await caveJourney(page,['dash'],cave,{[publicProof]:1,q_original_mouth:5},[],{collected:[oldHeart],hearts:1});
  expect(j.resumed).toMatchObject({room:cave,saveRoom:cave,saveId:cave,hp:5,y:11,grounded:true,wet:false,
    coins:41,heartShards:1,collected:[oldHeart],abilities:['dash'],flags:{[publicProof]:1}});
  expect(j.resumed.x).toBeCloseTo(samovarX,1);
  await j.updates(135);
  expect(await j.read()).toMatchObject({room:cave,hp:5,y:11,grounded:true,deathT:0,deaths:0});
  await toNames(j,info);
  expect(await raw(page)).toMatchObject({room:cave,flags:{[publicProof]:1,q_original_mouth:5},coins:41});
});

test('Устье: старая отметка «посещено» не даёт обойти закрытые створки чайханным переездом',async({page},info)=>{
  const market='r_market';
  const j=await caveJourney(page,withoutLight,market,{...both,[lamp]:1,[lampCount]:2},['nahang','bronze'],{visited:[market,'v_camp','l_village',cave]});
  expect(j.resumed).toMatchObject({room:market,y:28,hp:5});
  await actualRest(page,j,95.5);
  await j.keys([down],2,5);
  await j.keys(['Enter'],3,19);
  const stops=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return (p.modal as unknown as {stops?:{id:string}[]}|null)?.stops?.map(r=>r.id)??[];
  });
  expect(stops).toEqual(expect.arrayContaining([market,'v_camp']));
  expect(stops).not.toContain(cave);
  await j.picture(info,'cave-mouth-not-listed-from-old-visited-slot');
  await page.evaluate(room=>((window as unknown as W).__game.scene as Play).travel(room),cave);
  await j.updates(110);
  expect(await j.read()).toMatchObject({room:market,saveId:market,hp:5});
  expect((await raw(page)).visited).toContain(cave);
  expect((await raw(page)).flags[publicProof]).toBeFalsy();
});

test('Устье: один доверенный палец проходит из Зала, сохраняется у настоящего самовара и возвращается',async({browser,baseURL},info)=>{
  test.setTimeout(65000);
  const mobile=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    const j=await caveJourney(page,withoutLight,names,{...earlier,[publicProof]:1},['nahang','bronze'],{lang:'tg'});
    expect(j.resumed).toMatchObject({room:names,y:28,hp:5,locale:'tg'});
    const menuKeys=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
    await page.evaluate(()=>(window as unknown as W).__loop.start());
    const t=new FannTouch(page,await mobile.newCDPSession(page));
    const pose=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      const tea=p.modal as null|{sp?:{sitting:boolean};t?:number};
      return {room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,hp:p.hp,air:p.player.air,
        ground:p.player.onGround,wet:p.player.inWater,saveId:p.save.saveId,state:p.player.state,
        tea:!!tea?.sp?.sitting,teaFrames:tea?.t??0,notice:p.toast?.raw??p.toast?.text};
    });
    await t.stick(32,0);await t.mask(BIT.right);
    await page.waitForFunction(({room,x})=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return p.def.id===room&&p.player.onGround&&p.player.cx/16>x;
    },{room:cave,x:24.15},{timeout:28000});
    await t.release();
    expect(await pose()).toMatchObject({room:cave,y:11,hp:5,air:600,ground:true,wet:false});
    await t.stick(0,-32);await t.mask(BIT.up);
    await expect.poll(pose,{timeout:8000}).toMatchObject({room:cave,saveId:cave,hp:5,state:'sit',
      notice:expect.stringMatching(/Чой рехта шуд\. Бозӣ захира шуд/iu)});
    await t.release();
    expect(await raw(page)).toMatchObject({room:cave,saveId:cave,flags:{[publicProof]:1},coins:41,collected:[]});
    await expect.poll(async()=>(await pose()).teaFrames).toBeGreaterThanOrEqual(12);
    await page.screenshot({path:info.outputPath('cave-mouth-native-tajik-samovar-touch.png')});
    const cancel=await page.evaluate(()=>{
      const bs=(window as unknown as FannWindow).__touch.buttons();
      return bs.some(b=>b.id==='back')?'back':'pause';
    });
    await t.button(cancel);await t.mask(BIT.back);
    await expect.poll(pose,{timeout:8000}).toMatchObject({tea:false,state:'normal'});
    await t.release();
    await t.stick(-32,0);await t.mask(BIT.left);
    await page.waitForFunction(room=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return p.def.id===room&&p.player.onGround;
    },names,{timeout:18000});
    await t.release();
    expect(await pose()).toMatchObject({room:names,y:28,hp:5,air:600,ground:true,wet:false,saveId:cave});
    await liveFrames(page,5);
    await page.screenshot({path:info.outputPath('cave-mouth-native-touch-return-to-names.png')});
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:menuKeys,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(4);
  }finally{
    await mobile.close();
  }
});

async function caveRafik(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter(e=>'id' in e&&e.id==='rafik').map(e=>({x:e.cx/16,feet:(e.y+e.h)/16}));
  });
}
test('Устье: после Наҳанга один Рафик разговаривает у самовара, не в нижнем отводе',async({page},info)=>{
  const j=await caveJourney(page,withoutLight,names,{...earlier,[publicProof]:1},['dev','nahang','bronze']);
  const arrive=async()=>{
    await enterCave(j);
    expect(await caveRafik(page)).toEqual([{x:19.5,feet:11}]);
    await j.walk(19.5,.18);
    expect(await feet(j,cave,11)).toMatchObject({hp:5});
  };
  const open=async()=>{
    await j.keys([up],2,17);
    await page.waitForFunction(()=>{
      const p=(window as unknown as W).__game.scene as Play;
      return !!(p.modal as null|{script?:{who:string}[]})?.script?.some(line=>line.who==='rafik');
    });
    return j.read();
  };
  const modalPosition=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const modal=p.modal as null|{i:number;script?:unknown[]};
    return modal?.script?{i:modal.i,last:modal.script.length-1}:null;
  });
  await arrive();
  const initial=await raw(page);
  const dialogue=await open();
  // A missed early meeting must not be assumed. The current cave scene
  // introduces the parcel and the actual address before handing it over later.
  expect(dialogue.words).toMatch(/Всю дорогу думаю про одну посылку/iu);
  expect(dialogue.words).toMatch(/Сорок лет её возвращали на склад/iu);
  expect(dialogue.words).toMatch(/Хранителю вершины/iu);
  expect(dialogue.words).toMatch(/ещё раз перетрясу свой рюкзак/iu);
  expect(dialogue.flags['talk:r4']).toBeUndefined();
  expect(await raw(page)).toEqual(initial);
  for(let n=0;n<16;n++){
    const pos=await modalPosition();
    expect(pos).not.toBeNull();
    if(pos!.i===pos!.last)break;
    await j.keys(['Enter'],2,16);
  }
  expect(await modalPosition()).toMatchObject({i:2,last:2});
  await j.updates(160);
  await j.picture(info,'cave-mouth-native-rafik-by-the-samovar');
  expect((await j.read()).flags['talk:r4']).toBeUndefined();
  expect(await raw(page)).toEqual(initial);
  // Interrupt the real conversation by reloading the ordinary slot. There
  // was no checkpoint change or earned receipt merely from opening the modal.
  expect((await j.continueSlot()).room).toBe(names);
  await arrive();
  expect((await open()).words).toBe(dialogue.words);
  for(let n=0;n<16&&(await j.read()).modal;n++)await j.keys(['Enter'],2,16);
  const complete=await j.read();
  expect(complete.modal).toBe(false);
  expect(complete.flags['talk:r4']).toBe(1);
  expect(complete.flags['talk:r5']).toBeUndefined();
  const persisted=await raw(page);
  expect(persisted.flags['talk:r4']).toBe(1);
  expect(persisted.flags['talk:r5']).toBeUndefined();
  expect(persisted).toMatchObject({coins:initial.coins,collected:initial.collected,heartShards:initial.heartShards});
  await toNames(j);
  await enterCave(j);
  expect(await caveRafik(page)).toEqual([{x:19.5,feet:11}]);
  expect((await j.continueSlot()).flags['talk:r4']).toBe(1);
  await arrive();
  expect((await open()).words).not.toBe(dialogue.words);
  const after=await raw(page);
  expect(after.flags['talk:r4']).toBe(1);
  expect(after).toMatchObject({coins:initial.coins,collected:initial.collected,heartShards:initial.heartShards});
});

test('Устье: после Стража тёмных пещер Рафик ушёл, но тот же настоящий стык остаётся открыт',async({page})=>{
  const j=await caveJourney(page,withoutLight,names,{...earlier,[publicProof]:1},['dev','nahang','bronze','dark']);
  await enterCave(j);
  expect(await caveRafik(page)).toEqual([]);
  await j.walk(24.5,.2);
  expect(await feet(j,cave,11)).toMatchObject({hp:5});
  await toNames(j);
});
