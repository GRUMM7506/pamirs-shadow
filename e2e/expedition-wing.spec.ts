import { quietPassages } from './quiet-passages';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import type { Shrine } from '../src/game/entities/items';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';
quietPassages();

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const cave = 'k_entry', crystal = 'k_crystal', wing = 'k_shrine';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight', down = 'ArrowDown';
const jump = 'Space', sword = 'KeyX', dash = 'KeyC';
const kit = ['dash','pogo','swim'];
const publicProof = 'sogd_public:open';
const neighbors=['k_maze','k_glow'];
const evidence={'sogd_edict:open':1,'sogd_cloth:open':1,'lamp:r_sogd_names:23,14':1,sogd_public:2};

async function journey(page:Page, {abilities=kit, rewards={}, spawn=cave, extra={},lang='ru'}:{
  abilities?:string[];rewards?:Record<string,number>;spawn?:string;extra?:Record<string,unknown>;lang?:'ru'|'tg';
}={}){
  await page.addInitScript(({slot,abilities,rewards,spawn,extra,publicProof,lang})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    if(lang!=='ru')localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang}));
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room:spawn,saveId:spawn,abilities,coins:41,collected:[],heartShards:0,
      visited:['l_cave','r_sogd_names',spawn],bosses:['nahang','bronze'],difficulty:'normal',amulets:[],equipped:[],
      flags:{[publicProof]:1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,...rewards},
      ...extra,
    }));
  },{slot,abilities,rewards,spawn,extra,publicProof,lang});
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
      words:(p.modal as null|{script?:{text:string}[]})?.script?.map(l=>l.text).join(' '),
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
  const entities=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return {
      altars:p.ents.filter((e):e is Shrine=>'ability'in e&&e.ability==='double'&&'taken'in e)
        .map(e=>({x:e.cx/16,f:(e.y+e.h)/16,taken:e.taken,need:e.needFlag})),
      gates:p.ents.filter(e=>'flag'in e&&e.flag==='sogd_public:open'&&'solid'in e).map(e=>{
        const g=e as unknown as {x:number;y:number;solid:{active:boolean}};
        return {x:g.x/16,y:g.y/16,closed:g.solid.active};
      }),
    };
  });
  const landed=await load();
  return {tick,keys,read,load,walk,cross,preview,snap,entities,landed};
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

async function stepToBridge(page:Page,j:J){
  await j.walk(36.1,.22);
  await feet(j,crystal,28);
  for(const f of [25,22,19,16,13])await jumpFeet(j,crystal,f);
  await j.walk(57.37,.20);
  await feet(j,crystal,13);
  await aimJump(page,j,right,9,15);
  await feet(j,crystal,12);
}


const anchorX=134.5, roomX=14.5;
const raw=(page:Page)=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as {
  room:string; saveId:string; abilities:string[]; flags:Record<string,number>; coins:number; collected:string[]; heartShards:number;
},slot);
async function trench(page:Page,j:J){
  await stepToBridge(page,j);
  await j.walk(102.8,.21);
  await j.walk(106.5,.21);
  await feet(j,crystal,17);
  for(const f of [20,23,26,28])await downFeet(j,crystal,f);
  await j.walk(130.05,.18);
  for(const f of [31,34,37,40])await downFeet(j,crystal,f);
  await j.walk(135.5,.19);
  await downFeet(j,crystal,43);
  await j.walk(130.05,.19);
  await downFeet(j,crystal,46);
  await j.keys([right,dash],11,13);
  await j.keys([right],24,4);
  await j.keys([left],1,3);
  for(let i=0;i<4;i++)await j.keys([sword],2,20);
  await j.walk(138.45,.22);
  for(const f of [49,52,55,58,61])await downFeet(j,crystal,f);
}
async function nearHatch(j:J){
  // The natural east staircase reaches the short rock toe without Double.
  await j.walk(anchorX,.2);
}
async function dropIn(j:J,info?:TestInfo){
  expect((await j.read()).abilities).not.toContain('double');
  const visited=(await j.read()).visited.includes(wing);
  expect(await j.preview()).toBe(wing);
  expect((await j.read()).visited.includes(wing)).toBe(visited);
  if(info)await j.snap(info,'wing-crystal-hatch-before-descent');
  const s=await j.cross(down,wing);
  expect(s,JSON.stringify(s)).toMatchObject({room:wing,y:2,grounded:true,wet:false,air:600});
  if(info)await j.snap(info,'wing-real-dry-arrival-from-crystal');
}
async function descendWing(j:J){
  await j.walk(roomX,.2);
  for(const f of [5,8,11])await downFeet(j,wing,f);
}
async function exitWing(j:J,info?:TestInfo){
  await j.walk(roomX,.2);
  expect(await j.preview()).toBe(crystal);
  if(info)await j.snap(info,'wing-actual-roof-return-preview');
  const s=await j.cross(jump,crystal,110);
  expect(s,JSON.stringify(s)).toMatchObject({room:crystal,grounded:true,wet:false,air:600});
  if(info)await j.snap(info,'wing-real-return-to-crystal');
  return s;
}

