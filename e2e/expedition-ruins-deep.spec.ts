import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const ruins='r_deep', hall='r_boss';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', up='ArrowUp', jump = 'Space';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim', 'light'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function ruinsJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = [], collected:string[]=[],heartShards=0) {
  await page.addInitScript(({ abilities, slot, spawn, flags, bosses, collected, heartShards }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({
      version: 3, room: spawn, saveId: spawn,
      abilities, coins: 41, collected,heartShards, visited:['l_village','l_cave','r_crypt',spawn],
      flags: { l_supply_live: 1, l_lantern_lit: 1, v_float_line: 1, q_old_inlet_note: 1, ...flags },
      bosses, difficulty:'normal',
    }));
  }, { abilities, slot, spawn, flags, bosses, collected, heartShards });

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
      saveRoom: p.save.room, difficulty:p.save.difficulty, locked:p.lockedDoors,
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

type Journey = Awaited<ReturnType<typeof ruinsJourney>>;
async function feet(j: Journey, room: string, y: number) {
  const s = await j.read();
  expect(s, JSON.stringify(s)).toMatchObject({ room, y, grounded: true, wet: false });
  return s;
}




const won='boss:bronze', heart='heart:r_deep:5,3';
const earlier={ [lifted]:1, [witness]:1, 'crypt:open':1, r_sogd_shutters:1 };
const futurePublic='sogd_public:open';
async function previewOpen(j:Journey,room:string){
  const known=(await j.read()).visited.includes(room);
  const p=await j.preview();
  expect(p.neighbor).toBe(room);
  expect(p.visited.includes(room)).toBe(known);
}
const raw=(page:Page)=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as {
  flags:Record<string,number>; abilities:string[]; room:string; saveId:string; coins:number; bosses:string[]; deaths:number;
  collected:string[];heartShards:number;
},slot);

const mouthX=134.55, mirrorX=14.55, kitDark=kit.filter(a=>a!=='light');
const guardianGate='all:boss:bronze';
async function fall(j:Journey,room:string,f:number){
  await j.keys([down,jump],2,27);
  return feet(j,room,f);
}
async function rise(j:Journey,room:string,f:number){
  await j.keys([jump],33,17);
  return feet(j,room,f);
}
async function hallTop(j:Journey){
  await feet(j,hall,12);
  if((await j.read()).x<86){
    await j.walk(85.5,.22);
    expect(await j.stepJump(right,10,24)).toMatchObject({room:hall,y:10,hp:5,grounded:true});
  }
  await j.walk(mouthX,.21);
  await feet(j,hall,12);
}
async function hallShaft(j:Journey){
  await hallTop(j);
  for(const f of [15,18,21,24,27,30])await fall(j,hall,f);
}
async function getSigns(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter(e=>'text' in e&&'show' in e&&'dir' in e).map(e=>{
      const s=e as unknown as {text:string;show:number;dir:string|null};
      return {text:s.text,show:s.show,dir:s.dir,x:e.cx/16,y:e.cy/16};
    });
  });
}
async function readSign(j:Journey,page:Page,kind:RegExp){
  const sign=(await getSigns(page)).find(s=>kind.test(s.text));
  expect(sign,JSON.stringify(await getSigns(page))).toBeDefined();
  await j.walk(sign!.x,.22);await j.updates(23);
  expect((await getSigns(page)).find(s=>s.text===sign!.text)?.show).toBeGreaterThan(.75);
  return sign!;
}
async function enterRuins(j:Journey,info?:TestInfo){
  await hallShaft(j);
  await previewOpen(j,ruins);
  if(info)await j.picture(info,'ruins-deep-real-open-hall-floor-preview');
  const s=await j.through(down,ruins,85,[jump]);
  expect(s,JSON.stringify(s)).toMatchObject({room:ruins,y:2,hp:5,wet:false,grounded:true,oxygen:600});
  if(info)await j.picture(info,'ruins-deep-first-safe-landing');
  return s;
}
async function deepFloor(j:Journey){
  await j.walk(mirrorX,.22);
  for(const f of [5,8,11])await fall(j,ruins,f);
}
async function backHall(j:Journey,info?:TestInfo){
  await j.walk(mirrorX,.23);
  await feet(j,ruins,11);
  for(const f of [8,5,2])await rise(j,ruins,f);
  await previewOpen(j,hall);
  const s=await j.through(up,hall,91,[jump]);
  expect(s,JSON.stringify(s)).toMatchObject({room:hall,hp:5,wet:false,oxygen:600});
  await j.updates(34);
  await feet(j,hall,30);
  if(info)await j.picture(info,'ruins-deep-authentic-upward-return');
  for(const f of [27,24,21,18,15,12])await rise(j,hall,f);
  return feet(j,hall,12);
}
async function gate(page:Page){
  return page.evaluate(flag=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'flag' in e&&e.flag===flag&&'solid' in e);
    return e ? (e as unknown as {solid:{active:boolean}}).solid.active : null;
  },guardianGate);
}

