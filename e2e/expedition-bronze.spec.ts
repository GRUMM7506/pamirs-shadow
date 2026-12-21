import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Bronze } from '../src/game/entities/bosses';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const crypt='r_crypt', arena='r_boss', bronze='bronze';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', jump = 'Space', lightKey='KeyV';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim', 'light'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function bronzeJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = [], freshCombat=false) {
  await page.addInitScript(({ abilities, slot, spawn, flags, bosses, freshCombat }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({
      version: 3, room: spawn, saveId: spawn,
      abilities, coins: 41, visited: freshCombat ? ['r_crypt','r_boss'] : ['l_village', 'l_pier', 'l_cave', 'l_tunnel', spawn],
      flags: freshCombat ? flags : { l_supply_live: 1, l_lantern_lit: 1, v_float_line: 1, q_old_inlet_note: 1, ...flags },
      bosses, difficulty:'normal',
    }));
  }, { abilities, slot, spawn, flags, bosses, freshCombat });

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
    await keys(['Enter'], 2, freshCombat?0:70);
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

type Journey = Awaited<ReturnType<typeof bronzeJourney>>;
async function feet(j: Journey, room: string, y: number) {
  const s = await j.read();
  expect(s, JSON.stringify(s)).toMatchObject({ room, y, grounded: true, wet: false });
  return s;
}



const witnessProof={ [lifted]:1, [witness]:1 };
const opened='crypt:open', shutters='r_sogd_shutters', won='boss:bronze';
const route={...witnessProof,[opened]:1,[shutters]:1};
const raw=(page:Page)=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as {
  flags:Record<string,number>; abilities:string[]; room:string; saveId:string; coins:number; bosses:string[]; deaths:number;
},slot);

async function nativeBoss(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const b=p.ents.find(e=>'bossId' in e&&e.bossId==='bronze') as Bronze|undefined;
    return b?{awake:b.awake,hp:b.hp,maxHp:b.maxHp,x:b.cx/16,y:b.cy/16,state:b.state,stateT:b.stateT,
      windup:b.windup,intro:b.introT,lit:b.litT,dying:b.dyingT,phase:b.phase}:null;
  });
}
async function cryptLanding(j:Journey){
  await j.walk(41.5,.23);
  await feet(j,crypt,11);
  for(const f of [14,17,20,23,26,29,32]){
    await j.keys([down,jump],2,25);
    await feet(j,crypt,f);
  }
  await j.walk(54.35,.22);
  await feet(j,crypt,32);
  const f=await j.stepJump(right,15,26);
  expect(f,JSON.stringify(f)).toMatchObject({room:crypt,y:29,hp:5,grounded:true});
  return j.walk(57.15,.22);
}
async function previewOpen(j:Journey,room:string){
  const known=(await j.read()).visited.includes(room);
  const p=await j.preview();
  expect(p.neighbor).toBe(room);
  expect(p.visited.includes(room)).toBe(known);
}

