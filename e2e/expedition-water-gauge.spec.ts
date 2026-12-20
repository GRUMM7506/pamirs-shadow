import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Loop } from '../src/engine/loop';
import type { Title } from '../src/ui/title';
import type { WaterGaugeRope } from '../src/game/entities/water-gauge-rope';

test.use({serviceWorkers:'block'});
type W=Window & {__game:Game;__loop:Loop};
const slot='expedition4:pamir_shadow_slot_0', scale='k_scale', gauge='l_weight';
const lift='design:lift', west='design:west';
const right='ArrowRight',left='ArrowLeft',up='ArrowUp',down='ArrowDown',jump='Space';
const originals={coins:73,collected:['coins:k_root:31,14'],abilities:['dash','wall','pogo','light','swim','double'],bosses:['nahang','bronze','dark']};

async function boot(page:Page, room=scale, brake=1, lifted=0) {
  await page.addInitScript(({slot,room,brake,lifted,originals,lift,west})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:'ru',sfx:0,music:0}));
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room,saveId:room,...originals,difficulty:'normal',amulets:[],equipped:[],visited:['l_cave','r_sogd_names',room],
      flags:{'sogd_public:open':1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,
        fann_echo_addressed:1,[lift]:brake,[west]:lifted},
    }));
  },{slot,room,brake,lifted,originals,lift,west});
  const raw=()=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!),slot);
  const read=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const rope=p.ents.find(e=>'raised' in e) as WaterGaugeRope|undefined;
    return {room:p.def.id,x:p.player.cx/16,f:p.player.bottom/16,wet:p.player.inWater,g:p.player.onGround,air:p.player.air,
      hp:p.hp,deaths:p.save.deaths,vy:p.player.body.vy,flags:p.save.flags,visited:p.save.visited,lifted:rope?.raised(p),
      coins:p.save.coins,collected:p.save.collected,bosses:p.save.bosses,abilities:p.save.abilities};
  });
  const tick=(n:number)=>page.evaluate(n=>{ const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update(); },n);
  const keys=async(held:string[],n:number,settle=0)=>{
    for(const key of held) await page.keyboard.down(key);
    try{await tick(n);}finally{for(const key of held)await page.keyboard.up(key);}
    if(settle)await tick(settle);
  };
  await page.goto('/?world=expedition&hd=1');
  await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  await tick(15);
  expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
  await keys(['Enter'],3,2);
  if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page)==='news')await keys(['Escape'],2,2);
  await keys(['Enter'],2,70);
  await page.waitForFunction(()=>{
    const g=(window as unknown as W).__game;
    if(!(g.scene as Play).def)g.update();
    return !!(g.scene as Play).def;
  });
  const snapshot=async(info:TestInfo,name:string)=>{
    await page.evaluate(()=>(window as unknown as W).__game.render(1));
    await page.screenshot({path:info.outputPath(name+'.png')});
  };
  const preview=()=>page.evaluate(()=>{
    const g=(window as unknown as W).__game;
    g.render(1);return (g.scene as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id;
  });
  const walk=async(x:number,tol=.22)=>{
    for(let i=0;i<30;i++){
      const s=await read(),delta=x-s.x;
      if(Math.abs(delta)<=tol)return s;
      await keys([delta>0?right:left],Math.max(1,Math.min(75,Math.floor((Math.abs(delta)-tol)*6))),7);
    }
    throw Error('walk '+x+': '+JSON.stringify(await read()));
  };
  const fixture=async(target:string,x:number,y:number)=>page.evaluate(({target,x,y})=>{
    const p=(window as unknown as W).__game.scene as Play;
    // Position only at the previous room’s upper landing, or inside a locked old
    // save for a negative gate test. Every verified crossing is still game input.
    p.loadRoom(target,{x:x*16-p.player.body.w/2,y:y*16-p.player.body.h});
  },{target,x,y});
  return {raw,read,tick,keys,snapshot,preview,fixture,walk};
}
type J=Awaited<ReturnType<typeof boot>>;

async function feet(j:J,room:string,f:number) {
  expect(await j.read()).toMatchObject({room,f,g:true,wet:false,air:600,hp:5,deaths:0});
}
async function until(j:J,key:string|string[],test:(s:Awaited<ReturnType<J['read']>>)=>boolean) {
  for(let i=0;i<65;i++) {
    const s=await j.read(); if(test(s))return s;
    await j.keys(typeof key==='string'?[key]:key,4);
  }
  throw Error(key+': '+JSON.stringify(await j.read()));
}
async function stroke(j:J,x:number,f:number) {
  const east=(await j.read()).x<x;
  let min=600;
  for(let i=0;i<85;i++){
    const s=await j.read();min=Math.min(min,s.air);
    if(east ? s.x>=x:s.x<=x)return min;
    const keys=[east?right:left];
    if(s.f>f+.22)keys.push(up);else if(s.f<f-.22)keys.push(down);
    await j.keys(keys,3);
  }
  throw Error('swim '+x+'/'+f+': '+JSON.stringify(await j.read()));
}
const dive=(j:J,f:number)=>until(j,down,s=>s.f>=f);
const rise=(j:J,f:number)=>until(j,up,s=>s.f<=f);
async function bell(j:J,f:number) {
  const low=await stroke(j,17,f+2.4);
  const surface=await rise(j,f+.82);
  await j.keys([left,jump],18,64);
  await feet(j,gauge,f);
  return Math.min(low,surface.air);
}
async function bellOut(j:J,f:number) {
  await until(j,right,s=>s.x>=16.4);
  await dive(j,f+2.35);
  return stroke(j,23.5,f+2.39);
}