test('Провал: без победы обе створки физически закрыты; иные флаги не открывают проход',async({page},info)=>{
  // With historic flags but no Light, Bronze is dormant. Walk the authentic
  // Hall route all the way down; this face does not need a position fixture.
  const j=await ruinsJourney(page,kitDark,hall,{...earlier,[futurePublic]:1},['nahang']);
  await hallShaft(j);
  expect(await gate(page)).toBe(true);
  const shut=await j.through(down,ruins,110,[jump]);
  expect(shut,JSON.stringify(shut)).toMatchObject({room:hall,y:32,hp:5,wet:false,grounded:true});
  expect(shut.flags[won]).toBeFalsy();
  expect(shut.visited).not.toContain(ruins);
  expect((await j.preview()).neighbor).toBeUndefined();
  await j.picture(info,'ruins-deep-closed-hall-side');
  // The reverse face is otherwise unreachable in this negative fixture.
  await j.place(ruins,mirrorX,5);
  expect(await gate(page)).toBe(true);
  const rev=await j.through(up,hall,100,[jump]);
  expect(rev,JSON.stringify(rev)).toMatchObject({room:ruins,y:5,hp:5,wet:false,grounded:true});
  expect((await j.preview()).neighbor).toBeUndefined();
  expect(rev.flags[won]).toBeFalsy();
  await j.picture(info,'ruins-deep-closed-return-side');
});

test('Провал: реальная победа из старого списка открывает оба сухих перехода и весь подъём обратно',async({page},info)=>{
  const j=await ruinsJourney(page,kit,hall,earlier,['nahang','bronze']);
  expect(j.resumed).toMatchObject({room:hall,y:12,flags:{[won]:1},hp:5,coins:41});
  expect((await raw(page)).bosses).toContain('bronze');
  await hallTop(j);
  const hallCue=await readSign(j,page,/Провал/i);
  expect(hallCue.text).toMatch(/удерживай.+вниз/i);
  await j.picture(info,'ruins-deep-authorial-drop-sign');
  await enterRuins(j,info);
  expect(await gate(page)).toBe(false);
  await deepFloor(j);
  const upCue=await readSign(j,page,/Зал стража|к страж/i);
  expect(upCue.text).toMatch(/по доскам.+в люк/i);
  await j.picture(info,'ruins-deep-true-return-sign');
  await backHall(j,info);
  expect(await j.read()).toMatchObject({room:hall,coins:41,heartShards:0,collected:[],hp:5,deaths:0,flags:{[won]:1}});
  expect((await j.read()).abilities).toEqual(kit);
});

async function goHeart(j:Journey){
  await j.walk(42.28,.22);
  expect(await j.stepJump(right,10,24)).toMatchObject({room:ruins,y:9,hp:5,grounded:true});
  await j.walk(48.2,.2);
  expect(await j.stepJump(right,10,20)).toMatchObject({room:ruins,y:7,hp:5,grounded:true});
  await j.walk(52.55,.22);
}
async function liveHeart(page:Page){
  return page.evaluate(key=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter(e=>'key' in e&&e.key===key&&!e.dead).length;
  },heart);
}
test('Провал: старый ключ осколка сохраняется сразу; живой повторный заход его не удваивает',async({page},info)=>{
  const j=await ruinsJourney(page,kit,hall,{...earlier,[won]:1},['nahang']);
  await enterRuins(j);
  await deepFloor(j);
  expect(await liveHeart(page)).toBe(1);
  expect((await j.read()).heartShards).toBe(0);
  await goHeart(j);
  expect(await j.read()).toMatchObject({room:ruins,y:7,heartShards:1,coins:41,hp:5,collected:[heart]});
  expect(await raw(page)).toMatchObject({heartShards:1,collected:[heart]});
  expect(await liveHeart(page)).toBe(0);
  await j.picture(info,'ruins-deep-heart-stable-archived-key');
  expect(await j.continueSlot()).toMatchObject({room:hall,heartShards:1,collected:[heart],hp:5});
  await enterRuins(j);
  await deepFloor(j);
  await goHeart(j);
  expect(await j.read()).toMatchObject({room:ruins,heartShards:1,collected:[heart],hp:5});
  expect(await liveHeart(page)).toBe(0);
});