const bothGate='all:crypt:open,r_sogd_shutters';
async function nativeGates(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter(e=>'flag' in e&&'solid' in e&&'open' in e).map(e=>{
      const gate=e as unknown as {flag:string;solid:{active:boolean};open:number};
      return {flag:gate.flag,x:e.x/16,closed:gate.solid.active,raise:gate.open};
    }).sort((a,b)=>a.x-b.x);
  });
}
async function enterArena(j:Journey,info?:TestInfo){
  await cryptLanding(j);
  await previewOpen(j,arena);
  if(info)await j.picture(info,'bronze-preview-with-both-real-prerequisites');
  const arrive=await j.through(right,arena,85);
  expect(arrive,JSON.stringify(arrive)).toMatchObject({room:arena,y:12,hp:5,wet:false,grounded:true,locked:false});
  return arrive;
}
async function wakeArena(j:Journey,page:Page){
  await j.walk(16.2,.23);
  await page.keyboard.down(right);
  try{
    await page.evaluate(()=>{
      const g=(window as unknown as W).__game;
      for(let i=0;i<75 && !(g.scene as Play).lockedDoors;i++) g.update();
    });
  }finally{await page.keyboard.up(right);}
  await j.updates(12);
  const s=await j.read();
  expect(s,JSON.stringify(s)).toMatchObject({room:arena,hp:5,difficulty:'normal',locked:true,arenaBoss:bronze});
  const boss=await nativeBoss(page);
  expect(boss).toMatchObject({awake:true});
  expect(boss!.intro).toBeGreaterThan(0);
  expect((await nativeGates(page)).filter(g=>g.flag===won).map(g=>g.closed)).toEqual([true,true]);
  expect((await raw(page)).flags[won]).toBeFalsy();
  return boss!;
}
async function retreat(j:Journey,info?:TestInfo){
  // The Bronze victory side now reaches the authored southern descent.
  // Walk back over its bypass boards, then climb the east face of the sill.
  if((await j.read()).x>108.25){
    await j.walk(108.55,.18);
    expect(await j.stepJump(left,10,24)).toMatchObject({room:arena,y:10,grounded:true,hp:5});
  }
  await j.walk(4.6,.22);
  await previewOpen(j,crypt);
  const s=await j.through(left,crypt,87);
  expect(s,JSON.stringify(s)).toMatchObject({room:crypt,y:29,hp:5,deaths:0,wet:false,grounded:true,locked:false});
  if(info)await j.picture(info,'bronze-true-crypt-retreat');
}

for(const [name,flags] of [
  ['без ламп', {...witnessProof,[shutters]:1}],
  ['без дневных ставней', {...witnessProof,[opened]:1}],
] as const){
  test('Зал стража: '+name+' обе стороны закрыты даже после архивной победы',async({page},info)=>{
    const j=await bronzeJourney(page,kit,crypt,{...flags},['nahang','bronze']);
    // Without Crypt light the earlier interior memorial grille also blocks
    // this outer landing. Isolate each outer face to prove its own condition.
    await j.place(crypt,56.4,29);
    const outside=await j.through(right,arena,100);
    expect(outside,JSON.stringify(outside)).toMatchObject({room:crypt,y:29,hp:5,wet:false,grounded:true});
    expect(outside.x).toBeCloseTo(57.69,1);
    expect(outside.visited).not.toContain(arena);
    expect((await j.preview()).neighbor).toBeUndefined();
    expect((await nativeGates(page)).find(g=>g.flag===bothGate)?.closed).toBe(true);
    await j.picture(info,'bronze-no-preview-from-crypt');
    await j.place(arena,5.7,12);
    const reverse=await j.through(left,crypt,110);
    expect(reverse,JSON.stringify(reverse)).toMatchObject({room:arena,y:12,hp:5,wet:false,grounded:true});
    expect(reverse.x).toBeCloseTo(2.31,1);
    expect((await j.preview()).neighbor).toBeUndefined();
    expect((await nativeGates(page)).find(g=>g.flag===bothGate)?.closed).toBe(true);
    expect(await nativeBoss(page)).toBeNull();
    await j.picture(info,'bronze-no-preview-from-hall');
  });
}

test('Зал стража: после двух условий вход безопасен, отход открыт до линии боя',async({page},info)=>{
  const j=await bronzeJourney(page,kit,crypt,route,['nahang']);
  await enterArena(j,info);
  await j.walk(13.22,.26);
  await j.updates(104);
  const before=await j.read();
  expect(before).toMatchObject({room:arena,y:12,hp:5,difficulty:'normal',locked:false,arenaBoss:null});
  expect(await nativeBoss(page)).toMatchObject({awake:false});
  expect((await nativeGates(page)).filter(g=>g.flag===won).map(g=>g.closed)).toEqual([false,false]);
  await j.picture(info,'bronze-safe-approach-before-combat');
  await retreat(j,info);
  expect((await raw(page)).flags[won]).toBeFalsy();
  expect((await raw(page)).coins).toBe(41);
});