async function toCrystalHatch(page:Page,j:J){
  await trench(page,j);
  await nearHatch(j);
  await j.tick(26);
  await feet(j,crystal,64);
  await downFeet(j,crystal,66);
}
async function climbWing(j:J){
  await j.walk(roomX,.2);
  for(const f of [8,5,2])await jumpFeet(j,wing,f);
}
async function altarApproach(page:Page,j:J){
  await j.walk(24.43,.21);
  await feet(j,wing,11);
  await aimJump(page,j,right,9,18);
  await feet(j,wing,9);
  await j.walk(28.45,.20);
}
async function altarOverlap(page:Page,j:J){
  await j.keys([right,jump],13);
  return page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    const e=p.ents.find(e=>'ability'in e&&e.ability==='double') as Shrine;
    const b=p.player.body;
    const near=()=>b.x<e.x+e.w&&b.x+b.w>e.x&&b.y<e.y+e.h&&b.y+b.h>e.y;
    for(let i=0;i<45;i++){
      if(near()&&!p.player.onGround&&b.vy>=0)return {overlap:true,feet:p.player.bottom/16,x:p.player.cx/16,grounded:false};
      if(p.player.onGround)break;
      g.update();
    }
    return {overlap:false,feet:p.player.bottom/16,x:p.player.cx/16,grounded:p.player.onGround};
  });
}
async function closeGift(page:Page,j:J){
  await page.waitForFunction(()=>!!((window as unknown as W).__game.scene as Play).modal);
  await j.tick(45);
  await j.keys(['Enter'],2,45);
  expect((await j.read()).modal).toBe(false);
}

test('Святилище: из самовара через настоящий нижний люк и обратно без Крыльев',async({page},info)=>{
  test.setTimeout(65000);
  const j=await journey(page);
  expect(j.landed).toMatchObject({room:cave,x:24.5,y:11,abilities:kit});
  await enter(page,j);
  await toCrystalHatch(page,j);
  expect((await j.entities()).gates).toMatchObject([{x:133,y:66,closed:false}]);
  await dropIn(j,info);
  await descendWing(j);
  expect(await feet(j,wing,11)).toMatchObject({abilities:kit});
  expect((await j.entities()).altars).toMatchObject([{x:30.5,f:9,taken:false,need:publicProof}]);
  await climbWing(j);
  expect((await j.entities()).gates).toMatchObject([{x:13,y:1,closed:false}]);
  await exitWing(j,info);
  expect((await raw(page)).abilities).toEqual(kit);
});

