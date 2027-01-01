import { quietPassages } from './quiet-passages';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import {T} from '../src/engine/tilemap';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
quietPassages();

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const bellows='k_bellows',bucket='k_bucket',drain='k_fann_drain';
const flag='fann_echo_addressed';
const slot='expedition4:pamir_shadow_slot_0', publicProof='sogd_public:open';
const right='ArrowRight',left='ArrowLeft',jump='Space';
const kit=['dash','pogo','wall','swim','light','double'];
const oldProgress={coins:72,collected:['vessel:k_root:39,8','coins:k_root:31,14'],heartShards:1};

async function journey(page:Page,{spawn=bellows,abilities=kit,proof=1,rewards={},lang='ru',bosses=['nahang','bronze','dark']}:{
  spawn?:string;abilities?:string[];proof?:number;rewards?:Record<string,number>;lang?:string;bosses?:string[];
}={}){
  await page.addInitScript(({slot,spawn,abilities,proof,rewards,oldProgress,publicProof,lang,bosses,flag})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    if(!localStorage.getItem('expedition4:pamir_shadow_settings'))localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang,music:0,sfx:0}));
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room:spawn,saveId:spawn,abilities,...oldProgress,visited:['l_cave','r_sogd_names',spawn],
      bosses,difficulty:'normal',amulets:[],equipped:[],
      flags:{[publicProof]:proof,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,[flag]:1,...rewards},
    }));
  },{slot,spawn,abilities,proof,rewards,oldProgress,publicProof,lang,bosses,flag});
  const tick=(n:number)=>page.evaluate(n=>{
    const g=(window as unknown as W).__game;
    for(let i=0;i<n;i++)g.update();
  },n);
  const read=()=>page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    const lifts=p.ents.filter(e=>'period' in e && 'solid' in e).map(e=>({x:e.x/16,y:e.y/16,t:e.t}));
    return {lifts,time:p.roomTime,room:p.def.id,x:p.player.cx/16,y:p.player.bottom/16,ground:p.player.onGround,wet:p.player.inWater,swimming:p.player.swimming,
      hp:p.hp,maxHp:p.save.maxHp,bosses:p.save.bosses,air:p.player.air,light:p.light,deaths:p.save.deaths,double:p.player.doubleAvail,
      modal:!!p.modal,flags:p.save.flags,visited:p.save.visited,coins:p.save.coins,collected:p.save.collected,
      abilities:p.save.abilities,heartShards:p.save.heartShards,lang:g.settings.lang,current:p.current(p.player.cx,p.player.cy),lighting:p.lighting,
      toast:p.toast?.raw??p.toast?.text??null};
  });
  const keys=async(held:string[],ticks:number,settle=0)=>{
    for(const key of held)await page.keyboard.down(key);
    try{await tick(ticks);}finally{for(const key of held)await page.keyboard.up(key);}
    if(settle)await tick(settle);
  };
  const boot=async()=>{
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
  const walk=async(x:number,tol=.22)=>{
    for(let i=0;i<27;i++){
      const s=await read(),delta=x-s.x;
      if(Math.abs(delta)<tol)return s;
      await keys([delta>0?right:left],Math.max(1,Math.min(84,Math.floor((Math.abs(delta)-tol)*6))),7);
    }
    throw new Error('Unreachable x='+x+': '+JSON.stringify(await read()));
  };
  const advance=async(to:string,limit:number)=>{
    await page.evaluate(({to,limit})=>{
      const g=(window as unknown as W).__game;
      for(let i=0;i<limit&&(g.scene as Play).def.id!==to;i++)g.update();
    },{to,limit});
  };
  const cross=async(input:string|string[],to:string,limit=130)=>{
    const held=Array.isArray(input)?input:[input];
    for(const k of held)await page.keyboard.down(k);
    try{await advance(to,limit);}finally{for(const k of held)await page.keyboard.up(k);}
    await tick(12);
    return read();
  };
  const snap=async(info:TestInfo,name:string)=>{
    await page.evaluate(()=>(window as unknown as W).__game.render(1));
    await page.screenshot({path:info.outputPath(name+'.png')});
  };
  const preview=()=>page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    g.render(1);
    return (p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id;
  });
  const landed=await boot();
  return {tick,read,keys,advance,cross,walk,preview,snap,boot,landed};
}
type J=Awaited<ReturnType<typeof journey>>;
const raw=(page:Page)=>page.evaluate(slot=>localStorage.getItem(slot),slot);

async function feet(j:J,room:string,y:number,hp=5){
  const s=await j.read();
  expect(s,JSON.stringify(s)).toMatchObject({room,y,ground:true,hp,wet:false,air:600,deaths:0});
  return s;
}
async function aim(page:Page,j:J,dir:string,delay=8,travel=22){
  await page.keyboard.down(jump);
  try{await j.tick(delay);await j.keys([dir],travel);}
  finally{await page.keyboard.up(jump);}
  await j.tick(23);
}

async function net(j:J){
  await j.walk(216.5,.3);
  await j.tick(32);
  await feet(j,bellows,32);
}
async function launch(page:Page,j:J){
  await j.walk(205.6,.24);
  await aim(page,j,left,7,17);
  await feet(j,bellows,29);
  await aim(page,j,left,10,22);
  await feet(j,bellows,26);
  await j.walk(201.5,.16);
}