test('Зал стража: настоящая смерть в закрытой арене возвращает к безопасной стороне и позволяет повтор',async({page},info)=>{
  const j=await bronzeJourney(page,kit,crypt,route,['nahang']);
  await enterArena(j);
  await wakeArena(j,page);
  await j.keys([left],65,5);
  const locked=await feet(j,arena,12);
  expect(locked.x).toBeCloseTo(15.31,1);
  expect(locked.hp).toBe(5);
  expect((await j.preview()).neighbor).toBeUndefined();
  await j.picture(info,'bronze-both-fight-shutters-locked');
  await page.keyboard.down(right);
  try{
    await page.evaluate(()=>{
      const g=(window as unknown as W).__game;
      for(let i=0;i<6500 && (g.scene as Play).save.deaths===0;i++)g.update();
    });
  }finally{await page.keyboard.up(right);}
  expect((await j.read()).deaths).toBe(1);
  await j.updates(155);
  expect(await j.read()).toMatchObject({room:crypt,y:11,wet:false,grounded:true,hp:5,coins:21,deaths:1,locked:false,flags:{[opened]:1,[shutters]:1}});
  expect((await raw(page)).flags[won]).toBeFalsy();
  await j.picture(info,'bronze-actual-death-crypt-restore');
  await enterArena(j);
  const rematch=await wakeArena(j,page);
  expect(rematch.hp).toBe(rematch.maxHp);
  expect((await raw(page)).deaths).toBe(1);
});

for(const [name,flags,bosses,target] of [
  ['нет ламп',{...witnessProof,[shutters]:1},['nahang','bronze'],crypt],
  ['нет ставней',{...witnessProof,[opened]:1},['nahang','bronze'],crypt],
  ['нет свидетельства',{[lifted]:1,[opened]:1,[shutters]:1},['nahang','bronze'],'r_threshold_yard'],
  ['нет победы над Наҳангом',route,['bronze'],'l_cave'],
] as const){
  test('Зал стража: Continue старого адреса ('+name+') сохраняет данные и возвращает в сухое место',async({page})=>{
    const j=await bronzeJourney(page,kit,arena,{...flags},[...bosses]);
    expect(j.resumed).toMatchObject({room:target,saveRoom:target,hp:5,wet:false,grounded:true,coins:41,flags:{q_old_inlet_note:1}});
    expect(await raw(page)).toMatchObject({room:target,saveId:target,coins:41,bosses:expect.arrayContaining(['bronze'])});
    expect((await raw(page)).abilities).toEqual(kit);
    expect((await j.continueSlot()).room).toBe(target);
  });
}

async function annexRisers(j:Journey,target:number){
  const dir=(await j.read()).x<target?right:left;
  const done=(x:number)=>dir===right?x>=target:x<=target;
  for(let i=0;i<140;i++){
    const before=await j.read();
    if(done(before.x)){await j.updates(8);return;}
    await j.keys([dir],8);
    const after=await j.read();
    expect(after,JSON.stringify(after)).toMatchObject({room:arena,hp:5});
    if(before.grounded&&after.grounded&&Math.abs(before.x-after.x)<.20){
      await j.keys([dir,jump],17);
      await j.keys([dir],8);
    }
  }
  throw new Error('Cannot reach the active east annex platform: '+JSON.stringify(await j.read()));
}

async function wellStillNeedsItsBowl(j:Journey,page:Page){
  const assumed=await j.read();
  expect(assumed.flags['well:open']??0).toBe(0);
  expect(assumed.flags[shutters]).toBe(1);
  const closed=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    // In 103 the masonry was replaced by a real unlit two-condition shutter.
    return p.map.solidRect(239*16+3,8*16+3,8,8);
  });
  expect(closed).toBe(true);
  await j.walk(85.5,.22);
  expect(await j.stepJump(right,10,24)).toMatchObject({room:arena,y:10,grounded:true,hp:5});
  await j.walk(146.8,.26);
  await annexRisers(j,234.4);
  const out=await j.through(right,'r_well',100);
  expect(out,JSON.stringify(out)).toMatchObject({room:arena,y:11,hp:5,wet:false,grounded:true});
  expect(out.x).toBeGreaterThan(238);
  expect(out.x).toBeLessThan(239);
  expect(out.visited).not.toContain('r_well');
  expect(out.visited).not.toContain('r_deep');
  await annexRisers(j,146.8);
}

