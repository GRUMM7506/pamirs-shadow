import { quietPassages } from './quiet-passages';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import type { Enemy } from '../src/game/entities/enemies';
import type { SavePoint } from '../src/game/entities/items';
import type { SongEcho } from '../src/game/entities/song-echo';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, type FannWindow } from './fann-input';
quietPassages();

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const maze='k_maze', roots='k_root';
const ascent='k_fann_ascent', arena='k_boss', bolt='k_fann_bolt', hidden='x_drop';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight', down = 'ArrowDown';
const jump='Space', dash='KeyC', up='ArrowUp';
const kit = ['dash','pogo','swim','light'];
const publicProof = 'sogd_public:open';
const evidence={'sogd_edict:open':1,'sogd_cloth:open':1,'lamp:r_sogd_names:23,14':1,sogd_public:2};

async function journey(page:Page, {abilities=kit, rewards={}, spawn=maze, extra={}}:{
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
      hp:p.hp,air:p.player.air,light:p.light,deaths:p.save.deaths,flags:p.save.flags,
      doubleAvail:p.player.doubleAvail,vy:p.player.body.vy,modal:!!p.modal,
      roomTime:p.roomTime,deathT:p.deathT,respawnT:p.respawnT,state:p.player.state,lightMax:p.save.lightMax,
      songFlags:Object.fromEntries(Object.entries(p.save.flags).filter(([k])=>k.startsWith('song:'))),
      toast:p.toast?.raw??p.toast?.text,
      collected:p.save.collected,heartShards:p.save.heartShards,coins:p.save.coins,visited:p.save.visited,saveId:p.save.saveId,abilities:p.save.abilities};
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
  const cross=async(input:string|string[],to:string,limit=155)=>{
    const keys=Array.isArray(input)?input:[input];
    for(const key of keys)await page.keyboard.down(key);
    try{
      await page.evaluate(({to,limit})=>{
        const g=(window as unknown as W).__game;
        for(let tick=0;tick<limit&&(g.scene as Play).def.id!==to;tick++)g.update();
      },{to,limit});
    }finally{for(const key of keys)await page.keyboard.up(key);}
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
    const echo=p.ents.find((e):e is SongEcho=>'phase'in e&&'visible'in e&&typeof e.visible==='function'&&e.w===128);
    const save=p.ents.find((e):e is SavePoint=>'sitting'in e&&'saveId'in e);
    return {
      mobs:p.ents.filter((e):e is Enemy=>'mobLook'in e&&!e.dead).map(e=>({
        kind:e.mobLook,x:e.cx/16,y:(e.y+e.h)/16,state:e.state,t:e.stateT,windup:e.windup,hp:e.hp,vx:e.vx,
      })),
      echo:echo?{phase:echo.phase,visible:echo.visible(p),x:echo.x/16,y:echo.y/16}:null,
      save:save?{id:save.saveId,x:save.cx/16,feet:(save.y+save.h)/16,sitting:save.sitting}:null,
      items:p.ents.filter(e=>'key'in e&&typeof e.key==='string'&&!e.dead).map(e=>({x:e.cx/16,y:e.y/16,key:String((e as unknown as {key:string}).key)})),
      fakes:p.map.data.reduce((n,t)=>n+Number(t===8),0),cover:p.fakeAlpha,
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
const raw=(page:Page)=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as {
  room:string;saveId:string;coins:number;collected:string[];heartShards:number;abilities:string[];flags:Record<string,number>;
  lightMax:number;deaths:number;bosses:string[];dropped?:{room:string;amount:number};visited:string[];
},slot);


const hatchInMaze=74.55,hatchInRoots=104.55, samovar=91.5;
const secretId='secret:k_root:31,13', purseId='coins:k_root:31,14', vesselId='vessel:k_root:39,8';
const late={fann_echo_addressed:1,k_fann_drain_latch:1,h_hatch:1,'boss:shadow':1,shadow_true:1};

async function approachHatch(j:J){
  await j.walk(109.5,.22);
  for(const f of [31,34,37,40])await downFeet(j,maze,f);
  await j.walk(107.35,.22);
  await downFeet(j,maze,43);
  await j.walk(hatchInMaze,.22);
  expect(await feet(j,maze,43)).toMatchObject({hp:5});
  for(const f of [46,49])await downFeet(j,maze,f);
}
async function arriveRoots(j:J,info?:TestInfo){
  await approachHatch(j);
  const known=(await j.read()).visited.includes(roots);
  expect(await j.preview()).toBe(roots);
  expect((await j.read()).visited.includes(roots)).toBe(known);
  if(info)await j.snap(info,'roots-d259-before-real-entry');
  const s=await j.cross(down,roots);
  expect(s,JSON.stringify(s)).toMatchObject({room:roots,y:2,hp:5,air:600,grounded:true,wet:false});
  if(info)await j.snap(info,'roots-d259-ordinary-dry-arrival');
}
async function downToMain(j:J){
  await j.walk(hatchInRoots,.22);
  for(const f of [5,8,11,14,17,20,23,26,28])await downFeet(j,roots,f);
}
async function exitToMaze(j:J,info?:TestInfo){
  await j.walk(hatchInRoots,.22);
  for(const f of [26,23,20,17,14,11,8,5,2])await jumpFeet(j,roots,f);
  const known=(await j.read()).visited.includes(maze);
  expect(await j.preview()).toBe(maze);
  expect((await j.read()).visited.includes(maze)).toBe(known);
  const s=await j.cross(jump,maze,110);
  expect(s,JSON.stringify(s)).toMatchObject({room:maze,hp:5,air:600,grounded:true,wet:false});
  if(info)await j.snap(info,'roots-d270-ordinary-true-reverse');
  return s;
}
async function rest(page:Page,j:J){
  await j.walk(samovar,.2);
  await feet(j,roots,28);
  await j.keys([up],2,21);
  await page.waitForFunction(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const m=p.modal as null|{sp?:{sitting:boolean};t?:number};
    if(!m?.sp?.sitting)return false;
    p.game.update();
    return (m.t??0)>=12;
  });
  expect(await raw(page)).toMatchObject({room:roots,saveId:roots});
  expect((await j.actors()).save).toMatchObject({id:roots,sitting:true});
}
async function stand(j:J){
  await j.keys(['Escape'],3,15);
  expect(await j.read()).toMatchObject({modal:false,state:'normal'});
}

test('Корни гор: из Развилки вниз, настоящий самовар, обратный подъём без Крыльев и Continue',async({page},info)=>{
  test.setTimeout(65000);
  const j=await journey(page);
  expect(j.landed).toMatchObject({room:maze,y:28,abilities:kit});
  expect((await raw(page)).room).toBe(maze);
  await arriveRoots(j,info);
  await downToMain(j);
  const ordinary=await feet(j,roots,28);
  expect(ordinary).toMatchObject({hp:5,deaths:0,coins:41,collected:[],abilities:kit});
  await rest(page,j);
  expect(await raw(page)).toMatchObject({room:roots,saveId:roots,coins:41,collected:[],abilities:kit,flags:{[publicProof]:1}});
  await j.snap(info,'roots-native-samovar-save');
  await stand(j);
  const returned=await exitToMaze(j,info);
  expect(returned.abilities).toEqual(kit);
  const resumed=await j.load();
  expect(resumed).toMatchObject({room:roots,saveId:roots,y:28,hp:5,air:600,wet:false,grounded:true,coins:41,collected:[],abilities:kit});
  expect(resumed.x).toBeCloseTo(samovar,1);
  await j.tick(100);
  expect(await feet(j,roots,28)).toMatchObject({hp:5,deaths:0});
});

async function westSill(page:Page,j:J){
  await j.walk(80.55,.22);
  await feet(j,roots,28);
  await aimJump(page,j,left,9,18);
  await feet(j,roots,26);
}
async function eastSill(page:Page,j:J){
  await j.walk(71.47,.22);
  await feet(j,roots,28);
  await aimJump(page,j,right,9,18);
  await feet(j,roots,26);
}

test('Корни гор: старая шахта открыта, решётки и старый нижний настил не переносят героя сами',async({page},info)=>{
  const j=await journey(page,{spawn:roots,abilities:[...kit,'double','wall','hook'],rewards:{...late,'boss:dark':0,fann_echo_addressed:0,k_fann_drain_latch:0},
    extra:{bosses:['nahang','bronze','shadow']}});
  expect(j.landed).toMatchObject({room:roots,y:28,hp:5});
  await westSill(page,j);
  await j.walk(4.4,.24);
  expect(await j.preview()).toBe(ascent);
  const west=await j.cross(left,ascent,100);
  expect(west,JSON.stringify(west)).toMatchObject({room:ascent,y:28,hp:5,grounded:true});
  expect(await j.cross(right,roots,100)).toMatchObject({room:roots,y:28,hp:5,grounded:true});
  await j.snap(info,'roots-return-from-broken-stair');
  await eastSill(page,j);
  await j.walk(145.4,.24);
  const east=await j.cross([right,dash],arena,100);
  expect(east,JSON.stringify(east)).toMatchObject({room:roots,y:28,hp:5,grounded:true});
  expect(east.x).toBeCloseTo(147.69,1);
  expect(await j.preview()).toBeUndefined();
  await j.snap(info,'roots-shut-grille-toward-arena');
  const map=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const v=(x:number)=>Array.from({length:5},(_,i)=>p.map.get(x,23+i));
    const h=(x:number)=>Array.from({length:4},(_,i)=>p.map.get(x+i,50));
    return {ascent:v(0),arena:v(149),bolt:h(13),drop:h(133)};
  });
  expect(map).toEqual({ascent:[0,0,0,0,0],arena:[0,0,0,0,0],bolt:[0,0,0,0],drop:[8,8,8,8]});
  for(const neighbor of [arena,bolt,hidden])expect(east.visited).not.toContain(neighbor);
  await j.walk(131.4,.22);
  for(const f of [31,34,37,40,43,46,48])await downFeet(j,roots,f);
  await j.walk(134.5,.22);
  await j.tick(100);
  const bottom=await j.read();
  expect(bottom,JSON.stringify(bottom)).toMatchObject({room:roots,y:48,hp:5,grounded:true});
  expect(await j.preview()).toBeUndefined();
  expect(bottom.visited).not.toContain(hidden);
  await j.snap(info,'roots-ordinary-bottom-trail-no-hidden-room-preview');
});