test('Черпак: настоящий путь из Мехов, посадка в первый черпак и обратный стык',async({page})=>{
  test.setTimeout(75000);
  const j=await journey(page,{spawn:bellows});
  const original=await raw(page);
  await feet(j,bellows,28);
  await net(j);await launch(page,j);
  await j.walk(96.0,.9);await feet(j,bellows,26);
  for(const f of [25,22,19,16,13]){
    await j.keys([jump],39,11);
    await feet(j,bellows,f);
  }
  await j.walk(92.5,.7);
  await aim(page,j,left,6,26);
  await feet(j,bellows,10);
  await j.walk(30.2,.6);await feet(j,bellows,12);
  await aim(page,j,left,6,24);
  await feet(j,bellows,11);
  const reached=await j.cross(left,bucket,255);
  expect(reached).toMatchObject({room:bucket,y:113,ground:true,wet:false,hp:5});
  expect(reached.visited).toContain(bucket);
  const gear=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'period' in e && e.x===71*16)!;
    return {phase:e.t%430,y:e.y/16,feet:p.player.bottom/16, x:p.player.cx/16};
  });
  await j.walk(77.5,.6);
  for(let i=0;i<86&&(await gear()).phase>6;i++)await j.tick(5);
  expect((await gear()).phase).toBeLessThanOrEqual(6);
  await aim(page,j,left,5,23);
  let ride=await gear();
  expect(ride.x).toBeGreaterThan(71.25);
  expect(ride.x).toBeLessThan(75.75);
  expect(ride.feet).toBe(ride.y);
  await j.tick(110);
  ride=await gear();
  expect(ride.feet).toBe(ride.y);
  expect(ride.y).toBeLessThan(100);
  for(let i=0;i<90&&(await gear()).y<111.5;i++)await j.tick(5);
  await j.keys([right,jump],45,20);
  await feet(j,bucket,113);
  const back=await j.cross(right,bellows,170);
  expect(back).toMatchObject({room:bellows,y:11,ground:true,wet:false,hp:5});
  expect(await raw(page)).toBe(original);
});

test('Черпак: старый адрес без Крыльев безопасно открывается в Отводе',async({page})=>{
  const abilities=kit.filter(a=>a!=='double');
  const j=await journey(page,{spawn:bucket,abilities});
  expect(await feet(j,drain,2)).toMatchObject({abilities,...oldProgress});
  expect(JSON.parse((await raw(page))!)).toMatchObject({room:drain,saveId:drain,abilities,...oldProgress});
});

async function liftWhen(j:J,x:number,accept:(f:number)=>boolean){
  for(let n=0;n<110;n++){
    const s=await j.read(), f=s.lifts.find(e=>e.x===x);
    if(f && accept(f.y))return f;
    await j.tick(4);
  }
  throw new Error('Native moving platform did not reach requested station '+x+' '+JSON.stringify(await j.read()));
}

test('Черпак: три настоящие посадки до верхнего закрытого хода и обратно',async({page},info)=>{
  test.setTimeout(110000);
  const j=await journey(page,{spawn:bucket});
  const original=await raw(page);
  await j.walk(77.5,.6);
  await liftWhen(j,71,y=>y>112.985);
  await aim(page,j,left,5,23);
  expect((await j.read()).x).toBeGreaterThan(71);
  await j.walk(71.25,.18);
  await liftWhen(j,71,y=>y<=84.12);
  const aboard=await j.read();
  expect(aboard.y).toBe(aboard.lifts.find(e=>e.x===71)?.y);
  await j.keys([left,jump],29,18);
  await feet(j,bucket,84);
  await j.walk(51.2,.39);
  await feet(j,bucket,84);
  await liftWhen(j,45,y=>y>=82.92);
  await aim(page,j,left,6,20);
  await j.walk(45.05,.20);
  await liftWhen(j,45,y=>y<=52.12);
  const second=await j.read();
  expect(second.y).toBe(second.lifts.find(e=>e.x===45)?.y);
  await j.keys([left,jump],20,14);
  await j.walk(43.2,.40);
  await feet(j,bucket,52);
  await liftWhen(j,38,y=>y>=50.92);
  await aim(page,j,left,6,19);
  await liftWhen(j,38,y=>y<=18.12);
  const third=await j.read();
  expect(third.y).toBe(third.lifts.find(e=>e.x===38)?.y);
  await j.snap(info,'bucket-upper-platform-below-shaft');
  // Chain was subsequently authored in the real map. Its dry lower inset
  // is not a stone wall anymore, and is not the upper three-bucket route.
  // Require the exact authored footprint, actual aperture and intact caps.
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return {shape:p.def.footprint?.join('/'),upper:Array.from({length:4},(_,i)=>p.map.get(13+i,0)),
      chain:Array.from({length:5},(_,i)=>p.map.get(60,108+i)),
      caps:[p.map.get(60,107),p.map.get(60,113)],
      authoredChain:Array.from({length:7},(_,i)=>p.def.rows[107+i]![60]).join('')};
  })).toEqual({shape:'110/010/010/010/011/001/001',upper:Array(4).fill(T.EMPTY),chain:Array(5).fill(T.EMPTY),
    caps:[T.SOLID,T.SOLID],authoredChain:'#.....#'});
  expect(await j.preview()).not.toBe('k_chain');
  expect((await j.read()).visited).not.toContain('k_chain');
  await liftWhen(j,38,y=>y>=50.94);
  await aim(page,j,right,5,24);
  await j.tick(8);
  await feet(j,bucket,52);
  await liftWhen(j,45,y=>y<=52.1);
  await j.keys([right],20,16);
  await liftWhen(j,45,y=>y>=82.1);
  await aim(page,j,right,5,22);
  await feet(j,bucket,84);
  await j.walk(68.5,.31);
  await liftWhen(j,71,y=>y<=84.12);
  await j.keys([right],25,13);
  await liftWhen(j,71,y=>y>=111.7);
  await j.keys([right,jump],45,20);
  await feet(j,bucket,113);
  await j.cross(right,bellows,160);
  await feet(j,bellows,11);
  expect(await raw(page)).toBe(original);
});
