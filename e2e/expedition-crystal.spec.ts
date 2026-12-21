import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import type { Enemy } from '../src/game/entities/enemies';
import type { Crystal, Shot } from '../src/game/entities/items';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const cave = 'k_entry', crystal = 'k_crystal';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight', down = 'ArrowDown';
const jump = 'Space', sword = 'KeyX', light = 'KeyV';
const kit = ['dash','pogo','swim'];
const publicProof = 'sogd_public:open';
const future = ['k_bats','h_open_ledger'];
const futureFlags = { fann_echo_addressed:1, h_hatch:1, 'boss:shadow':1, hisor_watch_kept:1, h_ledger_witnessed:1 };

async function journey(page:Page, {abilities=kit, rewards={}, spawn=cave, extra={}}:{
  abilities?:string[];rewards?:Record<string,number>;spawn?:string;extra?:Record<string,unknown>;
}={}){
  await page.addInitScript(({slot,abilities,rewards,spawn,extra,publicProof})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room:spawn,saveId:spawn,abilities,coins:41,collected:[],heartShards:0,
      visited:['l_cave','r_sogd_names',spawn],bosses:['nahang','bronze'],difficulty:'normal',amulets:[],equipped:[],
      flags:{[publicProof]:1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,...rewards},
      ...extra,
    }));
  },{slot,abilities,rewards,spawn,extra,publicProof});
  const tick=(n:number)=>page.evaluate(n=>{
    const g=(window as unknown as W).__game;
    for(let i=0;i<n;i++)g.update();
  },n);
  const keys=async(k:string[],n:number,settle=0)=>{
    for(const key of k)await page.keyboard.down(key);
    try{await tick(n);}finally{for(const key of k)await page.keyboard.up(key);}
    if(settle)await tick(settle);
  };
  const read=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return {room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,grounded:p.player.onGround,wet:p.player.inWater,
      hp:p.hp,air:p.player.air,light:p.light,lighting:p.lighting,deaths:p.save.deaths,flags:p.save.flags,
      collected:p.save.collected,coins:p.save.coins,visited:p.save.visited,saveId:p.save.saveId,abilities:p.save.abilities};
  });
  const load=async()=>{
    await page.goto('/?world=expedition');
    await page.waitForFunction(()=>!!(window as unknown as W).__loop);
    await tick(15);
    expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
    await keys(['Enter'],3,2);
    if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page)==='news')await keys(['Escape'],2,2);
    await keys(['Enter'],2,70);
    await page.waitForFunction(()=>{
      const g=(window as unknown as W).__game;
      if((g.scene as Play).def)return true;
      g.update();
      return !!(g.scene as Play).def;
    });
    return read();
  };
  const walk=async(x:number,tol=.19)=>{
    for(let i=0;i<26;i++){
      const s=await read();
      if(Math.abs(x-s.x)<tol)return s;
      await keys([x>s.x?right:left],Math.max(1,Math.min(74,Math.floor((Math.abs(s.x-x)-tol)*6))),7);
    }
    throw new Error('Unreachable x='+x+': '+JSON.stringify(await read()));
  };
  const cross=async(key:string,to:string,limit=155)=>{
    await page.keyboard.down(key);
    try{
      await page.evaluate(({to,limit})=>{
        const g=(window as unknown as W).__game;
        for(let tick=0;tick<limit&&(g.scene as Play).def.id!==to;tick++)g.update();
      },{to,limit});
    }finally{await page.keyboard.up(key);}
    await tick(12);
    return read();
  };
  const preview=()=>page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    g.render(1);
    const a=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    return a?.current?.room.id;
  });
  const snap=async(info:TestInfo,name:string)=>{
    await page.evaluate(()=>(window as unknown as W).__game.render(1));
    await page.screenshot({path:info.outputPath(name+'.png')});
  };
  const actors=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return {
      shots:p.ents.filter(e=>'friendly'in e&&'color'in e&&e.color==='#7ff0e0'&&!e.dead).map(e=>({x:e.cx,vx:(e as Shot).vx,life:(e as Shot).life})),
      stones:p.ents.filter(e=>'glow' in e&&typeof e.glow==='number').map(e=>{
        const c=e as Crystal;return{x:c.cx/16,y:c.y/16,glow:c.glow,reflective:'reflector' in c&&c.reflector===true};
      }),
      mobs:p.ents.filter(e=>'mobLook' in e).map(e=>{
        const m=e as Enemy;return{kind:m.mobLook,state:m.state,stateT:m.stateT,windup:m.windup,
          x:m.cx/16,y:m.y/16,vx:m.vx,hp:m.hp,dead:m.dead,stun:m.stun};
      }),
    };
  });
  const landed=await load();
  return {tick,keys,read,load,walk,cross,preview,snap,actors,landed};
}
type J = Awaited<ReturnType<typeof journey>>;
async function feet(j:J,room:string,y:number){
  const s=await j.read();
  expect(s,JSON.stringify(s)).toMatchObject({room,y,grounded:true,wet:false});
  return s;
}
async function aimJump(page:Page,j:J,dir:string,height:number,distance:number){
  await page.keyboard.down(jump);
  try{await j.tick(height);await j.keys([dir],distance);}
  finally{await page.keyboard.up(jump);}
  await j.tick(24);
}
const downFeet=async(j:J,room:string,f:number)=>{
  await j.keys([down,jump],2,29);
  return feet(j,room,f);
};
const jumpFeet=async(j:J,room:string,f:number)=>{
  await j.keys([jump],34,16);
  return feet(j,room,f);
};
async function caveApproach(page:Page,j:J){
  await j.walk(62.45,.21);
  await feet(j,cave,11);
  await aimJump(page,j,right,9,21);
  await feet(j,cave,9);
  await j.walk(95.55,.22);
  await feet(j,cave,11);
  for(const f of [14,17,20,23,26,28])await downFeet(j,cave,f);
  await j.walk(115.2,.22);
}
async function caveClimb(page:Page,j:J){
  await j.walk(95.55,.22);
  for(const f of [26,23,20,17,14,11])await jumpFeet(j,cave,f);
  await j.walk(71.52,.24);
  await aimJump(page,j,left,9,21);
  await feet(j,cave,9);
  await j.walk(24.5,.22);
  expect(await feet(j,cave,11)).toMatchObject({hp:5,air:600,deaths:0});
}
async function enter(page:Page,j:J,info?:TestInfo){
  await caveApproach(page,j);
  const wasVisited=(await j.read()).visited.includes(crystal);
  expect(await j.preview()).toBe(crystal);
  expect((await j.read()).visited.includes(crystal)).toBe(wasVisited);
  if(info)await j.snap(info,'crystal-d230-pre-entry');
  const s=await j.cross(right,crystal);
  expect(s,JSON.stringify(s)).toMatchObject({room:crystal,grounded:true,hp:5,air:600,wet:false});
  if(info)await j.snap(info,'crystal-d230-dry-arrival');
  return s;
}

