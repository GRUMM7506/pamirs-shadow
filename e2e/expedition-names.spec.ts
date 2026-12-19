import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Entity } from "../src/game/entity";
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const cistern='r_sogd_cistern', cloth='r_sogd_cloth', names='r_sogd_names', caves='k_entry';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', up='ArrowUp', jump='Space',dash='KeyC',light='KeyV';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim', 'light'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function namesJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = [], options:{collected?:string[];hearts?:number;lang?:'ru'|'tg'|'en';star?:boolean;wick?:boolean}={}) {
  await page.addInitScript(({ abilities, slot, spawn, flags, bosses, options }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if(options.lang) localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:options.lang}));
    if(options.star){
      localStorage.setItem('expedition4:pamir_shadow_ach',JSON.stringify(['allstars']));
      localStorage.setItem('expedition4:pamir_shadow_skin','star');
    }
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({
      version: 3, room: spawn, saveId: spawn,
      abilities, coins:41, collected:options.collected??[],heartShards:options.hearts??0, visited:['l_village','l_cave','r_crypt',spawn],
      flags: { l_supply_live: 1, l_lantern_lit: 1, v_float_line: 1, q_old_inlet_note: 1, ...flags },
      bosses, difficulty:'normal', amulets:options.wick?['wick']:[], equipped:options.wick?['wick']:[],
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
      lighting:p.lighting,light:p.light,star:p.perk('starjump'),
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

type Journey = Awaited<ReturnType<typeof namesJourney>>;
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
async function previewOpen(j:Journey,room:string){
  const known=(await j.read()).visited.includes(room);
  const p=await j.preview();
  expect(p.neighbor).toBe(room);
  expect(p.visited.includes(room)).toBe(known);
}

const edictProof='sogd_edict:open',clothProof='sogd_cloth:open',publicProof='sogd_public:open';
const lampMarker='lamp:r_sogd_names:23,14',lampCount='sogd_public';
const won='boss:bronze', lampX=53.5, readerX=49.5;
const both={...earlier,[edictProof]:1,[clothProof]:1};

async function enterNames(j:Journey,info?:TestInfo){
  await j.walk(85.4,.22);
  await feet(j,cistern,11);
  await previewOpen(j,names);
  if(info)await j.picture(info,'names-true-preview-from-cistern');
  const s=await j.through(right,names,100);
  expect(s,JSON.stringify(s)).toMatchObject({room:names,y:28,hp:5,grounded:true,wet:false,oxygen:600,deaths:0});
  if(info)await j.picture(info,'names-true-west-arrival');
  return s;
}
async function leaveNames(j:Journey,info?:TestInfo){
  await j.walk(4.4,.21);
  await previewOpen(j,cistern);
  const s=await j.through(left,cistern,100);
  expect(s,JSON.stringify(s)).toMatchObject({room:cistern,y:11,hp:5,grounded:true,wet:false,oxygen:600,deaths:0});
  if(info)await j.picture(info,'names-true-return-to-water-carriers');
  return s;
}
async function upTo(j:Journey,room:string,y:number){
  await j.keys([jump],34,16);
  return feet(j,room,y);
}
async function aimJump(page:Page,j:Journey,dir:typeof left|typeof right,early:number,forward:number){
  await page.keyboard.down(jump);
  try{
    await j.updates(early);
    await page.keyboard.down(dir);
    try{await j.updates(forward);}finally{await page.keyboard.up(dir);}
  }finally{await page.keyboard.up(jump);}
  await j.updates(25);
}
async function reachLamp(page:Page,j:Journey,info?:TestInfo){
  await j.walk(37.45,.2);
  await feet(j,names,28);
  await upTo(j,names,25);
  if(info)await j.picture(info,'names-first-quiet-gallery-support');
  await j.walk(40.42,.19);
  await aimJump(page,j,right,13,21);
  await feet(j,names,22);
  await j.walk(lampX,.21);
  return feet(j,names,22);
}
async function leaveGallery(j:Journey){
  await j.walk(34.5,.22);
  await j.updates(22);
  return feet(j,names,28);
}
async function lampState(page:Page){
  return page.evaluate(key=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'key'in e&&e.key===key) as (Entity & {lit:boolean;charge:number})|undefined;
    if(!e)return null;
    const dx=e.cx-p.player.cx,dy=e.cy-p.player.cy,dist=Math.hypot(dx,dy);
    const samples=Math.max(1,Math.ceil(dist));
    let occluded=false;
    for(let n=1;n<samples;n++)occluded ||=p.map.solidRect(p.player.cx+dx*n/samples,p.player.cy+dy*n/samples,1,1);
    return {lit:e.lit,charge:e.charge,distance:dist,occluded,owned:p.has('light'),lighting:p.lighting,radius:p.lightRadius()};
  },lampMarker);
}
async function readDarya(j:Journey){
  await j.walk(readerX,.21);
  await j.keys([up],2,18);
  return j.read();
}
async function closeLines(j:Journey){
  for(let n=0;n<20&&(await j.read()).modal;n++)await j.keys(['Enter'],3,16);
  expect((await j.read()).modal).toBe(false);
}
async function noPublic(page:Page,j:Journey){
  const current=(await j.read()).flags;
  expect(current[publicProof]).toBeFalsy();
  expect((await raw(page)).flags[publicProof]).toBeFalsy();
}

