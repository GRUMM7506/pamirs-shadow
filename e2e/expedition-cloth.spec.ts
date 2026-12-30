import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const edict='r_sogd_edict', cloth='r_sogd_cloth';
const gate='r_sogd_gate_top', cistern='r_sogd_cistern';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', up='ArrowUp', jump = 'Space', light='KeyV', dash='KeyC';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim', 'light'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function clothJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = [], options:{collected?:string[];hearts?:number;lang?:'ru'|'tg'|'en';star?:boolean;wick?:boolean}={}) {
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
      heartShards:p.save.heartShards,
      lighting:p.lighting,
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

type Journey = Awaited<ReturnType<typeof clothJourney>>;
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

const won='boss:bronze', clothProof='sogd_cloth:open', edictProof='sogd_edict:open', publicProof='sogd_public:open';
const innerX=14.5, outerX=18.5, stairsX=25.65;

async function enterCloth(j:Journey,info?:TestInfo){
  await j.walk(4.7,.23);
  await feet(j,edict,11);
  await previewOpen(j,cloth);
  if(info)await j.picture(info,'cloth-east-preview-from-edict');
  const got=await j.through(left,cloth,110);
  expect(got,JSON.stringify(got)).toMatchObject({room:cloth,y:11,grounded:true,hp:5,deaths:0,wet:false,oxygen:600});
  if(info)await j.picture(info,'cloth-real-arrival');
  return got;
}
async function leaveCloth(j:Journey,info?:TestInfo){
  await j.walk(86.5,.22);
  await previewOpen(j,edict);
  const got=await j.through(right,edict,110);
  expect(got,JSON.stringify(got)).toMatchObject({room:edict,y:11,grounded:true,hp:5,deaths:0,wet:false,oxygen:600});
  if(info)await j.picture(info,'cloth-return-to-edict');
  return got;
}
async function goBelow(j:Journey,info?:TestInfo){
  await j.walk(stairsX,.19);
  await feet(j,cloth,11);
  for(const f of [14,17,20,23]){
    await j.keys([down,jump],2,28);
    await feet(j,cloth,f);
    if(f===14&&info)await j.picture(info,'cloth-first-lower-drying-terrace');
  }
  await j.walk(outerX,.19);
  return feet(j,cloth,25);
}
async function goAbove(j:Journey){
  await j.walk(24.4,.19);
  await feet(j,cloth,25);
  await j.stepJump(right,10,13);
  await feet(j,cloth,23);
  await j.walk(stairsX,.19);
  for(const f of [20,17,14,11]){
    await j.keys([jump],34,17);
    await feet(j,cloth,f);
  }
}
async function fromInside(j:Journey){
  await j.walk(innerX,.19);
  return feet(j,cloth,25);
}

async function clothPanel(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'panel' in e&&e.panel==='cloth');
    if(!e)return null;
    const originX=p.player.cx+p.player.facing*3,originY=p.player.cy+2;
    const dx=e.cx-originX,dy=e.y-7-originY;
    const n=Math.ceil(Math.hypot(dx,dy));
    let occluded=false;
    for(let i=1;i<n;i++)occluded ||=p.map.solidRect(originX+dx*i/n,originY+dy*i/n,1,1);
    return {lit:!!p.save.flags['sogd_cloth:open'],x:e.cx/16,
      occluded,distance:Math.hypot(e.cx-p.player.cx,e.cy-p.player.cy),
      radius:p.lightRadius(),owned:p.has('light'),lighting:p.lighting};
  });
}
async function readCloth(j:Journey){
  await j.keys([up],2,17);
  return j.read();
}
async function dismiss(j:Journey){
  for(let i=0;i<14&&(await j.read()).modal;i++)await j.keys(['Enter'],2,15);
}

const words={ru:/Нас заперли с этой стороны/iu,tg:/Моро дар ҳамин тараф маҳкам карданд/iu,en:/They locked us in on this side/iu};
const readerTitle={ru:'Изнанка полотна',tg:'Пушти матоъ',en:'Reverse of the cloth'};