test('Корни гор: прежний недоступный адрес без оглашения переносится в Зал имён с целым имуществом',async({page})=>{
  const flags={...evidence,[publicProof]:0,q_old_roots:7};
  const abilities=[...kit,'double'];
  const old={coins:76,collected:[secretId,purseId,vesselId],heartShards:1,lightMax:4};
  const j=await journey(page,{spawn:roots,rewards:flags,abilities,extra:old});
  expect(j.landed).toMatchObject({room:'r_sogd_names',y:28,hp:5,grounded:true,abilities,flags,...old});
  expect(await raw(page)).toMatchObject({...old,room:'r_sogd_names',saveId:'r_sogd_names',abilities,flags});
});

test('Корни гор: один доверенный палец проходит нижний люк в обе стороны без Крыльев',async({browser,baseURL},info)=>{
  test.setTimeout(60000);
  const ctx=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await journey(page);
    // Real keyboard descent to the aligned hatch first, then only touch
    // through both actual thresholds while the game clock is live.
    await approachHatch(j);
    const baseline=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
    await page.evaluate(()=>(window as unknown as W).__loop.start());
    const t=new FannTouch(page,await ctx.newCDPSession(page));
    const settled=(room:string)=>page.waitForFunction(room=>{
      const p=(window as unknown as W).__game.scene as Play;
      return p.def.id===room&&p.player.onGround;
    },room,{timeout:12000});
    await t.stick(0,32);await t.mask(BIT.down);
    await settled(roots);await t.release();
    expect(await feet(j,roots,2)).toMatchObject({hp:5,air:600,abilities:kit});
    await page.screenshot({path:info.outputPath('roots-trusted-touch-arrival.png')});
    await t.button('jump');await t.mask(BIT.jump);
    await settled(maze);await t.release();
    // Native jump carry can briefly lift the hero again at this seam.
    // Require a safe landing after the thumb has fully left the control.
    await settled(maze);
    expect(await j.read()).toMatchObject({room:maze,grounded:true,hp:5,air:600,abilities:kit});
    await page.screenshot({path:info.outputPath('roots-trusted-touch-return.png')});
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:baseline,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(2);
  }finally{await ctx.close();}
});