for(const [label,proofs,hint] of [
  ['без обоих',{ },/нужны приказ.+полотно/iu],
  ['только приказ',{[edictProof]:1},/полотно.+Красильных сводах/iu],
  ['только полотно',{[clothProof]:1},/за приказом.+Палату печатей/iu],
] as const){
  test('Имена: вход свободен, а створка сверки не пускает '+label,async({page},info)=>{
    const abilities=label==='без обоих'?withoutLight:kit;
    const j=await namesJourney(page,abilities,cistern,{...earlier,...proofs},['nahang','bronze']);
    expect(j.resumed).toMatchObject({room:cistern,y:11,hp:5,flags:{[won]:1},abilities});
    await enterNames(j,info);
    await j.walk(19.4,.22);
    await page.keyboard.down(right);
    let clues;
    try{
      clues=await page.evaluate(()=>{
        const g=(window as unknown as W).__game;
        const p=g.scene as Play;
        const noticed=new Set<string>();
        for(let n=0;n<53;n++){
          g.update();
          const words=p.toast?.raw??p.toast?.text;
          if(words)noticed.add(words);
        }
        const w=p.ents.find(e=>'panel' in e&&e.panel==='witnessGate');
        return {words:[...noticed],witness:w?{x:w.cx/16,y:w.y/16}:null,
          at:p.player.cx/16,feet:p.player.bottom/16,modal:!!p.modal};
      });
    }finally{await page.keyboard.up(right);}
    expect(clues.words,JSON.stringify(clues)).toContainEqual(expect.stringMatching(hint));
    await j.picture(info,'names-missing-proof-native-clue');
    await j.keys([light],72,9);
    await j.keys([right,dash],3);
    const s=await j.through(right,caves,100);
    expect(s,JSON.stringify(s)).toMatchObject({room:names,y:28,hp:5,grounded:true});
    expect(s.x).toBeCloseTo(28.69,1);
    expect((await j.preview()).neighbor).toBeUndefined();
    expect(s.visited).not.toContain(caves);
    expect(await lampState(page)).toMatchObject({lit:false,charge:0});
    await noPublic(page,j);
    await j.picture(info,'names-missing-proof-honest-gate');
    await j.walk(26.7,.22);
    await j.keys([up],2,5);
    expect((await j.read()).toast).toMatch(hint);
    await leaveNames(j,info);
  });
}

test('Имена: обе записи и старый маркер лампы без дарованного Света не равны оглашению',async({page},info)=>{
  const j=await namesJourney(page,withoutLight,cistern,{...both,[lampMarker]:1,[lampCount]:1},['nahang','bronze']);
  await enterNames(j);
  await reachLamp(page,j,info);
  const before=await raw(page);
  expect(await lampState(page)).toMatchObject({lit:false,charge:0,owned:false,occluded:false});
  await j.keys([light],94,15);
  await noPublic(page,j);
  expect(await raw(page)).toEqual(before);
  expect(await lampState(page)).toMatchObject({lit:false,charge:0});
  await j.walk(46.45,.21);
  await j.keys([up],2,18);
  expect((await j.read()).words).toMatch(/на землю клали/iu);
  await closeLines(j);
  await noPublic(page,j);
  await j.picture(info,'names-legacy-marker-is-not-public');
  await leaveGallery(j);
  await leaveNames(j);
});