for(const [name,flags,bosses] of [
  ['из архивного списка',route,['nahang','bronze']],
  ['по прямой архивной метке',{...route,[won]:1},['nahang']],
] as const){
  test('Зал стража: победа '+name+' не повторяет бой или награду и не заменяет чашу Колодца',async({page})=>{
    const j=await bronzeJourney(page,kit,arena,{...flags},[...bosses]);
    expect(j.resumed).toMatchObject({room:arena,y:12,hp:5,coins:41,wet:false,grounded:true,locked:false});
    expect(await nativeBoss(page)).toBeNull();
    await j.walk(30.5,.25);
    await j.updates(165);
    expect((await j.read()).arenaBoss).toBeNull();
    await wellStillNeedsItsBowl(j,page);
    expect(await nativeBoss(page)).toBeNull();
    expect(await raw(page)).toMatchObject({coins:41});
    await retreat(j);
  });
}

test('Зал стража: доверенное сенсорное движение проходит в преддверие и назад без боя и клавиатуры',async({browser,baseURL},info)=>{
  const mobile=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=expedition&room=r_crypt&ab=dash,pogo,swim,light&hd=1',baseURL).href);
    await page.waitForFunction(id=>(window as unknown as FannWindow).__dev?.play()?.def.id===id,crypt);
    // Gesture isolation. The previous tests walk from actual Continue all the
    // way down to this stance without any debug moves.
    await page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      p.save.flags['crypt:open']=1;
      p.save.flags.r_sogd_shutters=1;
      p.loadRoom('r_crypt',{x:55.7*16-p.player.body.w/2,y:29*16-p.player.body.h});
    });
    const pose=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      return {room:p.def.id,y:p.player.bottom/16,ground:p.player.onGround,hp:p.hp,combat:!!p.bossActive,locked:p.lockedDoors};
    });
    const t=new FannTouch(page,await mobile.newCDPSession(page));
    await liveFrames(page,34);
    await t.stick(32,0);
    await t.mask(BIT.right);
    await expect.poll(pose,{timeout:8000}).toMatchObject({room:arena,y:12,ground:true,hp:5,combat:false,locked:false});
    await t.release();
    await page.screenshot({path:info.outputPath('bronze-trusted-touch-safe-entrance.png')});
    await t.stick(-32,0);
    await t.mask(BIT.left);
    await expect.poll(pose,{timeout:8000}).toMatchObject({room:crypt,y:29,ground:true,hp:5,combat:false,locked:false});
    await t.release();
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:0,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(2);
  }finally{
    await mobile.close();
  }
});