async function toNiche(page:Page,j:J,info?:TestInfo){
  await j.walk(131.45,.22);
  for(const f of [31,34,37,40,43])await downFeet(j,roots,f);
  await j.walk(136.5,.22);
  await j.tick(28);
  await feet(j,roots,48);
  if(info){
    expect((await j.read()).collected).not.toContain(secretId);
    expect((await j.actors()).cover).toBeGreaterThan(.5);
    await j.snap(info,'roots-intact-fake-wall-no-coin-trail');
  }
  // Rise against the old three-tile lip with ordinary jump. Slow the
  // approach before the clay so it is still secret in the screenshot.
  await page.keyboard.down(right);
  await page.keyboard.down(jump);
  try{
    await page.evaluate(()=>{
      const g=(window as unknown as W).__game,p=g.scene as Play;
      for(let t=0;t<36&&p.player.cx<137.75*16;t++)g.update();
    });
  }finally{await page.keyboard.up(jump);await page.keyboard.up(right);}
  await j.tick(24);
  await feet(j,roots,45);
}
async function outOfNiche(j:J){
  await j.walk(134.35,.22);
  await j.tick(20);
  if((await j.read()).y===48)await jumpFeet(j,roots,46);
  await feet(j,roots,46);
  for(const f of [43,40,37,34,31,28])await jumpFeet(j,roots,f);
}