test('Святилище: дар только после приземления, сразу сохранён и не дублируется после Continue',async({page},info)=>{
  test.setTimeout(65000);
  const j=await journey(page,{spawn:crystal});
  expect(j.landed).toMatchObject({room:crystal,y:28,abilities:kit});
  await toCrystalHatch(page,j);
  await dropIn(j);
  await descendWing(j);
  const previous=await raw(page);
  await altarApproach(page,j);
  const possession=await j.read();
  expect((await j.entities()).altars[0]?.taken).toBe(false);
  await j.snap(info,'wing-stone-dais-before-gift');
  const airborne=await altarOverlap(page,j);
  expect(airborne,JSON.stringify(airborne)).toMatchObject({overlap:true,grounded:false});
  expect(airborne.feet).toBeLessThan(9);
  expect((await raw(page)).abilities).toEqual(kit);
  await j.tick(22);
  const granted=await raw(page);
  expect(granted).toMatchObject({room:previous.room,saveId:previous.saveId,abilities:[...kit,'double'],
    coins:possession.coins,collected:possession.collected,heartShards:previous.heartShards,flags:{[publicProof]:1}});
  expect((await j.entities()).altars[0]?.taken).toBe(true);
  await page.waitForFunction(()=>!!((window as unknown as W).__game.scene as Play).modal);
  await j.tick(34);
  await j.snap(info,'wing-native-ability-lesson');
  await closeGift(page,j);
  await j.walk(21.7,.22);
  await feet(j,wing,11);
  await climbWing(j);
  expect(await exitWing(j)).toMatchObject({y:64});
  await downFeet(j,crystal,66);
  expect(await j.cross(down,wing)).toMatchObject({room:wing,y:2,abilities:[...kit,'double']});
  await descendWing(j);
  await altarApproach(page,j);
  await j.walk(30.5,.2);
  expect(await feet(j,wing,9)).toMatchObject({abilities:[...kit,'double'],modal:false,coins:possession.coins});
  expect((await j.entities()).altars[0]?.taken).toBe(true);
  expect(await raw(page)).toEqual(granted);
  expect(await j.load()).toMatchObject({room:previous.room,abilities:[...kit,'double'],modal:false});
  expect((await raw(page)).abilities.filter(a=>a==='double')).toHaveLength(1);
});

async function isolatedPosition(page:Page,j:J,room:string,x:number,y:number){
  // No legitimate path reaches these wrong-state faces; use this isolation
  // only for the physical negative. No save flag is changed.
  await page.evaluate(({room,x,y})=>{
    const p=(window as unknown as W).__game.scene as Play;
    p.loadRoom(room,{x:x*16-p.player.body.w/2,y:y*16-p.player.body.h});
  },{room,x,y});
  await j.tick(20);
}
test('Святилище: две улики и старый счёт оглашения не открывают ни один затвор и не дают Крыльев',async({page},info)=>{
  const j=await journey(page,{spawn:wing,rewards:{...evidence,[publicProof]:0}});
  expect(j.landed).toMatchObject({room:'r_sogd_names',y:28,abilities:kit,flags:evidence});
  await isolatedPosition(page,j,crystal,anchorX,64);
  await feet(j,crystal,64);
  expect((await j.entities()).gates).toMatchObject([{x:133,y:66,closed:true}]);
  expect(await j.preview()).toBeUndefined();
  const historical=await j.read();
  const no=await j.cross(down,wing,100);
  expect(no,JSON.stringify(no)).toMatchObject({room:crystal,y:66,grounded:true,abilities:kit});
  expect(no.visited).toEqual(historical.visited);
  await j.snap(info,'wing-evidence-only-stone-from-crystal');
  await isolatedPosition(page,j,wing,21.5,11);
  await altarApproach(page,j);
  await j.walk(30.5,.2);
  expect(await feet(j,wing,9)).toMatchObject({abilities:kit,modal:false});
  expect((await j.entities()).altars[0]?.taken).toBe(false);
  await j.walk(roomX,.2);
  for(const f of [8,5])await jumpFeet(j,wing,f);
  expect((await j.entities()).gates).toMatchObject([{x:13,y:1,closed:true}]);
  expect(await j.preview()).toBeUndefined();
  expect(await j.cross(jump,crystal,100)).toMatchObject({room:wing,y:5,grounded:true,abilities:kit});
  expect((await raw(page)).flags).toMatchObject(evidence);
  expect((await raw(page)).flags[publicProof]).toBeFalsy();
  await j.snap(info,'wing-evidence-only-reciprocal-shutter');
});