test('Провал: валидный старый слот не переспавнивает осколок и не требует снова побеждать',async({page})=>{
  const j=await ruinsJourney(page,kit,ruins,earlier,['nahang','bronze'],[heart],1);
  expect(j.resumed).toMatchObject({room:ruins,saveRoom:ruins,y:11,flags:{[won]:1},heartShards:1,collected:[heart],hp:5});
  expect(await liveHeart(page)).toBe(0);
  await goHeart(j);
  expect(await j.read()).toMatchObject({room:ruins,heartShards:1,collected:[heart],hp:5});
  await backHall(j);
});

for(const [name,abilities,flags,bosses,target] of [
  ['без пловца',kit.filter(a=>a!=='swim'),earlier,['nahang','bronze'],'l_cave'],
  ['без Наҳанга',kit,earlier,['bronze'],'l_cave'],
  ['без свидетельства',kit,{[lifted]:1},['nahang','bronze'],'r_threshold_yard'],
  ['без ламп',kit,{[lifted]:1,[witness]:1,r_sogd_shutters:1},['nahang','bronze'],'r_crypt'],
  ['без ставней',kit,{[lifted]:1,[witness]:1,'crypt:open':1},['nahang','bronze'],'r_crypt'],
  ['без Бронзового',kit,earlier,['nahang'],hall],
] as const){
  test('Провал: Continue '+name+' сохраняет осколок, монеты и историю на сухом адресе',async({page})=>{
    const j=await ruinsJourney(page,[...abilities],ruins,{...flags,[futurePublic]:1},[...bosses],[heart],1);
    expect(j.resumed).toMatchObject({room:target,saveRoom:target,hp:5,grounded:true,wet:false,coins:41,heartShards:1,collected:[heart]});
    expect(await raw(page)).toMatchObject({room:target,saveId:target,coins:41,heartShards:1,collected:[heart],
      flags:{[futurePublic]:1,q_old_inlet_note:1},abilities:[...abilities],bosses:[...bosses]});
    expect((await j.continueSlot()).room).toBe(target);
  });
}

test('Провал: доверенный сенсорный спуск и прыжок возвращают через реальный стык',async({browser,baseURL},info)=>{
  const mobile=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=expedition&room=r_boss&ab=dash,pogo,swim,light&hd=1',baseURL).href);
    await page.waitForFunction(id=>(window as unknown as FannWindow).__dev?.play()?.def.id===id,hall);
    // Isolate the gestures, not the layout: keyboard cases use no fixture
    // position change from the real previous-Hall Continue.
    await page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      p.save.flags['boss:bronze']=1;
      p.save.bosses.push('bronze');
      p.loadRoom('r_boss',{x:134.55*16-p.player.body.w/2,y:30*16-p.player.body.h});
    });
    const pose=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      return {room:p.def.id,y:p.player.bottom/16,ground:p.player.onGround,hp:p.hp,air:p.player.air};
    });
    const t=new FannTouch(page,await mobile.newCDPSession(page));
    await liveFrames(page,35);
    await t.stick(0,32);await t.mask(BIT.down);
    await expect.poll(pose,{timeout:9000}).toMatchObject({room:ruins,y:2,ground:true,hp:5,air:600});
    await t.release();
    await page.screenshot({path:info.outputPath('ruins-deep-trusted-drop.png')});
    await t.button('jump');await t.mask(BIT.jump);
    await expect.poll(pose,{timeout:9000}).toMatchObject({room:hall,hp:5,air:600});
    await t.release();
    await expect.poll(pose,{timeout:9000}).toMatchObject({room:hall,y:30,ground:true,hp:5,air:600});
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:0,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(2);
  }finally{
    await mobile.close();
  }
});