test('Корни гор: старый скрытый кошель даёт ровно +30 один раз и выпускает обратно к самовару',async({page},info)=>{
  test.setTimeout(65000);
  const j=await journey(page,{spawn:roots,extra:{coins:73}});
  expect(j.landed).toMatchObject({room:roots,y:28,hp:5,coins:73,collected:[]});
  const cover=await j.actors();
  expect(cover.fakes).toBeGreaterThan(0);
  expect(cover.items.map(e=>e.key)).toEqual(expect.arrayContaining([secretId,purseId,vesselId]));
  await j.walk(131.45,.22);
  await feet(j,roots,28);
  const ordinary=await raw(page);
  expect(ordinary).toMatchObject({coins:73,collected:[]});
  await toNiche(page,j,info);
  expect(await feet(j,roots,45)).toMatchObject({hp:5,coins:73,collected:[secretId]});
  await j.walk(141.48,.21);
  expect(await feet(j,roots,45)).toMatchObject({hp:5,coins:103,collected:expect.arrayContaining([secretId,purseId])});
  const found=await raw(page);
  expect(found).toMatchObject({room:roots,saveId:roots,coins:103,collected:expect.arrayContaining([secretId,purseId])});
  expect(found.collected).not.toContain(vesselId);
  expect((await j.actors()).items.map(e=>e.key)).not.toContain(purseId);
  await j.snap(info,'roots-native-secret-and-purse-found');
  await outOfNiche(j);
  expect(await feet(j,roots,28)).toMatchObject({hp:5,coins:103});
  const restored=await j.load();
  expect(restored).toMatchObject({room:roots,y:28,hp:5,coins:103,collected:found.collected});
  await toNiche(page,j);
  await j.walk(141.48,.21);
  expect(await feet(j,roots,45)).toMatchObject({hp:5,coins:103,collected:found.collected});
  await outOfNiche(j);
  expect(await raw(page)).toEqual(found);
});

