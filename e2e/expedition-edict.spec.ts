import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const drop='r_deep', edict='r_sogd_edict', cloth='r_sogd_cloth';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', up='ArrowUp', jump = 'Space', light='KeyV', dash='KeyC';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim', 'light'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function edictJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = [], options:{collected?:string[];hearts?:number;lang?:'ru'|'tg'|'en';star?:boolean;wick?:boolean}={}) {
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
  const stepJump=async(dir:typeof left|typeof right, delay:number, forward:number, settle=24)=>{
    await page.keyboard.down(jump);
    try{
      await updates(delay);
      await page.keyboard.down(dir);
      try{await updates(forward);}finally{await page.keyboard.up(dir);}
    }finally{await page.keyboard.up(jump);}
    await updates(settle);
    return read();
  };
  const read = () => page.evaluate(() => {
    const p = (window as unknown as W).__game.scene as Play;
    return {
      room: p.def.id, x: p.player.cx / 16, y: p.player.bottom / 16,
      hp: p.hp, deaths: p.save.deaths,
      oxygen: p.player.air, wet: p.player.inWater, grounded: p.player.onGround,
      flags: p.save.flags, coins: p.save.coins, collected: p.save.collected, bosses: p.save.bosses,
      visited: p.save.visited, abilities: p.save.abilities, star: p.perk('starjump'),
      frescoes:p.save.frescoes, heartShards:p.save.heartShards,
      lighting:p.lighting, charge:p.light, radius:p.lightRadius(),
      toast:p.toast?.raw ?? p.toast?.text ?? null,
      saveRoom:p.save.room, locale:p.game.settings.lang,
      modal:!!p.modal,
      words:(p.modal as null|{script?:{who:string;text:string}[]})?.script?.map(l=>l.text).join(' '),
      readerTitle:(p.modal as null|{script?:{speakerName:string}[]})?.script?.[0]?.speakerName,

      arenaBoss:p.bossActive && 'bossId' in p.bossActive ? p.bossActive.bossId : null,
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
  const place = async (room: string, x: number, y: number) => {
    await page.evaluate(({ room, x, y }) => {
      const p = (window as unknown as W).__game.scene as Play;
      p.loadRoom(room, { x: x * 16 - p.player.body.w / 2, y: y * 16 - p.player.body.h });
    }, { room, x, y });
    await updates(10);
  };
  const preview = () => page.evaluate(() => {
    const g = (window as unknown as W).__game;
    const p = g.scene as Play;
    g.render(1);
    const a = (p as unknown as { adjacent?: { current?: { room: { id: string } }; image?: HTMLCanvasElement } }).adjacent;
    return { neighbor: a?.current?.room.id, visited: p.save.visited };
  });
  const resumed = await continueSlot();
  return { resumed, updates, keys, read, continueSlot, through, picture, walk, place, preview, stepJump };
}

type Journey = Awaited<ReturnType<typeof edictJourney>>;
async function feet(j: Journey, room: string, y: number) {
  const s = await j.read();
  expect(s, JSON.stringify(s)).toMatchObject({ room, y, grounded: true, wet: false });
  return s;
}





const won='boss:bronze', reveal='sogd_edict:open', clothProof='sogd_cloth:open', publicProof='sogd_public:open';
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

const stairX=20.5, readerX=13.5;
async function enterEdict(j:Journey,info?:TestInfo){
  await j.walk(4.7,.22);
  await feet(j,drop,11);
  await previewOpen(j,edict);
  if(info)await j.picture(info,'edict-real-drop-west-preview');
  const s=await j.through(left,edict,90);
  expect(s,JSON.stringify(s)).toMatchObject({room:edict,y:11,hp:5,deaths:0,wet:false,grounded:true,oxygen:600});
  if(info)await j.picture(info,'edict-real-dry-arrival');
  return s;
}
async function leaveEdict(j:Journey,info?:TestInfo){
  await j.walk(56.5,.24);
  await previewOpen(j,drop);
  const s=await j.through(right,drop,87);
  expect(s,JSON.stringify(s)).toMatchObject({room:drop,y:11,hp:5,deaths:0,wet:false,grounded:true,oxygen:600});
  if(info)await j.picture(info,'edict-real-dry-return-to-drop');
  return s;
}
async function findPanel(j:Journey){
  await j.walk(stairX,.23);
  await feet(j,edict,11);
  for(const f of [14,17,20]){
    await j.keys([down,jump],2,28);
    await feet(j,edict,f);
  }
  await j.walk(readerX,.21);
  return feet(j,edict,20);
}
async function panelOut(j:Journey){
  await j.walk(stairX,.22);
  for(const f of [17,14,11]){
    await j.keys([jump],34,17);
    await feet(j,edict,f);
  }
}
async function panel(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'panel' in e&&e.panel==='edict');
    if(!e)return null;
    const x=p.player.cx+p.player.facing*3,y=p.player.cy+2;
    const dx=e.cx-x,dy=e.y-15-y,d=Math.hypot(e.cx-p.player.cx,e.cy-p.player.cy);
    const steps=Math.ceil(Math.hypot(dx,dy)/4);
    let stone=false;
    for(let i=1;i<steps;i++){
      const t=i/steps;
      stone ||=p.map.solidRect(x+dx*t,y+dy*t,1,1);
    }
    return {lit:!!p.save.flags['sogd_edict:open'],stone,dist:d,radius:p.lightRadius(),owned:p.has('light'),lighting:p.lighting};
  });
}
const scriptWords={ru:/все вышли|всех вывели/iu,tg:/ҳама|дарвоз/iu,en:/all (?:left|had left|got out)|everyone (?:left|was out|got out)/iu};
async function noNewFlags(page:Page){
  const saved=await raw(page);
  expect(saved.flags[clothProof]).toBeFalsy();
  expect(saved.flags[publicProof]).toBeFalsy();
  expect(saved.coins).toBe(41);
}
async function readAgain(j:Journey){
  await j.keys([up],2,17);
  const s=await j.read();
  return s.words??s.toast??'';
}
async function closeStoryIfShown(j:Journey){
  for(let i=0;i<14&&(await j.read()).modal;i++)await j.keys(['Enter'],2,15);
}