async function backThroughMouth(j:J,info?:TestInfo){
  await j.walk(4.3,.23);
  expect(await j.preview()).toBe(cave);
  if(info)await j.snap(info,'crystal-d233-earned-return');
  expect(await j.cross(left,cave)).toMatchObject({room:cave,y:28,hp:5,air:600,grounded:true});
}

async function stepToBridge(page:Page,j:J){
  await j.walk(36.1,.22);
  await feet(j,crystal,28);
  for(const f of [25,22,19,16,13])await jumpFeet(j,crystal,f);
  await j.walk(57.37,.20);
  await feet(j,crystal,13);
  await aimJump(page,j,right,9,15);
  await feet(j,crystal,12);
}

async function sampleSolid(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const v=(x:number,y:number,n:number)=>Array.from({length:n},(_,i)=>p.map.get(x,y+i));
    const h=(x:number,y:number,n:number)=>Array.from({length:n},(_,i)=>p.map.get(x+i,y));
    return {open:v(0,23,5),drip:v(149,23,5),bats:v(0,40,5),maze:h(13,50,4),shrine:h(133,67,4),ledger:h(43,0,4),
      // The carved outline beneath the bridge is outside this room, not black traversable floor.
      throat:{inside:p.map.get(67,12),voidCell:p.def.footprint?.[1]?.[2],collider:p.map.get(65,19)}};
  });
}