test('Корни гор: до победы над Тьмой даже старый фрагмент песни не зажигает отзвук',async({page},info)=>{
  const j=await journey(page,{spawn:roots,rewards:{'song:dark':1,'boss:dark':-1,k_fann_drain_latch:1}});
  const before=await raw(page);
  await westSill(page,j);
  await j.walk(59.3,.2);
  await j.tick(66);
  expect(await feet(j,roots,28)).toMatchObject({hp:5,coins:41,collected:[],songFlags:{'song:dark':1}});
  expect((await j.actors()).echo).toMatchObject({visible:false,phase:0});
  expect((await j.read()).toast??'').not.toMatch(/отзвук|Вахшувар|Сын/iu);
  expect(await raw(page)).toEqual(before);
  await j.snap(info,'roots-dormant-before-native-dark');
});
for(const [label,flags,bosses] of [
  ['старый список',{},['nahang','bronze','dark']],
  ['сохранённый флаг',{'boss:dark':1},['nahang','bronze']],
] as const){
  test('Корни гор: '+label+' Тьмы запускает две части отзвука, не выдавая ничего',async({page},info)=>{
    const j=await journey(page,{spawn:roots,rewards:flags,extra:{bosses:[...bosses]}});
    const before=await raw(page);
    await westSill(page,j);
    await j.walk(69.25,.2);
    expect((await j.actors()).echo).toMatchObject({visible:true,phase:0});
    const baseline=await j.read();
    await page.keyboard.down(left);
    try{
      await page.evaluate(()=>{
        const g=(window as unknown as W).__game,p=g.scene as Play;
        const e=p.ents.find(e=>'phase'in e&&'visible'in e&&e.w===128) as SongEcho;
        for(let t=0;t<30&&e.phase===0;t++)g.update();
      });
    }finally{await page.keyboard.up(left);}
    expect((await j.actors()).echo).toMatchObject({visible:true,phase:1});
    await j.snap(info,'roots-dark-first-echo-lamp');
    await j.tick(23);
    expect((await j.actors()).echo).toMatchObject({phase:1});
    await j.tick(1);
    expect((await j.actors()).echo).toMatchObject({phase:2});
    const after=await feet(j,roots,28);
    expect(after).toMatchObject({hp:5,coins:baseline.coins,collected:baseline.collected,songFlags:baseline.songFlags,abilities:baseline.abilities});
    expect(after.toast).toMatch(/отзвук|Вахшувар|Сын/iu);
    expect(await raw(page)).toEqual(before);
    await j.snap(info,'roots-dark-second-echo-lamp');
  });
}