test('Палата: реальный сухой вход и возврат открыты без Света и без приказа',async({page},info)=>{
  const j=await edictJourney(page,withoutLight,drop,earlier,['nahang','bronze']);
  expect(j.resumed).toMatchObject({room:drop,y:11,flags:{[won]:1},hp:5,grounded:true});
  await enterEdict(j,info);
  await findPanel(j);
  expect(await panel(page)).toMatchObject({lit:false,owned:false,stone:false});
  await j.keys([light],135,12);
  expect((await raw(page)).flags[reveal]).toBeFalsy();
  await panelOut(j);
  const safe=await leaveEdict(j,info);
  expect(safe).toMatchObject({hp:5,coins:41,collected:[],abilities:withoutLight});
  await noNewFlags(page);
});

test('Палата: короткие вспышки не складываются, длительный реальный Свет сохраняет приказ сразу и не выдаёт второй',async({page},info)=>{
  const j=await edictJourney(page,kit,drop,{...earlier,[won]:1},['nahang']);
  await enterEdict(j);
  await findPanel(j);
  expect(await panel(page)).toMatchObject({lit:false,stone:false,owned:true});
  await j.picture(info,'edict-true-dark-document');
  await j.keys([light],24,7);
  expect((await raw(page)).flags[reveal]).toBeFalsy();
  await j.keys([light],12,7);
  expect((await raw(page)).flags[reveal]).toBeFalsy();
  expect((await panel(page))?.lit).toBe(false);
  await page.keyboard.down(light);
  try{
    await j.updates(35);
    expect((await raw(page)).flags[reveal]).toBeFalsy();
    await j.updates(1);
    expect((await raw(page)).flags[reveal]).toBe(1);
  }finally{await page.keyboard.up(light);}
  await j.updates(12);
  expect(await panel(page)).toMatchObject({lit:true,lighting:false});
  const found=await j.read();
  expect(found.modal).toBe(false);
  expect(found.toast).toMatch(/прочитай приказ/iu);
  await j.picture(info,'edict-visible-ink-after-release');
  expect(await raw(page)).toMatchObject({flags:{[reveal]:1,[won]:1},coins:41,collected:[]});
  await noNewFlags(page);
  await closeStoryIfShown(j);
  expect(await readAgain(j)).toMatch(scriptWords.ru);
  await closeStoryIfShown(j);
  await panelOut(j);
  await leaveEdict(j);
  expect((await j.continueSlot()).flags[reveal]).toBe(1);
  await enterEdict(j);
  await findPanel(j);
  expect(await panel(page)).toMatchObject({lit:true,lighting:false});
  expect(await readAgain(j)).toMatch(scriptWords.ru);
  await noNewFlags(page);
  expect((await raw(page)).collected).toEqual([]);
});