const secret='secret:r_boss:below-the-vigil', purse='coins:r_boss:below-the-vigil';
async function inputFight(page:Page){
  // The driver only supplies decoded native controls for a live Standard
  // fight. It reads warning shapes and player cooldowns exactly as an
  // attentive player would. It neither changes a body/room nor grants a gift.
  return page.evaluate(bits=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,pl=p.player;
    const b=p.ents.find(e=>'bossId' in e&&e.bossId==='bronze') as Bronze;
    const keyState=new Set<string>();
    const commonKeys:[string,number][]=[
      ['ArrowLeft',bits.left],['ArrowRight',bits.right],['KeyX',bits.attack],
      ['KeyC',bits.dash],['Space',bits.jump],['KeyF',bits.cast],['KeyR',bits.heal],['KeyV',bits.light],
    ];
    const setKey=(code:string,down:boolean)=>{
      if(keyState.has(code)===down)return;
      if(down)keyState.add(code);else keyState.delete(code);
      window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
    };
    const stats={frames:0,light:0,litStrikes:0,attacks:0,dashes:0,jumps:0,reflected:0,tells:[] as number[],
      firstTell:0,foe:b.hp,health:5,deaths:0,x:0,bx:0};
    type Threat={eta?:number;burn?:number;color?:string;speed?:number;dir?:number;friendly?:boolean;
      dead:boolean;hittable:boolean;x:number;w:number;cx:number;cy:number};
    let jumpT=0,dashT=0,hitCad=0,castT=0;
    try{
      for(;stats.frames<19000 && g.scene===p && p.hp>0 && !b.dead;stats.frames++){
        const dx=b.cx-pl.cx,d=Math.abs(dx),side=dx<0?-1:1,toward=pl.facing===side,within=d>22&&d<42;
        const free=pl.state==='normal';
        const es=p.ents as unknown as Threat[];
        const beams=es.filter(e=>typeof e.eta==='number'&&e.color==='#ff6a2a'&&e.x<=pl.cx&&e.x+e.w>=pl.cx&&!e.dead);
        const waves=es.filter(e=>typeof e.speed==='number'&&typeof e.dir==='number'&&Math.abs(e.cx-pl.cx)<50&&!e.dead&&e.dir===Math.sign(pl.cx-e.cx)&&e.color===b.color);
        const pellets=es.filter(e=>e.hittable&&e!==(b as unknown as Threat)&&typeof e.friendly==='boolean'&&!e.dead&&!e.friendly&&Math.abs(e.cx-pl.cx)<45&&Math.abs(e.cy-pl.cy)<25);
        const barrier=side<0?pl.cx>=670:pl.cx<=300;
        let dir=0,attack=false,dash=false,jumpNow=false,cast=false,heal=false;
        if(!b.awake)dir=1;
        else if(b.introT>0){
          if(d>38)dir=side;
          if(d<33)dir=-side;
        }else if(!b.dyingT){
          if(d>41)dir=side;
          if(d<35)dir=-side;
          if(dir===-side&&barrier)dir=0;
          const sword=b.state===1&&Math.sign(pl.cx-b.cx)===b.facing&&b.stateT>=5&&b.stateT<52;
          const charge=b.state===5&&b.stateT>=3&&d<113;
          const leap=b.state===7&&b.stateT>24&&b.stateT<76;
          const shieldWave=b.state===3&&b.stateT>=24&&b.stateT<=43&&d<90;
          if(b.retortT&&d<77){
            dir=-side;
            if(barrier&&b.retortT<=15&&free&&d<64&&dashT===0){dir=side;dash=true;}
          }else if(sword){
            if(d<79)dir=-side;
            if((barrier||(b.windup<11&&d<55))&&free&&pl.dashCd===0&&pl.dashAvail&&d<65){dir=side;dash=true;}
          }else if(leap){
            if(b.stateT<33)dir=0;
            else{
              dir=barrier&&d>65?(pl.cx>480?-1:1):-side;
              if(b.stateT<55&&free&&pl.dashCd===0&&pl.dashAvail&&d<90)dash=true;
            }
          }else if(charge){
            if(free&&d<69&&pl.dashCd===0&&pl.dashAvail&&b.stateT>=11&&Math.sign(pl.cx-b.cx)===b.facing){dir=side;dash=true;}
            else if(d<81)dir=-side;
          }else if(b.state===4&&b.stateT>66&&d<42)dir=-side;
          if((beams.some(e=>e.eta!<=8&&e.eta!>=1)||waves.some(e=>Math.abs(e.cx-pl.cx)<28)||shieldWave)&&pl.onGround&&jumpT===0){
            if(d>65||!charge)jumpT=17;
          }
          if(b.state===2&&b.stateT>=15&&b.stateT<70&&pellets.length&&!p.attack&&pl.onGround&&jumpT===0){
            if(pellets.some(e=>Math.abs(e.cx-pl.cx)<34)||!toward)jumpT=17;
          }
          if(jumpT>0){jumpNow=true;jumpT--;}
          if(!b.retortT&&free&&hitCad===0){
            if(pellets.length&&!dash&&toward)attack=true;
            else if(within&&!sword&&!charge&&!leap&&!dash&&!jumpNow&&toward)attack=true;
          }
          if(castT===0&&p.light>2.55&&d>70&&d<140&&toward&&!dash&&!attack&&(b.state===4||b.state===6||b.state===0)&&(!b.retortT||b.retortT<15))cast=true;
          const safeHeal=!beams.some(e=>e.eta!<50&&e.eta!>=-(e.burn??0))&&!waves.length&&!pellets.length&&
            ((b.state===4&&(b.stateT<4||(b.stateT>89&&b.stateT<105)))||(b.state===6&&b.stateT<29&&d>46)||
            (b.state===8&&d>82&&b.stateT<10)||(b.state===0&&b.stateT<10&&d>100));
          if((p.hp<=3&&p.light>=1.1&&free&&safeHeal)||p.focusT){dir=0;attack=false;dash=false;jumpNow=false;cast=false;heal=true;}
        }
        if(!dash&&dir===0&&!toward&&free&&d>25&&(pellets.length||within)&&!heal&&!b.retortT)dir=side;
        if(b.windup>0){
          if(!stats.tells.includes(b.state))stats.tells.push(b.state);
          if(!stats.firstTell){
            stats.firstTell=b.windup;
            g.render(1); // Capture the actual first visible attack warning.
          }
        }
        const light=b.awake&&b.introT===0&&!b.dyingT&&!heal&&p.light>.19&&d<148;
        if(attack)hitCad=8;
        if(dash)dashT=50;
        if(cast)castT=30;
        if(hitCad>0)hitCad--;
        if(dashT>0)dashT--;
        if(castT>0)castT--;
        const mask=(dir<0?bits.left:dir>0?bits.right:0)|(attack?bits.attack:0)|(dash?bits.dash:0)|
          (jumpNow?bits.jump:0)|(cast?bits.cast:0)|(heal?bits.heal:0)|(light?bits.light:0);
        const hp=b.hp,lit=b.litT,deflect=b.deflectT;
        for(const [code,bit] of commonKeys)setKey(code,!!(mask&bit));
        g.update();
        if(light)stats.light++;
        if(attack)stats.attacks++;
        if(jumpNow)stats.jumps++;
        if(pl.state==='dash')stats.dashes++;
        if(b.hp<hp&&lit>0&&p.attack)stats.litStrikes++;
        if(b.deflectT>deflect)stats.reflected++;
        stats.foe=b.hp;stats.health=p.hp;stats.deaths=p.save.deaths;stats.x=pl.cx/16;stats.bx=b.cx/16;
      }
    }finally{for(const code of keyState)setKey(code,false);}
    return stats;
  },BIT);
}
test('Зал стража: нормальный бой живыми приёмами, одна сохранённая награда и обратный путь',async({page},info)=>{
  // A real valid historical Hall checkpoint isolates full Normal combat. The
  // separate approach/death cases play from Crypt's real checkpoint, not here.
  const j=await bronzeJourney(page,kit,arena,{[opened]:1,[shutters]:1,[witness]:1},['serpent','dev','nahang'],true);
  expect(j.resumed).toMatchObject({room:arena,y:12,hp:5,coins:41,difficulty:'normal',locked:false});
  expect(j.resumed.abilities).toEqual(kit);
  expect(await nativeBoss(page)).toMatchObject({awake:false,lit:0});
  const stats=await inputFight(page);
  expect(stats.firstTell,JSON.stringify(stats)).toBeGreaterThanOrEqual(20);
  await page.screenshot({path:info.outputPath('bronze-real-telegraph.png')});
  expect((await raw(page)).flags[won],JSON.stringify(stats)).toBe(1);
  expect(stats.attacks).toBeGreaterThan(0);
  expect(stats.light).toBeGreaterThan(10);
  expect(stats.litStrikes).toBeGreaterThan(0);
  expect(stats.jumps+stats.dashes).toBeGreaterThan(0);
  expect(stats.tells.length).toBeGreaterThan(1);
  expect(await raw(page)).toMatchObject({flags:{[won]:1,[opened]:1,[shutters]:1},coins:81,bosses:expect.arrayContaining([bronze])});
  expect((await raw(page)).bosses.filter(b=>b===bronze)).toHaveLength(1);
  expect((await j.read()).collected).not.toContain(secret);
  await j.picture(info,'bronze-real-victory');
  // No movement or pickups before reloading the persisted winning result.
  const restore=await j.continueSlot();
  expect(restore).toMatchObject({room:arena,y:12,hp:5,coins:81,flags:{[won]:1}});
  expect(await nativeBoss(page)).toBeNull();
  await j.walk(40,.26);
  await j.updates(141);
  expect(await j.read()).toMatchObject({room:arena,hp:5,coins:81,arenaBoss:null,locked:false});
  await wellStillNeedsItsBowl(j,page);
  await retreat(j,info);
  await j.walk(57.15,.22);
  expect(await j.through(right,arena,87)).toMatchObject({room:arena,y:12,hp:5,coins:81,locked:false});
  expect(await nativeBoss(page)).toBeNull();
  expect((await raw(page)).coins).toBe(81);
});

