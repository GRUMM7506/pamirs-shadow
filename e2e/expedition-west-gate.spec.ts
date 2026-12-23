import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import type { Gate } from '../src/game/entities/mech';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const cloth='r_sogd_cloth', gate='r_sogd_gate_top';
const clay='r_clay', under='r_sogd_gate_inside';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', up='ArrowUp', jump='Space',dash='KeyC';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim', 'light'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function gateJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = [], options:{collected?:string[];hearts?:number;lang?:'ru'|'tg'|'en'}={}) {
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

type Journey = Awaited<ReturnType<typeof gateJourney>>;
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

const publicProof='sogd_public:open', clothProof='sogd_cloth:open', edictProof='sogd_edict:open';
const won='boss:bronze', readerX=42.5;

async function enterGate(j:Journey,info?:TestInfo){
  await j.walk(4.7,.21);
  await feet(j,cloth,11);
  await previewOpen(j,gate);
  if(info)await j.picture(info,'west-gate-open-from-cloth');
  const s=await j.through(left,gate,100);
  expect(s,JSON.stringify(s)).toMatchObject({room:gate,y:28,hp:5,grounded:true,wet:false,oxygen:600,deaths:0});
  if(info)await j.picture(info,'west-gate-genuine-arrival');
  return s;
}
async function leaveGate(j:Journey,info?:TestInfo){
  await j.walk(86.6,.2);
  await previewOpen(j,cloth);
  const s=await j.through(right,cloth,100);
  expect(s,JSON.stringify(s)).toMatchObject({room:cloth,y:11,hp:5,grounded:true,wet:false,oxygen:600,deaths:0});
  if(info)await j.picture(info,'west-gate-true-return');
  return s;
}
async function approachSign(j:Journey){
  await j.walk(readerX,.18);
  return feet(j,gate,28);
}
async function readSign(j:Journey){
  await j.keys([up],2,17);
  return j.read();
}
async function finishTyping(j:Journey,page:Page){
  await j.keys(['Enter'],2,8);
  const fullyShown=await page.evaluate(()=>{
    const d=((window as unknown as W).__game.scene as Play).modal as null|{shown:number;lines:string[][]};
    return !!d&&d.shown>=d.lines[0]!.join(' ').length;
  });
  expect(fullyShown).toBe(true);
}
async function closeReader(j:Journey){
  for(let i=0;i<14&&(await j.read()).modal;i++)await j.keys(['Enter'],2,16);
  expect((await j.read()).modal).toBe(false);
}
type Locale='ru'|'tg'|'en';
const titles={ru:'Надпись над воротами',tg:'Лавҳаи дарвоза',en:'The gate plaque'};
const texts:Record<Locale,{inscription:RegExp;shut:RegExp;open:RegExp}>={
  ru:{inscription:/Все вышли/iu,shut:/Засов снаружи\. Створки сомкнуты/iu,open:/Засов отведён\. Имена уже прозвучали/iu},
  tg:{inscription:/Ҳама баромаданд/iu,shut:/баста|маҳкам/iu,open:/кушода|канор/iu},
  en:{inscription:/Everyone got out/iu,shut:/bolt.*outside|bolted.*outside/iu,open:/bolt.*drawn|bolt.*back/iu},
};
function exactRead(words:string|undefined,opened:boolean,lang:Locale){
  expect(words).toMatch(texts[lang].inscription);
  expect(words).toMatch(texts[lang][opened?'open':'shut']);
  expect(words).not.toMatch(texts[lang][opened?'shut':'open']);
}

test('Ворота: реальный маршрут Своды→Ворота→Своды и надпись без дара и обоих свидетельств',async({page},info)=>{
  const j=await gateJourney(page,withoutLight,cloth,earlier,['nahang','bronze']);
  expect(j.resumed).toMatchObject({room:cloth,y:11,flags:{[won]:1},abilities:withoutLight});
  await enterGate(j,info);
  // A genuine Up outside the reading radius must not consume the scene or sign.
  expect((await readSign(j)).modal).toBe(false);
  await approachSign(j);
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter(e=>'inside' in e&&e.inside===false).map(e=>e.cy/16);
  })).toHaveLength(1);
  const before=await raw(page);
  const flagsBefore=(await j.read()).flags;
  await j.picture(info,'west-gate-grounded-reader');
  const first=await readSign(j);
  expect(first).toMatchObject({modal:true,readerTitle:titles.ru});
  exactRead(first.words,false,'ru');
  await finishTyping(j,page);
  await j.picture(info,'west-gate-shut-ru-first-read');
  await closeReader(j);
  expect(await raw(page)).toEqual(before);
  expect((await j.read()).flags).toEqual(flagsBefore);
  const back=await leaveGate(j,info);
  for(const flag of [publicProof,edictProof,clothProof])expect(back.flags[flag]).toBeFalsy();
  expect(back).toMatchObject({coins:41,collected:[],abilities:withoutLight});
});