test('Святилище: старые Крылья сохраняются, ходы к Развилке и Гроту не меняют архив',async({page},info)=>{
  const equipped=[...kit,'double','wall','hook','light'];
  const j=await journey(page,{spawn:wing,abilities:equipped,
    rewards:{fann_echo_addressed:1,h_hatch:1,'boss:shadow':1,q_old_wing:7},
    extra:{collected:['heart:r_deep:5,3'],heartShards:1}});
  expect(j.landed).toMatchObject({room:wing,x:21.5,y:11,abilities:equipped,collected:['heart:r_deep:5,3'],modal:false});
  const before=await raw(page);
  expect((await j.entities()).altars[0]?.taken).toBe(true);
  await altarApproach(page,j);
  await j.walk(30.5,.2);
  expect(await feet(j,wing,9)).toMatchObject({abilities:equipped,modal:false});
  await j.walk(85.4,.22);
  expect(await j.cross(right,neighbors[1],85)).toMatchObject({room:neighbors[1],y:11,hp:5,grounded:true});
  await j.snap(info,'wing-archived-wings-actual-glow-entry');
  expect(await j.cross(left,wing,85)).toMatchObject({room:wing,y:11,hp:5,grounded:true});
  await j.walk(36.54,.2);
  await feet(j,wing,11);
  await aimJump(page,j,left,9,21);
  await feet(j,wing,9);
  await j.walk(4.4,.2);
  const west=await j.cross(left,neighbors[0],85);
  expect(west,JSON.stringify(west)).toMatchObject({room:neighbors[0],y:28,hp:5,grounded:true});
  const back=await j.cross(right,wing,90);
  expect(back,JSON.stringify(back)).toMatchObject({room:wing,y:11,hp:5,grounded:true});
  expect(back.visited).toContain(neighbors[1]);
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [0,89].map(x=>Array.from({length:5},(_,i)=>p.map.get(x,6+i)));
  })).toEqual([[0,0,0,0,0],[0,0,0,0,0]]);
  expect(await raw(page)).toEqual(before);
  await j.snap(info,'wing-actual-return-from-maze-side');
});

async function flight(page:Page,j:J,second?:number){
  await j.walk(49.45,.22);
  expect(await feet(j,wing,11)).toMatchObject({doubleAvail:true});
  const samples:{y:number;x:number;double:boolean;ground:boolean}[]=[];
  const record=(count:number)=>page.evaluate(count=>{
    const g=(window as unknown as W).__game;
    const p=g.scene as Play,seq=[];
    for(let i=0;i<count;i++){
      g.update();
      seq.push({y:p.player.bottom/16,x:p.player.cx/16,double:p.player.doubleAvail,ground:p.player.onGround});
    }
    return seq;
  },count);
  await page.keyboard.down(right);
  await page.keyboard.down(jump);
  try{
    samples.push(...await record((second??48)-1));
    await page.keyboard.up(jump);
    samples.push(...await record(1));
    if(second!==undefined){
      await page.keyboard.down(jump);
      samples.push(...await record(48-second));
    }
  }finally{
    await page.keyboard.up(jump);
    await page.keyboard.up(right);
  }
  samples.push(...await record(42));
  return {min:Math.min(...samples.map(s=>s.y)),maxX:Math.max(...samples.map(s=>s.x)),
    consumed:samples.some(s=>!s.double),landed:await j.read()};
}