test('Палата: Вечный фитиль достаёт по расстоянию, но цель за верхней кладкой не открывается',async({page},info)=>{
  const j=await edictJourney(page,kit,drop,earlier,['nahang','bronze'],{wick:true});
  await enterEdict(j);
  await j.walk(11.5,.23);
  await feet(j,edict,11);
  const before=await panel(page);
  expect(before).toMatchObject({stone:true,radius:190,lit:false,owned:true});
  expect(before!.dist).toBeLessThan(190);
  await j.keys([light],85,18);
  expect((await raw(page)).flags[reveal]).toBeFalsy();
  expect(await panel(page)).toMatchObject({stone:true,lit:false});
  await j.picture(info,'edict-light-blocked-by-real-floor');
  await findPanel(j);
  expect(await panel(page)).toMatchObject({stone:false,lit:false});
  await j.keys([light],55,15);
  expect((await raw(page)).flags[reveal]).toBe(1);
});

test('Палата: звёздное сияние без дара не выдаёт приказ',async({page})=>{
  const j=await edictJourney(page,withoutLight,drop,earlier,['nahang','bronze'],{star:true});
  await enterEdict(j);
  await findPanel(j);
  expect(await panel(page)).toMatchObject({lit:false,owned:false,lighting:true,stone:false});
  await j.updates(90);
  await j.keys([light],90,11);
  expect((await raw(page)).flags[reveal]).toBeFalsy();
  expect((await panel(page))?.lit).toBe(false);
});

test('Палата: без победы тот же настоящий свет на стоянке не подменяет условие приказа',async({page})=>{
  const j=await edictJourney(page,kit,'r_boss',earlier,['nahang']);
  // The room cannot be reached without crossing the preceding victory hatch
  // in ordinary play; isolate only the independent native reader condition.
  await j.place(edict,readerX,20);
  expect(await panel(page)).toMatchObject({lit:false,owned:true,stone:false});
  await j.keys([light],85,10);
  expect((await raw(page)).flags[reveal]).toBeFalsy();
  expect((await panel(page))?.lit).toBe(false);
  expect((await j.read()).flags[won]).toBeFalsy();
});

for(const lang of ['tg','en'] as const){
  test('Палата: старый приказ повторно читается после Continue на '+lang,async({page},info)=>{
    const j=await edictJourney(page,withoutLight,edict,{...earlier,[reveal]:1},['nahang','bronze'],{lang,collected:[oldHeart],hearts:1});
    expect(j.resumed).toMatchObject({room:edict,saveRoom:edict,y:11,locale:lang,flags:{[reveal]:1},collected:[oldHeart],heartShards:1});
    expect(await panel(page)).toMatchObject({lit:true,owned:false});
    await findPanel(j);
    expect(await readAgain(j)).toMatch(scriptWords[lang]);
    expect((await j.read()).readerTitle).toBe(lang==='tg'?'Фармони расмӣ':'Official decree');
    await j.picture(info,'edict-localized-repeated-reader-'+lang);
    await closeStoryIfShown(j);
    const before=await raw(page);
    await j.continueSlot();
    await findPanel(j);
    expect(await readAgain(j)).toMatch(scriptWords[lang]);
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
  test('Палата: Continue '+name+' сохраняет старый приказ и инвентарь на сухом адресе',async({page})=>{
    const j=await edictJourney(page,[...abilities],edict,{...flags,[reveal]:1},[...bosses],{collected:[oldHeart],hearts:1});
    expect(j.resumed).toMatchObject({room:target,saveRoom:target,hp:5,grounded:true,wet:false,coins:41,heartShards:1,collected:[oldHeart]});
    expect(await raw(page)).toMatchObject({room:target,saveId:target,coins:41,heartShards:1,collected:[oldHeart],
      flags:{[reveal]:1,q_old_inlet_note:1},abilities:[...abilities],bosses:[...bosses]});
    expect((await j.continueSlot()).room).toBe(target);
  });
}

test('Палата: раскрытый приказ не открывает камень к сводам ни шагом, ни рывком; новый тайник не придуман',async({page},info)=>{
  const j=await edictJourney(page,kit,drop,earlier,['nahang','bronze']);
  await enterEdict(j);
  await findPanel(j);
  await j.keys([light],49,18);
  expect((await raw(page)).flags[reveal]).toBe(1);
  await panelOut(j);
  await j.walk(5.8,.24);
  const slow=await j.through(left,cloth,100);
  expect(slow,JSON.stringify(slow)).toMatchObject({room:edict,y:11,grounded:true,hp:5,deaths:0});
  expect(slow.x).toBeCloseTo(1.31,1);
  await j.walk(4.61,.2);
  await j.keys([left,dash],3);
  expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Play).player.state)).toBe('dash');
  const fast=await j.through(left,cloth,105);
  expect(fast,JSON.stringify(fast)).toMatchObject({room:edict,y:11,grounded:true,hp:5,deaths:0});
  expect(fast.x).toBeCloseTo(1.31,1);
  expect(fast.visited).not.toContain(cloth);
  expect((await j.preview()).neighbor).toBeUndefined();
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return {edge:Array.from({length:5},(_,i)=>p.map.get(0,6+i)),
      secrets:p.ents.filter(e=>'key' in e&&/^(secret|coins):r_sogd_edict:/.test(String(e.key))).length,
      enemies:p.ents.filter(e=>e.enemy&&!e.dead).map(e=>e.cy/16)};
  })).toMatchObject({edge:[1,1,1,1,1],secrets:0,enemies:[expect.any(Number)]});
  expect((await j.read()).collected).toEqual([]);
  await j.picture(info,'edict-revealed-but-no-west-door');
  await leaveEdict(j,info);
  await noNewFlags(page);
});