test('Имена: Звёздный свет без удержания настоящей кнопки не оглашает имена',async({page})=>{
  const j=await namesJourney(page,kit,cistern,both,['nahang','bronze'],{star:true});
  await enterNames(j);
  await reachLamp(page,j);
  expect(await lampState(page)).toMatchObject({lit:false,charge:0,owned:true,lighting:true,occluded:false});
  await j.updates(112);
  expect(await lampState(page)).toMatchObject({lit:false,charge:0});
  await noPublic(page,j);
});

test('Имена: настоящий Свет у двух записей оглашает их один раз и физически открывает обратный люк во Своды',async({page},info)=>{
  const j=await namesJourney(page,kit,cistern,both,['nahang','bronze']);
  await enterNames(j,info);
  await reachLamp(page,j,info);
  await j.walk(50.625,.18);
  await feet(j,names,22);
  expect(await lampState(page)).toMatchObject({lit:false,charge:0,owned:true,lighting:false,occluded:false});
  await j.picture(info,'names-quiet-gallery-before-record');
  await page.keyboard.down(light);
  try{
    await j.updates(21);
    expect(await lampState(page)).toMatchObject({lit:false,charge:21,lighting:true});
  }finally{await page.keyboard.up(light);}
  await j.updates(4);
  expect(await lampState(page)).toMatchObject({lit:false,charge:0});
  await page.keyboard.down(light);
  try{
    await j.updates(35);
    expect(await lampState(page)).toMatchObject({lit:false,charge:35});
    await noPublic(page,j);
    await j.updates(1);
    expect((await raw(page)).flags).toMatchObject({[publicProof]:1,[lampMarker]:1,[lampCount]:1});
  }finally{await page.keyboard.up(light);}
  await j.updates(32);
  const first=await j.read();
  expect(first).toMatchObject({modal:true});
  expect(first.words).toMatch(/Фируза.+укачивает/iu);
  await j.picture(info,'names-first-actual-voice-after-lamp');
  await closeLines(j);
  expect(await lampState(page)).toMatchObject({lit:true});
  const counted=await raw(page);
  await j.picture(info,'names-quiet-gallery-after-record');
  // The valid ignition stance already overlaps the reflected line. A
  // deliberate step out and back, not an idle tick, chooses to help.
  const phase=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const m=p.ents.find(e=>'panel' in e&&e.panel==='names') as (Entity&{shade?:string;shadeFrames?:number;shadeArmed?:boolean})|undefined;
    return {x:p.player.cx/16,phase:m?.shade,frames:m?.shadeFrames,armed:m?.shadeArmed,modal:!!p.modal};
  });
  const closed=await phase();
  expect(closed,JSON.stringify(closed)).toMatchObject({phase:'waiting',armed:false,modal:false});
  await j.updates(20);
  expect((await j.read()).modal).toBe(false);
  await page.keyboard.down(right);
  try{
    await page.evaluate(()=>{
      const g=(window as unknown as W).__game;
      const p=g.scene as Play;
      for(let n=0;n<25&&p.player.cx/16<52.15;n++)g.update();
    });
  }finally{await page.keyboard.up(right);}
  await j.updates(3);
  const armed=await phase();
  expect(armed,JSON.stringify({closed,armed})).toMatchObject({phase:'waiting',armed:true,modal:false});
  await page.keyboard.down(left);
  let crossed;
  try{
    crossed=await page.evaluate(()=>{
      const g=(window as unknown as W).__game;
      const p=g.scene as Play;
      const m=p.ents.find(e=>'panel' in e&&e.panel==='names') as
        (Entity&{shade?:string;shadeArmed?:boolean;shadeFrames?:number})|undefined;
      for(let n=0;n<53&&!p.modal&&p.player.cx/16>49.7;n++)g.update();
      return {x:p.player.cx/16,y:p.player.bottom/16,center:m?.cx,
        phase:m?.shade,armed:m?.shadeArmed,frames:m?.shadeFrames};
    });
  }finally{await page.keyboard.up(left);}
  const shade=await j.read();
  expect(shade,JSON.stringify({closed,armed,crossed})).toMatchObject({modal:true,words:expect.stringMatching(/подержи угол/iu)});
  await j.picture(info,'names-reflection-covered-through-real-step');
  await closeLines(j);
  const darya=await readDarya(j);
  expect(darya.words).toMatch(/Захочет выйти, откроет сама/iu);
  await closeLines(j);
  await j.keys([light],74,17);
  expect(await raw(page)).toEqual(counted);
  await leaveGallery(j);
  await leaveNames(j,info);
  await j.walk(14.5,.2);
  for(const f of [8,5,2])await upTo(j,cistern,f);
  await previewOpen(j,cloth);
  await j.picture(info,'names-earned-public-cistern-roof-opens');
  await j.keys([jump],38,17);
  const back=await j.read();
  expect(back,JSON.stringify(back)).toMatchObject({room:cloth,grounded:true,hp:5,wet:false});
  expect(back.flags).toMatchObject({[publicProof]:1,[lampMarker]:1,[lampCount]:1});
  expect(await raw(page)).toMatchObject({flags:{[publicProof]:1,[lampMarker]:1,[lampCount]:1},coins:41,collected:[]});
});