test('Святилище: один прыжок и запоздалый второй оставляют внизу, вторая кнопка у вершины выводит на верхнюю опору',async({page},info)=>{
  const j=await journey(page,{spawn:wing,abilities:[...kit,'double']});
  await altarApproach(page,j);
  const single=await flight(page,j);
  expect(single,JSON.stringify(single)).toMatchObject({consumed:false,landed:{room:wing,y:11,hp:5,grounded:true}});
  const late=await flight(page,j,31);
  expect(late,JSON.stringify(late)).toMatchObject({consumed:true,landed:{room:wing,y:11,hp:5,grounded:true}});
  const rightTime=await flight(page,j,19);
  expect(rightTime,JSON.stringify(rightTime)).toMatchObject({consumed:true,landed:{room:wing,y:5,hp:5,grounded:true}});
  await j.snap(info,'wing-native-double-landing');
  expect((await raw(page)).abilities).toEqual([...kit,'double']);
});

test('Святилище: реальный сенсорный спуск и обратный прыжок в тот же люк одним пальцем',async({browser,baseURL},info)=>{
  test.setTimeout(75000);
  const mobile=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    const j=await journey(page,{spawn:crystal});
    // The earlier real bridge/trench approach is staged with keyboard, then the
    // two threshold moves run live using trusted PointerEvents, not keyboard.
    await toCrystalHatch(page,j);
    const baseline=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
    await page.evaluate(()=>(window as unknown as W).__loop.start());
    const t=new FannTouch(page,await mobile.newCDPSession(page));
    const waitLanding=(room:string)=>page.waitForFunction(room=>{
      const p=(window as unknown as W).__game.scene as Play;
      return p.def.id===room && p.player.onGround;
    },room,{timeout:12000});
    await t.stick(0,32);await t.mask(BIT.down);
    await waitLanding(wing);await t.release();
    expect(await feet(j,wing,2)).toMatchObject({abilities:kit});
    await page.screenshot({path:info.outputPath('wing-trusted-touch-down.png')});
    await t.button('jump');await t.mask(BIT.jump);
    await waitLanding(crystal);await t.release();
    expect((await j.read()).abilities).toEqual(kit);
    await page.screenshot({path:info.outputPath('wing-trusted-touch-up.png')});
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:baseline,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(2);
  }finally{
    await mobile.close();
  }
});

test('Святилище: доверенный сенсорный прыжок выдаёт таджикский урок, обычное касание его закрывает',async({browser,baseURL},info)=>{
  test.setTimeout(65000);
  const ctx=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',baseURL});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await journey(page,{spawn:wing,lang:'tg'});
    expect(j.landed).toMatchObject({room:wing,y:11,x:21.5,hp:5,abilities:kit});
    const baseline=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
    await page.evaluate(()=>(window as unknown as W).__loop.start());
    const t=new FannTouch(page,await ctx.newCDPSession(page));
    await t.stick(32,0,2);await t.mask(BIT.right);
    await page.waitForFunction(()=>{
      const p=(window as unknown as W).__game.scene as Play;
      return p.player.cx/16>=24.5&&p.player.onGround;
    });
    await t.button('jump',1);
    await t.mask(BIT.jump|BIT.right);
    await page.waitForFunction(()=>{
      const p=(window as unknown as W).__game.scene as Play;
      return p.player.onGround&&p.player.bottom===9*16&&p.game.settings.lang==='tg'&&p.modal?.tapAdvance===true;
    });
    await t.release();
    expect(await raw(page)).toMatchObject({room:wing,saveId:wing,abilities:[...kit,'double'],coins:41,collected:[]});
    await liveFrames(page,46);
    await page.screenshot({path:info.outputPath('wing-tajik-native-touch-lesson.png')});
    await page.touchscreen.tap(332,183);
    await page.waitForFunction(()=>!((window as unknown as W).__game.scene as Play).modal);
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:2,keyboard:baseline,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(3);
    expect((await raw(page)).abilities.filter(a=>a==='double')).toHaveLength(1);
  }finally{await ctx.close();}
});