test('real reciprocal d434/d435, both breaths and the dry gauge rope survive a return',async({page},info)=>{
  test.setTimeout(95000);
  const j=await boot(page);
  expect((await j.read()).room).toBe(scale);
  // Scale's moving shafts are covered in their own scenario. This one starts at
  // its upper dock, before either direction of the new seam.
  await j.fixture(scale,77.5,9);
  await j.tick(6);
  await feet(j,scale,9);
  await j.keys([left,jump],17,35);await feet(j,scale,6);
  await j.walk(74.5);
  await j.keys([jump],38,12);await feet(j,scale,3);
  expect(await j.preview()).toBe(gauge);
  await j.keys([jump],22,45);
  expect(await j.read()).toMatchObject({room:gauge,wet:false,air:600,hp:5,deaths:0});
  await j.walk(15.5);
  await feet(j,gauge,65);
  await j.snapshot(info,'gauge-from-scale');
  for(const f of [62,59]) {await j.keys([jump],38,12);await feet(j,gauge,f);}

  await until(j,[right,jump],s=>s.x>=23.3);
  expect((await j.read()).wet).toBe(true);
  await rise(j,47.8);
  const lower=await bell(j,45);
  await j.snapshot(info,'gauge-first-bell-dry');
  await bellOut(j,45);await rise(j,33.8);
  const upper=await bell(j,31);
  await j.snapshot(info,'gauge-second-bell-dry');
  await bellOut(j,31);await rise(j,22.5);
  const headway=await stroke(j,37.2,22.5);
  await rise(j,15.82);
  await until(j,right,s=>s.x>=39.3);
  await j.keys([right,jump],20,50);
  await j.walk(50.5);
  await feet(j,gauge,15);
  expect(Math.min(lower,upper,headway)).toBeGreaterThan(100);
  expect((await j.read()).lifted).toBe(false);
  await j.keys([up],1,5);
  expect((await j.read()).lifted).toBe(true);
  const earned=await j.raw();
  expect(earned.flags[west]).toBe(1);
  expect(earned).toMatchObject(originals);
  await j.keys([up],4,2);
  expect(await j.raw()).toEqual(earned);
  await j.snapshot(info,'gauge-window-rope-raised');
  expect(await j.preview()).toBeUndefined();
  const stone=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [[43,0],[44,0],[45,0],[46,0],[0,24],[0,25],[0,26],[0,27]].map(([x,y])=>p.map.get(x!,y!));
  });
  expect(stone).toEqual(Array(8).fill(1));

  await until(j,left,s=>s.x<=38.25);
  await dive(j,22.48);await stroke(j,23.5,22.48);await dive(j,33.65);
  const returnUpper=await bell(j,31);
  await bellOut(j,31);await dive(j,47.65);
  const returnLower=await bell(j,45);
  await bellOut(j,45);await dive(j,59.2);await stroke(j,19.4,59.5);
  await rise(j,56.82);await j.keys([left,jump],23,42);
  await feet(j,gauge,59);
  expect(Math.min(returnUpper,returnLower)).toBeGreaterThan(100);
  await j.walk(15.5);
  for(const f of [62,65]) {await j.keys([down,jump],2,29);await feet(j,gauge,f);}
  expect(await j.preview()).toBe(scale);
  await j.keys([down,jump],2,38);
  expect(await j.read()).toMatchObject({room:scale,air:600,hp:5,deaths:0,flags:{[west]:1}});
  expect((await j.read()).visited).not.toContain('l_rock');
  expect((await j.raw()).flags[west]).toBe(1);
});

test('legacy gauge checkpoint returns to a usable chamber without inventing lift proof',async({page})=>{
  const j=await boot(page,gauge,-1,1);
  expect(await j.read()).toMatchObject({room:'k_lift',flags:{[lift]:-1,[west]:1},...originals});
  expect(await j.raw()).toMatchObject({saveId:'k_lift',flags:{[lift]:-1,[west]:1},...originals});
  await j.fixture(scale,74.5,3);
  await j.tick(9);
  await j.keys([jump],54,12);
  expect(await j.read()).toMatchObject({room:scale,hp:5,deaths:0});
  expect(await j.preview()).toBeUndefined();
  // Physical opposite gate still holds, even though the imported save
  // already reports the unrelated future west bracket.
  await j.fixture(gauge,15.5,65);
  await j.tick(9);
  await j.keys([down,jump],2,38);
  expect(await j.read()).toMatchObject({room:gauge,f:67,g:true,hp:5,deaths:0,flags:{[west]:1}});
  expect(await j.preview()).toBeUndefined();
});

test('valid old gauge continues on a dry deck with its already raised bracket',async({page})=>{
  const j=await boot(page,gauge,1,1);
  await j.tick(6);
  await feet(j,gauge,65);
  expect(await j.read()).toMatchObject({lifted:true,flags:{[lift]:1,[west]:1},...originals});
});