test('Имена: настоящая кладка между приёмом и лампой задерживает Свет даже с Вечным фитилём',async({page},info)=>{
  const j=await namesJourney(page,kit,cistern,both,['nahang','bronze'],{wick:true});
  await enterNames(j);
  await j.walk(lampX,.21);
  await feet(j,names,28);
  const ray=await lampState(page);
  expect(ray).toMatchObject({lit:false,charge:0,owned:true,occluded:true,radius:190});
  expect(ray!.distance).toBeLessThan(190);
  await j.keys([light],90,13);
  expect(await lampState(page)).toMatchObject({lit:false,charge:0,occluded:true});
  await noPublic(page,j);
  await j.picture(info,'names-real-stone-stops-light-in-receiving-court');
  await reachLamp(page,j);
  expect(await lampState(page)).toMatchObject({lit:false,charge:0,occluded:false});
  await j.keys([light],42,16);
  expect((await raw(page)).flags[publicProof]).toBe(1);
});

for(const [lang,title,line] of [
  ['ru','Дарья',/Маму не зови/iu],
  ['tg','Дарё',/Очаро ҷеғ назан/iu],
  ['en','Darya',/call my mother/iu],
] as const){
  test('Имена: старое оглашение читается без повторной сцены и дара на '+lang,async({page},info)=>{
    const j=await namesJourney(page,withoutLight,names,{...earlier,[publicProof]:1,q_old_names_note:7},['nahang','bronze'],
      {lang,collected:[oldHeart],hearts:1});
    expect(j.resumed).toMatchObject({room:names,saveRoom:names,y:28,hp:5,locale:lang,abilities:withoutLight,heartShards:1,collected:[oldHeart]});
    const before=await raw(page);
    await reachLamp(page,j);
    expect((await j.read()).modal).toBe(false);
    expect(await lampState(page)).toMatchObject({lit:true,owned:false});
    const first=await readDarya(j);
    expect(first).toMatchObject({modal:true,readerTitle:title,words:expect.stringMatching(line)});
    await j.keys(['Enter'],2,9);
    await j.picture(info,'names-archived-darya-'+lang);
    await closeLines(j);
    expect(await raw(page)).toEqual(before);
    expect((await j.continueSlot()).room).toBe(names);
    await reachLamp(page,j);
    expect((await j.read()).modal).toBe(false);
    expect(await readDarya(j)).toMatchObject({readerTitle:title,words:expect.stringMatching(line)});
    await closeLines(j);
    expect(await raw(page)).toEqual(before);
  });
}