for(const lang of ['ru','tg','en'] as const)for(const opened of [false,true]){
  test('Ворота: прежняя '+(opened?'открытая':'закрытая')+' доска перечитывается после Continue на '+lang,async({page},info)=>{
    const flags={...earlier,...(opened?{[publicProof]:1}:{}),[clothProof]:1,[edictProof]:1,q_old_gate_note:4};
    const j=await gateJourney(page,withoutLight,gate,flags,['nahang','bronze'],{lang,collected:[oldHeart],hearts:1});
    expect(j.resumed).toMatchObject({room:gate,saveRoom:gate,y:28,hp:5,grounded:true,locale:lang,
      abilities:withoutLight,collected:[oldHeart],heartShards:1});
    expect(!!j.resumed.flags[publicProof]).toBe(opened);
    const before=await raw(page);
    await approachSign(j);
    const reading=await readSign(j);
    expect(reading.readerTitle).toBe(titles[lang]);
    exactRead(reading.words,opened,lang);
    await finishTyping(j,page);
    await j.picture(info,'west-gate-'+(opened?'open-':'shut-')+lang);
    await closeReader(j);
    expect(await raw(page)).toEqual(before);
    expect((await j.continueSlot()).room).toBe(gate);
    await approachSign(j);
    exactRead((await readSign(j)).words,opened,lang);
    await closeReader(j);
    expect(await raw(page)).toEqual(before);
  });
}

for(const [name,abilities,flags,bosses,target] of [
  ['без пловца',kit.filter(a=>a!=='swim'),earlier,['nahang','bronze'],'l_cave'],
  ['без Наҳанга',kit,earlier,['bronze'],'l_cave'],
  ['без свидетельства',kit,{[lifted]:1},['nahang','bronze'],'r_threshold_yard'],
  ['без ламп',kit,{[lifted]:1,[witness]:1,r_sogd_shutters:1},['nahang','bronze'],'r_crypt'],
  ['без ставней',kit,{[lifted]:1,[witness]:1,'crypt:open':1},['nahang','bronze'],'r_crypt'],
  ['без Бронзового',kit,earlier,['nahang'],'r_boss'],
] as const){
  test('Ворота: Continue '+name+' сохраняет прежние факты и переносит на безопасную опору',async({page})=>{
    const proofs={[publicProof]:1,[clothProof]:1,[edictProof]:1,q_old_gate_note:4};
    const j=await gateJourney(page,[...abilities],gate,{...flags,...proofs},[...bosses],{collected:[oldHeart],hearts:1});
    expect(j.resumed).toMatchObject({room:target,saveRoom:target,hp:5,grounded:true,wet:false,coins:41,heartShards:1,collected:[oldHeart]});
    expect(await raw(page)).toMatchObject({room:target,saveId:target,coins:41,heartShards:1,collected:[oldHeart],
      flags:{...proofs,q_old_inlet_note:1},abilities:[...abilities],bosses:[...bosses]});
    expect((await j.continueSlot()).room).toBe(target);
  });
}

async function lowerGallery(j:Journey){
  await j.walk(19.66,.18);
  await feet(j,gate,28);
  for(const floor of [31,34,37,40]){
    await j.keys([down,jump],2,29);
    await feet(j,gate,floor);
  }
  await j.walk(16.25,.18);
  for(const floor of [43,46,48]){
    await j.keys([down,jump],2,29);
    await feet(j,gate,floor);
  }
}
async function climbGallery(j:Journey){
  await j.walk(16.25,.18);
  for(const floor of [46,43,40,37]){
    await j.keys([jump],34,16);
    await feet(j,gate,floor);
  }
  await j.walk(19.66,.18);
  for(const floor of [34,31,28]){
    await j.keys([jump],34,16);
    await feet(j,gate,floor);
  }
}