test('Своды: действительный сухой ход из Палаты и полный возврат без обоих свидетельств и без дара',async({page},info)=>{
  const j=await clothJourney(page,withoutLight,edict,earlier,['nahang','bronze']);
  expect(j.resumed).toMatchObject({room:edict,y:11,flags:{[won]:1},hp:5,grounded:true});
  await enterCloth(j,info);
  await j.walk(30.5,.22);
  expect(await feet(j,cloth,11)).toMatchObject({hp:5,coins:41,heartShards:0});
  await j.updates(8);
  await wayfindingPictures(j,page,info,'cloth-ordinary-pattern-and-reverse',30,'Изнанку ткани');
  expect(await clothPanel(page)).toMatchObject({lit:false,owned:false,occluded:true});
  await goBelow(j,info);
  await fromInside(j);
  expect(await clothPanel(page)).toMatchObject({lit:false,owned:false,occluded:false});
  await j.keys([light],100,11);
  await goAbove(j);
  const end=await leaveCloth(j,info);
  expect(end).toMatchObject({abilities:withoutLight,coins:41,collected:[]});
  expect(end.flags[clothProof]).toBeFalsy();
  expect(end.flags[edictProof]).toBeFalsy();
  expect(end.flags[publicProof]).toBeFalsy();
});

test('Своды: настоящий Свет снаружи не годится; отдельное полотно изнутри сразу сохраняется и перечитывается',async({page},info)=>{
  const j=await clothJourney(page,kit,edict,earlier,['nahang','bronze'],{wick:true});
  await enterCloth(j);
  await goBelow(j);
  const wrong=await feet(j,cloth,25);
  const panel=await clothPanel(page);
  expect(panel).toMatchObject({occluded:false,lit:false,owned:true});
  expect(wrong.x).toBeGreaterThan(panel!.x);
  expect(panel!.distance).toBeLessThan(100);
  await j.keys([light],89,12);
  expect((await raw(page)).flags[clothProof]).toBeFalsy();
  await j.picture(info,'cloth-lit-from-wrong-side-no-evidence');
  await fromInside(j);
  expect(await clothPanel(page)).toMatchObject({occluded:false,lit:false});
  await j.picture(info,'cloth-unread-before-real-hold');
  await j.keys([light],12,8);
  await j.keys([light],12,8);
  expect((await raw(page)).flags[clothProof]).toBeFalsy();
  await page.keyboard.down(light);
  try{
    await j.updates(35);
    expect((await raw(page)).flags[clothProof]).toBeFalsy();
    await j.updates(1);
    expect((await raw(page)).flags[clothProof]).toBe(1);
  }finally{await page.keyboard.up(light);}
  await j.updates(14);
  expect(await raw(page)).toMatchObject({flags:{[clothProof]:1},coins:41,collected:[]});
  const found=await j.read();
  expect(found).toMatchObject({modal:false,lighting:false});
  expect(found.flags[edictProof]).toBeFalsy();
  expect(found.flags[publicProof]).toBeFalsy();
  await j.picture(info,'cloth-visible-stitches-after-release');
  const reading=await readCloth(j);
  expect(reading.words).toMatch(words.ru);
  expect(reading.readerTitle).toBe(readerTitle.ru);
  await dismiss(j);
  await goAbove(j);
  await leaveCloth(j);
  expect((await j.continueSlot()).flags[clothProof]).toBe(1);
  await enterCloth(j);
  await goBelow(j);
  await fromInside(j);
  const before=await raw(page);
  expect((await readCloth(j)).words).toMatch(words.ru);
  await dismiss(j);
  await j.keys([light],90,14);
  expect(await raw(page)).toEqual(before);
});

test('Своды: настоящий Свет с верхнего яруса не проходит кладку, даже с Вечным фитилём',async({page},info)=>{
  const j=await clothJourney(page,kit,edict,{...earlier,[edictProof]:1},['nahang','bronze'],{wick:true});
  await enterCloth(j);
  await j.walk(stairsX,.19);
  for(const f of [14,17,20]){
    await j.keys([down,jump],2,28);
    await feet(j,cloth,f);
  }
  await j.walk(23.5,.2);
  const state=await clothPanel(page);
  expect(state).toMatchObject({occluded:true,owned:true,radius:190,lit:false});
  expect(state!.distance).toBeLessThan(190);
  await j.keys([light],85,10);
  expect((await raw(page)).flags[clothProof]).toBeFalsy();
  await j.picture(info,'cloth-wick-ray-blocked-by-pillar');
  await j.walk(stairsX,.19);
  await j.keys([down,jump],2,28);
  await feet(j,cloth,23);
  await fromInside(j);
  await j.keys([light],52,14);
  expect((await raw(page)).flags).toMatchObject({[clothProof]:1,[edictProof]:1});
  expect((await raw(page)).flags[publicProof]).toBeFalsy();
});