for(const opened of [false,true]){
  test('Имена: нижний карман обратим, а выход к пещерам действительно проверяет оглашение '+(opened?'с сохранённым результатом':'без него'),async({page},info)=>{
    const j=await namesJourney(page,[...kit,'double','wall'],cistern,{...both,...(opened?{[publicProof]:1}:{})},['nahang','bronze']);
    await enterNames(j);
    await j.walk(85.1,.22);
    if(opened){
      await previewOpen(j,caves);
      expect(await j.through(right,caves,110)).toMatchObject({room:caves,y:11,grounded:true,hp:5});
      await previewOpen(j,names);
      expect(await j.through(left,names,110)).toMatchObject({room:names,y:28,grounded:true,hp:5});
      await j.picture(info,'names-physical-fann-return');
    }else{
      await j.keys([right,dash],3);
      const wall=await j.through(right,caves,110);
      expect(wall,JSON.stringify(wall)).toMatchObject({room:names,y:28,grounded:true,hp:5});
      expect(wall.x).toBeCloseTo(87.69,1);
      expect(wall.visited).not.toContain(caves);
      expect((await j.preview()).neighbor).toBeUndefined();
      await j.picture(info,'names-real-locked-fann-grille');
    }
    await j.walk(75.5,.22);
    for(const f of [31,34,37,40]){
      await j.keys([down,jump],2,30);
      await feet(j,names,f);
    }
    await j.picture(info,'names-real-low-court-landed');
    for(const f of [37,34,31,28])await upTo(j,names,f);
    await leaveNames(j,info);
    expect(!!(await raw(page)).flags[publicProof]).toBe(opened);
  });
}

for(const [label,abilities,flags,bosses,target] of [
  ['без пловца',kit.filter(a=>a!=='swim'),earlier,['nahang','bronze'],'l_cave'],
  ['без Наҳанга',kit,earlier,['bronze'],'l_cave'],
  ['без свидетельства',kit,{[lifted]:1},['nahang','bronze'],'r_threshold_yard'],
  ['без ламп',kit,{[lifted]:1,[witness]:1,r_sogd_shutters:1},['nahang','bronze'],'r_crypt'],
  ['без ставней',kit,{[lifted]:1,[witness]:1,'crypt:open':1},['nahang','bronze'],'r_crypt'],
  ['без Бронзового',kit,earlier,['nahang'],'r_boss'],
] as const){
  test('Имена: Continue '+label+' переносит на сухую опору и ничего не стирает',async({page})=>{
    const keep={[publicProof]:1,[edictProof]:1,[clothProof]:1,[lampMarker]:1,[lampCount]:1,q_old_names_note:7};
    const j=await namesJourney(page,[...abilities],names,{...flags,...keep},[...bosses],{collected:[oldHeart],hearts:1});
    expect(j.resumed).toMatchObject({room:target,saveRoom:target,hp:5,grounded:true,wet:false,coins:41,heartShards:1,collected:[oldHeart]});
    expect(await raw(page)).toMatchObject({room:target,saveId:target,coins:41,heartShards:1,collected:[oldHeart],
      flags:{...keep,q_old_inlet_note:1},abilities:[...abilities],bosses:[...bosses]});
    expect((await j.continueSlot()).room).toBe(target);
  });
}