for(const opened of [false,true]){
  test('Ворота: у Лотка настоящий публичный затвор, внизу сохранён вход под ворота '+(opened?'при открытой записи':'без открытой записи'),async({page},info)=>{
    const proofs={[edictProof]:1,[clothProof]:1,...(opened?{[publicProof]:1}:{})};
    const j=await gateJourney(page,withoutLight,cloth,{...earlier,...proofs},['nahang','bronze']);
    await enterGate(j);
    await j.walk(4.55,.22);
    await j.keys([left,dash],3);
    expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Play).player.state)).toBe('dash');
    const west=await j.through(left,clay,125);
    if(opened){
      expect(west,JSON.stringify(west)).toMatchObject({room:clay,y:28,grounded:true,hp:5});
      await j.picture(info,'west-gate-potter-real-arrival-with-public-proof');
      const back=await j.through(right,gate,125);
      expect(back).toMatchObject({room:gate,y:28,grounded:true,hp:5});
    }else{
      expect(west,JSON.stringify(west)).toMatchObject({room:gate,y:28,grounded:true,hp:5});
      expect(west.x).toBeCloseTo(1.31,1);
      expect((await j.preview()).neighbor).toBeUndefined();
      await j.picture(info,'west-gate-potter-shutter-really-closed-without-public-proof');
    }
    await lowerGallery(j);
    await j.walk(14.7,.18);
    const bottom=await feet(j,gate,48);
    expect(bottom).toMatchObject({grounded:true,hp:5});
    expect(bottom.visited.includes(clay)).toBe(opened);
    expect(bottom.visited).not.toContain(under);
    await previewOpen(j,under);
    expect(await page.evaluate(()=>{
      const p=(window as unknown as W).__game.scene as Play;
      return {potter:Array.from({length:5},(_,i)=>p.map.get(0,23+i)),
        potterActive:(p.ents.find(e=>e.x===0&&e.y===23*16&&e.w===16&&e.h===80&&'isOpen' in e&&'solid' in e) as Gate|undefined)?.solid.active,
        underside:Array.from({length:4},(_,i)=>p.map.get(13+i,50)),
        sill:[p.map.get(12,50),p.map.get(17,50)],
        secrets:p.ents.filter(e=>'key' in e&&/^(secret|coins):r_sogd_gate_top:/.test(String(e.key))).length};
    })).toEqual({potter:[0,0,0,0,0],potterActive:!opened,underside:[0,0,0,0],sill:[1,1],secrets:0});
    await j.picture(info,'west-gate-underpass-open-preview');
    await climbGallery(j);
    await leaveGate(j,info);
    expect(!!(await raw(page)).flags[publicProof]).toBe(opened);
  });
}

test('Ворота: доверенный тач 667×375 проходит сухой маршрут, читает, закрывает и возвращается',async({browser,baseURL},info)=>{
  test.setTimeout(55000);
  const mobile=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    const j=await gateJourney(page,withoutLight,cloth,earlier,['nahang','bronze'],{lang:'tg'});
    expect(j.resumed).toMatchObject({room:cloth,y:11,hp:5,locale:'tg',abilities:withoutLight});
    const menuKeys=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
    await page.evaluate(()=>(window as unknown as W).__loop.start());
    const touch=await mobile.newCDPSession(page);
    const t=new FannTouch(page,touch);
    const pose=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      const d=p.modal as null|{script?:{text:string;speakerName:string}[];lines?:string[][];shown:number};
      return {room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,hp:p.hp,ground:p.player.onGround,
        publicOpened:!!p.save.flags['sogd_public:open'],words:d?.script?.[0]?.text,title:d?.script?.[0]?.speakerName,
        fullyShown:d?.lines&&d.shown>=d.lines[0]!.join(' ').length};
    });
    const tapDialogue=async()=>{
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:3,x:333,y:188}]});
      await t.mask(BIT.confirm);
      await liveFrames(page,3);
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await liveFrames(page,3);
    };
    await t.stick(-32,0);await t.mask(BIT.left);
    await page.waitForFunction(({room,x})=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return p.def.id===room&&p.player.onGround&&p.player.cx/16<x;
    },{room:gate,x:43.2},{timeout:30000});
    await t.release();
    expect(await pose()).toMatchObject({room:gate,y:28,ground:true,hp:5,publicOpened:false});
    expect((await pose()).x).toBeGreaterThan(40);
    await page.screenshot({path:info.outputPath('west-gate-touch-sign-cue-tg.png')});
    await t.stick(0,-32);await t.mask(BIT.up);
    await expect.poll(pose,{timeout:7000}).toMatchObject({title:titles.tg,words:texts.tg.inscription});
    await t.release();
    await liveFrames(page,12);
    await tapDialogue();
    await expect.poll(async()=>(await pose()).fullyShown).toBe(true);
    await page.screenshot({path:info.outputPath('west-gate-touch-tajik-full-plaque.png')});
    await tapDialogue();
    await expect.poll(async()=>(await pose()).words).toBeUndefined();
    await t.stick(32,0);await t.mask(BIT.right);
    await page.waitForFunction(room=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return p.def.id===room&&p.player.onGround;
    },cloth,{timeout:18000});
    await t.release();
    expect(await pose()).toMatchObject({room:cloth,y:11,ground:true,hp:5,publicOpened:false});
    expect((await raw(page)).flags[publicProof]).toBeFalsy();
    expect((await raw(page)).flags[clothProof]).toBeFalsy();
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:menuKeys,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(5);
  }finally{
    await mobile.close();
  }
});