test('Своды: пассивное Звёздное сияние не выполняет проверку Света',async({page})=>{
  const j=await clothJourney(page,withoutLight,edict,earlier,['nahang','bronze'],{star:true});
  await enterCloth(j);
  await goBelow(j);
  await fromInside(j);
  expect(await clothPanel(page)).toMatchObject({lit:false,owned:false,lighting:true,occluded:false});
  await j.updates(90);
  await j.keys([light],90,14);
  expect((await raw(page)).flags[clothProof]).toBeFalsy();
});

test('Своды: без победы над Бронзовым подлинный дар на правильной стороне не подменяет победу',async({page})=>{
  const j=await clothJourney(page,kit,'r_boss',earlier,['nahang']);
  // Story normally excludes entering this region before Bronze. Isolate its local guard.
  await j.place(cloth,innerX,25);
  await feet(j,cloth,25);
  expect(await clothPanel(page)).toMatchObject({lit:false,owned:true,occluded:false});
  await j.keys([light],90,14);
  expect((await raw(page)).flags[clothProof]).toBeFalsy();
  expect((await j.read()).flags[won]).toBeFalsy();
});

for(const lang of ['tg','en'] as const){
  test('Своды: старое полотно независимо от дара перечитывается после Continue на '+lang,async({page},info)=>{
    const j=await clothJourney(page,withoutLight,cloth,{...earlier,[clothProof]:1},['nahang','bronze'],{lang,collected:[oldHeart],hearts:1});
    expect(j.resumed).toMatchObject({room:cloth,saveRoom:cloth,y:11,locale:lang,
      flags:{[clothProof]:1},heartShards:1,collected:[oldHeart]});
    expect(await clothPanel(page)).toMatchObject({lit:true,owned:false});
    const before=await raw(page);
    await goBelow(j);
    await fromInside(j);
    const reading=await readCloth(j);
    expect(reading.words).toMatch(words[lang]);
    expect(reading.readerTitle).toBe(readerTitle[lang]);
    await j.picture(info,'cloth-previously-saved-reader-'+lang);
    await dismiss(j);
    await j.continueSlot();
    await goBelow(j);
    await fromInside(j);
    expect((await readCloth(j)).words).toMatch(words[lang]);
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
  test('Своды: Continue '+name+' восстанавливает сухой адрес и сохраняет прежние свидетельства',async({page})=>{
    const j=await clothJourney(page,[...abilities],cloth,{...flags,[clothProof]:1,[edictProof]:1},[...bosses],{collected:[oldHeart],hearts:1});
    expect(j.resumed).toMatchObject({room:target,saveRoom:target,hp:5,grounded:true,wet:false,coins:41,heartShards:1,collected:[oldHeart]});
    expect(await raw(page)).toMatchObject({room:target,saveId:target,coins:41,heartShards:1,collected:[oldHeart],
      flags:{[clothProof]:1,[edictProof]:1,q_old_inlet_note:1},abilities:[...abilities],bosses:[...bosses]});
    expect((await j.continueSlot()).room).toBe(target);
  });
}

test('Своды: ход к Воротам открыт в обе стороны, но два свидетельства не открывают нижний люк Двора',async({page},info)=>{
  const j=await clothJourney(page,kit,edict,{...earlier,[clothProof]:1,[edictProof]:1},['nahang','bronze']);
  await enterCloth(j);
  await j.walk(5,.22);
  await j.keys([left,dash],3);
  expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Play).player.state)).toBe('dash');
  const west=await j.through(left,gate,120);
  expect(west,JSON.stringify(west)).toMatchObject({room:gate,y:28,grounded:true,hp:5});
  expect(west.visited).toContain(gate);
  await previewOpen(j,cloth);
  expect(await j.through(right,cloth,85)).toMatchObject({room:cloth,y:11,grounded:true,hp:5});
  await j.picture(info,'cloth-real-west-gate-return');
  await goBelow(j);
  await fromInside(j);
  expect(await readCloth(j)).toMatchObject({readerTitle:'Изнанка полотна',words:expect.stringMatching(words.ru)});
  await dismiss(j);
  await j.walk(22.5,.21);
  for(const f of [28,31]){
    await j.keys([down,jump],2,29);
    await feet(j,cloth,f);
  }
  await j.walk(14.5,.2);
  const downState=await j.through(down,cistern,104);
  expect(downState).toMatchObject({room:cloth,y:32,grounded:true,hp:5});
  expect(downState.visited).not.toContain(cistern);
  expect((await j.preview()).neighbor).toBeUndefined();
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter(e=>'key' in e&&/^(secret|coins):r_sogd_cloth:/.test(String(e.key))).length;
  })).toBe(0);
  await j.picture(info,'cloth-lower-cistern-raw-public-required');
  await j.keys([jump],34,14);
  await feet(j,cloth,31);
  await j.walk(22.5,.21);
  for(const f of [28,25]){
    await j.keys([jump],34,14);
    await feet(j,cloth,f);
  }
  await goAbove(j);
  await leaveCloth(j,info);
  expect(await raw(page)).toMatchObject({flags:{[clothProof]:1,[edictProof]:1},coins:41,collected:[]});
});