test('Корни гор: настоящий урон в нижней штольне возвращает к сохранённому самовару и не стирает награды',async({page},info)=>{
  test.setTimeout(65000);
  const kept=['heart:r_deep:5,3',secretId,purseId];
  const j=await journey(page,{spawn:roots,extra:{collected:kept,heartShards:1}});
  await rest(page,j);
  await stand(j);
  expect(await raw(page)).toMatchObject({room:roots,saveId:roots,coins:41,collected:kept});
  await j.walk(131.4,.22);
  for(const f of [31,34,37,40,43,46,48])await downFeet(j,roots,f);
  expect((await j.actors()).mobs.find(m=>m.kind==='lurker')).toMatchObject({hp:4});
  // Walk back into the real aggro circle after each recoil rather than
  // chasing a subpixel position. Only native charge/contact causes damage.
  const hp=[5];
  for(let i=0;i<18;i++){
    const s=await j.read();
    if(s.deathT>0)break;
    const enemy=(await j.actors()).mobs.find(m=>m.kind==='lurker');
    expect(enemy).toBeDefined();
    await j.keys(Math.abs(s.x-enemy!.x)>.3?[s.x>enemy!.x?left:right]:[],13,33);
    const struck=await j.read();
    if(struck.hp!==hp.at(-1))hp.push(struck.hp);
  }
  const hurt=await j.read();
  expect(hurt,JSON.stringify({hp,hurt})).toMatchObject({deaths:1,hp:0});
  expect(hp.length).toBeGreaterThan(3);
  expect(hurt.deathT).toBeGreaterThan(0);
  await j.snap(info,'roots-native-death-lower-drift');
  await j.tick(240);
  const recovered=await feet(j,roots,28);
  expect(recovered).toMatchObject({saveId:roots,hp:5,air:600,deaths:1,deathT:0,respawnT:0,collected:kept,coins:21});
  expect(recovered.x).toBeCloseTo(samovar,1);
  expect(await raw(page)).toMatchObject({room:roots,saveId:roots,coins:21,collected:kept,heartShards:1,
    dropped:{room:roots,amount:20},deaths:1});
  await j.snap(info,'roots-native-safe-return-after-death');
  expect(await j.load()).toMatchObject({room:roots,saveId:roots,y:28,grounded:true,hp:5,deaths:1,coins:21,collected:kept});
});

test('Корни гор: старый сосуд не мешает уклониться от жука и вернуться к самовару и люку', async ({page}, info) => {
  const j = await journey(page, {abilities: ['dash','swim','pogo']});
  await arriveRoots(j);
  for (const f of [5,8,11]) await downFeet(j,roots,f);
  const initial = await j.read();
  await j.walk(133.8,.24);
  await aimJump(page,j,right,9,24);
  await feet(j,roots,9);
  await j.walk(140.5,.23);
  const given = await j.read();
  expect(given.lightMax).toBe(initial.lightMax + 1);
  expect(given.collected).toEqual([vesselId]);
  expect(given.coins).toBe(initial.coins);
  await j.snap(info,'roots-native-vessel-above-gallery');
  await j.walk(104.5,.2);
  for (const f of [14,17,20,23,26,28]) await downFeet(j,roots,f);
  await westSill(page,j);
  await j.walk(23.45,.2);
  for (const f of [31,34,37,40,43,46]) await downFeet(j,roots,f);
  await j.walk(15.4,.23);
  const bug = async () => (await j.actors()).mobs.find(e => e.kind === 'cbug')!;
  expect((await bug()).y).toBe(46);
  for (let i=0; i<60 && (await bug()).windup<24; i++) await j.tick(3);
  expect(await bug()).toMatchObject({state:1});
  expect((await bug()).windup).toBeGreaterThanOrEqual(24);
  await j.snap(info,'roots-live-beetle-warns-before-dash');
  await j.keys([right,dash],34,1);
  const evaded = await feet(j,roots,46);
  expect(evaded).toMatchObject({hp:5,deaths:0});
  if (evaded.x<21.35 || evaded.x>25.7) await j.walk(23.45,.3);
  for (const f of [43,40,37,34,31,28]) {
    await jumpFeet(j,roots,f);
    expect((await j.read()).hp).toBeGreaterThanOrEqual(4);
  }
  await j.walk(70.8,.24);
  await aimJump(page,j,right,10,23);
  await feet(j,roots,26);
  await rest(page,j);
  expect(await raw(page)).toMatchObject({room:roots,saveId:roots,lightMax:given.lightMax,collected:[vesselId]});
  await stand(j);
  const back = await exitToMaze(j,info);
  expect(back).toMatchObject({hp:5,deaths:0,collected:[vesselId]});
});