test('Палата: доверенный тач проходит реальный стык, спуск и зажигает приказ без клавиатуры в игре',async({browser,baseURL},info)=>{
  // Use a legitimate prior saved Drop via the ordinary title; only the setup
  // menus use the keyboard. Every gameplay action below is a trusted finger.
  const mobile=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    const j=await edictJourney(page,kit,drop,earlier,['nahang','bronze'],{lang:'tg'});
    expect(j.resumed).toMatchObject({room:drop,y:11,hp:5,locale:'tg'});
    const menuKeyCount=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
    await page.evaluate(()=>(window as unknown as W).__loop.start());
    const t=new FannTouch(page,await mobile.newCDPSession(page));
    const pose=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return {room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,hp:p.hp,ground:p.player.onGround,
        opened:!!p.save.flags['sogd_edict:open'],lit:p.lighting,words:(p.modal as null|{script?:{text:string}[]})?.script?.[0]?.text};
    });
    await t.stick(-32,0);await t.mask(BIT.left);
    await page.waitForFunction(({room,x})=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return p.def.id===room&&p.player.onGround&&p.player.cx/16<x;
    },{room:edict,x:22.25},{timeout:14000});
    await t.release();
    expect(await pose()).toMatchObject({room:edict,y:11,hp:5,ground:true});
    expect((await pose()).x).toBeGreaterThan(18);
    for(const f of [14,17,20]){
      await t.stick(0,32);await t.mask(BIT.down);
      await expect.poll(pose,{timeout:7000}).toMatchObject({room:edict,y:f,hp:5,ground:true});
      await t.release();
    }
    await t.stick(-32,0);await t.mask(BIT.left);
    await page.waitForFunction(x=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return p.player.onGround&&p.player.cx/16<x;
    },15.05,{timeout:7000});
    await t.release();
    expect((await pose()).x).toBeGreaterThan(10);
    await t.button('light');await t.mask(BIT.light);
    await expect.poll(pose,{timeout:8500}).toMatchObject({room:edict,y:20,hp:5,ground:true,opened:true,lit:true});
    await t.release();
    expect((await raw(page)).flags[reveal]).toBe(1);
    await t.stick(0,-32);await t.mask(BIT.up);
    await expect.poll(async()=>(await pose()).words,{timeout:7600}).toMatch(scriptWords.tg);
    await t.release();
    await liveFrames(page,50);
    await page.screenshot({path:info.outputPath('edict-trusted-touch-tajik-decree.png')});
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:menuKeyCount,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(7);
  }finally{
    await mobile.close();
  }
});