test('Зал стража: необязательная ниша +30, сухой подъём и повтор без дублирования',async({page},info)=>{
  const j=await bronzeJourney(page,kit,arena,{...route,[won]:1},['nahang','bronze']);
  await j.walk(50.6,.21);
  const above=await feet(j,arena,12);
  expect(above.collected).not.toContain(secret);
  await j.picture(info,'bronze-hidden-before-deliberate-drop');
  await j.keys([down,jump],2,28);
  await feet(j,arena,15);
  await j.walk(55.45,.25);
  expect(await j.read()).toMatchObject({coins:71,hp:5,collected:expect.arrayContaining([secret,purse])});
  await j.picture(info,'bronze-optional-recess-found');
  await j.walk(50.6,.21);
  await j.keys([jump],36,15);
  await feet(j,arena,12);
  await j.keys([down,jump],2,28);
  await j.walk(55.45,.25);
  expect((await j.read()).coins).toBe(71);
});

test('Зал стража: короткая вспышка не вскрывает сердце, реальный удержанный свет вскрывает',async({page},info)=>{
  const j=await bronzeJourney(page,kit,crypt,route,['nahang']);
  await enterArena(j);
  await wakeArena(j,page);
  await page.keyboard.down(right);
  try{
    await page.evaluate(()=>{
      const g=(window as unknown as W).__game;
      for(let i=0;i<160;i++){
        const p=g.scene as Play,b=p.bossActive as Bronze;
        if(Math.hypot(b.cx-p.player.cx,b.cy-p.player.cy)<143)break;
        g.update();
      }
    });
  }finally{await page.keyboard.up(right);}
  await j.updates((await nativeBoss(page))!.intro);
  const before=await nativeBoss(page);
  expect(before).toMatchObject({awake:true,lit:0,intro:0});
  await j.keys([lightKey],7,4);
  expect(await nativeBoss(page)).toMatchObject({lit:0,hp:before!.hp});
  await j.picture(info,'bronze-heart-closed-after-short-exposure');
  await j.keys([lightKey],8);
  const exposed=await nativeBoss(page);
  expect(exposed!.lit).toBeGreaterThanOrEqual(80);
  expect(exposed!.hp).toBe(before!.hp);
  expect((await raw(page)).flags[won]).toBeFalsy();
  expect((await j.read()).hp).toBe(5);
  await j.picture(info,'bronze-luminous-heart-after-held-light');
});

test('Зал стража: старые флаги без дара позволяют разведать зал и вернуться, не начиная бой',async({page})=>{
  const noLight=kit.filter(a=>a!=='light');
  const j=await bronzeJourney(page,noLight,crypt,route,['nahang']);
  await enterArena(j);
  await j.walk(23.3,.23);
  await j.keys([lightKey],45,38);
  expect(await nativeBoss(page)).toMatchObject({awake:false,lit:0});
  expect(await j.read()).toMatchObject({room:arena,hp:5,locked:false,arenaBoss:null});
  expect((await raw(page)).abilities).toEqual(noLight);
  await retreat(j);
});