test('Имена: доверенный тач поднимается к лампе, держит Свет одним пальцем и возвращается без клавиатуры',async({browser,baseURL},info)=>{
  test.setTimeout(100000);
  const mobile=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    const j=await namesJourney(page,kit,cistern,both,['nahang','bronze'],{lang:'tg'});
    expect(j.resumed).toMatchObject({room:cistern,y:11,hp:5,locale:'tg'});
    const menuKeys=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
    await page.evaluate(()=>(window as unknown as W).__loop.start());
    const touch=await mobile.newCDPSession(page);
    const t=new FannTouch(page,touch);
    const pose=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      const m=p.modal as null|{i:number;shown:number;lines?:string[][];script?:{text:string}[]};
      return {room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,hp:p.hp,ground:p.player.onGround,
        opened:!!p.save.flags['sogd_public:open'],text:m?.script?.[m.i]?.text,modal:!!m,toast:p.toast?.raw??p.toast?.text};
    });
    const rightTo=async(room:string,x:number,feet:number)=>{
      await t.stick(32,0);await t.mask(BIT.right);
      await page.waitForFunction(({room,x,feet})=>{
        const p=(window as unknown as FannWindow).__game.scene as Play;
        return p.def.id===room&&p.player.onGround&&p.player.bottom/16===feet&&p.player.cx/16>x;
      },{room,x,feet},{timeout:28000});
      await t.release();
    };
    const tapDialogue=async()=>{
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:3,x:333,y:188}]});
      await t.mask(BIT.confirm);
      await liveFrames(page,3);
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await liveFrames(page,3);
    };
    await rightTo(names,37.05,28);
    await t.button('jump');await t.mask(BIT.jump);
    await page.waitForFunction(()=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return p.player.onGround&&p.player.bottom/16===25;
    });
    await t.release();
    await rightTo(names,40.38,25);
    // The upper 3-tile ledge uses the game's ordinary simultaneous
    // direction + Jump. Other inputs, including Light/read, use one finger.
    await t.button('jump',1);await t.mask(BIT.jump);
    await liveFrames(page,7);
    await t.stick(32,0,2);await t.mask(BIT.jump|BIT.right);
    await page.waitForFunction(()=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return p.player.onGround&&p.player.bottom/16===22&&p.player.cx/16>41.75;
    },{},{timeout:8500});
    await t.release();
    await rightTo(names,52.35,22);
    expect(await pose()).toMatchObject({room:names,y:22,hp:5,ground:true,opened:false});
    await page.screenshot({path:info.outputPath('names-touch-tajik-lamp-cue.png')});
    await t.button('light');await t.mask(BIT.light);
    await expect.poll(pose,{timeout:8000}).toMatchObject({room:names,opened:true,modal:true,text:expect.stringMatching(/Фирӯзро пеш/iu)});
    await t.release();
    await liveFrames(page,12);
    await tapDialogue();
    await page.screenshot({path:info.outputPath('names-trusted-touch-tajik-first-voice.png')});
    for(let n=0;n<15&&(await pose()).modal;n++){
      await liveFrames(page,10);
      await tapDialogue();
    }
    expect((await pose()).modal).toBe(false);
    await liveFrames(page,182);
    expect((await pose()).toast).toMatch(/Худам пеши нурашро мегирам/iu);
    await t.stick(-32,0);await t.mask(BIT.left);
    await page.waitForFunction(target=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return p.def.id===target&&p.player.onGround;
    },cistern,{timeout:24000});
    await t.release();
    expect(await pose()).toMatchObject({room:cistern,y:11,hp:5,ground:true,opened:true});
    expect(await raw(page)).toMatchObject({flags:{[publicProof]:1,[lampMarker]:1,[lampCount]:1},coins:41,collected:[]});
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:2,keyboard:menuKeys,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(10);
  }finally{
    await mobile.close();
  }
});

test('Имена: один доверенный палец без Света и свидетельств проходит сухой стык Двора туда и обратно',async({browser,baseURL},info)=>{
  test.setTimeout(55000);
  const mobile=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    const j=await namesJourney(page,withoutLight,cistern,earlier,['nahang','bronze'],{lang:'tg'});
    expect(j.resumed).toMatchObject({room:cistern,y:11,hp:5,locale:'tg'});
    const menuKeys=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
    await page.evaluate(()=>(window as unknown as W).__loop.start());
    const t=new FannTouch(page,await mobile.newCDPSession(page));
    await t.stick(32,0);await t.mask(BIT.right);
    await page.waitForFunction(room=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return p.def.id===room&&p.player.onGround&&p.player.cx/16>=25;
    },names,{timeout:24000});
    await t.release();
    expect(await j.read()).toMatchObject({room:names,y:28,hp:5,grounded:true,wet:false});
    await page.screenshot({path:info.outputPath('names-one-thumb-native-tajik-witness-gate.png')});
    await t.stick(-32,0);await t.mask(BIT.left);
    await page.waitForFunction(room=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return p.def.id===room&&p.player.onGround;
    },cistern,{timeout:18000});
    await t.release();
    expect(await j.read()).toMatchObject({room:cistern,y:11,hp:5,grounded:true,wet:false,oxygen:600});
    expect((await raw(page)).flags[publicProof]).toBeFalsy();
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:menuKeys,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(2);
  }finally{
    await mobile.close();
  }
});