test('Кристальный ход: из самовара Устья через сухой шов, к отражению без дара Света и реально назад',async({page},info)=>{
  const j=await journey(page);
  expect(j.landed).toMatchObject({room:cave,x:24.5,y:11,grounded:true,wet:false,abilities:kit});
  await enter(page,j,info);
  await feet(j,crystal,28);
  const initial=await j.actors();
  expect(initial.stones).toHaveLength(3);
  expect(initial.stones.filter(c=>c.reflective).map(c=>c.x)).toEqual([69.5]);
  expect(initial.mobs.map(m=>m.kind).sort()).toEqual(['bat','cbug','cbug']);
  await j.walk(7.5,.22);
  await j.keys([left,'KeyF'],3,23);
  await j.keys(['KeyF'],3,23);
  await j.keys(['KeyF'],3,23);
  expect((await j.read()).light).toBe(0);
  await j.snap(info,'crystal-west-dark-native-zero-light');
  await j.walk(22.95,.22);
  expect((await j.actors()).stones.find(c=>c.x===24.5)?.glow).toBe(0);
  await j.keys([light],12,2);
  expect((await j.actors()).stones.find(c=>c.x===24.5)?.glow).toBe(0);
  await j.keys([sword],4,7);
  expect((await j.actors()).stones.find(c=>c.x===24.5)?.glow).toBeGreaterThan(500);
  expect((await j.read()).light).toBeGreaterThanOrEqual(1);
  await j.snap(info,'crystal-low-light-sword-refill');
  await stepToBridge(page,j);
  await j.walk(67.95,.22);
  expect(await feet(j,crystal,12)).toMatchObject({hp:5});
  expect((await j.actors()).stones.find(c=>c.x===69.5)?.glow).toBe(0);
  await j.snap(info,'crystal-upper-reflection-before');
  await j.keys([sword],5,12);
  expect((await j.actors()).stones.find(c=>c.x===69.5)?.glow).toBeGreaterThan(500);
  await j.snap(info,'crystal-upper-reflection-after-sword');
  await j.walk(76.5,.22);
  await j.snap(info,'crystal-supported-bridge-center-and-cutout');
  await j.walk(59.5,.22);
  expect(await feet(j,crystal,12)).toMatchObject({hp:5,coins:41,collected:[],lighting:false});
  await j.walk(36.25,.24);
  await feet(j,crystal,13);
  for(const f of [16,19,22,25,28])await downFeet(j,crystal,f);
  await backThroughMouth(j,info);
  await caveClimb(page,j);
  expect(await j.load()).toMatchObject({room:cave,x:24.5,y:11,saveId:cave,hp:5,coins:41,collected:[]});
});

test('Кристальный ход: преждевременный удар не зажигает знак, реальное удержание Света зажигает',async({page},info)=>{
  const j=await journey(page,{abilities:[...kit,'light']});
  await enter(page,j);
  await stepToBridge(page,j);
  await j.walk(64.1,.22);
  await feet(j,crystal,12);
  await j.keys([sword],8,9);
  expect((await j.actors()).stones.find(c=>c.x===69.5)?.glow).toBe(0);
  const before=await j.read();
  await j.keys([light],20,0);
  const after=await j.read();
  expect(after.light).toBeLessThan(before.light);
  expect((await j.actors()).stones.find(c=>c.x===69.5)?.glow).toBeGreaterThan(250);
  expect(after).toMatchObject({hp:5,collected:[],coins:41,flags:{[publicProof]:1}});
  await j.snap(info,'crystal-upper-reflection-held-light');
});

test('Кристальный ход: поздние способности не открывают будущие грани и вырез, ход в Капель двусторонний',async({page},info)=>{
  const j=await journey(page,{abilities:[...kit,'light','wall','double','hook'],rewards:futureFlags});
  await enter(page,j);
  const map=await sampleSolid(page);
  expect(map).toMatchObject({open:[0,0,0,0,0],drip:[0,0,0,0,0],bats:[1,1,1,1,1],
    maze:[0,0,0,0],shrine:[0,0,0,0],ledger:[1,1,1,1],throat:{inside:1,voidCell:'0',collider:1}});
  await stepToBridge(page,j);
  await j.walk(83.4,.23);
  expect(await feet(j,crystal,12)).toMatchObject({hp:5});
  await j.keys([down,jump],2,36);
  await feet(j,crystal,12);
  expect(await j.preview()).toBeUndefined();
  await j.snap(info,'crystal-real-bridge-over-void');
  await j.walk(102.8,.21);
  await j.walk(106.5,.21);
  await feet(j,crystal,17);
  await j.walk(105.45,.21);
  for(const f of [20,23,26,28])await downFeet(j,crystal,f);
  await j.walk(146.5,.24);
  const connected=await j.cross(right,'k_drip',90);
  expect(connected,JSON.stringify(connected)).toMatchObject({room:'k_drip',y:11,hp:5,grounded:true,wet:false});
  expect(await j.cross(left,crystal,95)).toMatchObject({room:crystal,y:28,hp:5,grounded:true,wet:false});
  await j.snap(info,'crystal-actual-west-return-from-drip');
  await j.walk(105.45,.21);
  for(const f of [26,23,20,17,14])await jumpFeet(j,crystal,f);
  await j.walk(103.4,.2);
  await aimJump(page,j,left,7,35);
  await feet(j,crystal,12);
  for(const n of future)expect((await j.read()).visited).not.toContain(n);
});