test('Своды: доверенный тач на 667×375, проход из Палаты, спуск, просмотр и перечитывание',async({browser,baseURL},info)=>{
  test.setTimeout(50000);
  const mobile=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    const j=await clothJourney(page,kit,edict,earlier,['nahang','bronze'],{lang:'tg'});
    expect(j.resumed).toMatchObject({room:edict,y:11,hp:5,locale:'tg'});
    const menuKeys=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
    await page.evaluate(()=>(window as unknown as W).__loop.start());
    const touch=await mobile.newCDPSession(page);
    const t=new FannTouch(page,touch);
    const tapDialogue=async()=>{
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:3,x:333,y:188}]});
      await t.mask(BIT.confirm);
      await liveFrames(page,3);
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await liveFrames(page,3);
    };
    const pose=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return {room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,hp:p.hp,ground:p.player.onGround,
        opened:!!p.save.flags['sogd_cloth:open'],lit:p.lighting,words:(p.modal as null|{script?:{text:string}[]})?.script?.[0]?.text};
    });
    const haltLeft=async(x:number)=>{
      await t.stick(-32,0);await t.mask(BIT.left);
      await page.waitForFunction(({room,x})=>{
        const p=(window as unknown as FannWindow).__game.scene as Play;
        return p.def.id===room&&p.player.onGround&&p.player.cx/16<x;
      },{room:cloth,x},{timeout:23000});
      await t.release();
    };
    await haltLeft(26.1);
    expect(await pose()).toMatchObject({room:cloth,y:11,ground:true,hp:5,opened:false});
    expect((await pose()).x).toBeGreaterThan(24.6);
    await page.screenshot({path:info.outputPath('cloth-touch-tajik-descent-landmark.png')});
    for(const f of [14,17,20,23]){
      await t.stick(0,32);await t.mask(BIT.down);
      await expect.poll(pose,{timeout:7000}).toMatchObject({room:cloth,y:f,hp:5,ground:true});
      await t.release();
    }
    await haltLeft(15.15);
    expect(await pose()).toMatchObject({room:cloth,y:25,ground:true,hp:5,opened:false});
    expect((await pose()).x).toBeGreaterThan(13);
    await t.button('light');await t.mask(BIT.light);
    await expect.poll(pose,{timeout:8500}).toMatchObject({room:cloth,y:25,hp:5,ground:true,opened:true,lit:true});
    await t.release();
    await page.screenshot({path:info.outputPath('cloth-touch-tajik-read-cue.png')});
    expect((await raw(page)).flags[clothProof]).toBe(1);
    expect((await raw(page)).flags[edictProof]).toBeFalsy();
    await t.stick(0,-32);await t.mask(BIT.up);
    await expect.poll(async()=>(await pose()).words,{timeout:7600}).toMatch(words.tg);
    await t.release();
    await liveFrames(page,12);
    await tapDialogue();
    await page.waitForFunction(()=>{
      const d=((window as unknown as FannWindow).__game.scene as Play).modal as null|{lines:string[][];shown:number};
      return !!d&&d.shown>=d.lines[0]!.join(' ').length;
    });
    await page.screenshot({path:info.outputPath('cloth-touch-tajik-evidence.png')});
    await tapDialogue();
    await expect.poll(async()=>(await pose()).words).toBeUndefined();
    await t.stick(0,-32);await t.mask(BIT.up);
    await expect.poll(async()=>(await pose()).words,{timeout:7600}).toMatch(words.tg);
    await t.release();
    expect((await raw(page)).flags[clothProof]).toBe(1);
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:menuKeys,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(11);
  }finally{
    await mobile.close();
  }
});