const secret='secret:r_deep:3,12', purse='coins:r_deep:3,12';
async function eastBay(j:Journey){
  await j.walk(73.5,.24);
  await feet(j,ruins,11);
  for(const f of [14,17,20,23,26,29])await fall(j,ruins,f);
  return feet(j,ruins,29);
}
async function leaveBay(j:Journey){
  await j.walk(73.5,.23);
  for(const f of [26,23,20,17,14,11])await rise(j,ruins,f);
  return feet(j,ruins,11);
}
async function bat(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'mobLook'in e&&e.mobLook==='bat'&&!e.dead) as undefined|{cx:number;cy:number;state:number;windup:number};
    return e?{x:e.cx/16,y:e.cy/16,state:e.state,t:e.windup}:null;
  });
}
test('Провал: западная Палата доступна, нижний люк пещер закрыт без оглашения даже с двумя свидетельствами',async({page},info)=>{
  const j=await ruinsJourney(page,kit,hall,{...earlier,[won]:1,'sogd_edict:open':1,'sogd_cloth:open':1,'lamp:r_sogd_names:23,14':1},['nahang']);
  await enterRuins(j);
  await deepFloor(j);
  await j.walk(4.8,.23);
  await previewOpen(j,'r_sogd_edict');
  const west=await j.through(left,'r_sogd_edict',85);
  expect(west,JSON.stringify(west)).toMatchObject({room:'r_sogd_edict',y:11,hp:5,grounded:true});
  expect(west.flags).toMatchObject({'sogd_edict:open':1,'sogd_cloth:open':1});
  expect(west.flags[futurePublic]).toBeFalsy();
  await j.picture(info,'ruins-deep-open-west-passage-to-records');
  const returned=await j.through(right,ruins,85);
  expect(returned,JSON.stringify(returned)).toMatchObject({room:ruins,y:11,hp:5,grounded:true,wet:false});

  await eastBay(j);
  const lowerCue=await readSign(j,page,/Нижний проём запечатан/i);
  expect(lowerCue.text).toMatch(/поднимись.+налево/i);
  await j.walk(74.5,.19);
  await j.keys([down,jump],2,30);
  const blocked=await j.through(down,'k_entry',100);
  expect(blocked,JSON.stringify(blocked)).toMatchObject({room:ruins,y:32,grounded:true,hp:5,deaths:0});
  expect(blocked.flags[futurePublic]).toBeFalsy();
  expect(blocked.visited).not.toContain('k_entry');
  expect(blocked.collected).not.toContain(secret);
  expect((await j.preview()).neighbor).toBeUndefined();
  await j.picture(info,'ruins-deep-lower-shutter-without-public');
  await j.keys([jump],34,14);
  expect(await j.read()).toMatchObject({room:ruins,y:29,grounded:true,hp:5});
  await leaveBay(j);
  await backHall(j);
});
test('Провал: в нижней нише настоящий замах мыши и безопасный уход; тайник берётся отдельно',async({page},info)=>{
  const j=await ruinsJourney(page,kit,ruins,{...earlier,[won]:1},['nahang']);
  await eastBay(j);
  expect(await bat(page)).toMatchObject({state:0,t:0});
  expect((await j.read()).collected).not.toContain(secret);
  await j.walk(76.4,.23);
  await page.keyboard.down(right);
  try{
    await page.evaluate(()=>{
      const g=(window as unknown as W).__game;
      for(let i=0;i<48;i++){
        g.update();
        if((g.scene as Play).ents.some(e=>'mobLook'in e&&e.mobLook==='bat'&&'windup'in e&&Number(e.windup)>0))break;
      }
    });
  }finally{await page.keyboard.up(right);}
  expect(await bat(page)).toMatchObject({state:1});
  expect((await bat(page))!.t).toBeGreaterThanOrEqual(12);
  expect((await j.read()).collected).not.toContain(secret);
  await j.picture(info,'ruins-deep-bat-real-windup');
  await j.keys([left,'KeyC'],14,21);
  const evaded=await j.read();
  expect(evaded,JSON.stringify(evaded)).toMatchObject({room:ruins,y:29,hp:5,deaths:0});
  expect(evaded.x).toBeLessThan(76);
  expect(evaded.collected).not.toContain(secret);
  // Face back toward the diving creature and wait for its real approach
  // into charog range while the player can still cast from outside contact.
  await j.keys([right],2);
  const shot=await page.evaluate(()=>{
    const g=(window as unknown as W).__game;
    for(let i=0;i<70;i++){
      const p=g.scene as Play;
      const e=p.ents.find(e=>'mobLook'in e&&e.mobLook==='bat'&&!e.dead);
      if(e){
        const dx=e.cx-p.player.cx;
        if(dx>22&&dx<93&&Math.abs(e.cy-(p.player.cy-2))<=6)return {dx,x:p.player.cx/16,hp:p.hp};
      }
      g.update();
    }
    return null;
  });
  expect(shot).toMatchObject({hp:5});
  await j.keys(['KeyF'],2,38);
  expect(await bat(page)).toBeNull();
  expect((await j.read()).hp).toBe(5);
  // Sweep the separate ambient Bat drop before measuring the hidden purse.
  const loot=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter(e=>'value'in e&&'back'in e&&!e.dead).map(e=>e.cx/16);
  });
  for(const x of loot){
    expect(x).toBeLessThan(78.7);
    await j.walk(x,.26);
  }
  const before=await j.read();
  expect(before.collected).not.toContain(secret);
  await j.walk(82.45,.23);
  expect((await j.read()).collected).toEqual(expect.arrayContaining([secret,purse]));
  expect((await j.read()).coins).toBe(before.coins+30);
  await j.picture(info,'ruins-deep-intentional-cache-found');
  await leaveBay(j);
  expect((await j.read()).hp).toBe(5);
  await eastBay(j);
  await j.walk(82.45,.23);
  expect((await j.read()).coins).toBe(before.coins+30);
  await leaveBay(j);
  await backHall(j);
});