async function encounterWestBug(page:Page,j:J){
  await enter(page,j);
  await j.walk(14.5,.21);
  for(const f of [31,34,37])await downFeet(j,crystal,f);
  expect(await feet(j,crystal,37)).toMatchObject({hp:5});
  const west=async()=>((await j.actors()).mobs.find(m=>m.kind==='cbug'&&m.x<30));
  const before=await west();
  expect(before).toBeDefined();
  await page.evaluate(()=>{
    const g=(window as unknown as W).__game;
    const p=g.scene as Play;
    const bug=p.ents.find(e=>'mobLook'in e&&e.mobLook==='cbug'&&e.cx<30*16) as Enemy;
    for(let i=0;i<250&&bug.windup<=23;i++)g.update();
  });
  const tell=await west();
  expect(tell,JSON.stringify({before,tell})).toMatchObject({kind:'cbug',state:1,windup:expect.any(Number)});
  expect(tell!.windup).toBeGreaterThan(23);
  expect(tell!.x).not.toBe(before!.x);
  return west;
}

test('Кристальный ход: запоздалый Свет не мешает настоящему залпу; после одной раны можно отступить и восстановиться',async({page},info)=>{
  const j=await journey(page,{abilities:[...kit,'light']});
  const west=await encounterWestBug(page,j);
  await j.snap(info,'crystal-western-beetle-live-tell');
  await j.keys([light],20);
  const late=await west();
  expect(late,JSON.stringify(late)).toMatchObject({state:1,stun:0});
  expect(late!.windup).toBeGreaterThan(0);
  await j.tick(late!.windup+1);
  const fresh=(await j.actors()).shots.filter(s=>s.life<=2);
  expect(fresh).toHaveLength(3);
  await j.snap(info,'crystal-western-beetle-volley-from-the-walkway');
  await j.keys([jump],36,19);
  expect(await feet(j,crystal,34)).toMatchObject({hp:4,air:600,collected:[],coins:41,deaths:0});
  await j.snap(info,'crystal-western-beetle-late-retreat-one-heart');
  for(const f of [31,28])await jumpFeet(j,crystal,f);
  await j.walk(7.5,.22);
  const injured=await feet(j,crystal,28);
  expect(injured).toMatchObject({hp:4});
  await j.keys(['KeyR'],70,12);
  expect((await j.read()).light).toBeLessThan(injured.light);
  await backThroughMouth(j,info);
});

test('Кристальный ход: старый слот без оглашения возвращается в Зал имён без потери имущества',async({page})=>{
  const history={q_old_test_note:7,[publicProof]:0,'sogd_edict:open':1,'sogd_cloth:open':1,'lamp:r_sogd_names:23,14':1};
  const j=await journey(page,{spawn:crystal,rewards:history,extra:{heartShards:1,collected:['heart:r_deep:5,3']}});
  expect(j.landed).toMatchObject({room:'r_sogd_names',y:28,hp:5,grounded:true,abilities:kit,flags:history});
  const raw=await page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!),slot);
  expect(raw).toMatchObject({room:'r_sogd_names',saveId:'r_sogd_names',flags:history,heartShards:1,collected:['heart:r_deep:5,3'],coins:41});
});

test('Кристальный ход: старое настоящее оглашение загружает сухое начало и позволяет уйти без новых событий',async({page},info)=>{
  const j=await journey(page,{spawn:crystal,abilities:['dash'],extra:{flags:{[publicProof]:1,q_old_test_note:7},bosses:[]}});
  expect(j.landed).toMatchObject({room:crystal,x:6.5,y:28,hp:5,grounded:true,wet:false,air:600,abilities:['dash']});
  await j.tick(100);
  expect(await feet(j,crystal,28)).toMatchObject({hp:5,deaths:0});
  await backThroughMouth(j,info);
});

test('Кристальный ход: один доверенный палец проходит направо и назад по отдельному сухому шву',async({browser,baseURL},info)=>{
  test.setTimeout(65000);
  const mobile=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    const j=await journey(page);
    // Reach the lower gallery through the real Cave route. The scope of this
    // touch test is the threshold, not the earlier vertical descent.
    await caveApproach(page,j);
    const staged=await feet(j,cave,28);
    expect(staged).toMatchObject({hp:5,air:600});
    const menuAndApproachKeys=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
    await page.evaluate(()=>(window as unknown as W).__loop.start());
    const t=new FannTouch(page,await mobile.newCDPSession(page));
    const go=async(dir:number,target:string)=>{
      await t.stick(dir*32,0);
      await t.mask(dir>0?BIT.right:BIT.left);
      await page.waitForFunction(target=>{
        const p=(window as unknown as W).__game.scene as Play;
        return p.def.id===target&&p.player.onGround;
      },target,{timeout:12000});
      await t.release();
      expect(await feet(j,target,28)).toMatchObject({hp:5,air:600});
    };
    await go(1,crystal);
    await page.screenshot({path:info.outputPath('crystal-authentic-touch-arrival.png')});
    await go(-1,cave);
    await page.screenshot({path:info.outputPath('crystal-authentic-touch-return.png')});
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:menuAndApproachKeys,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(2);
  }finally{await mobile.close();}
});
