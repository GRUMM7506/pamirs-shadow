import { quietPassages, refillHearts } from './quiet-passages';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { BossBot } from '../src/bot';
import type { Leopard } from '../src/game/entities/bosses';
import { BIT as peakBits } from '../src/engine/input';
import {GLYPH_CHARS,GLYPH_H,glyphDef} from '../src/gfx/font';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Loop } from '../src/engine/loop';
import type { Title } from '../src/ui/title';
import type { Gate } from '../src/game/entities/mech';
import { TUGAI_CITY_RETURN_GATE } from '../src/world/tugai-city-return';
import type { WaterGaugeRope } from '../src/game/entities/water-gauge-rope';
import { auditTouches,FannTouch,type FannWindow } from './fann-input';
quietPassages();

test.use({serviceWorkers:'block'});
type W=Window & {__game:Game;__loop:Loop};
const slot='expedition4:pamir_shadow_slot_0', scale='k_scale', gauge='l_weight';
const lift='design:lift', west='design:west';
const right='ArrowRight',left='ArrowLeft',up='ArrowUp',down='ArrowDown',jump='Space';
const originals={coins:73,collected:['coins:k_root:31,14'],abilities:['dash','wall','pogo','light','swim','double'],bosses:['nahang','bronze','dark']};

async function boot(page:Page, room=scale, brake=1, lifted=0,lowered=0, extra:{abilities?:string[];visited?:string[];bosses?:string[];sfx?:number;flags?:Record<string,number>;amulets?:string[];equipped?:string[];quality?:number}={}) {
  await page.addInitScript(({slot,room,brake,lifted,lowered,originals,lift,west,extra})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:'ru',sfx:extra.sfx??0,music:0,...(extra.quality!==undefined?{quality:extra.quality}:{})}));
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room,saveId:room,...originals,abilities:extra.abilities??originals.abilities,bosses:extra.bosses??originals.bosses,difficulty:'normal',amulets:extra.amulets??[],equipped:extra.equipped??[],visited:['l_cave','r_sogd_names',room,...(extra.visited??[])],
      flags:{'sogd_public:open':1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,
        fann_echo_addressed:1,[lift]:brake,[west]:lifted,...(lowered ? {'design:net':lowered} : {}),...extra.flags},
    }));
  },{slot,room,brake,lifted,lowered,originals,lift,west,extra});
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
  if(f===31&&(await j.read()).f===28){
    await j.walk(14.5,.20);
    await j.keys([down,jump],2,30);
  }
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
  // Check the same dry mouth both with a shut bracket and after genuine use.
  const rock='l_rock';
  const roof=async()=>{
    await j.walk(44.5,.42);
    for(const f of [12,9,6,3]){
      await j.keys([jump],38,12);
      await feet(j,gauge,f);
    }
  };
  await roof();
  await j.keys([jump],38,12);
  expect(await j.read()).toMatchObject({room:gauge,lifted:false});
  expect(await j.preview()).not.toBe(rock);
  expect((await j.read()).visited).not.toContain(rock);
  for(const f of [6,9,12,15]){
    await j.keys([down,jump],2,30);
    await feet(j,gauge,f);
  }
  await j.walk(50.5,.27);
  await j.keys([up],1,5);
  expect((await j.read()).lifted).toBe(true);
  const earned=await j.raw();
  expect(earned.flags[west]).toBe(1);
  expect(earned).toMatchObject(originals);
  await j.keys([up],4,2);
  expect(await j.raw()).toEqual(earned);
  await j.snapshot(info,'gauge-window-rope-raised');
  expect(await j.preview()).not.toBe('r_kiln');
  const stone=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [[43,0],[44,0],[45,0],[46,0],[0,22],[0,23],[0,24],[0,25],[0,26],[0,27],[0,28]].map(([x,y])=>p.map.get(x!,y!));
  });
  expect(stone).toEqual([0,0,0,0,1,0,0,0,0,0,1]);
  await roof();
  await j.keys([jump],24,45);
  expect(await j.read()).toMatchObject({room:rock,air:600,hp:5,wet:false,deaths:0});
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [[103,0],[104,0],[105,0],[106,0],[103,84],[104,84],[105,84],[106,84]].map(([x,y])=>p.map.get(x!,y!));
  })).toEqual([0,0,0,0,0,0,0,0]);
  expect(await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;return p.map.solidRect(103*16+1,84*16+1,4*16-2,14);})).toBe(true);
  await j.snapshot(info,'rock-dry-gauge-entrance');
  await j.walk(14.5,.43);
  for(let i=0;i<4&&(await j.read()).room===rock;i++)await j.keys([down,jump],2,38);
  expect(await j.read()).toMatchObject({room:gauge,air:600,hp:5,wet:false,deaths:0});
  await j.snapshot(info,'rock-ordinary-return-through-gauge-roof');
  expect(await j.raw()).toEqual(earned);
  await j.walk(44.5,.44);
  for(let i=0;i<6&&(await j.read()).f<15;i++)await j.keys([down,jump],2,29);
  await feet(j,gauge,15);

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
  expect((await j.read()).visited).toContain('l_rock');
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


test('old Rock slot without the rope returns to the usable dry Gauge checkpoint',async({page})=>{
  const j=await boot(page,'l_rock',1,0);
  expect(await j.read()).toMatchObject({room:gauge,air:600,hp:5,wet:false,flags:{[west]:0},...originals});
  expect(await j.raw()).toMatchObject({room:gauge,saveId:gauge,flags:{[west]:0},...originals});
});

test('Гребень: без телепорта из Камня, сухой ковш после промаха и возврат через ту же скобу',async({page},info)=>{
  test.setTimeout(110000);
  const rock='l_rock',spur='l_spur';
  const j=await boot(page,rock,1,1);
  const original=await j.raw();
  await feet(j,rock,30);
  await j.walk(22.1,.4);
  await j.keys([right,jump],35,20);await feet(j,rock,29);
  await j.walk(30.1,.4);
  await j.keys([right,jump],31,23);await feet(j,rock,27);
  await until(j,right,s=>s.x>=50.5);
  await dive(j,32.8);
  await until(j,[right,down],s=>s.x>=62);
  await rise(j,27.82);
  await j.keys([right,jump],21,38);
  await feet(j,rock,27);
  await j.walk(105.0,.55);
  const hop=async(f:number,room:string)=>{
    await j.keys([jump],38,12);await feet(j,room,f);
  };
  for(const f of [24,21,18,15,12,9,6,3])await hop(f,rock);
  expect(await j.preview()).toBe(spur);
  await j.keys([jump],24,45);
  await feet(j,spur,65);
  await j.snapshot(info,'spur-arrival-through-rock');
  await j.walk(45.5,.4);
  for(const f of [62,59,56,53,50,47])await hop(f,spur);
  await j.walk(56.5,.48);await j.keys([right,jump],17,33);await feet(j,spur,44);
  await j.walk(64.5,.44);await hop(41,spur);
  await j.walk(68.7,.42);await j.keys([right,jump],24,28);await feet(j,spur,38);
  await j.walk(74.5,.42);
  for(const f of [35,32])await hop(f,spur);
  for(const f of [27,22,17]){
    await j.keys([jump],19,1);await j.keys([jump],38,12);await feet(j,spur,f);
  }
  for(const f of [14,11])await hop(f,spur);
  await j.walk(85.5,.35);
  await j.keys([right,jump],12);await j.keys([right],2);
  await j.keys([right,'KeyC'],11);await j.keys([right],24);
  await j.keys([right,jump],49,20);
  expect((await j.read()).f).toBeGreaterThan(10);
  for(let i=0;i<40&&(await j.read()).x>89;i++)await j.keys([left],2);
  await j.tick(8);
  if((await j.read()).f===16)await hop(14,spur);
  await feet(j,spur,14);
  await j.snapshot(info,'spur-miss-held-by-dry-bowl');
  await page.keyboard.down(jump);
  try { await j.tick(10);await j.keys([left],20); }
  finally { await page.keyboard.up(jump); }
  await j.tick(24);
  await feet(j,spur,11);
  expect((await j.read()).x).toBeLessThan(86);

  // Descend the same ladder and corridor using physical input, keeping two
  // dry templates for the lateral short steps.
  await j.walk(74.5,.48);
  for(const f of [14,17,22,27,32,35,38,41]){
    await j.keys([down,jump],2,Math.ceil(Math.sqrt(f)*6));
    await feet(j,spur,f);
  }
  await j.walk(66,.44);await j.keys([down,jump],2,35);await feet(j,spur,44);
  await j.walk(58.5,.44);await j.keys([down,jump],2,35);await feet(j,spur,47);
  await j.walk(45.5,.5);
  for(const f of [50,53,56,59,62,65]){
    await j.keys([down,jump],2,31);await feet(j,spur,f);
  }
  await j.keys([down,jump],2,38);
  expect(await j.read()).toMatchObject({room:rock,air:600,hp:5,wet:false,deaths:0});
  expect(await j.raw()).toEqual(original);
});

test('Сети: оба живых перехода d450/d451, промах на поплавках и настоящий вдох',async({page},info)=>{
  test.setTimeout(75000);
  const nets='l_threads',spur='l_spur';
  const j=await boot(page,nets,1,1);
  const original=await j.raw();
  await feet(j,nets,11);
  await until(j,left,s=>s.room===spur); await j.tick(12);
  await feet(j,spur,11);
  await j.snapshot(info,'nets-native-west-return-to-spur');
  await until(j,right,s=>s.room===nets); await j.tick(12);
  await feet(j,nets,11);
  await j.snapshot(info,'spur-native-east-into-nets');

  await j.walk(29.1,.23);
  // Walk off the actual board instead of setting up a submerged test position.
  await until(j,right,s=>s.wet);
  await until(j,down,s=>s.air<555);
  const low=await j.read();
  expect(low.hp).toBe(5);
  await until(j,up,s=>s.air===600);
  await j.snapshot(info,'nets-native-miss-and-full-air');
  const hop=async(x:number,f:number,center?:number)=>{
    await j.walk(x,.26);
    await j.keys([right],5);
    await j.keys([jump,right],34,16);
    if(center!==undefined){await j.walk(center,.35);await j.tick(12);}
    await feet(j,nets,f);
  };
  await j.keys([jump,left],20,18);
  await hop(28.1,10);
  await hop(42.0,11,51);
  await hop(54.1,10);
  await hop(63.1,10);
  await hop(74.1,10);
  await hop(84.1,11,93);
  await j.walk(108.4,.28);
  for(const f of [13,16,19,22,25,28]){
    if((await j.read()).f>=f)continue;
    await j.keys([down,jump],2,31);
    await feet(j,nets,f);
  }
  await j.snapshot(info,'nets-short-dry-lower-landing');
  expect(await j.raw()).toEqual(original);
});

test('Сети: старый адрес без скобы восстанавливает Водомер, не создавая ключ',async({page})=>{
  const j=await boot(page,'l_threads',1,0);
  const state=await j.read();
  expect(state.room).toBe(gauge);
  expect(state.flags[west]??0).toBe(0);
  expect(state.coins).toBe(originals.coins);
  expect(state.collected).toEqual(originals.collected);
  expect(state.abilities).toEqual(originals.abilities);
});

test('Пристань: настоящие d452/d453, сухой повтор прыжка, сохранённый спуск и возврат',async({page},info)=>{
  test.setTimeout(110000);
  const net='design:net',pier='l_crown',nets='l_threads',j=await boot(page,nets,1,1);
  const original=await j.raw();
  await feet(j,nets,11);
  const hop=async(x:number,f:number,center?:number)=>{
    await j.walk(x,.26);await j.keys([right],5);
    await j.keys([jump,right],34,16);
    if(center!==undefined){await j.walk(center,.35);await j.tick(12);}
    await feet(j,nets,f);
  };
  await j.walk(21,.25);await j.keys([right,jump],25,35);await feet(j,nets,10);
  await hop(28.1,10);
  await hop(42,11,51);
  await hop(54.1,10);await hop(63.1,10);await hop(74.1,10);await hop(84.1,11,93);
  await j.walk(108.4,.28);
  for(const f of [13,16,19,22,25,28]){
    if((await j.read()).f>=f)continue;
    await j.keys([down,jump],2,31);
    await feet(j,nets,f);
  }
  await j.walk(176.5,.24);
  expect(await j.preview()).toBe(pier);
  await until(j,right,s=>s.room===pier);await j.tick(20);await feet(j,pier,28);
  expect(await j.preview()).toBe(nets);
  await j.snapshot(info,'052-west-reciprocal');
  await j.walk(70.5,.23);await feet(j,pier,33);
  await j.keys([up],1,1);
  expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Play).toast?.text)).toContain('Глухой стук справа');
  expect((await j.raw()).flags[net]).toBeUndefined();

  async function braces() {
    await j.walk(74.5);await j.keys([jump],39,13);await feet(j,pier,30);
    await j.walk(76,.24);await j.keys([right,jump],14,40);await feet(j,pier,27);
    await j.keys([left,jump],10,40);await feet(j,pier,25);
    await j.keys([right,jump],16,40);await feet(j,pier,23);
    await j.walk(87.8,.21);
  }
  await braces();
  await j.keys([right],19,80);await feet(j,pier,33);
  await j.snapshot(info,'052-missed-jump-dry-recovery');
  await braces();
  await j.keys([right,jump],12);await j.keys([right],1);await j.keys([right,'KeyC'],10);await j.keys([right],12);
  await j.keys([right,jump],35,20);await feet(j,pier,21);
  await j.snapshot(info,'052-crane-east-arm');
  await j.walk(192.5);await feet(j,pier,32); // physically standing on the locked hatch
  await j.walk(187.5);await feet(j,pier,32);
  await j.keys([up],1,40);
  expect(await j.raw()).toMatchObject({flags:{[west]:1,[net]:1},...originals});
  await j.snapshot(info,'052-ladder-released');

  async function lowerAndReturn(){
    await j.walk(198.5,.4);await feet(j,pier,40);
    expect(await j.preview()).not.toBe('l_beach'); // only the lower Ladder mouths are paired
    await j.snapshot(info,'052-dry-lower-landing');
    await j.walk(194.5);
    await j.keys([jump],39,13);await feet(j,pier,37);
    await j.keys([jump],39,13);await feet(j,pier,35);
    await j.walk(191.8);
    await page.keyboard.down(jump);
    try {await j.tick(10);await j.keys([left],15);}
    finally{await page.keyboard.up(jump);}
    await j.tick(45);await feet(j,pier,32);
  }
  await lowerAndReturn();
  const opened=await j.raw();
  await j.walk(187.5);await j.keys([up],1,5);
  expect(await j.raw()).toEqual(opened);
  const jumpBack=async(to:number)=>{
    for(let i=0;i<60;i++){
      const s=await j.read();if(s.x<=to)return;
      const n=Math.max(1,Math.min(24,Math.round((s.x-to)*5)));
      await j.keys([left,jump],n,35);
    }
    throw Error('return '+to+': '+JSON.stringify(await j.read()));
  };
  await jumpBack(97.2);await feet(j,pier,21);
  await j.keys([left,jump],12);await j.keys([left],1);await j.keys([left,'KeyC'],10);await j.keys([left],7);
  await j.keys([left,jump],25,38);await feet(j,pier,23);
  await jumpBack(16);await j.walk(2.2);await feet(j,pier,28);
  await until(j,left,s=>s.room===nets);await j.tick(20);await feet(j,nets,28);
  await j.snapshot(info,'052-native-west-return');
  expect(await j.raw()).toEqual(opened);
  expect(opened.flags[west]).toBe(original.flags[west]);
  expect(opened.flags[net]).toBe(1);
  expect(opened.visited).toContain(pier);
  await until(j,right,s=>s.room===pier);await j.tick(20);await feet(j,pier,28);
  expect((await j.read()).flags[net]).toBe(1);
});

test('Пристань: старым слотом нельзя подменить скобу или повторить спуск',async({page})=>{
  const pier='l_crown',net='design:net',j=await boot(page,pier,1,0);
  const initial=await j.read();
  expect(initial).toMatchObject({room:gauge,...originals});
  expect(initial.flags[net]??0).toBe(0);
  expect(initial.flags[west]??0).toBe(0);

  // Fixture only for the missing-condition case. No positive path relies on
  // a fixture directed to either boundary.
  await j.fixture('l_threads',174,28);
  await j.keys([right],45,15);
  expect(await j.read()).toMatchObject({room:'l_threads',f:28,air:600});
  expect(await j.preview()).toBeUndefined();
  await j.fixture(pier,4,28);
  await j.keys([left],45,15);
  expect(await j.read()).toMatchObject({room:pier,f:28,air:600});
  expect(await j.preview()).toBeUndefined();
});

test('Обычная лестница: отдельный сброс, лестница обратно и круг через старый Пирс',async({page},info)=>{
  test.setTimeout(100000);
  const crown='l_crown',ladder='l_ladder',pier='l_pier';
  const j=await boot(page,crown,1,1,1);
  const original=await j.raw();
  // The Crown carriage/winch approach is covered in 052. This scenario
  // places the old winning slot on the prior dry outlook before both lanes.
  await j.fixture(crown,198.5,40);await j.tick(8);
  await feet(j,crown,40);
  // Walk from the real outlook into the three-tile offset shaft.
  await j.keys([right],31,146);
  await feet(j,ladder,14);
  expect((await j.read()).x).toBeGreaterThan(22);
  await j.snapshot(info,'ladder-short-drop-dry-catch');
  await j.keys([down,jump],2,31);await feet(j,ladder,17);
  await j.walk(14.5,.42);
  await feet(j,ladder,18);
  for(const f of [15,12,9,6,3]){await j.keys([jump],38,12);await feet(j,ladder,f);}
  await j.keys([jump],23,52);
  expect(await j.read()).toMatchObject({room:crown,hp:5,air:600,deaths:0,wet:false});
  await j.walk(194.5,.44);
  for(let i=0;i<10&&(await j.read()).room===crown;i++)await j.keys([down,jump],2,29);
  await feet(j,ladder,3);
  await j.snapshot(info,'ladder-ordinary-upper-entrance');
  for(const f of [6,9,12,15,18,21,24,27,30,33,36,39,42,45,48]){
    await j.keys([down,jump],2,27);await feet(j,ladder,f);
  }
  await j.keys([down,jump],2,32);
  await feet(j,pier,2);
  await j.snapshot(info,'ladder-old-pier-top');
  await j.keys([jump],24,43);
  expect(await j.read()).toMatchObject({room:ladder,hp:5,air:600,deaths:0,wet:false});
  await j.walk(14.5,.42);
  if((await j.read()).f!==48){await j.keys([jump],38,12);await feet(j,ladder,48);}
  for(const f of [45,42,39,36,33,30,27,24,21,18,15,12,9,6,3]){
    await j.keys([jump],38,12);await feet(j,ladder,f);
  }
  await j.keys([jump],23,50);
  expect(await j.read()).toMatchObject({room:crown,hp:5,air:600,deaths:0,wet:false});
  expect(await j.raw()).toEqual(original);
});

test('Обычная лестница: без лебёдки заперты оба спуска Верхней пристани и крыша старого Пирса',async({page})=>{
  const crown='l_crown',ladder='l_ladder',pier='l_pier';
  const j=await boot(page,crown,1,1,0);
  // Put the negative fixture near each locked panel, not on the other side
  // of it. Only the player's ordinary input attempts to cross.
  for(const x of [194.5,203.5]){
    await j.fixture(crown,x,65);await j.tick(28);
    await j.keys([down,jump],2,50);
    const s=await j.read();
    expect(s).toMatchObject({room:crown,wet:false,hp:5,deaths:0});
    expect(s.visited).not.toContain(ladder);
    expect(await j.preview()).not.toBe(ladder);
  }
  await j.fixture(pier,44.5,2);await j.tick(14);
  await feet(j,pier,2);
  await j.keys([jump],14,2);await j.keys([jump],38,13);
  const s=await j.read();
  expect(s).toMatchObject({room:pier,hp:5,deaths:0});
  expect(s.visited).not.toContain(ladder);
  expect(await j.preview()).not.toBe(ladder);
});

test('Обычная лестница: Крылья не превращают сброс в обратный ход',async({page})=>{
  const ladder='l_ladder';
  const j=await boot(page,ladder,1,1,1);
  // Probe the underside of the directional flap directly. The previous
  // continuous route tested the matching down lane and separate up ladder.
  await j.fixture(ladder,23.5,2);
  await j.keys([jump],39,38);
  const s=await j.read();
  expect(s).toMatchObject({room:ladder,f:14,g:true,wet:false,hp:5,deaths:0});
  expect(s.x).toBeGreaterThan(22);
  expect(s.visited).not.toContain('l_crown');
});

test('Козырёк: обе пары дверей, три окна, канат и настоящий возврат с утёса',async({page},info)=>{
  test.setTimeout(140000);
  const pier='l_crown',beach='l_beach',cliffs='l_cliffs',cliffFlag='design:cliff';
  const j=await boot(page,pier,1,1,1);
  // Checkpoint at the already verified Crown winch, not after its new seam.
  await j.fixture(pier,187.5,32);
  await j.tick(8);await feet(j,pier,32);
  const start=await j.raw();
  await j.walk(190);
  await j.keys([right,jump],15);await j.keys([right],1);await j.keys([right,'KeyC'],10,45);await feet(j,pier,30);
  await j.keys([right,jump],29,38);await feet(j,pier,28);
  await j.walk(206.5);
  expect(await j.preview()).toBe(beach);
  await until(j,right,s=>s.room===beach);await j.tick(15);await feet(j,beach,45);
  expect(await j.preview()).toBe(pier);
  await j.snapshot(info,'054-crown-native-entry');
  await j.walk(60.5);await feet(j,beach,47);
  await j.walk(66.5);await j.tick(12);await feet(j,beach,50);
  await j.walk(63.5);
  await page.keyboard.down(jump);
  try {await j.tick(8);await j.keys([left],13);}
  finally{await page.keyboard.up(jump);}
  await j.tick(40);await feet(j,beach,47);
  await j.walk(61.1);
  await j.keys([right,jump],12);await j.keys([right],1);await j.keys([right,'KeyC'],10);await j.keys([right],10);
  await j.keys([right,jump],28,35);await feet(j,beach,45);
  await j.walk(135.5);await feet(j,beach,49);
  await j.snapshot(info,'054-overlook-and-windows');
  for(const [x,f] of [[142.5,51],[146.5,54],[149.5,57],[155,59],[161.5,65],[167,70],
    [161.5,75],[167,80],[161.5,85],[167,90],[161.5,93]] as const){
    await j.walk(x,.23);await j.tick(12);await feet(j,beach,f);
  }
  await j.keys([down,jump],2,40);await feet(j,beach,96);
  await j.walk(164.5);await j.tick(20);await feet(j,beach,99);
  await j.keys([down,jump],2,48);await feet(j,beach,101);
  expect(await j.preview()).toBeUndefined();
  expect((await j.read()).flags[cliffFlag]??0).toBe(0);
  await j.keys([jump],39,16);await feet(j,beach,99);
  // From the throat tread, jump up then left to the safety anchor.
  await page.keyboard.down(jump);
  try{await j.tick(9);await j.keys([left],17);}finally{await page.keyboard.up(jump);}
  await j.tick(35);
  await feet(j,beach,96);
  await j.walk(160.5);await j.keys([up],1,40);
  expect(await j.raw()).toMatchObject({...originals,flags:{[west]:1,'design:net':1,[cliffFlag]:1}});
  await j.snapshot(info,'054-safety-line-fastened');
  const opened=await j.raw();
  await j.keys([up],1,15);
  expect(await j.raw()).toEqual(opened);

  await j.walk(164.5);await j.tick(20);await feet(j,beach,99);
  expect(await j.preview()).toBe(cliffs);
  await j.keys([down,jump],2,62);await feet(j,cliffs,3);
  expect(await j.preview()).toBe(beach);
  await j.snapshot(info,'054-real-descent-into-old-cliffs');
  await j.keys([jump],35,46);await feet(j,beach,99);
  await page.keyboard.down(jump);
  try{await j.tick(9);await j.keys([left],17);}finally{await page.keyboard.up(jump);}
  await j.tick(35);await feet(j,beach,96);

  await j.walk(161.5);await j.keys([jump],38,12);await feet(j,beach,93);
  for(const [to,f] of [[right,90],[left,85],[right,80],[left,75],[right,70],[left,65]] as const){
    await page.keyboard.down(jump);
    try{await j.tick(13);await j.keys([to],11);}finally{await page.keyboard.up(jump);}
    await j.tick(1);await j.keys([jump],36,12);await feet(j,beach,f);
  }
  await j.walk(157.5);
  await j.keys([jump],19,1);await j.keys([jump],38,12);await feet(j,beach,59);
  const goUp=async(to:number)=>{
    for(let i=0;i<60;i++){
      const s=await j.read();if(s.x<=to)return;
      await j.keys([left,jump],Math.max(1,Math.min(24,Math.round((s.x-to)*5))),35);
    }
    throw Error('return '+to+': '+JSON.stringify(await j.read()));
  };
  await goUp(143);await feet(j,beach,51);await goUp(123);await feet(j,beach,49);
  await goUp(72);await j.walk(70.6);await feet(j,beach,45);
  await j.keys([left,jump],14);await j.keys([left],1);await j.keys([left,'KeyC'],10);await j.keys([left],21,35);
  // The completed Horn shaft has a real catch tread on x61..64 at row 44.
  // The return dash lands above the old row-47 shore, rather than inside it.
  await feet(j,beach,44);
  const catchStep=await j.read();expect(catchStep.x).toBeGreaterThan(60);expect(catchStep.x).toBeLessThan(65);
  await j.walk(59.5);await j.tick(15);await feet(j,beach,47);
  await goUp(16);await j.walk(2.5);
  await until(j,left,s=>s.room===pier);await j.tick(15);await feet(j,pier,28);
  await j.snapshot(info,'054-native-return-to-crown');
  expect(await j.raw()).toEqual(opened);
  expect(opened.flags[cliffFlag]).toBe(1);
  expect(start.flags[cliffFlag]).toBeUndefined();
});

test('Козырёк: сохранения без лебёдки и старый закрытый люк не дают страховку',async({page})=>{
  const beach='l_beach',pier='l_crown',cliffs='l_cliffs',cliffFlag='design:cliff';
  const j=await boot(page,beach,1,1,0);
  expect(await j.read()).toMatchObject({room:pier,...originals});
  expect((await j.raw()).flags[cliffFlag]).toBeUndefined();

  // Deliberate fixtures only for impossible/missing-condition saves.
  await j.fixture(pier,205,28);await j.keys([right],42,15);await feet(j,pier,28);
  expect(await j.preview()).toBeUndefined();
  await j.fixture(beach,4,45);await j.keys([left],42,15);await feet(j,beach,45);
  expect(await j.preview()).toBeUndefined();
  await j.fixture(beach,160.5,96);await j.tick(8);await j.keys([up],1,10);
  expect((await j.read()).flags[cliffFlag]).toBeUndefined();
  await j.fixture(cliffs,14.5,3);
  await j.keys([jump],45,35);await feet(j,cliffs,3);
  expect(await j.preview()).toBeUndefined();
  expect((await j.raw()).flags[cliffFlag]).toBeUndefined();
});

test('Козырёк: старый дозорный кошель Скалы по-прежнему даёт ровно 45 один раз',async({page})=>{
  const cliffs='l_cliffs',purse='coins:l_cliffs:survey';
  const j=await boot(page,cliffs,1,1,1);
  // The old dry survey approach, outside the concealed masonry and purse.
  await j.fixture(cliffs,12.5,9);
  await j.tick(8);
  expect((await j.read()).collected).not.toContain(purse);
  await until(j,left,s=>s.collected.includes(purse));
  const found=await j.raw();
  expect(found.coins).toBe(originals.coins+45);
  expect(found.collected.filter((key:string)=>key===purse)).toHaveLength(1);
  await j.fixture(cliffs,12.5,9);await j.keys([left],42,12);
  expect((await j.read()).coins).toBe(originals.coins+45);
  expect(await j.raw()).toEqual(found);
  expect(found.flags['design:cliff']).toBeUndefined();
});

test('Колесо: настоящий стык с Козырьком, клеть в обе стороны без страховочного каната',async({page},info)=>{
  test.setTimeout(100000);
  const beach='l_beach',wheel='l_wheel',cliffFlag='design:cliff';
  const j=await boot(page,beach,1,1,1);
  const original=await j.raw();
  await feet(j,beach,45);
  await j.walk(61.1);
  await j.keys([right,jump],12);await j.keys([right],1);await j.keys([right,'KeyC'],10);await j.keys([right],10);
  await j.keys([right,jump],28,35);await feet(j,beach,45);
  await j.walk(135.5);await feet(j,beach,49);
  for(const [x,f] of [[142.5,51],[146.5,54],[149.5,57],[155,59]] as const){
    await j.walk(x,.23);await j.tick(12);await feet(j,beach,f);
  }
  await j.walk(157.4,.22);
  await j.keys([right,jump],36,16);
  await j.walk(176.5,.4);
  await feet(j,beach,62);
  expect(await j.preview()).toBe(wheel);
  expect((await j.read()).flags[cliffFlag]??0).toBe(0);
  await until(j,right,s=>s.room===wheel);await j.tick(12);
  await feet(j,wheel,130);
  await j.snapshot(info,'055-real-beach-to-wheel');
  const cage=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'period' in e && e.period===792) as unknown as {y:number;t:number};
    return {f:e.y/16,phase:e.t%792};
  });
  await j.walk(9.45,.22);
  for(let i=0;i<160&&(await cage()).phase>9;i++)await j.tick(5);
  expect((await cage()).phase).toBeLessThanOrEqual(9);
  await j.keys([right,jump],27,20);
  const aboard=await j.read();
  expect(aboard.x,JSON.stringify(aboard)).toBeGreaterThan(11);
  expect(aboard.x).toBeLessThan(18);
  expect(aboard.f).toBe((await cage()).f);
  await j.tick(396-(await cage()).phase);
  await feet(j,wheel,11);
  await j.snapshot(info,'055-native-carriage-upper');
  await j.tick(396);
  await feet(j,wheel,130);
  await j.walk(4,.45);
  expect(await j.preview()).toBe(beach);
  await until(j,left,s=>s.room===beach);await j.tick(15);
  await feet(j,beach,62);
  await j.snapshot(info,'055-native-wheel-to-beach');
  expect(await j.raw()).toEqual(original);
});

test('Колесо: старый адрес без спуска возвращается к Пристани и не выдаёт ключ',async({page})=>{
  const j=await boot(page,'l_wheel',1,1,0);
  expect(await j.read()).toMatchObject({room:'l_crown',coins:originals.coins,collected:originals.collected,abilities:originals.abilities});
  expect((await j.read()).flags['design:net']??0).toBe(0);
});

test('Над жерновами: настоящая клеть, двусторонний переход и сухой траверс',async({page},info)=>{
  test.setTimeout(120000);
  const beach='l_beach',wheel='l_wheel',roof='v_roof';
  const j=await boot(page,beach,1,1,1,{visited:['v_wall']});
  const original=await j.raw();
  await feet(j,beach,45);
  await j.walk(61.1);
  await j.keys([right,jump],12);await j.keys([right],1);await j.keys([right,'KeyC'],10);await j.keys([right],10);
  await j.keys([right,jump],28,35);await feet(j,beach,45);
  await j.walk(135.5);await feet(j,beach,49);
  for(const [x,f] of [[142.5,51],[146.5,54],[149.5,57],[155,59]] as const){
    await j.walk(x,.23);await j.tick(12);await feet(j,beach,f);
  }
  await j.walk(157.4,.22);await j.keys([right,jump],36,16);await j.walk(176.5,.4);
  await until(j,right,s=>s.room===wheel);await j.tick(12);
  await feet(j,wheel,130);
  const cage=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'period' in e && e.period===792) as unknown as {y:number;t:number};
    return {f:e.y/16,phase:e.t%792};
  });
  await j.walk(9.45,.22);
  for(let i=0;i<160&&(await cage()).phase>9;i++)await j.tick(5);
  expect((await cage()).phase).toBeLessThanOrEqual(9);
  await j.keys([right,jump],27,20);
  const rising=await j.read();
  expect(rising.f,JSON.stringify(rising)).toBe((await cage()).f);
  await j.tick(396-(await cage()).phase);await feet(j,wheel,11);
  // The cage reverses at the mark; hop onto the fixed dock before it lowers.
  await j.keys([right,jump],40,30);await feet(j,wheel,11);
  expect((await j.read()).x).toBeGreaterThan(18.32);
  await j.walk(45.5,.23);await j.tick(12);await feet(j,wheel,13);
  await j.keys([right,jump],32,17);await feet(j,wheel,11);
  await j.walk(86.5,.23);await j.tick(12);await feet(j,wheel,13);
  await j.keys([right,jump],32,17);await feet(j,wheel,11);
  await j.walk(146.5,.35);
  expect(await j.preview()).toBe(roof);
  await until(j,right,s=>s.room===roof);await j.tick(14);await feet(j,roof,11);
  expect(await j.preview()).toBe(wheel);
  await j.snapshot(info,'056-native-wheel-to-mill-roof');

  // Native walking under a small gust, with a bounded left pulse to overcome the drift.
  const walkRoof=async(to:number,tol=.36)=>{
    for(let i=0;i<40;i++){
      const s=await j.read(),dx=to-s.x;
      if(Math.abs(dx)<=tol)return;
      await j.keys([dx>0?right:left],Math.max(dx<0?6:1,Math.min(80,Math.floor((Math.abs(dx)-tol)*6))),8);
    }
    throw Error('roof walk '+to+': '+JSON.stringify(await j.read()));
  };
  async function caught(){
    await walkRoof(63.5);await j.keys([jump],38,12);await feet(j,roof,13);
  }
  async function climbBack(){
    await walkRoof(62,.4);
    await page.keyboard.down(jump);
    try{await j.tick(8);await j.keys([left],20);}finally{await page.keyboard.up(jump);}
    await j.tick(40);await feet(j,roof,11);
  }
  await walkRoof(60.3);await feet(j,roof,11);
  await j.keys([right],45,40);await feet(j,roof,16);
  await j.snapshot(info,'056-missed-jump-rope-brace');
  await caught();await climbBack();
  await walkRoof(60.3);
  await j.keys([right,jump],14);await j.keys([right],1);await j.keys([right,'KeyC'],10);await j.keys([right],11);
  await j.keys([right,jump],21,35);await feet(j,roof,8);
  await j.snapshot(info,'056-idle-gear-over-belt');
  await walkRoof(76.8);await j.keys([right,jump],31,35);await feet(j,roof,10);
  await j.snapshot(info,'056-linen-landing');
  await walkRoof(121);await feet(j,roof,11);expect(await j.preview()).toBeUndefined();
  await walkRoof(106,.38);await j.keys([left,jump],18,38);await feet(j,roof,10);
  await walkRoof(82.8);
  await j.keys([left,jump],17);await j.keys([left],1);await j.keys([left,jump],21,35);await feet(j,roof,8);
  await walkRoof(71.5);
  await j.keys([left,jump],14);await j.keys([left],1);await j.keys([left,'KeyC'],10);await j.keys([left],19,40);
  if((await j.read()).f===16)await caught();
  if((await j.read()).f===13)await climbBack();
  await feet(j,roof,11);
  await walkRoof(2.5);
  await until(j,left,s=>s.room===wheel);await j.tick(14);await feet(j,wheel,11);
  await j.snapshot(info,'056-native-return-to-wheel');
  const after=await j.raw();
  expect(after).toMatchObject({...originals,flags:original.flags});
  expect(after.visited).toContain(roof); // the normal zone crossing records the visit
});

for(const [gone,expected] of [['wall','v_wall'],['swim','l_cave']] as const){
  test('Над жерновами: старый адрес без '+gone+' и обе настоящие закрытые створки',async({page})=>{
    const roof='v_roof',wheel='l_wheel',abilities=originals.abilities.filter(a=>a!==gone);
    const j=await boot(page,roof,1,1,1,{abilities,visited:['v_wall']});
    expect(await j.read()).toMatchObject({room:expected,abilities,coins:originals.coins,collected:originals.collected});
    expect((await j.raw()).abilities).toEqual(abilities);
    // Direct placement is only used to exercise invalid historical addresses;
    // the positive route above has real boarding and all threshold crossings.
    await j.fixture(wheel,145,11);await j.keys([right],60,18);await feet(j,wheel,11);
    expect(await j.preview()).toBeUndefined();
    await j.fixture(roof,4,11);await j.keys([left],60,18);await feet(j,roof,11);
    expect(await j.preview()).toBeUndefined();
    expect((await j.read()).abilities).toEqual(abilities);
  });
}

test('Над жерновами: поддерживаемое старое сохранение ничего не меняет',async({page})=>{
  const j=await boot(page,'v_roof',1,1,1,{visited:['v_wall']});
  await feet(j,'v_roof',11);
  expect(await j.read()).toMatchObject(originals);
  expect(await j.raw()).toMatchObject({...originals,room:'v_roof',saveId:'v_roof'});
});

// Decode actual canvas glyph runs using the shipped alphabet. This tests the
// words the player sees, independent of wrapping, screen coordinates and layout.
const journalAlphabet:Record<number,{char:string;w:number}>={};
let journalAtlasWidth=8;
for(const char of new Set(GLYPH_CHARS())){
  const glyph=glyphDef(char)!;
  journalAlphabet[journalAtlasWidth-8]={char,w:glyph.w};
  journalAtlasWidth+=glyph.w+1;
}

async function visiblePauseWords(page:Page):Promise<string[]>{
  return page.evaluate(({glyphs,width,height})=>{
    const g=(window as unknown as W).__game,ctx=g.ctx,old=ctx.drawImage;
    const words:string[]=[];
    let run:{image:CanvasImageSource;y:number;next:number;index:number}|null=null;
    ctx.drawImage=new Proxy(old,{apply(draw,context,args){
      const [image,sx,sy,sw,sh,x,y,dw,dh]=args;
      const c=glyphs[Number(sx)];
      const font=image as {width?:number;height?:number};
      if(args.length===9&&font.width===width&&font.height===height&&sy===0&&sh===height&&dh===height&&c&&c.w===sw&&dw===sw){
        const gap=run?Number(x)-run.next:-1;
        if(run&&run.image===image&&run.y===y&&(gap===0||gap===3)){
          words[run.index]=words[run.index]!+(gap?' ':'')+c.char;
          run.next=Number(x)+c.w+1;
        }else{
          words.push(c.char);
          run={image,y,next:Number(x)+c.w+1,index:words.length-1};
        }
      }else run=null;
      return Reflect.apply(draw,context,args);
    }});
    try{g.render(1);}finally{ctx.drawImage=old;}
    return [...new Set(words)];
  },{glyphs:journalAlphabet,width:journalAtlasWidth,height:GLYPH_H});
}

async function pauseState(page:Page){
  return page.evaluate(()=>{
    const m=((window as unknown as W).__game.scene as Play).modal as
      {page:string;tab:number;sel:number;sub:number;items():string[];guidanceText?:string|null}|null;
    return m&&{page:m.page,tab:m.tab,sel:m.sel,sub:m.sub,items:m.items(),text:m.guidanceText??null};
  });
}

async function selectPauseItem(page:Page,j:J,name:string):Promise<void>{
  const state=await pauseState(page);
  expect(state?.page).toBe('main');
  const dest=state?.items.indexOf(name)??-1;
  expect(dest,name).toBeGreaterThanOrEqual(0);
  const move=dest-(state?.sel??0);
  for(let i=0;i<Math.abs(move);i++)await j.keys([move<0?up:down],1,3);
  await j.keys(['Enter'],1,5);
}

async function assertNeutralJournal(page:Page,j:J,region:string,forbidden:RegExp):Promise<void>{
  await j.keys(['Escape'],2,8);
  // First use lazily imports the native Pause modal; wait for actual readiness,
  // not a fixed number of simulated world frames or another Escape edge.
  await expect.poll(async()=>(await pauseState(page))?.page,{timeout:12000}).toBe('main');
  await selectPauseItem(page,j,'Журнал');
  const state=await pauseState(page);
  const turns=((state?.tab??0)+1)%5;
  for(let i=0;i<turns;i++)await j.keys([left],1,3);
  await page.evaluate(()=>(window as unknown as W).__game.render(1));
  await j.tick(18);
  expect(await pauseState(page)).toMatchObject({page:'journal',tab:4});
  const journal=await visiblePauseWords(page);
  expect(journal).toContain('Подсказки пути');
  expect(journal).toContain(region);
  expect(journal).not.toContain('Куда идти');
  expect(journal.join(' ')).not.toMatch(forbidden);
}

async function assertRequestedRegion(page:Page,j:J,region:string,forbidden:RegExp):Promise<void>{
  await j.keys(['Escape'],2,5); // Journal → Pause.
  await selectPauseItem(page,j,'Подсказки пути');
  const before=await pauseState(page);
  expect(before).toMatchObject({page:'guidance',sub:1,text:null});
  const menu=await visiblePauseWords(page);
  expect(menu).toContain('Запросить ориентир');
  expect(menu.join(' ')).not.toMatch(forbidden);
  await j.keys([down],1,3);await j.keys([down],1,3);
  await j.keys(['Enter'],1,5);
  const asked=await pauseState(page);
  expect(asked).toMatchObject({page:'guidance',text:'Область маршрута: '+region+'.'});
  const rendered=(await visiblePauseWords(page)).join(' ');
  expect(rendered).toContain('Область маршрута: '+region+'.');
  expect(rendered).not.toMatch(forbidden);
  await j.keys(['Escape'],2,5); // Guidance → Pause.
  await j.keys(['Escape'],2,5); // Resume.
  expect(await pauseState(page)).toBeNull();
}

test('Подсказка в паузе: общий регион без раскрытия ходов и оба настоящих выхода Мехов',async({page},info)=>{
  const bellows='k_bellows',siphon='k_siphon',bucket='k_bucket';
  const j=await boot(page,bellows,1,1);
  const region='Пещеры Фанских гор',raw=/К Черпаку — налево по сухому ходу|Обратно в Сифон — направо/;
  await feet(j,bellows,28);
  const initial=await j.raw();
  await assertNeutralJournal(page,j,region,raw);
  await j.snapshot(info,'journal-bellows-neutral');
  await assertRequestedRegion(page,j,region,raw);
  expect(await j.raw()).toEqual(initial);
  // Reach both live old neighbors and return through the real dry service
  // approach; the neutral summary does not need to give the directions away.
  await until(j,right,s=>s.room===siphon);await j.tick(14);await feet(j,siphon,11);
  await j.snapshot(info,'journal-bellows-native-Siphon-entry');
  await until(j,left,s=>s.room===bellows);await j.tick(14);await feet(j,bellows,28);
  const hopLeft=async(delay:number,travel:number)=>{
    await page.keyboard.down(jump);
    try{await j.tick(delay);await j.keys([left],travel);}finally{await page.keyboard.up(jump);}
    await j.tick(23);
  };
  await j.walk(216.5,.30);await j.tick(32);await feet(j,bellows,32);
  await j.walk(205.6,.24);await hopLeft(7,17);await feet(j,bellows,29);
  await hopLeft(10,22);await feet(j,bellows,26);
  await j.walk(201.5,.16);
  await j.walk(96,.9);await feet(j,bellows,26);
  for(const f of [25,22,19,16,13]){
    await j.keys([jump],39,11);await feet(j,bellows,f);
  }
  await j.walk(92.5,.7);await hopLeft(6,26);await feet(j,bellows,10);
  await j.walk(30.2,.6);await feet(j,bellows,12);
  await hopLeft(6,24);await feet(j,bellows,11);
  await until(j,left,s=>s.room===bucket);await j.tick(14);await feet(j,bucket,113);
  await j.snapshot(info,'journal-bellows-native-Bucket-entry');
  await until(j,right,s=>s.room===bellows);await j.tick(14);await feet(j,bellows,11);
  expect(await j.raw()).toEqual(initial);
});

test('Подсказка в паузе: общий регион не выдаёт действие, настоящая верёвка открывает ход к Камню',async({page},info)=>{
  const j=await boot(page,gauge,1,0),rock='l_rock';
  const region='Озеро Искандеркуль',raw=/Всплыви у двух колоколов|потяни верёвку|Скоба поднята\. С сухой полки/;
  await j.walk(15.5);await feet(j,gauge,65);
  for(const f of [62,59]){await j.keys([jump],38,12);await feet(j,gauge,f);}
  await until(j,[right,jump],s=>s.x>=23.3);
  await rise(j,47.8);await bell(j,45);
  await bellOut(j,45);await rise(j,33.8);await bell(j,31);
  await bellOut(j,31);await rise(j,22.5);await stroke(j,37.2,22.5);
  await rise(j,15.82);await until(j,right,s=>s.x>=39.3);
  await j.keys([right,jump],20,50);await j.walk(50.5);await feet(j,gauge,15);
  const roof=async()=>{
    await j.walk(44.5,.42);
    for(const f of [12,9,6,3]){
      await j.keys([jump],38,12);
      await feet(j,gauge,f);
    }
  };
  const initial=await j.raw();
  expect(initial.flags[west]).toBe(0);
  await assertNeutralJournal(page,j,region,raw);
  await j.snapshot(info,'journal-gauge-before-real-rope');
  await assertRequestedRegion(page,j,region,raw);
  expect(await j.raw()).toEqual(initial);
  await roof();
  await j.keys([jump],38,12);
  expect(await j.read()).toMatchObject({room:gauge,lifted:false});
  expect(await j.preview()).not.toBe(rock);
  for(const f of [6,9,12,15]){
    await j.keys([down,jump],2,30);await feet(j,gauge,f);
  }
  await j.walk(50.5,.27);
  await j.keys([up],1,12);
  const earned=await j.raw();
  expect(earned.flags[west]).toBe(1);
  expect(earned).toMatchObject(originals);
  await assertNeutralJournal(page,j,region,raw);
  await j.snapshot(info,'journal-gauge-after-real-rope');
  await assertRequestedRegion(page,j,region,raw);
  expect(await j.raw()).toEqual(earned);
  await roof();
  await j.keys([jump],24,45);
  expect(await j.read()).toMatchObject({room:rock,air:600,hp:5,wet:false,deaths:0});
  await j.snapshot(info,'journal-gauge-native-stone-entry');
  await j.walk(14.5,.43);
  for(let i=0;i<4&&(await j.read()).room===rock;i++)await j.keys([down,jump],2,38);
  expect(await j.read()).toMatchObject({room:gauge,air:600,hp:5,wet:false,deaths:0});
  await j.snapshot(info,'journal-stone-native-dry-gauge-return');
  expect(await j.raw()).toEqual(earned);
});

test('Рёбра и Навес: естественный путь из Мельницы, ленты, самовар и сухой возврат',async({page},info)=>{
  const roof='v_roof',ribs='v_ribs',shelter='p_shelter';
  const j=await boot(page,roof,1,1,1,{visited:['v_wall']});
  const original=await j.raw();
  const slow=async(to:number,tol=.4)=>{
    for(let i=0;i<50;i++){
      const s=await j.read(),dx=to-s.x;
      if(Math.abs(dx)<=tol)return;
      await j.keys([dx>0?right:left],Math.max(dx<0?6:1,Math.min(78,Math.floor((Math.abs(dx)-.22)*6))),8);
    }
    throw Error('walk '+to+': '+JSON.stringify(await j.read()));
  };
  const holdJump=async(first:number,second:number,dir:string)=>{
    await page.keyboard.down(jump);
    try{await j.tick(first);await j.keys([dir],second);}finally{await page.keyboard.up(jump);}
    await j.tick(30);
  };
  const lip=async(dir:string)=>{
    await j.keys([dir,jump],14);await j.keys([dir],1);await j.keys([dir,'KeyC'],12);
    await j.keys([dir],12);await j.keys([dir,jump],16,30);
  };
  await slow(60.3);await feet(j,roof,11);
  await j.keys([right,jump],14);await j.keys([right],1);await j.keys([right,'KeyC'],10);await j.keys([right],11);
  await j.keys([right,jump],21,35);await feet(j,roof,8);
  await slow(76.8);await j.keys([right,jump],31,35);await feet(j,roof,10);
  await slow(146.5);expect(await j.preview()).toBe(ribs);
  await until(j,right,s=>s.room===ribs);await j.tick(12);await feet(j,ribs,28);
  expect(await j.preview()).toBe(roof);

  for(const [x,from,to] of [[26.5,28,27],[41.5,27,25],[55.5,25,23],[68.5,23,21],[73.6,21,19],[79.5,19,18]] as const){
    await slow(x);await feet(j,ribs,from);await j.keys([right,jump],28,30);await feet(j,ribs,to);
  }
  await slow(86.8);await feet(j,ribs,18);await holdJump(6,30,right);await feet(j,ribs,15);
  await slow(92.2);await holdJump(16,12,right);await feet(j,ribs,13);
  await j.keys([right,jump],24,30);await feet(j,ribs,11);
  await slow(98.8);
  await j.snapshot(info,'057-before-the-cloth');
  await lip(right);await feet(j,ribs,11);expect((await j.read()).x).toBeGreaterThan(108);

  await slow(146.5);expect(await j.preview()).toBe(shelter);
  await until(j,right,s=>s.room===shelter);await j.tick(12);await feet(j,shelter,28);
  expect(await j.preview()).toBe(ribs);
  // Ordinary entry from Ribs; descend the existing staircase, inspect the
  // quiet new nook without Up, then climb the same old steps back.
  const nookBefore=await j.raw();
  const nookLive=await j.read();
  for(const [x,f] of [[20.9,31],[25.2,34],[28.5,37],[33,40]] as const){
    await j.walk(x,.45);await j.tick(14);await feet(j,shelter,f);
  }
  await j.walk(22.5,.2);await j.tick(30);await feet(j,shelter,40);
  const nook=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const note=p.ents.find(e=>e.x===22*16+1&&e.y===39*16&&'show'in e) as unknown as {show:number,text:string,lines:string[]};
    return {show:note?.show,text:note?.text,lines:note?.lines,art:p.ents.some(e=>e.x===20*16&&e.y===37*16&&e.w===160&&e.h===48)};
  });
  expect(nook.show).toBeGreaterThan(.95);
  expect(nook.text).toBe('Красная зарубка — ночь, когда снег запер нас здесь. Выход чистили по очереди. Рукавицы оставили следующей смене.');
  expect(nook.lines).toHaveLength(4);expect(nook.art).toBe(true);
  await j.snapshot(info,'058-repair-night-and-mittens');
  await j.walk(20.5,.2);await feet(j,shelter,40);
  await j.walk(33,.25);await feet(j,shelter,40);
  expect(await j.read()).toMatchObject({coins:nookLive.coins,collected:nookLive.collected,flags:nookLive.flags});
  expect(await j.raw()).toEqual(nookBefore);
  for(const [x,f] of [[30.85,37],[27.75,34],[24.75,31],[20.75,28]] as const){
    await j.walk(x,.45);await j.keys([jump],6);await j.keys([left,jump],16,33);await feet(j,shelter,f);
  }
  await j.snapshot(info,'058-repair-nook-safe-return');
  expect(await j.raw()).toEqual(nookBefore);
  await slow(18);
  const before=await j.raw();
  await j.keys([up],1,12);
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.some(e=>'unfolded' in e && e.unfolded);
  })).toBe(true);
  expect(await j.raw()).toEqual(before);
  await j.snapshot(info,'058-native-shelter-ribbons');
  await slow(12.5);
  await j.keys([up],1,12);expect(await j.raw()).toMatchObject({...originals,flags:original.flags,room:shelter,saveId:shelter});
  await page.waitForFunction(()=>Boolean(((window as unknown as W).__game.scene as Play).modal));
  await j.tick(12); // The samovar menu ignores input during its opening animation.
  await j.keys(['Escape'],1,12);
  await slow(2.5);
  await until(j,left,s=>s.room===ribs);await j.tick(14);await feet(j,ribs,11);
  await slow(108.6);
  await lip(left);await feet(j,ribs,11);expect((await j.read()).x).toBeLessThan(100);
  await slow(80.5);await feet(j,ribs,18);
  await slow(2.5);await feet(j,ribs,28);
  await until(j,left,s=>s.room===roof);await j.tick(12);await feet(j,roof,11);
  await j.snapshot(info,'058-return-to-mill-roof');
  expect(await j.raw()).toMatchObject({...originals,flags:original.flags,room:shelter,saveId:shelter});
  await page.reload();await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  await j.tick(15);await j.keys(['Enter'],3,2);
  if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page)==='news')await j.keys(['Escape'],2,2);
  await j.keys(['Enter'],2,70);await feet(j,shelter,28);
});

test('Рёбра и Навес: старый адрес без дара и отдельные условия обоих швов',async({page})=>{
  const roof='v_roof',ribs='v_ribs',shelter='p_shelter';
  const abilities=originals.abilities.filter(a=>a!=='wall');
  const j=await boot(page,shelter,1,1,1,{abilities,visited:['v_wall']});
  expect(await j.read()).toMatchObject({room:'v_wall',abilities,coins:originals.coins,collected:originals.collected});
  await j.fixture(roof,145,11);await j.keys([right],60,18);await feet(j,roof,11);
  expect(await j.preview()).toBeUndefined();
  await j.fixture(ribs,3,28);await j.keys([left],60,18);await feet(j,ribs,28);
  expect(await j.preview()).toBeUndefined();
  await j.fixture(ribs,145,11);await until(j,right,s=>s.room===shelter);await j.tick(12);await feet(j,shelter,28);
  await j.fixture(shelter,3,28);await until(j,left,s=>s.room===ribs);await j.tick(12);await feet(j,ribs,11);
  // Even an imported late self-address cannot admit missing Swim through a gate.
  await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    p.save.abilities=p.save.abilities.filter(a=>a!=='swim'&&a!=='double');
  });
  await j.fixture(ribs,145,11);await j.keys([right],60,18);await feet(j,ribs,11);
  expect(await j.preview()).toBeUndefined();
  await j.fixture(shelter,3,28);await j.keys([left],60,18);await feet(j,shelter,28);
  expect(await j.preview()).toBeUndefined();
  await j.fixture(shelter,53,45);await j.keys([right],64,18);await feet(j,shelter,45);
  expect(await j.preview()).toBeUndefined();
});

test('Парус из кошмы: от старого самовара через кошму и весь сухой излом, затем обратно',async({page},info)=>{
  test.setTimeout(100_000);
  const shelter='p_shelter',sail='p_sail';
  const j=await boot(page,shelter,1,1,1,{visited:['v_ribs']});
  const before=await j.raw();
  expect(before.bosses).toContain('dark');
  expect(before.flags['boss:dark']).toBeUndefined();
  await feet(j,shelter,28);
  for(const [x,f] of [[20.9,31],[25.2,34],[28.5,37],[33,40],[41.5,43],[49,45]] as const){
    await j.walk(x,.45);await j.tick(14);await feet(j,shelter,f);
  }
  await j.walk(56.5,.38);expect(await j.preview()).toBe(sail);
  await until(j,right,s=>s.room===sail);await j.tick(13);await feet(j,sail,11);
  await j.snapshot(info,'059-real-west-open');
  const hop=async(dir:string,n=25)=>j.keys([dir,jump],n,35);
  const phase=()=>page.evaluate(()=>((window as unknown as W).__game.scene as Play).time%280);
  const waitPhase=async(t:number)=>j.tick((t-await phase()+280)%280);
  await j.walk(41.8,.27);await feet(j,sail,12);await hop(right);await feet(j,sail,10);
  await j.walk(60.5,.12);await waitPhase(207);
  await j.keys([right,jump],5);await j.keys([right,'KeyC'],1);
  await j.keys([right],34,25);
  await feet(j,sail,16);
  await j.snapshot(info,'059-dry-fold');
  await j.walk(63.7,.15);await hop(left,13);await feet(j,sail,13);
  await j.walk(61.8,.18);await j.keys([jump],14,1);await j.keys([left,jump],20,35);await feet(j,sail,10);
  await j.walk(59.5,.12);await waitPhase(25);
  await j.snapshot(info,'059-felt-weather');
  await j.keys([right,jump],22);await j.keys([right],1);await j.keys([right,jump],18);
  await j.keys([right,'KeyC'],1);await j.keys([right],37,20);
  await feet(j,sail,9);expect((await j.read()).x).toBeGreaterThan(71);
  await j.walk(103.5,.24);await j.tick(210);await feet(j,sail,63);
  await j.snapshot(info,'059-dry-shaft-base');
  await j.walk(148.8,.27);await hop(right,20);
  await j.walk(174.3,.27);await hop(right,20);
  await j.walk(188,.27);await feet(j,sail,64);
  await j.walk(191.8,.27);await feet(j,sail,64);
  const floor=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [193,194,195,196].map(x=>p.map.get(x,67));
  });
  expect(floor).toEqual([0,0,0,0]); // 060 now pairs the historical hatch
  await j.snapshot(info,'059-readable-lip-before-whistle');
  await j.walk(188,.27);await feet(j,sail,64);
  await j.walk(146,.27);await j.walk(121.5,.27);await hop(left,22);await feet(j,sail,63);
  await j.walk(108.4,.24);await j.tick(20);
  for(let i=0;i<14&&(await j.read()).f>17;i++){
    const prev=(await j.read()).f;
    await j.keys([jump],17,1);await j.keys([jump],17,40);
    expect((await j.read()).f).toBeLessThan(prev);
  }
  await feet(j,sail,17);
  const doubleLeft=async(n:number)=>{
    await j.keys([jump,left],15,1);await j.keys([jump,left],n,35);
  };
  await j.walk(105.65,.23);await doubleLeft(30);await feet(j,sail,14);
  await j.walk(97.5,.23);await j.keys([jump],17,1);await j.keys([left,jump],26,35);await feet(j,sail,9);
  await j.walk(71.4,.22);
  await j.walk(65,.2);await j.tick(12);await feet(j,sail,16);
  await j.walk(63.7,.15);await hop(left,13);await feet(j,sail,13);
  await j.walk(61.8,.18);await j.keys([jump],14,1);await j.keys([left,jump],20,35);await feet(j,sail,10);
  await j.walk(42,.25);await j.walk(19.4,.22);
  await hop(left,14);await feet(j,sail,11);
  await j.walk(2.5,.25);expect(await j.preview()).toBe(shelter);
  await until(j,left,s=>s.room===shelter);await j.tick(13);await feet(j,shelter,45);
  for(const [x,f] of [[46.8,43],[38.7,40],[30.85,37],[27.75,34],[24.75,31],[20.75,28]] as const){
    await j.walk(x,.45);await j.keys([jump],6);await j.keys([left,jump],16,33);await feet(j,shelter,f);
  }
  await j.walk(12.5);await j.keys([up],1,12);
  expect(await j.raw()).toMatchObject({...originals,flags:before.flags,room:shelter,saveId:shelter});
  await page.reload();await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  await j.tick(15);await j.keys(['Enter'],3,2);
  if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page)==='news')await j.keys(['Escape'],2,2);
  await j.keys(['Enter'],2,70);await feet(j,shelter,28);
  expect(await j.raw()).toMatchObject({...originals,flags:before.flags,room:shelter,saveId:shelter});
});

for(const missing of ['dark','double'] as const)test(`Парус из кошмы: обе створки остаются закрыты без ${missing}`,async({page})=>{
  const j=await boot(page,'p_sail',1,1,1,{
    bosses:originals.bosses.filter(a=>a!==missing),abilities:originals.abilities.filter(a=>a!==missing),
  });
  const before=await j.raw();
  expect(await j.read()).toMatchObject({room:'k_fann_drain',coins:73});
  expect(before).toMatchObject({room:'k_fann_drain',saveId:'k_fann_drain',coins:73,collected:originals.collected});
  await j.fixture('p_shelter',56.9,45);await j.keys([right],60,18);
  await feet(j,'p_shelter',45);expect(await j.preview()).toBeUndefined();
  await j.fixture('p_sail',3.3,11);await j.keys([left],60,18);
  await feet(j,'p_sail',11);expect(await j.preview()).toBeUndefined();
  expect(await j.raw()).toMatchObject({coins:before.coins,abilities:before.abilities,flags:before.flags,bosses:before.bosses});
});

test('Свисток смены: настоящий люк в обе стороны, два потока и три местных ответа',async({page},info)=>{
  test.setTimeout(120000);
  const sail='p_sail',whistle='p_whistle',sample=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return {t:p.time,wind:p.wind(),toast:p.toast?.text};
  });
  type Tape={active:boolean;events:{duration:number;rate:number}[]};
  await page.addInitScript(()=>{
    const tape:Tape={active:false,events:[]};
    Object.assign(window,{__whistleTape:tape});
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args:Parameters<typeof start>){
      if(tape.active&&this.buffer)tape.events.push({duration:this.buffer.duration,rate:this.playbackRate.value});
      return start.apply(this,args);
    };
  });
  const j=await boot(page,sail,1,1,1,{visited:['p_shelter'],sfx:.52});
  const waitPhase=async(target:number)=>j.tick((target-(await sample()).t%240+240)%240);
  const original=await j.raw();
  // Previous card verifies the full Sail from its ordinary checkpoint. This
  // case starts before its new hatch and crosses both thresholds with input.
  await j.fixture(sail,189.8,64);await j.tick(8);await feet(j,sail,64);
  await j.snapshot(info,'060-sail-before-native-drop');
  await until(j,right,s=>s.room===whistle);await j.tick(35);
  expect((await j.read()).f).toBe(3);
  await j.walk(20.5);await j.tick(12);await feet(j,whistle,10);
  await j.walk(38.2);await feet(j,whistle,10);
  // Take the marked shortfall deliberately, then the supported springboard.
  await waitPhase(60);
  await until(j,right,s=>s.x>=40.5);
  expect((await sample()).wind).toBeLessThan(0);
  await j.keys([right],38,35);
  const caught=await j.read();
  expect([13,16]).toContain(caught.f);
  expect(caught.x).toBeLessThan(46);
  if(caught.f===16){
    await j.walk(41);await j.keys([jump],38,12);await feet(j,whistle,13);
  }
  await page.keyboard.down(jump);
  try{await j.tick(8);await j.keys([left],18);}finally{await page.keyboard.up(jump);}
  await j.tick(35);await feet(j,whistle,10);
  await j.snapshot(info,'060-native-safety-retry');
  await j.walk(38.2);await waitPhase(180);
  await j.keys([right,jump],12);await j.keys([right],1);await j.keys([right,'KeyC'],10);await j.keys([right],11);
  await j.keys([right,jump],18,32);await feet(j,whistle,8);
  await j.walk(61.5);await feet(j,whistle,10);
  expect((await sample()).wind).toBe(0);
  await page.evaluate(()=>{(window as unknown as {__whistleTape:Tape}).__whistleTape.active=true;});
  await j.keys([up],1);
  expect((await sample()).toast).toContain('Первый свисток');
  await page.waitForTimeout(55);await j.tick(38);
  expect((await sample()).toast).toContain('Второй свисток');
  await page.waitForTimeout(55);await j.tick(44);
  expect((await sample()).toast).toContain('Третий свисток');
  const voices=await page.evaluate(()=>((window as unknown as {__whistleTape:Tape}).__whistleTape.events)
    .filter(e=>e.duration>.47&&e.duration<.61));
  expect(voices).toEqual([
    {duration:expect.closeTo(.5,1),rate:expect.closeTo(.81,1)},
    {duration:expect.closeTo(.5,1),rate:expect.closeTo(1.04,1)},
    {duration:expect.closeTo(.5,1),rate:expect.closeTo(.9,1)},
  ]);
  expect(await j.raw()).toEqual(original);
  await j.snapshot(info,'060-quiet-whistle-pocket');
  await j.walk(71.65);await waitPhase(180);
  await j.keys([right,jump],14);expect((await sample()).wind).toBeGreaterThan(0);await j.keys([right],1);await j.keys([right,'KeyC'],10);await j.keys([right],18,31);
  await feet(j,whistle,10);expect((await j.read()).x).toBeGreaterThan(78);
  await j.walk(129.5);await feet(j,whistle,14);
  for(const [x,f] of [[139,19],[128.5,24],[139,29],[128.5,34],[139,39],[129,45]] as const){
    await j.walk(x);await j.tick(13);await feet(j,whistle,f);
  }
  await j.walk(140.5);await feet(j,whistle,45);
  const stillLocked=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [23,24,25,26,27].every(y=>p.map.get(0,y)===0)&&
      p.map.solids.some(s=>s.active&&!s.oneWay&&s.x===0&&s.y===23*16&&s.w===16&&s.h===5*16);
  });
  expect(stillLocked).toBe(true);
  await j.snapshot(info,'060-windward-view');
  async function doubleHop(){
    await j.keys([jump],19,1);await j.keys([jump],38,12);
  }
  await j.walk(136.5);await doubleHop();await feet(j,whistle,39);
  await j.walk(133.5);
  for(const f of [34,29,24,19,14]){await doubleHop();await feet(j,whistle,f);}
  await j.walk(124.5);await j.keys([jump],19,1);await j.keys([left,jump],26,35);await feet(j,whistle,10);
  await j.walk(78.65,.35);await waitPhase(60);
  await j.keys([left,jump],14);await j.keys([left],1);await j.keys([left,'KeyC'],10);await j.keys([left],19,32);
  await feet(j,whistle,10);expect((await j.read()).x).toBeLessThan(72);
  await j.walk(55.5);await j.keys([left,jump],18,35);await feet(j,whistle,8);
  await j.walk(46.6,.38);
  await j.keys([left,jump],12);await j.keys([left],1);await j.keys([left,'KeyC'],10);await j.keys([left],19,36);
  await feet(j,whistle,10);
  await j.walk(20.5);await j.keys([left,jump],19);await j.keys([left],1);await j.keys([left,jump],13,43);
  await feet(j,whistle,6);
  await j.walk(15.4);await j.keys([jump],38,12);await feet(j,whistle,3);
  expect(await j.preview()).toBe(sail);
  await j.keys([jump],26,45);
  expect(await j.read()).toMatchObject({room:sail,air:600,hp:5,deaths:0,wet:false});
  await j.snapshot(info,'060-native-whistle-to-sail');
  expect(await j.raw()).toEqual(original);
});

for(const missing of ['dark','double'] as const){
  test('Свисток смены: старый адрес и обе запертые створки без '+missing,async({page})=>{
    const sail='p_sail',whistle='p_whistle';
    const abilities=originals.abilities.filter(a=>a!==missing);
    const bosses=originals.bosses.filter(a=>a!==missing);
    const j=await boot(page,whistle,1,1,1,{abilities,bosses,visited:['p_shelter']});
    expect((await j.read()).room).not.toBe(whistle);
    expect(await j.read()).toMatchObject({...originals,abilities,bosses});
    // Fixture only to exercise impossible/missing-condition positions.
    await j.fixture(sail,194.5,67);await j.keys([down,jump],4,45);await feet(j,sail,67);
    expect(await j.preview()).toBeUndefined();
    await j.fixture(whistle,15.5,3);await j.keys([jump],45,40);await feet(j,whistle,3);
    expect(await j.preview()).toBeUndefined();
    expect((await j.raw()).abilities).toEqual(abilities);
    expect((await j.raw()).bosses).toEqual(bosses);
  });
}

test('Свисток смены: полноценная старая победа остаётся действительной без нового флага',async({page})=>{
  const j=await boot(page,'p_whistle',1,1,1);
  await feet(j,'p_whistle',6);
  expect(await j.read()).toMatchObject(originals);
  const old=await j.raw();
  expect(old.flags['boss:dark']).toBeUndefined();
  expect(old.bosses).toContain('dark');
  expect(old.room).toBe('p_whistle');
});

test('Чаша и Тыл: оба настоящих шва, страховка и обратный подъём',async({page},info)=>{
  const whistle='p_whistle',bowl='p_bowl',rear='p_back';
  const j=await boot(page,whistle,1,1,1,{visited:['p_shelter']});
  const before=await j.raw();
  expect(before.flags['boss:dark']).toBeUndefined();
  expect(before.bosses).toContain('dark');
  await j.fixture(whistle,140.5,45);await j.tick(12);await feet(j,whistle,45);
  await j.walk(147);
  expect(await j.preview()).toBe(bowl);
  await until(j,right,s=>s.room===bowl);await j.tick(15);
  await feet(j,bowl,113);expect((await j.read()).x).toBeGreaterThan(120);
  expect(await j.preview()).toBe(whistle); // Reverse mouth is on an inside cutout, not x=0.
  const slow=async(to:number,tol=.4)=>{
    for(let i=0;i<50;i++){
      const s=await j.read(),d=to-s.x;
      if(Math.abs(d)<=tol)return;
      await j.keys([d>0?right:left],Math.max(d<0?6:1,Math.min(80,Math.floor((Math.abs(d)-.22)*6))),8);
    }
    throw Error('walk '+to+': '+JSON.stringify(await j.read()));
  };
  const hop=async(dir:string,first:number,following:number)=>{
    await page.keyboard.down(jump);
    try{await j.tick(first);await j.keys([dir],following);}finally{await page.keyboard.up(jump);}
    await j.tick(30);
  };
  const lip=async(dir:string,n:number)=>{
    await j.keys([dir,jump],n);await j.keys([dir],1);await j.keys([dir,'KeyC'],9);await j.keys([dir],26,30);
  };
  await slow(142.5);
  await j.keys([right],39,30);
  expect((await j.read()).f).toBeGreaterThan(113);
  await slow(147);await feet(j,bowl,118);
  await j.snapshot(info,'061-dry-catching-snow');
  await slow(145.6);await hop(left,12,14);await feet(j,bowl,116);
  await slow(144.2);await hop(left,8,20);await feet(j,bowl,113);
  await slow(142.5,.25);await lip(right,23);await feet(j,bowl,113);
  expect((await j.read()).x).toBeGreaterThan(152);
  await slow(176.5);
  expect(await j.preview()).toBe(rear);
  await until(j,right,s=>s.room===rear);await j.tick(12);await feet(j,rear,11);
  expect(await j.preview()).toBe(bowl);
  await j.walk(20.9);await j.tick(14);await feet(j,rear,16);
  for(const f of [22,28,34,40,46,52,58]){
    await j.keys([down,jump],2,40);await feet(j,rear,f);
  }
  await j.snapshot(info,'062-north-braces');
  for(const f of [52,46,40,34,28,22,16]){
    await j.keys([jump],19,1);await j.keys([jump],38,12);await feet(j,rear,f);
  }
  await j.walk(18.8);
  await j.keys([jump],19,1);await j.keys([left,jump],19,40);await feet(j,rear,11);
  await j.walk(2.5);
  await until(j,left,s=>s.room===bowl);await j.tick(15);await feet(j,bowl,113);
  await slow(152.2,.22);await lip(left,26);await feet(j,bowl,113);
  expect((await j.read()).x).toBeLessThan(143);
  await slow(122.5);
  await until(j,left,s=>s.room===whistle);await j.tick(14);await feet(j,whistle,45);
  await j.snapshot(info,'062-back-at-whistle');
  // Same-zone visits update the runtime map; without a new checkpoint the
  // original slot remains byte-equivalent, including its persisted visit list.
  expect((await j.read()).visited).toEqual(expect.arrayContaining([bowl,rear]));
  expect(await j.raw()).toEqual(before);
});

for(const missing of ['dark','double'] as const){
  test('Чаша и Тыл: оба шва закрыты без '+missing,async({page})=>{
    const whistle='p_whistle',bowl='p_bowl',rear='p_back';
    const abilities=originals.abilities.filter(a=>a!==missing);
    const bosses=originals.bosses.filter(a=>a!==missing);
    const j=await boot(page,rear,1,1,1,{abilities,bosses});
    expect(await j.read()).not.toMatchObject({room:rear});
    expect(await j.read()).toMatchObject({...originals,abilities,bosses});
    for(const [room,x,f,key] of [[whistle,146,45,right],[bowl,123,113,left],[bowl,176,113,right],[rear,3,11,left]] as const){
      await j.fixture(room,x,f);await j.keys([key],58,14);await feet(j,room,f);
      expect(await j.preview()).toBeUndefined();
    }
    expect((await j.raw()).abilities).toEqual(abilities);
    expect((await j.raw()).bosses).toEqual(bosses);
  });
}

test('Оборотная площадка: настоящий нижний люк и полный сухой возврат без педали',async({page},info)=>{
  const rear='p_back',turn='p_turn';
  const j=await boot(page,rear,1,1,1);
  const before=await j.raw();
  expect(before.flags['boss:dark']).toBeUndefined();
  expect(before.bosses).toContain('dark');
  await feet(j,rear,11);
  const drop=()=>j.keys([down,jump],2,40);
  await j.walk(20.9);await j.tick(14);await feet(j,rear,16);
  for(const f of [22,28,34,40,46,52,58]){await drop();await feet(j,rear,f);}
  await j.walk(32.5);await j.tick(20);await feet(j,rear,65);
  await j.walk(46.6);await j.tick(18);await feet(j,rear,70);
  for(const f of [76,82,88,94,100,106,112,118,124]){await drop();await feet(j,rear,f);}
  await j.walk(65.7);await j.tick(14);await feet(j,rear,130);
  await j.walk(76.2);await j.tick(15);await feet(j,rear,132);
  for(const f of [138,144,150,156,161]){await drop();await feet(j,rear,f);}
  await j.walk(79);await drop();await feet(j,rear,165);
  await enterTurn(j);
  await j.snapshot(info,'063-lower-hatch-native');
  await descendTurn(j);
  await j.walk(22,.24);await j.tick(20);await feet(j,turn,66);
  await j.snapshot(info,'063-catch-before-pedal');
  await j.keys([jump],17,1);await j.keys([right,jump],34,35);await feet(j,turn,62);
  await j.walk(36.5);
  expect((await j.read()).flags['design:rear']).toBeUndefined();
  await returnTurn(j);
  await j.snapshot(info,'063-native-return-before-pedal');
  expect(await j.raw()).toEqual(before);
});

async function enterTurn(j:J) {
  await j.walk(74.9,.22);await j.tick(14);await feet(j,'p_back',167);
  expect(await j.preview()).toBe('p_turn');
  await j.keys([down,jump],2,40);await feet(j,'p_turn',5);
}

async function descendTurn(j:J) {
  await j.walk(155.2,.15);await j.tick(20);await feet(j,'p_turn',8);
  await j.walk(144.5);await j.tick(15);await feet(j,'p_turn',11);
  await j.walk(104.5);await j.tick(15);await feet(j,'p_turn',13);
  await j.walk(72.5);await j.tick(165);await feet(j,'p_turn',62);
  await j.walk(36.5,.22);await feet(j,'p_turn',62);
}

async function returnTurn(j:J) {
  const turn='p_turn';
  await j.walk(80.4,.2);await j.tick(12);
  for(let i=0;i<14&&(await j.read()).f>17;i++){
    const before=(await j.read()).f;
    await j.keys([jump],17,1);await j.keys([jump],17,38);
    expect((await j.read()).f).toBeLessThan(before);
  }
  await feet(j,turn,17);
  await j.walk(80.2,.22);
  await j.keys([jump],17,1);await j.keys([right,jump],25,35);await feet(j,turn,13);
  await j.walk(112.9,.2);await j.keys([right,jump],18,35);await feet(j,turn,11);
  await j.walk(146.35,.2);await j.keys([right,jump],18,35);await feet(j,turn,8);
  await j.walk(155.2,.15);await j.keys([right,jump],18,35);await feet(j,turn,5);
  await j.walk(165,.2);await feet(j,turn,5);expect(await j.preview()).toBe('p_back');
  await j.keys([jump],17,1);await j.keys([jump],23,23);
  expect(await j.read()).toMatchObject({room:'p_back',wet:false,air:600,hp:5,deaths:0});
  if((await j.read()).f===167){await j.keys([jump],8);await j.keys([right,jump],22,38);}
  await j.walk(79.5);await feet(j,'p_back',165);
}

test('Оборотная площадка: педаль один раз опускает настоящий настил и переживает Continue',async({page},info)=>{
  const rear='p_back',turn='p_turn';
  const j=await boot(page,rear,1,1,1);
  const before=await j.raw();
  const platform=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.map.solids.find(s=>s.oneWay&&s.x===18*16&&s.w===8*16)?.y;
  });
  await j.fixture(rear,79.5,165);await j.tick(10);
  await enterTurn(j);await descendTurn(j);
  expect(await platform()).toBe(54*16);
  await j.keys([jump],7);await j.keys([up],1,42);
  expect((await j.raw()).flags['design:rear']).toBeUndefined();
  await j.keys([up],1,50);
  const saved=await j.raw();
  // SaveCodec canonicalizes flags already proved by the old boss list.
  // The pedal itself adds only the new rear-deck proof.
  const legacyFlags=Object.fromEntries(before.bosses.map((boss:string)=>['boss:'+boss,1]));
  expect(saved.flags).toEqual({...before.flags,...legacyFlags,'design:rear':1});
  expect(saved).toMatchObject({...originals,room:rear,saveId:rear});
  expect(await platform()).toBe(62*16);
  await j.keys([up],1,22);expect(await j.raw()).toEqual(saved);
  await j.walk(22,.24);await feet(j,turn,62);
  await j.walk(11,.25);await feet(j,turn,62);
  await j.walk(4.6);
  expect(await j.preview()).toBe('p_watch_board'); // Same saved deck, now paired with the installed Board.
  await j.snapshot(info,'063-lowered-native-deck');
  await returnTurn(j);
  await page.reload();await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  await j.tick(15);await j.keys(['Enter'],3,2);
  if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page)==='news')await j.keys(['Escape'],2,2);
  await j.keys(['Enter'],2,70);await feet(j,rear,11);
  expect(await j.raw()).toEqual(saved);
  await j.fixture(rear,79.5,165);await j.tick(10);await enterTurn(j);await descendTurn(j);
  expect(await platform()).toBe(62*16);
  await j.walk(22,.24);await feet(j,turn,62);
  await returnTurn(j);
  expect(await j.raw()).toEqual(saved);
});

for(const missing of ['dark','double'] as const)test('Оборотная площадка: оба направления сухого люка требуют '+missing,async({page})=>{
  const j=await boot(page,'p_turn',1,1,1,{
    abilities:originals.abilities.filter(x=>x!==missing),bosses:originals.bosses.filter(x=>x!==missing),
  });
  expect(await j.read()).toMatchObject({room:'k_fann_drain',coins:73,collected:originals.collected});
  const old=await j.raw();
  await j.fixture('p_back',74.9,167);await j.tick(12);await j.keys([down,jump],2,40);
  await feet(j,'p_back',169);expect(await j.preview()).toBeUndefined();
  await j.fixture('p_turn',165,5);await j.tick(12);
  const active=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.map.solids.some(s=>s.active&&!s.oneWay&&s.y===0&&s.x===163*16&&s.w===4*16);
  });
  expect(await active()).toBe(true);
  await j.keys([jump],17,1);await j.keys([jump],23,23);
  await feet(j,'p_turn',5);expect(await j.preview()).toBeUndefined();
  // Cross-zone placement can record an ordinary visit/split, but cannot
  // mutate progress or relocate the recovered checkpoint.
  expect(await j.raw()).toMatchObject({room:old.room,saveId:old.saveId,
    flags:old.flags,bosses:old.bosses,abilities:old.abilities,coins:old.coins,collected:old.collected});
  expect((await j.raw()).flags['design:rear']).toBeUndefined();
});


test('Пост дежурных: настоящая педаль и оба порога, без стопора труба молчит',async({page},info)=>{
  const turn='p_turn', board='p_watch_board';
  const j=await boot(page,turn,1,1,1);
  await feet(j,turn,5);
  await descendTurn(j);
  expect((await j.raw()).flags['design:rear']).toBeUndefined();
  await j.keys([up],1,48);
  const earned=await j.raw();
  expect(earned.flags['design:rear']).toBe(1);
  await j.walk(4.6);
  expect(await j.preview()).toBe(board);
  await until(j,left,s=>s.room===board); await j.tick(14); await feet(j,board,28);
  await j.snapshot(info,'064-turn-seam-from-the-board');
  await j.walk(16.5);
  await j.keys([up],1,22);
  expect(await page.evaluate(()=>Boolean(((window as unknown as W).__game.scene as Play).modal))).toBe(false);
  expect((await j.raw()).flags.p_watch_route_clear).toBeUndefined();
  expect((await j.raw()).flags.p_watch_route_call).toBeUndefined();
  expect((await j.raw()).flags.p_watch_route_ready).toBeUndefined();
  await j.snapshot(info,'064-unanswered-tube-at-the-ledger');
  await j.walk(2.5);
  await feet(j,board,28);
  expect(await j.preview()).toBe('p_watch_gully');
  await j.walk(56);
  expect(await j.preview()).toBe(turn);
  await until(j,right,s=>s.room===turn); await j.tick(15); await feet(j,turn,62);
  expect(await j.raw()).toEqual(earned);
});

test('Пост дежурных: прежний стопор, четыре реплики, рукоять и Continue',async({page},info)=>{
  const board='p_watch_board', turn='p_turn';
  const j=await boot(page,board,1,1,1,{flags:{'design:rear':1,p_watch_route_clear:1}});
  await feet(j,board,28);
  const first=await j.raw();
  const handle=async()=>{
    await j.walk(31.4); await j.keys([jump],34,10); await feet(j,board,25);
    await j.keys([jump],10); await j.keys([right,jump],30,40); await feet(j,board,22);
    await j.walk(38.5);
  };
  await handle();
  await j.keys([up],1,12);
  expect((await j.raw()).flags.p_watch_route_ready).toBeUndefined();
  await j.keys([down,jump],2,33); await feet(j,board,28);
  await j.walk(16.5);
  await j.keys([up],1,12);
  await j.snapshot(info,'064-madina-on-the-speaking-tube');
  const line=()=>page.evaluate(()=>(((window as unknown as W).__game.scene as Play).modal as {i?:number}|null)?.i);
  for(let i=0;i<4;i++){
    expect(await line()).toBe(i);
    expect((await j.raw()).flags.p_watch_route_call).toBeUndefined();
    await j.keys([jump],1,8); // reveal this line
    await j.keys([jump],1,12); // advance, last line commits
  }
  expect(await line()).toBeUndefined();
  const talked=await j.raw();
  expect(talked.flags.p_watch_route_call).toBe(1);
  expect(talked.flags.p_watch_route_ready).toBeUndefined();
  await handle();
  await j.keys([up],1,24);
  const ready=await j.raw();
  expect(ready).toMatchObject({...originals,room:board,saveId:board});
  const previouslyProven=Object.fromEntries(first.bosses.map((boss:string)=>['boss:'+boss,1]));
  expect(ready.flags).toEqual({...first.flags,...previouslyProven,p_watch_route_call:1,p_watch_route_ready:1});
  await j.snapshot(info,'064-supported-shutter-handle');
  await j.keys([up],1,14); expect(await j.raw()).toEqual(ready);
  await page.reload(); await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  await j.tick(15); await j.keys(['Enter'],3,2);
  if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page)==='news')await j.keys(['Escape'],2,2);
  await j.keys(['Enter'],2,70); await feet(j,board,28);
  expect(await j.raw()).toEqual(ready);
  await j.walk(56); await until(j,right,s=>s.room===turn);
  await j.tick(14); await feet(j,turn,62);
});

test('Пост дежурных: старый неподтверждённый адрес возвращает к площадке, встречная решётка закрыта',async({page})=>{
  const turn='p_turn', board='p_watch_board';
  const j=await boot(page,board,1,1,1,{flags:{'design:rear':0,p_watch_route_clear:1}});
  await feet(j,turn,5);
  const old=await j.raw();
  await j.fixture(turn,5,62);
  await j.keys([left],62,15); await feet(j,turn,62); expect(await j.preview()).toBeUndefined();
  await j.fixture(board,56,28);
  await j.keys([right],62,15); await feet(j,board,28); expect(await j.preview()).toBeUndefined();
  expect((await j.raw()).flags).toEqual(old.flags);
  expect((await j.raw()).abilities).toEqual(old.abilities);
});

test('Ледяной желоб: с тыла, настоящий удар по чеке, обратный порог, журнал и рукоять',async({page},info)=>{
  const board='p_watch_board',gully='p_watch_gully',clear='p_watch_route_clear',call='p_watch_route_call',ready='p_watch_route_ready';
  const j=await boot(page,board,1,1,1,{flags:{'design:rear':1}});
  const old=await j.raw();
  expect(old.abilities).toContain('pogo');expect(old.abilities).not.toContain('hook');
  await feet(j,board,28);
  await j.walk(16.5);await j.keys([up],1,16);
  expect(await page.evaluate(()=>Boolean(((window as unknown as W).__game.scene as Play).modal))).toBe(false);
  await j.walk(2.5);expect(await j.preview()).toBe(gully);
  await until(j,left,s=>s.room===gully);await j.tick(14);await feet(j,gully,11);
  await j.keys([right],54,16);await feet(j,gully,11);expect(await j.preview()).toBeUndefined();
  expect((await j.raw()).flags[clear]).toBeUndefined();
  await j.snapshot(info,'065-asymmetric-east-return-closed');
  await j.walk(107.5,.24);
  await j.keys([down,'KeyX'],4,30); // On the ground this is a side swing.
  await j.keys([jump],30,38); // The ordinary same-place jump is not an interaction.
  expect((await j.raw()).flags[clear]).toBeUndefined();
  await j.keys([jump],30);
  expect((await j.read()).g).toBe(false);
  await j.keys([down,'KeyX'],13,36);
  await feet(j,gully,11);
  const pin=await j.raw();
  const provesOldBosses=Object.fromEntries(old.bosses.map((boss:string)=>['boss:'+boss,1]));
  expect(pin.flags).toEqual({...old.flags,...provesOldBosses,[clear]:1});
  expect(pin).toMatchObject({...originals,room:board,saveId:board});
  await j.snapshot(info,'065-released-frozen-pin');
  await j.keys([jump],30);await j.keys([down,'KeyX'],13,32);
  expect(await j.raw()).toEqual(pin);
  await j.walk(117.5,.22);expect(await j.preview()).toBe(board);
  await until(j,right,s=>s.room===board);await j.tick(14);await feet(j,board,28);
  await j.walk(16.5);await j.keys([up],1,12);
  const line=()=>page.evaluate(()=>(((window as unknown as W).__game.scene as Play).modal as {i?:number}|null)?.i);
  for(let i=0;i<4;i++){
    expect(await line()).toBe(i);
    expect((await j.raw()).flags[call]).toBeUndefined();
    await j.keys([jump],1,8);await j.keys([jump],1,12);
  }
  expect(await line()).toBeUndefined();
  expect((await j.raw()).flags[call]).toBe(1);
  expect((await j.raw()).flags[ready]).toBeUndefined();
  await j.walk(31.4);await j.keys([jump],34,10);await feet(j,board,25);
  await j.keys([jump],10);await j.keys([right,jump],30,40);await feet(j,board,22);
  await j.walk(38.5);await j.keys([up],1,24);
  const complete=await j.raw();
  expect(complete.flags).toEqual({...pin.flags,[call]:1,[ready]:1});
  expect(complete).toMatchObject({...originals,room:board,saveId:board});
  await j.snapshot(info,'065-post-after-real-pin-and-handle');
  await page.reload();await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  await j.tick(15);await j.keys(['Enter'],3,2);
  if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page)==='news')await j.keys(['Escape'],2,2);
  await j.keys(['Enter'],2,70);await feet(j,board,28);
  expect(await j.raw()).toEqual(complete);
});

test('Ледяной желоб: старый адрес без удара вниз не запирает курьера, без обоих доказательств пост закрыт',async({page})=>{
  const board='p_watch_board',gully='p_watch_gully';
  const j=await boot(page,gully,1,1,1,{abilities:originals.abilities.filter(a=>a!=='pogo'),flags:{'design:rear':1}});
  await feet(j,'v_foot',11);
  const old=await j.raw();
  expect(old).toMatchObject({room:'v_foot',saveId:'v_foot',coins:73,collected:originals.collected});
  expect(old.abilities).not.toContain('pogo');
  expect(old.flags.p_watch_route_clear).toBeUndefined();
  await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    delete p.save.flags['design:rear']; // malformed fixture, not a granted action
  });
  await j.fixture(board,2.2,28);await j.tick(12);
  await j.walk(1.7,.22);await j.keys([left],53,15);await feet(j,board,28);
  expect(await j.preview()).toBeUndefined();
  expect((await j.raw()).flags.p_watch_route_clear).toBeUndefined();
});

function eagleAt(page: Page) {
  return page.evaluate(() => {
    const p = (window as unknown as W).__game.scene as Play;
    const e = p.ents.find(e => 'mobLook' in e && e.mobLook === 'eagle') as undefined | {cx:number;cy:number;state:number;windup:number;hp:number;dead:boolean};
    return e && {x:e.cx/16,y:e.cy/16,state:e.state,windup:e.windup,hp:e.hp,dead:e.dead};
  });
}

test('Ветреный уступ: нижний ход Желоба, открытый возврат без чек и закрытый верх', async({page},info)=>{
  const gully='p_watch_gully', windy='p_wind';
  const j=await boot(page,gully,1,1,1,{flags:{'design:rear':1}});
  const before=await j.raw();
  const dryFeet=async (room:string,f:number)=>{
    const state=await j.read();
    expect(state,JSON.stringify(state)).toMatchObject({room,f,g:true,wet:false,air:600,deaths:0});
    expect(state.hp).toBeGreaterThanOrEqual(3);
  };
  await feet(j,gully,11);
  await j.walk(109.5);
  for(const [keys,n] of [[[left],140],[[left],330],[[right],28],[[down,jump],2],[[left],330]] as const)await j.keys([...keys],n,47);
  await until(j,left,s=>s.room===windy); await j.tick(15); await dryFeet(windy,45);
  expect((await j.read()).flags.p_watch_route_clear).toBeUndefined();
  expect(await j.preview()).toBe(gully);
  expect(await eagleAt(page)).toMatchObject({dead:false,state:0});
  await j.snapshot(info,'066-dry-reciprocal-mouth');
  await j.walk(67.5);
  const hop=async(dir:string,n:number,start=6)=>{await j.keys([jump],start);await j.keys([dir,jump],n,35);};
  const double=async(dir:string,n:number)=>{await j.keys([jump],17,1);await j.keys([dir,jump],n,36);};
  const drop=()=>j.keys([down,jump],2,30);
  await hop(left,29);await dryFeet(windy,42);
  await j.walk(60.6);await hop(left,25);await dryFeet(windy,39);
  await j.walk(55.3,.65);await hop(left,24);await dryFeet(windy,36);
  await j.walk(49.8);
  await j.keys([jump],17,1);await j.keys([jump],26,36);await dryFeet(windy,32);
  await j.walk(44);await double(left,26);await dryFeet(windy,28);
  await j.walk(39.3);await double(right,30);await dryFeet(windy,24);
  await j.walk(42);await double(left,24);await dryFeet(windy,20);
  await j.walk(39.4);await double(right,24);await dryFeet(windy,16);
  await j.walk(41.4);await hop(left,23);await dryFeet(windy,13);
  await j.walk(16.5);await dryFeet(windy,13);
  expect(await j.preview()).toBeUndefined();
  await j.snapshot(info,'066-wind-sheltered-closed-lookout');
  await j.walk(36.3);await drop();await dryFeet(windy,20);
  await drop();await dryFeet(windy,28);
  await j.walk(39.8);await hop(right,32);await dryFeet(windy,32);
  await j.walk(50.7);await drop();await dryFeet(windy,36);
  await j.walk(54.7);await drop();await dryFeet(windy,39);
  await j.walk(59.7);await drop();await dryFeet(windy,42);
  await j.walk(65.3);await drop();await dryFeet(windy,45);
  await j.walk(86.5);await until(j,right,s=>s.room===gully);
  await j.tick(14);await dryFeet(gully,62);
  expect(await j.raw()).toEqual(before);
});

test('Ветреный уступ: беркут предупреждает и пикирует, старый тайник +25 один раз',async({page},info)=>{
  const windy='p_wind',gully='p_watch_gully';
  const j=await boot(page,windy,1,1,1,{flags:{'design:rear':1}});
  await feet(j,windy,45);
  expect(await eagleAt(page)).toMatchObject({dead:false,state:0});
  await j.walk(62);
  for(let i=0;i<120&&(await eagleAt(page))?.state!==1;i++)await j.tick(1);
  expect(await eagleAt(page)).toMatchObject({state:1});
  await j.snapshot(info,'066-eagle-telegraph');
  await j.keys([right],29);
  expect(await eagleAt(page)).toMatchObject({state:2});
  await j.keys([right],24,15);await feet(j,windy,48);
  const old=await j.raw();
  await j.walk(28.3,.29);await feet(j,windy,48);
  await j.walk(21.5);await j.tick(35);await feet(j,windy,51);
  const drop=()=>j.keys([down,jump],2,30);
  for(const f of [55,59,64]){await drop();await feet(j,windy,f);}
  await j.walk(17.5);await feet(j,windy,64);
  const purse=await j.raw();
  expect(purse.coins).toBe(old.coins+25);
  expect(purse.collected).toEqual([...old.collected,'secret:p_wind:24,6','coins:p_wind:27,7']);
  await j.snapshot(info,'066-hidden-ledger-cache-once');
  await j.walk(20.5);
  for(const f of [59,55,51]){
    await j.keys([jump],17,1);await j.keys([jump],26,36);await feet(j,windy,f);
  }
  await j.walk(22.2);await j.keys([jump],6);await j.keys([right,jump],28,35);await feet(j,windy,48);
  await j.walk(62);
  await j.keys([jump],9);await j.keys([right,jump],30,35);await feet(j,windy,45);
  await until(j,right,s=>s.room===gully);await j.tick(12);await feet(j,gully,62);
  await until(j,left,s=>s.room===windy);await j.tick(12);await feet(j,windy,45);
  expect(await j.raw()).toEqual(purse);
  expect(await page.evaluate(()=>
    ((window as unknown as W).__game.scene as Play).ents.some(e=>'key' in e && e.key==='coins:p_wind:27,7'))).toBe(false);
});

const windyRoom='p_wind',hookRoom='p_shrine';
const watchReady={ 'design:rear':1,p_watch_route_clear:1,p_watch_route_call:1,p_watch_route_ready:1 };
async function dryHookFeet(j:J,room:string,f:number) {
  const state=await j.read();
  expect(state,JSON.stringify(state)).toMatchObject({room,f,g:true,wet:false,air:600,deaths:0});
  expect(state.hp).toBeGreaterThanOrEqual(3);
}
async function windToShrineRoof(j:J) {
  const hop=async(dir:string,n:number,start=6)=>{await j.keys([jump],start);await j.keys([dir,jump],n,35);};
  const double=async(dir:string,n:number)=>{await j.keys([jump],17,1);await j.keys([dir,jump],n,36);};
  await j.walk(67.5);
  await hop(left,29);await dryHookFeet(j,windyRoom,42);
  await j.walk(60.6);await hop(left,25);await dryHookFeet(j,windyRoom,39);
  await j.walk(55.3,.65);await hop(left,24);await dryHookFeet(j,windyRoom,36);
  await j.walk(49.8);
  await j.keys([jump],17,1);await j.keys([jump],26,36);await dryHookFeet(j,windyRoom,32);
  await j.walk(44);await double(left,26);await dryHookFeet(j,windyRoom,28);
  await j.walk(39.3);await double(right,30);await dryHookFeet(j,windyRoom,24);
  await j.walk(42);await double(left,24);await dryHookFeet(j,windyRoom,20);
  await j.walk(39.4);await double(right,24);await dryHookFeet(j,windyRoom,16);
  await j.walk(41.4);await hop(left,23);await dryHookFeet(j,windyRoom,13);
  await j.walk(14.5,.17);await dryHookFeet(j,windyRoom,13);
  for(const f of [7,3]) {
    await j.keys([jump],17,1);await j.keys([jump],24,36);await dryHookFeet(j,windyRoom,f);
  }
}
async function descendHookHatch(j:J) {
  await j.walk(16.6,.21);await j.tick(24);await dryHookFeet(j,hookRoom,15);
  await j.walk(15.5);
  for(let f=18;f<=48;f+=3) {
    await j.keys([down,jump],2,25);await dryHookFeet(j,hookRoom,f);
  }
  await j.keys([down,jump],2,18);
  expect(await j.read()).toMatchObject({room:windyRoom,air:600,deaths:0});
}
async function climbHookHatch(j:J) {
  await j.keys([jump],16);
  expect((await j.read()).room).toBe(hookRoom);
  await j.tick(28);
  await j.walk(15.5);await dryHookFeet(j,hookRoom,48);
  for(let f=45;f>=12;f-=3) {
    await j.keys([jump],38,10);await dryHookFeet(j,hookRoom,f);
  }
  await j.walk(16.6,.21);await j.keys([jump],8);
  await j.keys([right,jump],26,36);await dryHookFeet(j,hookRoom,11);
}

test('Святилище крюка: настоящий подъём с Уступа, уход без дара, Нить один раз и старый формат победы',async({page},info)=>{
  const j=await boot(page,windyRoom,1,1,1,{flags:watchReady});
  const raw=await j.raw();
  expect(raw.flags['boss:dark']).toBeUndefined();
  expect(raw.bosses).toContain('dark');
  await dryHookFeet(j,windyRoom,45);
  await windToShrineRoof(j);
  expect(await j.preview()).toBe(hookRoom);
  const enteringHp=(await j.read()).hp;
  await j.snapshot(info,'067-open-wind-hatch');
  await climbHookHatch(j);
  expect((await j.read()).abilities).not.toContain('hook');
  await descendHookHatch(j); // The roof is reciprocal before touching the altar.
  const ledge=await j.read();
  if(ledge.f!==3){
    await j.walk(14.5,.17);
    for(const f of [7,3].filter(f=>f<ledge.f)){
      await j.keys([jump],17,1);await j.keys([jump],24,36);await dryHookFeet(j,windyRoom,f);
    }
  }
  await climbHookHatch(j);
  await j.walk(29.8);
  expect((await j.read()).abilities).not.toContain('hook');
  await until(j,right,s=>s.abilities.includes('hook'));
  await page.waitForFunction(()=>((window as unknown as W).__game.scene as Play).modal?.tapAdvance===true);
  await j.tick(35);
  await j.snapshot(info,'067-hook-native-lesson');
  const rewarded=await j.raw();
  expect(rewarded).toMatchObject({coins:raw.coins,collected:raw.collected,bosses:raw.bosses});
  expect(rewarded.abilities).toEqual([...raw.abilities,'hook']);
  await j.tick(15);await j.keys(['Enter'],2,15);
  await j.walk(39.5);
  await j.keys(['KeyC'],1);
  expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Play).player.state)).toBe('hook');
  await j.tick(100);await dryHookFeet(j,hookRoom,11);
  await j.snapshot(info,'067-practice-ring-dry');
  await j.walk(59.5);expect(await j.preview()).toBeUndefined();
  await descendHookHatch(j);
  expect((await j.read()).hp).toBe(enteringHp);
  expect((await j.raw()).abilities.filter((key:string)=>key==='hook')).toHaveLength(1);
  await page.reload();await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  await j.tick(15);await j.keys(['Enter'],3,2);
  if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page)==='news')await j.keys(['Escape'],2,2);
  await j.keys(['Enter'],2,70);
  expect(await j.read()).toMatchObject({abilities:[...raw.abilities,'hook'],coins:raw.coins,collected:raw.collected});
});

test('Святилище крюка: старая запись без рукояти безопасно возвращается на Уступ, даже с сохранённой Нитью',async({page})=>{
  const flags={...watchReady,p_watch_route_ready:0};
  const abilities=[...originals.abilities,'hook'];
  const j=await boot(page,hookRoom,1,1,1,{flags,abilities});
  await dryHookFeet(j,windyRoom,45);
  expect(await j.raw()).toMatchObject({room:windyRoom,saveId:windyRoom,abilities,coins:originals.coins,collected:originals.collected});
  const gateFrom=(r:string,x:number,f:number)=>j.fixture(r,x,f);
  await gateFrom(windyRoom,14.5,3);await j.tick(8);await dryHookFeet(j,windyRoom,3);
  expect(await j.preview()).toBeUndefined();
  await j.keys([jump],35,30);await dryHookFeet(j,windyRoom,3);
  await gateFrom(hookRoom,15.5,48);await j.tick(8);await dryHookFeet(j,hookRoom,48);
  expect(await j.preview()).toBeUndefined();
  await j.keys([down,jump],2,32);await dryHookFeet(j,hookRoom,50);
});

test('Святилище крюка: рукоять без победы не открывает ни одну грань и не пробуждает алтарь',async({page})=>{
  const j=await boot(page,windyRoom,1,1,1,{flags:watchReady,bosses:['nahang','bronze']});
  await j.fixture(windyRoom,14.5,3);await j.tick(8);await dryHookFeet(j,windyRoom,3);
  expect(await j.preview()).toBeUndefined();
  await j.keys([jump],35,30);await dryHookFeet(j,windyRoom,3);
  await j.fixture(hookRoom,15.5,48);await j.tick(8);await dryHookFeet(j,hookRoom,48);
  expect(await j.preview()).toBeUndefined();
  await j.keys([down,jump],2,32);await dryHookFeet(j,hookRoom,50);
  await j.fixture(hookRoom,30.5,11);await j.tick(8);await j.walk(31.5);
  expect((await j.read()).abilities).not.toContain('hook');
});

test('Карниз страховки: от Святилища к кольцу, настоящий зацеп и сухой возврат',async({page},info)=>{
  const ledge='p_relief_ledge';
  const abilities=[...originals.abilities,'hook'];
  const j=await boot(page,hookRoom,1,1,1,{flags:watchReady,abilities});
  const old=await j.raw();
  expect(old.flags.pamir_rope_set).toBeUndefined();
  await dryHookFeet(j,hookRoom,48);
  await j.walk(15.5);
  for(let f=45;f>=12;f-=3){
    await j.keys([jump],38,10);await dryHookFeet(j,hookRoom,f);
  }
  await j.walk(16.6,.21);
  await page.keyboard.down(jump);
  try{await j.tick(8);await j.keys([right],26);}finally{await page.keyboard.up(jump);}
  await j.tick(36);await dryHookFeet(j,hookRoom,11);
  await j.walk(86.5,.32);
  expect(await j.preview()).toBe(ledge);
  await until(j,right,s=>s.room===ledge);await j.tick(12);
  await feet(j,ledge,28);expect(await j.preview()).toBe(hookRoom);
  const hop=async(dir:string,first:number,second:number)=>{
    await page.keyboard.down(jump);
    try{await j.tick(first);await j.keys([dir],second);}finally{await page.keyboard.up(jump);}
    await j.tick(35);
  };
  // Let the dry catch receive a deliberate undershoot, then retreat on the
  // lower brace by an ordinary jump rather than using the nearby ring.
  await j.walk(47.15);await j.keys([right],27,35);
  await feet(j,ledge,32);
  const failed=await j.raw();expect(failed).toEqual(old);
  await j.snapshot(info,'068-dry-missed-ring');
  await j.walk(50.5);await hop(left,10,13);await feet(j,ledge,30);
  await j.walk(48.3);await hop(left,8,15);await feet(j,ledge,28);
  await j.walk(47.15);
  await j.keys([right,'KeyC'],1);
  expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Play).player.state)).toBe('hook');
  expect(await j.raw()).toEqual(old);
  await until(j,right,s=>s.flags.pamir_rope_set===1);
  expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Play).toast?.text)).toContain('через верхний люк');
  const latched=await j.raw();
  expect(latched).toMatchObject({coins:old.coins,collected:old.collected,abilities,bosses:old.bosses,
    saveId:old.saveId,flags:{...old.flags,pamir_rope_set:1}});
  await j.keys([right],34,35);await feet(j,ledge,27);
  await j.snapshot(info,'068-ring-after-authentic-latch');
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [0,50].flatMap(y=>[73,74,75,76].map(x=>p.map.get(x,y)));
  })).toEqual([0,0,0,0,1,1,1,1]);
  await j.walk(50.5);await j.tick(34);await feet(j,ledge,32);
  await hop(left,10,13);await feet(j,ledge,30);
  await j.walk(48.3);await hop(left,8,15);await feet(j,ledge,28);
  await j.walk(2.5);await until(j,left,s=>s.room===hookRoom);await j.tick(12);await feet(j,hookRoom,11);
  await j.walk(86.5,.32);await until(j,right,s=>s.room===ledge);await j.tick(12);await feet(j,ledge,28);
  await j.walk(47.15);await j.keys([right,'KeyC'],30,40);
  expect(await j.raw()).toEqual(latched);
});

test('Карниз страховки: старый адрес без Нити и обе реальные грани закрыты',async({page})=>{
  const ledge='p_relief_ledge';
  const j=await boot(page,ledge,1,1,1,{flags:watchReady});
  expect(await j.read()).toMatchObject({room:hookRoom,abilities:originals.abilities,coins:originals.coins,collected:originals.collected});
  await j.fixture(hookRoom,86.5,11);await j.tick(8);
  await j.keys([right],60,15);await feet(j,hookRoom,11);expect(await j.preview()).toBeUndefined();
  await j.fixture(ledge,2.5,28);await j.tick(8);
  await j.keys([left],60,15);await feet(j,ledge,28);expect(await j.preview()).toBeUndefined();
  const raw=await j.raw();
  expect(raw.flags.pamir_rope_set).toBeUndefined();
  expect(raw.abilities).toEqual(originals.abilities);
});

const ledge069='p_relief_ledge',winch069='p_relief_winch';
const rope069='pamir_rope_set',saved069='pamir_relief_done';
async function stationRails(page:Page) {
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const w=p.ents.find(e=>'sledFloor' in e) as unknown as {
      travel:number;returning:boolean;sledFloor(done:boolean):number;
    };
    const m=p.map;
    return {
      travel:w.travel,brake:w.returning,floor:w.sledFloor(!!p.save.flags.pamir_relief_done),
      room:p.def.id,right:[23,24,25,26,27].map(y=>m.get(59,y)),left:[6,7,8,9,10].map(y=>m.get(0,y)),
      roof:[13,14,15,16].map(x=>m.get(x,0)),toast:p.toast?.text,
    };
  });
}
async function reliefHatch069(j:J,from=27) {
  await j.walk(74.5,.21);
  for(const f of [24,21,18,15,12,9,6,3].filter(f=>f<from)){
    await j.keys([jump],37,12);await feet(j,ledge069,f);
  }
}
async function stationEnter069(j:J) {
  expect(await j.preview()).toBe(winch069);
  await j.keys([jump],15,20);
  expect((await j.read()).room).toBe(winch069);
  await j.walk(14.5);await j.tick(14);await feet(j,winch069,32);
  await j.keys([jump],5);await j.keys([right,jump],28,36);await feet(j,winch069,31);
  await j.walk(27.5);await feet(j,winch069,31);
}
async function stationReturn069(j:J) {
  await j.walk(14.5);await j.tick(14);await feet(j,winch069,32);
  expect(await j.preview()).toBe(ledge069);
  await j.keys([down,jump],2,26);
  expect(await j.read()).toMatchObject({room:ledge069,hp:5,air:600,deaths:0});
}
async function resume069(page:Page,j:J){
  await page.reload();await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  await j.tick(15);await j.keys(['Enter'],3,2);
  if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page)==='news')await j.keys(['Escape'],2,2);
  await j.keys(['Enter'],2,70);
}

test('Канатная станция: реальная страховка и люк, отмена и полная подача, обратный путь и Continue',async({page},info)=>{
  const abilities=[...originals.abilities,'hook'];
  const j=await boot(page,ledge069,1,1,1,{flags:watchReady,abilities});
  const old=await j.raw();
  await feet(j,ledge069,28);
  await j.walk(47.15);await j.keys([right,'KeyC'],1);
  await until(j,right,s=>s.flags[rope069]===1);
  await j.keys([right],34,35);await feet(j,ledge069,27);
  await reliefHatch069(j);await stationEnter069(j);
  const latched=await j.raw();
  const unopened=await stationRails(page);
  expect(unopened).toMatchObject({travel:0,floor:489,right:Array(5).fill(0),left:Array(5).fill(0),roof:Array(4).fill(1)});
  await j.keys([up],1);await j.tick(22);
  const transit=await stationRails(page);
  expect(transit).toMatchObject({travel:23,brake:false});
  expect(transit.floor).toBeLessThan(489);
  expect(await j.raw()).toEqual(latched);
  await j.snapshot(info,'069-sled-mid-lift');
  await stationReturn069(j); // Leave before the last frame, not just release an input.
  expect(await j.raw()).toEqual(latched);
  const returned=await j.read();
  await reliefHatch069(j,Math.ceil(returned.f));await stationEnter069(j);
  expect(await stationRails(page)).toMatchObject({travel:0,floor:489});
  await j.keys([up],1);await j.tick(82);
  expect(await stationRails(page)).toMatchObject({travel:83,brake:false,floor:401});
  expect(await j.raw()).toEqual(latched);
  await j.tick(1);
  expect(await stationRails(page)).toMatchObject({travel:84,brake:false,floor:400,right:unopened.right,left:unopened.left,roof:unopened.roof});
  const done=await j.raw();
  expect(done).toMatchObject({flags:{...latched.flags,[saved069]:1},abilities,coins:old.coins,collected:old.collected,saveId:ledge069});
  await j.snapshot(info,'069-sled-and-watchman-at-dock');
  await j.keys([up],2,90);
  expect(await j.raw()).toEqual(done);
  await stationReturn069(j);await feet(j,ledge069,3);
  await j.snapshot(info,'069-return-hatch');
  await resume069(page,j);await feet(j,ledge069,28);
  expect(await j.raw()).toEqual(done);
  await j.walk(47.15);await j.keys([right,'KeyC'],1);
  await j.keys([right],48,35);await feet(j,ledge069,27);
  await reliefHatch069(j);await stationEnter069(j);
  expect(await stationRails(page)).toMatchObject({travel:0,floor:400,right:unopened.right,left:unopened.left,roof:unopened.roof});
  await j.keys([up],1,25);expect(await j.raw()).toEqual(done);
});

test('Канатная станция: старый адрес без закреплённого каната не открывает шов и не поднимает салазки',async({page})=>{
  const abilities=[...originals.abilities,'hook'];
  const j=await boot(page,winch069,1,1,1,{flags:watchReady,abilities});
  await feet(j,ledge069,28);
  expect(await j.raw()).toMatchObject({room:ledge069,saveId:ledge069,abilities,coins:originals.coins,collected:originals.collected});
  // Position at the relevant old thresholds only for these impossible states;
  // all positive visits start below at Relief and traverse the true entrance.
  await j.fixture(ledge069,74.5,3);await j.tick(6);await feet(j,ledge069,3);
  expect(await j.preview()).toBeUndefined();
  await j.keys([jump],20,36);await feet(j,ledge069,3);
  await j.fixture(winch069,27.5,31);await j.tick(6);await feet(j,winch069,31);
  await j.keys([up],1,95);
  expect(await stationRails(page)).toMatchObject({travel:0,floor:489});
  expect((await j.raw()).flags[saved069]).toBeUndefined();
  await j.walk(14.5);await j.tick(14);await feet(j,winch069,32);
  expect(await j.preview()).toBeUndefined();
  await j.keys([down,jump],2,25);await feet(j,winch069,33);

  // The planned Gully shortcut (e659/e660) remains rock on both actual maps.
  const roof=()=>page.evaluate(()=>[73,74,75,76].map(x=>((window as unknown as W).__game.scene as Play).map.get(x,0)));
  await j.fixture('p_watch_gully',74.5,11);await j.tick(15);
  expect(await roof()).toEqual([1,1,1,1]);
  await j.keys([jump],18,25);
  expect((await j.read()).room).toBe('p_watch_gully');
  expect(await j.preview()).not.toBe(ledge069);
  await j.fixture(ledge069,75.5,27);await j.tick(8);
  expect(await page.evaluate(()=>[73,74,75,76].map(x=>((window as unknown as W).__game.scene as Play).map.get(x,50)))).toEqual([1,1,1,1]);
  await j.keys([down,jump],2,26);
  expect((await j.read()).room).toBe(ledge069);
  expect(await j.preview()).not.toBe('p_watch_gully');
});

const signal070='p_return_vane',raised070='p_return_vane_raised',sent070='p_return_report_sent';
async function intoSignal070(j:J){
  await j.walk(35.5);await feet(j,winch069,31);
  await j.keys([jump],5);await j.keys([right,jump],24,35);await feet(j,winch069,28);
  await j.walk(57.5);expect(await j.preview()).toBe(signal070);
  await until(j,right,s=>s.room===signal070);await j.tick(12);await feet(j,signal070,11);
}
async function signalOverlook070(j:J) {
  await j.walk(17.7);
  await j.keys(['KeyC'],1);
  await until(j,right,s=>s.flags[raised070]===1);
  // The actual sling release gets right of the mast; the lower east
  // landing f12 is safe even when the initial pull doesn't reach f9.
  await j.keys([right],42,19);
  if((await j.read()).f===12){
    await j.walk(28.7);await j.keys([jump],8);await j.keys([right,jump],26,30);
  }
  await feet(j,signal070,9);await j.walk(35.5);
}
async function fromSignal070(j:J) {
  await j.walk(27.5);await j.tick(22);await feet(j,signal070,12);
  await j.walk(21.5);await j.tick(15);await feet(j,signal070,15);
  await j.walk(19.5);await j.keys([jump],36,12);await feet(j,signal070,13);
  await j.keys([jump],7);await j.keys([left,jump],27,33);await feet(j,signal070,11);
  await j.walk(2.5);expect(await j.preview()).toBe(winch069);
  await until(j,left,s=>s.room===winch069);await j.tick(11);await feet(j,winch069,28);
}
test('Сигнальный выступ: спасение, обе стороны, ложный заход, прерывание окна и принятый доклад',async({page},info)=>{
  const abilities=[...originals.abilities,'hook'];
  const j=await boot(page,winch069,1,1,1,{flags:{...watchReady,[rope069]:1},abilities});
  const original=await j.raw();
  await feet(j,winch069,31);await j.walk(27.5);
  await j.keys([up],1,83);
  expect(await j.raw()).toMatchObject({flags:{...original.flags,[saved069]:1}});
  const cue=(await stationRails(page)).toast;
  expect(cue).toContain('справа');expect(cue).toContain('печки');
  await intoSignal070(j);
  await j.walk(17.5);await j.walk(21.5);await j.tick(15);await feet(j,signal070,15);
  expect((await j.raw()).flags[raised070]).toBeUndefined();
  await j.snapshot(info,'070-missed-ring-has-dry-catch');
  await j.walk(19.5);await j.keys([jump],36,12);await feet(j,signal070,13);
  await j.keys([jump],7);await j.keys([left,jump],27,33);await feet(j,signal070,11);

  await signalOverlook070(j);
  const painted=await j.raw();
  expect(painted.flags[raised070]).toBe(1);
  expect(painted.flags[sent070]).toBeUndefined();
  await j.keys([up],1,15);
  const dialog=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const m=p.modal as {i?:number;script?:Array<{text:string}>}|null;
    return m?.script?{line:m.i,length:m.script.length,text:m.script[m.i??0]?.text}:null;
  });
  expect(await dialog()).toMatchObject({line:0,length:4,text:expect.stringContaining('Хисор')});
  await j.snapshot(info,'070-report-window-before-final-confirm');
  await j.keys(['Enter'],1,2);await j.keys(['Enter'],1,10);
  expect((await dialog())?.line).toBe(1);
  expect(await j.raw()).toEqual(painted);
  await resume069(page,j);await feet(j,winch069,31);
  expect(await j.raw()).toEqual(painted); // Report not saved on early interruption.
  await intoSignal070(j);
  await signalOverlook070(j); // The ring remains a physical tool after the saved hoist.
  expect((await j.raw()).flags[sent070]).toBeUndefined();
  await j.keys([up],1,12);
  for(let i=0;i<4;i++){
    expect(await dialog()).toMatchObject({line:i,length:4});
    await j.tick(10);await j.keys(['Enter'],1,2);await j.keys(['Enter'],1,2);
  }
  expect(await dialog()).toBeNull();
  const done=await j.raw();
  expect(done).toMatchObject({coins:original.coins,collected:original.collected,abilities,flags:{...painted.flags,[sent070]:1},saveId:winch069});
  await j.snapshot(info,'070-report-accepted');
  await j.keys([up],1,10);expect(await dialog()).toBeNull();
  await fromSignal070(j);expect(await j.raw()).toEqual(done);
  await resume069(page,j);expect(await j.raw()).toEqual(done);
});

test('Сигнальный выступ: старый адрес без спасения и фальшивый ход не открывают грани',async({page},info)=>{
  const abilities=[...originals.abilities,'hook'];
  const j=await boot(page,signal070,1,1,1,{flags:{...watchReady,[rope069]:1},abilities});
  await feet(j,winch069,31);
  expect(await j.raw()).toMatchObject({room:winch069,saveId:winch069,abilities,coins:originals.coins,collected:originals.collected});
  await j.fixture(winch069,57.5,28);await j.tick(10);await feet(j,winch069,28);
  expect(await j.preview()).toBeUndefined();
  await j.keys([right],35,20);await feet(j,winch069,28);
  await j.fixture(signal070,2.5,11);await j.tick(8);await feet(j,signal070,11);
  expect(await j.preview()).toBeUndefined();
  await j.keys([left],35,20);await feet(j,signal070,11);
  await j.walk(17.7);await j.keys(['KeyC'],1,70);
  expect((await j.read()).flags[raised070]).toBeUndefined();
  expect((await j.raw()).flags[sent070]).toBeUndefined();
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play,m=p.map;
    return {
      origin:[p.def.x,p.def.y,p.def.w,p.def.h],shape:p.def.footprint?.join('/'),
      // Old Eaves plan remains sealed. The later canonical Copper branch is
      // a genuine raw aperture with its own independent discovery shutter.
      eavesRock:[13,14,15,16].map(x=>m.get(x,0)),
      copperRoof:[43,44,45,46].map(x=>m.get(x,0)),
      actualOptionalSaddle:[6,7,8,9,10].map(y=>m.get(119,y)),
      unrelatedTurn:[23,24,25,26,27].map(y=>m.get(119,y)),
      retiredStone:Array.from({length:510},(_,i)=>[90+i%30,17+Math.floor(i/30)]).every(([x,y])=>
        p.def.rows[y]?.[x]==='#'&&m.get(x,y)===1),
    };
  })).toEqual({origin:[19,-7,4,2],shape:'1111/0000',eavesRock:Array(4).fill(1),copperRoof:Array(4).fill(0),
    actualOptionalSaddle:Array(5).fill(0),unrelatedTurn:Array(5).fill(1),retiredStone:true});

  const copper070='p_copper',discovery070='design:discover_p_copper';
  const coldHatch=(x:number,y:number)=>page.evaluate(({x,y,discovery070})=>{
    const p=(window as unknown as W).__game.scene as Play,m=p.map;
    const gates=p.ents.filter(e=>'flag'in e&&e.flag===discovery070&&e.x===x*16&&e.y===y*16) as unknown as
      {x:number;y:number;w:number;h:number;solid:{active:boolean;oneWay:boolean};isOpen(p:Play):boolean}[];
    return {room:p.def.id,origin:[p.def.x,p.def.y,p.def.w,p.def.h],shape:p.def.footprint?.join('/'),secret:p.def.secret===true,
      raw:Array.from({length:4},(_,i)=>m.get(x+i,y)),rawDef:p.def.rows[y]?.slice(x,x+4),
      gates:gates.map(e=>({x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,active:e.solid.active,oneWay:e.solid.oneWay,allow:e.isOpen(p)})),
      physical:m.solidRect(x*16+1,y*16+1,4*16-2,14),receipt:p.save.flags[discovery070]??null};
  },{x,y,discovery070});
  const exactCold=(x:number,y:number)=>({room:y===0?signal070:copper070,origin:y===0?[19,-7,4,2]:[20,-9,2,2],
    shape:y===0?'1111/0000':'10/11',secret:y!==0,raw:Array(4).fill(0),rawDef:'....',
    gates:[{x,y,w:4,h:1,active:true,oneWay:false,allow:false}],physical:true,receipt:null});
  const saved=await j.raw();
  // As above, arrange inaccessible old cold positions only. Crossings are
  // real player input: observe each attempted tick, never force a transition.
  await j.fixture(signal070,44.5,3);await j.tick(8);await feet(j,signal070,3);
  expect(await coldHatch(43,0)).toEqual(exactCold(43,0));
  expect(await j.preview()).toBeUndefined();
  let minF=3;
  await page.keyboard.down(jump);
  try {
    for(let i=0;i<22;i++){
      await j.tick(1);const s=await j.read();
      expect(s).toMatchObject({room:signal070,hp:5,deaths:0,wet:false});
      minF=Math.min(minF,s.f);
    }
  } finally {await page.keyboard.up(jump);}
  // Confirm an actual jump moved the body toward the shutter, but could
  // not pass beneath the physical 16px slab (20px player height).
  expect(minF).toBeLessThan(3);expect(minF).toBeGreaterThanOrEqual(2.25);
  await j.tick(28);await feet(j,signal070,3);
  const vaneClosed=await coldHatch(43,0);expect(vaneClosed).toEqual(exactCold(43,0));
  expect(await j.preview()).toBeUndefined();
  const vaneReturn=await j.read();expect(vaneReturn.visited).not.toContain(copper070);
  await j.snapshot(info,'070-real-closed-Copper-ceiling-after-jump');

  await j.fixture(copper070,14.5,31);await j.tick(8);await feet(j,copper070,31);
  expect(await coldHatch(13,33)).toEqual(exactCold(13,33));
  expect(await j.preview()).toBeUndefined();
  await j.keys([down,jump],2);
  for(let i=0;i<30;i++){
    await j.tick(1);expect(await j.read()).toMatchObject({room:copper070,hp:5,deaths:0,wet:false});
  }
  await feet(j,copper070,33); // Actual drop onto the still-closed floor hatch.
  const copperClosed=await coldHatch(13,33);expect(copperClosed).toEqual(exactCold(13,33));
  expect(await j.preview()).toBeUndefined();
  const copperReturn=await j.read();expect(copperReturn.flags[discovery070]).toBeUndefined();
  expect(await j.raw()).toEqual(saved); // No new story, secret, or save receipt.
  await j.snapshot(info,'070-real-closed-Vane-floor-after-drop');
  await info.attach('070-canonical-copper-cold-physical',{body:JSON.stringify({minF,vaneClosed,vaneReturn,copperClosed,copperReturn}),contentType:'application/json'});
});

const shelter071='p_relief_shelter';
async function stationShelterRoof071(j:J){
  await j.walk(27.5);await feet(j,winch069,31);
  for(const f of [29,26,23,20]){
    await j.keys([jump],36,12);await feet(j,winch069,f);
  }
  await j.walk(25.25);
  await j.keys([jump],36,12);await feet(j,winch069,17);
  await j.walk(24.5);
  for(const f of [14,11]){
    await j.keys([jump],36,12);await feet(j,winch069,f);
  }
  await j.walk(2.5);await feet(j,winch069,11);
}

test('Укрытие смены: спасение, оба настоящих перехода и необязательная сухая печка',async({page},info)=>{
  const abilities=[...originals.abilities,'hook'];
  const j=await boot(page,winch069,1,1,1,{flags:{...watchReady,[rope069]:1},abilities});
  const before=await j.raw();
  expect(before.flags[saved069]).toBeUndefined();
  await feet(j,winch069,31);
  await j.walk(27.5);await j.keys([up],1,83);
  const earned=await j.raw();
  expect(earned).toMatchObject({coins:before.coins,collected:before.collected,flags:{...before.flags,[saved069]:1},abilities});
  expect(earned.flags[sent070]).toBeUndefined(); // Shelter does not depend on the report.
  await stationShelterRoof071(j);
  expect(await j.preview()).toBe(shelter071);
  await until(j,left,s=>s.room===shelter071);await j.tick(15);await feet(j,shelter071,11);
  expect(await j.preview()).toBe(winch069);
  await j.walk(2.5);await feet(j,shelter071,11);
  expect(await j.preview()).toBe('p_bridge');
  expect((await j.read()).visited).not.toContain('p_bridge');
  await j.snapshot(info,'071-upper-passage-skips-note');

  await j.walk(37.5);await j.keys([down],25,8);await feet(j,shelter071,14);
  for(const f of [17,20,23,26]){
    await j.keys([down,jump],2,24);await feet(j,shelter071,f);
  }
  await j.walk(45.5);
  await feet(j,shelter071,26);
  expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Play).toast?.text)).toContain('смена');
  expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Play).modal)).toBeNull();
  await j.snapshot(info,'071-warm-stove-and-watchman');
  await j.keys([up],1,12);
  const dialog=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const m=p.modal as {i?:number;script?:Array<{text:string}>}|null;
    return m?.script?{line:m.i,length:m.script.length,text:m.script[m.i??0]?.text}:null;
  });
  expect(await dialog()).toMatchObject({line:0,length:6,text:expect.stringContaining('записка')});
  for(let i=0;i<6;i++){
    expect(await dialog()).toMatchObject({line:i,length:6});
    await j.tick(10);await j.keys(['Enter'],1,2);await j.keys(['Enter'],1,2);
  }
  expect(await dialog()).toBeNull();
  expect(await j.raw()).toEqual(earned);
  await j.walk(49.5);
  await j.keys([right,'KeyX'],1,5);
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.some(e=>'glow' in e && e.x>=51*16 && e.x<52*16 && Number(e.glow)>0);
  })).toBe(true);
  await j.walk(37.5);
  for(const f of [23,20,17,14,11]){
    await j.keys([jump],36,12);await feet(j,shelter071,f);
  }
  await j.walk(57.5);expect(await j.preview()).toBe(winch069);
  await until(j,right,s=>s.room===winch069);await j.tick(15);await feet(j,winch069,11);
  expect(await j.raw()).toEqual(earned);
  await resume069(page,j);await feet(j,winch069,31);
  expect(await j.raw()).toEqual(earned);
});

test('Укрытие смены: старое сохранение без спасения, обе створки и независимая западная граница',async({page})=>{
  const abilities=[...originals.abilities,'hook'];
  const j=await boot(page,shelter071,1,1,1,{flags:{...watchReady,[rope069]:1},abilities});
  await feet(j,winch069,31);
  expect(await j.raw()).toMatchObject({room:winch069,saveId:winch069,abilities,coins:originals.coins,collected:originals.collected});
  // Stand at the otherwise unreachable negative fixtures only; positive
  // progression and both directions above are actual uninterrupted input.
  await j.fixture(winch069,2.5,11);await j.tick(8);await feet(j,winch069,11);
  expect(await j.preview()).toBeUndefined();
  await j.keys([left],30,14);await feet(j,winch069,11);
  await j.fixture(shelter071,57.5,11);await j.tick(8);await feet(j,shelter071,11);
  expect(await j.preview()).toBeUndefined();
  await j.keys([right],30,14);await feet(j,shelter071,11);
  await j.walk(2.5);
  expect(await j.preview()).toBe('p_bridge');
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [6,7,8,9,10].every(y=>p.map.get(0,y)===0);
  })).toBe(true);
  expect((await j.raw()).flags[saved069]).toBeUndefined();
});

const chasm072='p_bridge';
const chasmAbilities=[...originals.abilities,'hook'];
const chasmProof={...watchReady,[rope069]:1,[saved069]:1};

async function chasmDouble(j:J, direction?:string, second=26) {
  await j.keys([jump],17,1);
  await j.keys(direction?[direction,jump]:[jump],second,35);
}

test('Пропасть: настоящий порог Укрытия, сухой промах, три кольца и обратный путь',async({page},info)=>{
  const j=await boot(page,shelter071,1,1,1,{flags:chasmProof,abilities:chasmAbilities});
  const raw=await j.raw();
  expect(raw.flags[sent070]).toBeUndefined();
  await feet(j,shelter071,11);
  await j.walk(2.5);expect(await j.preview()).toBe(chasm072);
  await until(j,left,s=>s.room===chasm072);
  await j.tick(15);await feet(j,chasm072,11);
  expect(await j.preview()).toBe(shelter071);
  await j.snapshot(info,'072-shelter-mouth');
  await j.walk(80.6);await j.tick(30);await feet(j,chasm072,15);
  const drop=()=>j.keys([down,jump],2,30);
  for(const f of [19,22,25,28,31]){await drop();await feet(j,chasm072,f);}
  const launch=async()=>{
    await j.walk(67);await chasmDouble(j);await feet(j,chasm072,27);
    await j.keys([jump],34,10);await feet(j,chasm072,24);await j.walk(66.5);
  };
  await launch();
  // Walk too far rather than throwing the Thread: the same lower shelf
  // catches a real miss and the player can return without a respawn.
  await j.walk(74.8);await j.tick(40);await feet(j,chasm072,31);
  await j.snapshot(info,'072-dry-miss-and-return');
  await launch();
  const target=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.player.hookTarget && [p.player.hookTarget.x/16,p.player.hookTarget.y/16];
  });
  const rings=[[68.5,18.5],[71.5,12.5],[74.5,6.5]];
  await j.keys([up,right,'KeyC'],1);
  expect(await target()).toEqual(rings[0]);
  for(let i=1;i<rings.length;i++){
    await j.keys([up,right],6);await j.keys([up,right,'KeyC'],1);
    for(let n=0;n<40&&(await target())?.[0]!==rings[i]![0];n++)await j.keys([up,right],1);
    expect(await target()).toEqual(rings[i]);
  }
  await j.tick(78);await feet(j,chasm072,9);
  await j.snapshot(info,'072-three-ring-lookout');
  expect(await j.preview()).toBeUndefined();
  await j.walk(72.5);await drop();await j.tick(60);await feet(j,chasm072,24);
  await j.walk(74.8);await j.tick(40);await feet(j,chasm072,31);
  await j.walk(80.6);
  for(const f of [25,19,15]){await chasmDouble(j);await feet(j,chasm072,f);}
  await chasmDouble(j,right,33);await feet(j,chasm072,11);
  await j.walk(87);await until(j,right,s=>s.room===shelter071);
  await j.tick(15);await feet(j,shelter071,11);
  expect(await j.raw()).toEqual(raw);
});

function chasmMouths072(page:Page) {
  return page.evaluate(flag=>{
    const p=(window as unknown as W).__game.scene as Play;
    const gates=p.ents.filter((e):e is Gate=>'flag'in e&&e.flag===flag&&'solid'in e&&'style'in e&&e.style==='shutter');
    return {roof:Array.from({length:6},(_,i)=>p.map.get(72+i,0)),
      west:Array.from({length:7},(_,i)=>p.map.get(0,22+i)),
      mounts:gates.map(g=>({x:g.x/16,y:g.y/16,w:g.w/16,h:g.h/16,flag:g.flag,
        closed:g.solid.active,physical:p.map.solidRect(g.x+1,g.y+1,g.w-2,g.h-2)})).sort((a,b)=>a.x-b.x)};
  },`all:${saved069},${sent070},ab:hook`);
}
function chasmExpected072(closed:boolean){
  const flag=`all:${saved069},${sent070},ab:hook`;
  return {roof:[1,0,0,0,0,1],west:[1,0,0,0,0,0,1],
    mounts:[{x:0,y:23,w:1,h:5,flag,closed,physical:closed},{x:73,y:0,w:4,h:1,flag,closed,physical:closed}]};
}

test('Пропасть: допустимое сохранение и Continue, с докладом открыты люк к Пику и проход в Лагерь',async({page,browser,baseURL},info)=>{
  const j=await boot(page,chasm072,1,1,1,{
    flags:{...chasmProof,[raised070]:1,[sent070]:1},abilities:chasmAbilities,
  });
  await feet(j,chasm072,11);
  const raw=await j.raw();
  await resume069(page,j);await feet(j,chasm072,11);
  expect(await j.raw()).toEqual(raw);
  // Both apertures are authored in the current map. The live shutters, not
  // an outdated wall, decide whether the actual three proofs permit passage.
  expect(await chasmMouths072(page)).toEqual(chasmExpected072(false));
  await j.walk(87);await until(j,right,s=>s.room===shelter071);
  await j.tick(15);await feet(j,shelter071,11);
  expect(await j.raw()).toEqual(raw);

  // Isolate the new west approach independently of the complete old eastern
  // route above. Both boundary transitions are actual player input.
  await j.fixture(chasm072,4.5,28);await j.tick(10);await feet(j,chasm072,28);
  expect(await chasmMouths072(page)).toEqual(chasmExpected072(false));
  await until(j,left,s=>s.room==='p_camp');await j.tick(14);await feet(j,'p_camp',28);
  await j.snapshot(info,'072-earned-west-camp-route');
  await until(j,right,s=>s.room===chasm072);await j.tick(14);await feet(j,chasm072,28);
  expect(await j.raw()).toEqual(raw);
  await resume069(page,j);await feet(j,chasm072,11);
  expect(await j.raw()).toEqual(raw);

  const unreported=await browser.newContext({baseURL,serviceWorkers:'block'});
  try {
    const oldPage=await unreported.newPage();
    const old=await boot(oldPage,chasm072,1,1,1,{flags:chasmProof,abilities:chasmAbilities});
    await feet(old,chasm072,11);
    const prior=await old.raw();
    expect(prior.flags[sent070]).toBeUndefined();
    expect(await chasmMouths072(oldPage)).toEqual(chasmExpected072(true));
    await old.fixture(chasm072,4.5,28);await old.tick(10);
    expect(await old.preview()).toBeUndefined();
    await old.keys([left],90,14);await feet(old,chasm072,28);
    expect((await old.read()).x).toBeGreaterThan(1);
    expect((await old.read()).visited).not.toContain('p_camp');
    expect((await old.read()).flags[sent070]).toBeUndefined();
    expect(await old.raw()).toEqual(prior);
    await old.snapshot(info,'072-unreported-west-camp-shutter-denial');
  }finally{await unreported.close();}
});

test('Пропасть: неподтверждённый адрес возвращает на станцию без спасения или донесения',async({page})=>{
  const j=await boot(page,chasm072,1,1,1,{flags:{...watchReady,[rope069]:1},abilities:chasmAbilities});
  await feet(j,winch069,31);
  const recovered=await j.raw();
  expect(recovered).toMatchObject({room:winch069,saveId:winch069,abilities:chasmAbilities,coins:originals.coins,collected:originals.collected});
  expect(recovered.flags[saved069]).toBeUndefined();
  expect(recovered.flags[sent070]).toBeUndefined();
  await resume069(page,j);await feet(j,winch069,31);
  expect(await j.raw()).toEqual(recovered);
});

const peak073='p_peak',leopard073='boss:leopard';
const peakProof={...chasmProof,[raised070]:1,[sent070]:1};

function peakState(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const boss=p.ents.find(e=>'bossId' in e&&e.bossId==='leopard') as Leopard|undefined;
    return {room:p.def.id,locked:p.lockedDoors,boss:boss?{
      hp:boss.hp,awake:boss.awake,intro:boss.introT,windup:boss.windup,x:boss.cx/16,death:boss.dyingT,
    }:null,shutter:p.map.solids.find(s=>s.x===156*16&&s.y===6*16&&!s.oneWay)?.active,
      campGeometry:[43,44,45,46].every(x=>p.map.get(x,33)===0),
      campLocked:p.map.solids.find(s=>s.x===43*16&&s.y===33*16&&s.w===4*16&&s.h===16&&!s.oneWay)?.active,
      starGeometry:[6,7,8,9,10].every(y=>p.map.get(209,y)===0),
      starLocked:p.map.solids.find(s=>s.x===209*16&&s.y===6*16&&!s.oneWay)?.active};
  });
}

async function peakChasmClimb(page:Page,j:J){
  await j.walk(80.6);await j.tick(30);await feet(j,chasm072,15);
  for(const f of [19,22,25,28,31]){await j.keys([down,jump],2,30);await feet(j,chasm072,f);}
  await j.walk(67);await chasmDouble(j);await feet(j,chasm072,27);
  await j.keys([jump],34,10);await feet(j,chasm072,24);await j.walk(66.5);
  const target=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.player.hookTarget?.x;
  });
  await j.keys([up,right,'KeyC'],1);
  expect(await target()).toBe(68.5*16);
  for(const cx of [71.5,74.5]){
    await j.keys([up,right],6);await j.keys([up,right,'KeyC'],1);
    for(let n=0;n<40&&await target()!==cx*16;n++)await j.keys([up,right],1);
    expect(await target()).toBe(cx*16);
  }
  await j.tick(78);await feet(j,chasm072,9);
  await j.walk(74.5);await chasmDouble(j);await feet(j,chasm072,4);
}

async function enterPeak073(j:J){
  const entry=await j.read();
  expect(entry.flags).toMatchObject({[saved069]:1,[sent070]:1});
  expect(entry.abilities).toContain('hook');
  await j.keys([jump],17,1);await j.keys([jump],15,35);await feet(j,peak073,29);
  await j.walk(164.5);
  for(const f of [26,23,20,17,14]){await j.keys([jump],34,10);await feet(j,peak073,f);}
}

async function returnPeak073(j:J){
  await j.walk(164.5);
  for(const f of [17,20,23,26,29,31]){await j.keys([down,jump],2,25);await feet(j,peak073,f);}
  await j.keys([down,jump],2,40);await feet(j,chasm072,4);
}

test('Пик: настоящий вход, возврат до агро, победа обычными действиями и один кошель после Continue',async({page},info)=>{
  const kit=chasmAbilities;
  const j=await boot(page,chasm072,1,1,1,{flags:peakProof,abilities:kit});
  const before=await j.raw();
  await feet(j,chasm072,11);
  await peakChasmClimb(page,j);
  await enterPeak073(j);
  await j.walk(174);
  expect(await peakState(page)).toMatchObject({locked:false,boss:{awake:false},shutter:false,campGeometry:true,campLocked:true});
  await j.snapshot(info,'073-dry-precombat-shelf');
  await returnPeak073(j);
  await enterPeak073(j);
  await j.walk(151.8,.22);await feet(j,peak073,14);
  expect(await peakState(page)).toMatchObject({locked:true,boss:{awake:true,hp:86},shutter:true});
  await j.keys([right],35,12);
  expect((await j.read()).x).toBeLessThan(156);
  const tell=await page.evaluate(()=>{
    const w=window as unknown as W;
    for(let i=0;i<340;i++){
      const p=w.__game.scene as Play,b=p.bossActive as Leopard;
      if(b.windup>0)return {t:b.windup,state:b.state,hp:p.hp};
      w.__game.update();
    }
    return null;
  });
  expect(tell?.t).toBeGreaterThanOrEqual(26);
  expect(tell?.hp).toBe(5);
  await j.snapshot(info,'073-native-leopard-warning');
  const result=await page.evaluate((bits)=>{
    const w=window as unknown as W&{__BossBot:typeof BossBot},g=w.__game,p=g.scene as Play,b=p.bossActive as Leopard;
    const input=g.input,bot=new w.__BossBot([111*16,151*16]);
    const progress: Array<[number,number,number,number,number]>=[];
    const phases=new Set<number>(),tells=new Set<number>();
    let ticks=0, attacks=0,dashes=0,previous=b.hp,oldHp=p.hp,healFrames=0;
    let last=0, stealth=0;
    try{
      for(;ticks<17000&&p.save.deaths===0&&!p.save.flags['boss:leopard']&&p.player.state!=='dead';ticks++){
        const pl=p.player,x=pl.cx/16,dx=b.cx-pl.cx,dy=b.cy-pl.cy,d=Math.abs(dx);
        const lr=bits.left|bits.right,toward=dx>0?bits.right:bits.left,away=dx>0?bits.left:bits.right;
        let m=bot.step(p);
        if(b.introT===0&&b.dyingT===0){
          if(p.hp<5&&p.light>=1&&b.state===0&&b.stateT<25&&d>130&&pl.onGround&&
            !p.ents.some(e=>e!==b&&!e.dead&&e.touchDamage>0&&Math.abs(e.cx-pl.cx)<65&&Math.abs(e.cy-pl.cy)<120))m=bits.heal;
          if(p.focusT>0){m=bits.heal;healFrames++;}
          else if(pl.state==='dash'){
            if(d<50&&Math.abs(dy)<24&&!(last&bits.attack)&&!p.attack)m=bits.attack;
          }else if(Math.abs(dy)<13&&d>45&&d<175&&pl.facing===Math.sign(dx)&&p.light>=(p.hp===5?1:2)&&
            p.castCd<=1&&!(m&(bits.heal|bits.dash|bits.jump))){
            m=(m&~bits.attack)|bits.cast;
          }
          if((m&lr)===away&&(x<111&&away===bits.left||x>151&&away===bits.right)&&Math.abs(dy)<32&&pl.state!=='dash'){
            if(d<61&&pl.dashAvail&&pl.dashCd<=1&&!(last&bits.dash))m=(m&~(lr|bits.jump|bits.attack))|toward|bits.dash;
            else if(d<60&&stealth===0){m=(m&~lr)|toward|bits.jump;stealth=20;}
            else if(stealth>0)m=(m&~lr)|toward|bits.jump;
          }
          if(stealth>0)stealth--;
        }
        last=m;
        input.playback=[m];input.playIndex=0;g.update();
        if(m&bits.attack)attacks++;if(pl.state==='dash')dashes++;
        if(p.hp!==oldHp||b.hp!==previous){progress.push([ticks,b.hp,p.hp,x,b.state]);oldHp=p.hp;previous=b.hp;}
        phases.add(b.phase);if(b.windup>0)tells.add(b.state);
      }
    }finally{input.playback=null;input.playIndex=0;}
    return {ticks,attacks,dashes,healFrames,hp:p.hp,bossHp:b.hp,won:p.save.flags['boss:leopard'],
      coins:p.save.coins,deaths:p.save.deaths,phases:[...phases],tells:[...tells],locked:p.lockedDoors,progress:progress.slice(-20)};
  },peakBits);
  expect(result,JSON.stringify(result)).toMatchObject({bossHp:0,won:1,deaths:0,coins:before.coins+40,phases:[1,2,3],locked:false});
  expect(result.attacks).toBeGreaterThan(4);expect(result.dashes).toBeGreaterThan(0);
  expect(result.tells.length).toBeGreaterThan(1);
  const won=await j.raw();
  expect(won).toMatchObject({coins:before.coins+40,collected:before.collected,abilities:kit,room:chasm072});
  expect(won.bosses.filter((id:string)=>id==='leopard')).toHaveLength(1);
  await j.snapshot(info,'073-actual-victory');
  await refillHearts(page);
  await returnPeak073(j);
  await resume069(page,j);await feet(j,chasm072,11);
  expect(await j.raw()).toEqual(won);
  // Replay the real hatch from the last safe deck; fight and reward are absent.
  await j.fixture(chasm072,74.5,4);await j.tick(12);
  await enterPeak073(j);
  expect(await peakState(page)).toMatchObject({locked:false,boss:null,shutter:false,campGeometry:true,campLocked:false});
  expect(await j.raw()).toEqual(won);
});

test('Пик: обычная гибель не записывает победу и возвращает на сухой привал',async({page})=>{
  const j=await boot(page,peak073,1,1,1,{flags:peakProof,abilities:chasmAbilities});
  await feet(j,peak073,14);
  await j.walk(151.8,.22);
  expect(await peakState(page)).toMatchObject({locked:true,boss:{awake:true}});
  await page.evaluate(()=>{
    const w=window as unknown as W;
    for(let n=0;n<7000&&(w.__game.scene as Play).save.deaths===0;n++)w.__game.update();
  });
  await j.tick(180);
  expect(await j.read()).toMatchObject({room:peak073,f:14,g:true,wet:false,hp:5,deaths:1});
  expect(await peakState(page)).toMatchObject({locked:false,boss:{awake:false},shutter:false});
  expect((await j.raw()).flags[leopard073]).toBeUndefined();
});

for(const old of ['flag','list'] as const)test('Пик: старый формат победы '+old+' не создаёт барса и не выдаёт новый кошель',async({page})=>{
  const j=await boot(page,peak073,1,1,1,{
    flags:{...peakProof,...(old==='flag'?{[leopard073]:1}:{})},abilities:chasmAbilities,
    bosses:old==='list'?[...originals.bosses,'leopard']:originals.bosses,
  });
  await feet(j,peak073,14);
  const before=await j.raw();
  await j.walk(152);await feet(j,peak073,14);
  expect(await peakState(page)).toMatchObject({locked:false,boss:null,shutter:false,campGeometry:true,campLocked:false});
  await returnPeak073(j);
  await enterPeak073(j);
  await resume069(page,j);await feet(j,peak073,14);
  expect(await j.raw()).toEqual(before);
});

for(const absent of ['rescue','report','hook'] as const)test('Пик: обе стороны и Continue без '+absent,async({page})=>{
  const flags={...peakProof,
    ...(absent==='rescue'?{[saved069]:0}:absent==='report'?{[sent070]:0}:{})};
  const abilities=absent==='hook'?originals.abilities:chasmAbilities;
  const j=await boot(page,peak073,1,1,1,{flags,abilities});
  const fallback=absent==='rescue'?winch069:absent==='hook'?'p_shrine':chasm072;
  expect((await j.read()).room).toBe(fallback);
  const old=await j.raw();
  expect(old).toMatchObject({room:fallback,saveId:fallback,coins:originals.coins,collected:originals.collected,abilities});
  await j.fixture(chasm072,74.5,4);await j.tick(12);await feet(j,chasm072,4);
  expect(await j.preview()).toBeUndefined();
  await j.keys([jump],17,1);await j.keys([jump],15,38);await feet(j,chasm072,4);
  await j.fixture(peak073,164.5,31);await j.tick(12);await feet(j,peak073,31);
  expect(await j.preview()).toBeUndefined();
  await j.keys([down,jump],2,29);await feet(j,peak073,33);
  expect((await j.raw()).flags[leopard073]).toBeUndefined();
  expect((await j.raw()).coins).toBe(old.coins);
});

const observatory074='p_star',farhodQuest074='q:observatory';
async function peakStarHeight074(j:J) {
  await j.walk(191.5);await feet(j,peak073,14);
  await j.keys([jump],35,12);await feet(j,peak073,12);
  await j.walk(193.5);
  await j.keys([jump],6);await j.keys([right,jump],27,35);await feet(j,peak073,11);
  await j.walk(206.8);
}
async function enterObservatory074(j:J){
  await peakStarHeight074(j);
  expect(await j.preview()).toBe(observatory074);
  await until(j,right,s=>s.room===observatory074);
  await j.tick(14);await feet(j,observatory074,45);
}
async function farhodFloor074(j:J){
  await j.walk(44.5);await feet(j,observatory074,45);
  await j.keys([jump],36,12);await feet(j,observatory074,43);
  await j.walk(47.6);
  await j.keys([jump],6);await j.keys([right,jump],21,35);await feet(j,observatory074,42);
  await j.walk(56.5);
}
async function leaveObservatory074(j:J){
  await j.walk(47.5);await j.tick(20);await feet(j,observatory074,43);
  await j.walk(42.5);await j.tick(20);await feet(j,observatory074,45);
  await j.walk(32.5);
  expect(await j.preview()).toBe(peak073);
  await until(j,left,s=>s.room===peak073);await j.tick(12);await feet(j,peak073,11);
}
async function sceneDialog074(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const m=p.modal as {i?:number;script?:Array<{text:string}>}|null;
    return m?.script?{line:m.i,length:m.script.length,text:m.script[m.i??0]?.text}:null;
  });
}
async function observatoryNativeUnopenedShaft152(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [40,41,42,43,44].every(y=>p.map.get(89,y)===0)&&
      [43,44,45,46].every(x=>p.map.get(x,17)===0)&&
      p.map.solids.some(s=>s.active&&!s.oneWay&&s.x===43*16&&s.y===17*16&&s.w===4*16&&s.h===16)&&
      [73,74,75,76].every(x=>p.map.get(x,67)===1);
  });
}
async function finishScene074(page:Page,j:J){
  const m=await sceneDialog074(page);
  expect(m).not.toBeNull();
  for(let i=m!.line!;i<m!.length;i++){
    expect((await sceneDialog074(page))?.line).toBe(i);
    await j.tick(12);await j.keys(['Enter'],1,2);await j.keys(['Enter'],1,2);
  }
  expect(await sceneDialog074(page)).toBeNull();
}

test('Обсерватория: победа старым списком, взаимный стык и добровольное поручение только после последней реплики',async({page},info)=>{
  const j=await boot(page,peak073,1,1,1,{flags:peakProof,abilities:chasmAbilities,bosses:[...originals.bosses,'leopard']});
  const before=await j.raw();
  expect(before.flags[leopard073]).toBeUndefined();
  expect(before.bosses).toContain('leopard');
  await feet(j,peak073,14);
  expect(await peakState(page)).toMatchObject({boss:null,starGeometry:true,starLocked:false});
  await enterObservatory074(j);
  expect(await j.preview()).toBe(peak073);
  expect(await observatoryNativeUnopenedShaft152(page)).toBe(true);
  await farhodFloor074(j);
  await j.snapshot(info,'074-dome-and-farhod');
  expect(await sceneDialog074(page)).toBeNull(); // No forced meeting on entry.
  expect((await j.raw()).flags[farhodQuest074]).toBeUndefined();
  await j.keys([up],1,18);
  await page.waitForFunction(()=>!!((window as unknown as W).__game.scene as Play).modal);
  expect(await sceneDialog074(page)).toMatchObject({line:0,length:3});
  await j.keys(['Enter'],1,2);await j.keys(['Enter'],1,12);
  expect(await sceneDialog074(page)).toMatchObject({line:1,text:expect.stringMatching(/ставня.+линз/iu)});
  await j.keys(['Enter'],1,2);await j.keys(['Enter'],1,12);
  expect(await sceneDialog074(page)).toMatchObject({line:2,text:expect.stringMatching(/ответят на тёплый свет/iu)});
  expect((await j.raw()).flags[farhodQuest074]).toBeUndefined();
  await j.snapshot(info,'074-gallery-connected-without-claiming-beacon');
  await resume069(page,j);await feet(j,peak073,14);
  expect((await j.raw()).flags[farhodQuest074]).toBeUndefined();
  await enterObservatory074(j);
  await farhodFloor074(j);
  await j.keys([up],1,18);
  await page.waitForFunction(()=>!!((window as unknown as W).__game.scene as Play).modal);
  await finishScene074(page,j);
  const done=await j.raw();
  expect(done).toMatchObject({abilities:chasmAbilities,coins:before.coins,collected:before.collected,saveId:peak073,
    flags:{...before.flags,[farhodQuest074]:1}});
  for(const key of ['p_observatory_shutter','p_observatory_beacon','design:lens'])expect(done.flags[key]).toBeUndefined();
  await leaveObservatory074(j);
  await resume069(page,j);await feet(j,peak073,14);
  expect(await j.raw()).toEqual(done);
  expect((await peakState(page)).boss).toBeNull();
});

test('Обсерватория: старый флаг открывает обе стороны, опциональное поручение не стартует без Света',async({page})=>{
  const abilities=chasmAbilities.filter(a=>a!=='light');
  const j=await boot(page,peak073,1,1,1,{flags:{...peakProof,[leopard073]:1},abilities,bosses:originals.bosses});
  const before=await j.raw();
  expect(before.bosses).not.toContain('leopard');
  await feet(j,peak073,14);
  await enterObservatory074(j);
  await farhodFloor074(j);
  await j.keys([up],1,18);
  await page.waitForFunction(()=>!!((window as unknown as W).__game.scene as Play).modal);
  await finishScene074(page,j);
  expect((await j.raw()).flags[farhodQuest074]).toBeUndefined();
  expect(await observatoryNativeUnopenedShaft152(page)).toBe(true);
  await leaveObservatory074(j);
});

test('Обсерватория: невыигранный Пик закрыт в обе стороны, старый адрес возвращает на Пик',async({page})=>{
  const j=await boot(page,observatory074,1,1,1,{flags:peakProof,abilities:chasmAbilities});
  await feet(j,peak073,14);
  expect(await j.raw()).toMatchObject({room:peak073,saveId:peak073,abilities:chasmAbilities});
  await peakStarHeight074(j);
  expect(await peakState(page)).toMatchObject({locked:false,starGeometry:true,starLocked:true});
  expect(await j.preview()).toBeUndefined();
  await j.keys([right],45,18);await feet(j,peak073,11);
  await j.fixture(observatory074,32.5,45);await j.tick(8);
  expect(await j.preview()).toBeUndefined();
  await j.keys([left],45,18);await feet(j,observatory074,45);
  expect(await observatoryNativeUnopenedShaft152(page)).toBe(true);
});

test('Обсерватория: одна лампа без Нити не создаёт поручения и не меняет старый архивный прогресс',async({page})=>{
  const abilities=originals.abilities;
  const j=await boot(page,observatory074,1,1,1,{flags:{...peakProof,[leopard073]:1},abilities});
  expect((await j.read()).room).toBe(hookRoom);
  // Old room address cannot validly arrive here without Hook. This position
  // is only for the negative NPC test; normal traversal uses no fixture.
  await j.fixture(observatory074,32.5,45);await j.tick(10);
  await farhodFloor074(j);
  await j.keys([up],1,18);
  await page.waitForFunction(()=>!!((window as unknown as W).__game.scene as Play).modal);
  await finishScene074(page,j);
  expect(await j.raw()).toMatchObject({abilities,coins:originals.coins,collected:originals.collected});
  expect((await j.raw()).flags[farhodQuest074]).toBeUndefined();
});

const eaves075='p_star_eaves',thread075='KeyC';
async function enterEaves075(j:J){
  await farhodFloor074(j);
  await j.walk(83.1);await feet(j,observatory074,45);
  expect(await j.preview()).toBe(eaves075);
  await until(j,right,s=>s.room===eaves075);
  await j.tick(14);await feet(j,eaves075,11);
}
async function backFromEaves075(j:J){
  await until(j,left,s=>s.room===observatory074);
  await j.tick(12);await feet(j,observatory074,45);
  await j.walk(80.3);
  await j.keys([jump],36,10);await feet(j,observatory074,43);
  await j.walk(78.4);
  await j.keys([jump,left],26,26);await feet(j,observatory074,42);
  await j.walk(72.5);
}
async function eavesState075(page:Page) {
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return {
      aim:p.player.aimAnchor(p)?.x===undefined?null:p.player.aimAnchor(p)!.x/16,
      target:p.player.state==='hook'?p.player.hookTarget!.x/16:null,
      marker:p.def.ents?.some(e=>e.type==='observatory'&&e.part==='marker'),
      galleryOpen:[6,7,8,9,10].every(y=>p.map.get(59,y)===0),
      futureStone:[43,44,45,46].every(x=>p.map.get(x,50)===1),
    };
  });
}
async function toEavesLaunch075(j:J){
  await until(j,right,s=>s.room===eaves075&&s.x>11.05&&s.f===11);
  await j.tick(5);
  await feet(j,eaves075,11);
}
async function catchAndRecover075(j:J){
  await feet(j,eaves075,16);
  for(let i=0;i<22;i++){
    const {x}=await j.read();if(x>=11.65&&x<=12.35)break;
    await j.keys([x<12?right:left],x<12?9:4,7);
  }
  expect(Math.abs((await j.read()).x-12)).toBeLessThan(.52);
  await j.keys([jump],38,8);await feet(j,eaves075,14);
  await j.keys([jump],40,8);await feet(j,eaves075,11);
}

test('Карниз купола: из Пика через оба кольца, сухой возврат через Обсерваторию и Continue',async({page},info)=>{
  const j=await boot(page,peak073,1,1,1,{flags:peakProof,abilities:chasmAbilities,bosses:[...originals.bosses,'leopard']});
  const before=await j.raw();
  await enterObservatory074(j);await enterEaves075(j);
  await toEavesLaunch075(j);
  const aim=await eavesState075(page);
  expect(aim).toMatchObject({aim:15.5,galleryOpen:true,futureStone:true,marker:true});
  await j.snapshot(info,'075-two-rings-and-catch');
  await j.keys([right,up,thread075],1,5);
  expect((await eavesState075(page)).target).toBe(15.5);
  await j.keys([right,up,thread075],1,9);
  for(let i=0;i<7&&(await eavesState075(page)).target!==21.5;i++)await j.keys([right,up],2);
  expect((await eavesState075(page)).target).toBe(21.5);
  for(let i=0;i<20&&(await j.read()).x<44.5;i++)await j.keys([right],20);
  await j.tick(8);await feet(j,eaves075,11);
  expect((await j.read()).x).toBeGreaterThan(44);
  // 123 opens only the east Gallery mouth. The separate southern Vane
  // aperture remains stone and the independently measured catch still works.
  await until(j,right,s=>s.x>=54.25);
  await feet(j,eaves075,11);
  expect(await eavesState075(page)).toMatchObject({galleryOpen:true,futureStone:true,marker:true});
  expect((await j.read()).x).toBeGreaterThan(52);
  await j.snapshot(info,'075-backed-marker-under-new-gallery-mouth');
  await j.walk(30.6,.35);
  await j.keys([left],33,15);await catchAndRecover075(j);
  await backFromEaves075(j);
  await leaveObservatory074(j);
  await resume069(page,j);await feet(j,peak073,14);
  expect(await j.raw()).toMatchObject({saveId:peak073,flags:before.flags,bosses:before.bosses,abilities:before.abilities,coins:before.coins,collected:before.collected});
  for(const key of [farhodQuest074,'p_observatory_shutter','p_observatory_beacon','design:lens'])
    expect((await j.raw()).flags[key]).toBeUndefined();
});

test('Карниз купола: старый адрес без Нити не выдаёт её; промах ловит настил и стык остаётся обратимым',async({page})=>{
  const j=await boot(page,eaves075,1,1,1,{flags:{...peakProof,[leopard073]:1},abilities:originals.abilities});
  expect((await j.read()).room).toBe(hookRoom);
  expect(await j.raw()).toMatchObject({room:hookRoom,saveId:hookRoom,abilities:originals.abilities,coins:originals.coins});
  // Impossible old return position is negative-only: the protagonist never
  // receives a Thread. Both subsequent seams and all movement are native.
  await j.fixture(observatory074,86.5,45);await j.tick(10);
  await until(j,right,s=>s.room===eaves075);await j.tick(12);
  await until(j,right,s=>s.x>15.9);await j.tick(25);
  expect(await eavesState075(page)).toMatchObject({aim:null,target:null,galleryOpen:true,futureStone:true});
  await catchAndRecover075(j);
  await backFromEaves075(j);
  expect((await j.raw()).abilities).toEqual(originals.abilities);
});

const scree076='p_scree',turn076='p_turn';
const screeKit=[...originals.abilities,'hook'];

const postalDrop076=(j:J,n=31)=>j.keys([down,jump],2,n);
const postalHop076=(j:J)=>j.keys([jump],33,10);

async function postalTurn076(j:J,x:number){
  await feet(j,turn076,5);
  await descendTurn(j); // Verified Board floor and upper shaft remain unchanged.
  await j.walk(86.5,.17);await j.tick(28);await feet(j,turn076,65);
  await j.walk(85.5);await postalDrop076(j);await feet(j,turn076,68);
  await j.walk(82.5);
  for(const f of [71,74,77,80,83,86,89,92,95,98]){await postalDrop076(j);await feet(j,turn076,f);}
  await j.walk(x);await postalDrop076(j);await feet(j,turn076,100);
}

function shield076(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const shield=p.ents.find(e=>'period' in e&&e.w===96);
    const mailbagGate=p.ents.find(e=>'flag'in e&&e.flag==='design:discover_p_mailbag'&&e.x===13*16&&e.y===0) as unknown as {solid:{active:boolean};isOpen(p:Play):boolean}|undefined;
    return {py:p.player.bottom/16,sy:shield?shield.y/16:0,target:p.player.hookTarget,
      ringOnScreen:392-p.cam.y>=12&&392-p.cam.y<p.cam.viewH&&360>p.cam.x&&360<p.cam.x+p.cam.viewW,
      future:(p.map.get(44,118)===0&&[13,14,15,16].every(x=>p.map.get(x,0)===0)&&mailbagGate?.solid.active===true&&!mailbagGate.isOpen(p)&&p.map.solidRect(13*16+1,1,4*16-2,14))};
  });
}

async function returnScree076(j:J){
  await j.walk(8.5);
  for(const f of [37,34,31,28,25,22,19,16]){await postalHop076(j);await feet(j,scree076,f);}
  await j.keys([right,jump],26,15);await feet(j,scree076,13);
  await j.walk(44.5);
  for(const f of [10,7,4]){await postalHop076(j);await feet(j,scree076,f);}
  await j.keys([jump],17,1);await j.keys([jump],16,38);await feet(j,turn076,98);
}

test('Подвижная осыпь: d554/d555, промах мимо кольца, живой щит, верхний зацеп и сухой возврат',async({page},info)=>{
  const j=await boot(page,turn076,1,1,1,{flags:peakProof,bosses:[...originals.bosses,'leopard'],abilities:screeKit});
  const before=await j.raw();
  await postalTurn076(j,74.5);
  await postalDrop076(j,55);await feet(j,scree076,4);
  await j.snapshot(info,'076-reciprocal-roof-d554');
  await j.walk(40);await j.tick(30);await feet(j,scree076,13);
  await j.walk(11.55,.12);await j.tick(70);await feet(j,scree076,39);
  await j.walk(14.5);await j.keys([up,'KeyC'],1,32);
  expect((await shield076(page)).target).toBeNull();
  await j.snapshot(info,'076-safety-net');
  for(let n=0;n<180&&(await shield076(page)).sy<36.6;n++)await j.tick(1);
  await j.walk(20);
  for(let n=0;n<360;n++){
    const r=await shield076(page);
    if(r.py===r.sy)break;
    if((await j.read()).g&&r.py===39)await j.keys([jump],15);else await j.tick(1);
  }
  expect((await shield076(page)).py).toBe((await shield076(page)).sy);
  await j.walk(22.25,.24);
  for(let n=0;n<360&&(await shield076(page)).sy>33.12;n++)await j.tick(1);
  expect((await shield076(page)).py).toBe((await shield076(page)).sy);
  expect((await shield076(page)).ringOnScreen).toBe(true);
  await j.snapshot(info,'076-shield-upper-mark');
  await j.keys([jump],12);await j.keys([up,'KeyC'],1);
  expect((await shield076(page)).target).toMatchObject({x:360,y:392});
  await j.tick(58);await feet(j,scree076,28);
  await j.snapshot(info,'076-ring-landing');
  await j.walk(27);await postalDrop076(j);await feet(j,scree076,31);
  await postalHop076(j);await feet(j,scree076,28);
  expect((await shield076(page)).future).toBe(true);
  await j.walk(22.5);await postalDrop076(j,45);await j.walk(15.5);await j.tick(35);await feet(j,scree076,39);
  await returnScree076(j);
  await j.snapshot(info,'076-reciprocal-return-d555');
  await j.walk(82.5);
  for(const f of [95,92,89,86,83,80,77,74,71]){await postalHop076(j);await feet(j,turn076,f);}
  await j.walk(84.5);await postalHop076(j);await feet(j,turn076,68);
  await j.walk(86.5);await postalHop076(j);await feet(j,turn076,65);
  await j.keys([jump],14);await j.keys([left,jump],22,25);await feet(j,turn076,62);
  await j.walk(80.5);
  const end=await j.raw();
  expect(end).toEqual(before);
});

test('Подвижная осыпь: смещённый d639 спускается с настоящей площадки, но не возвращает наверх',async({page},info)=>{
  const j=await boot(page,turn076,1,1,1,{flags:{...peakProof,[leopard073]:1},abilities:screeKit});
  await postalTurn076(j,83.5);
  await postalDrop076(j,52);await feet(j,scree076,9);
  expect((await j.read()).x).toBeGreaterThan(52);
  await j.keys([jump],17,1);await j.keys([jump],20,48);await feet(j,scree076,9);
  await j.snapshot(info,'076-one-way-offset');
  await j.walk(48.5);await j.tick(35);
  const end=await j.read();
  expect(end).toMatchObject({room:scree076,g:true,wet:false,hp:5});
  expect(end.f).toBeGreaterThan(0);
});

for(const missing of ['leopard','hook'] as const)test('Подвижная осыпь: обе створки и старый адрес закрыты без '+missing,async({page})=>{
  const j=await boot(page,scree076,1,1,1,{
    flags:{...peakProof,...(missing==='hook'?{[leopard073]:1}:{})},abilities:missing==='hook'?originals.abilities:screeKit,
  });
  await feet(j,turn076,5);
  expect(await j.raw()).toMatchObject({room:turn076,saveId:turn076,coins:73,collected:originals.collected});
  // Old incompatible slot already recovered; this separate facing probe
  // verifies each real collider without treating fixture placement as transit.
  for(const x of [74.5,83.5]){
    await j.fixture(turn076,x,100);await j.tick(8);await feet(j,turn076,100);
    await postalDrop076(j,50);
    const stopped=await j.read();
    expect(stopped).toMatchObject({room:turn076,g:true,wet:false,hp:5,deaths:0});
    expect([100,101]).toContain(stopped.f); // The near tread or the closed gate, never a transition.
    expect(await page.evaluate(()=>{
      const p=(window as unknown as W).__game.scene as Play;
      return p.map.solids.filter(q=>!q.oneWay&&q.y===101*16&&q.active).map(q=>q.x/16);
    })).toEqual([73,82]);
  }
  await j.fixture(scree076,44.5,4);await j.tick(8);
  await j.keys([jump],17,1);await j.keys([jump],20,40);await feet(j,scree076,4);
  expect((await shield076(page)).future).toBe(true);
});

const basket077='t_basket',postalFlag077='design:post';
function basketState077(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const b=p.ents.find(e=>'delivered' in e&&'deck' in e) as
      {delivered:boolean;deck:{x:number;y:number};cx:number}|undefined;
    return {x:b?b.deck.x/16:null,f:b?b.deck.y/16:null,ring:b?b.cx/16:null,delivered:b?.delivered,
      sealed:[6,7,8,9,10].every(y=>p.map.solidRect(0,y*16,8,8)),
      reedsMouth:[13,14,15,16].every(x=>p.map.get(x,50)===0),
      reedsLocked:p.map.solids.find(s=>!s.oneWay&&s.x===13*16&&s.y===50*16&&s.w===4*16&&s.h===16)?.active};
  });
}
async function upperToPostal077(page:Page,j:J){
  await feet(j,scree076,4);
  await j.walk(40);await j.tick(30);await feet(j,scree076,13);
  await j.walk(11.55,.12);await j.tick(70);await feet(j,scree076,39);
  for(let n=0;n<180&&(await shield076(page)).sy<36.6;n++)await j.tick(1);
  await j.walk(20);
  for(let n=0;n<360;n++){
    const r=await shield076(page);
    if(r.py===r.sy)break;
    if((await j.read()).g&&r.py===39)await j.keys([jump],15);else await j.tick(1);
  }
  await j.walk(22.25,.24);
  for(let n=0;n<360&&(await shield076(page)).sy>33.12;n++)await j.tick(1);
  expect((await shield076(page)).py).toBe((await shield076(page)).sy);
  await j.keys([jump],12);await j.keys([up,'KeyC'],1);
  expect((await shield076(page)).target).toMatchObject({x:360,y:392});
  await j.tick(58);await feet(j,scree076,28);
  await j.walk(27.2);
  for(const f of [31,34,37,40,43,46,49,52,55,58]){await postalDrop076(j);await feet(j,scree076,f);}
  await j.walk(45);
  for(let f=61;f<=115;f+=3){await postalDrop076(j);await feet(j,scree076,f);}
}
async function intoBasket077(j:J){
  await j.walk(45);await postalDrop076(j,58);await feet(j,basket077,4);
  for(const f of [7,10]){await postalDrop076(j,28);await feet(j,basket077,f);}
  await j.walk(62.5);await feet(j,basket077,11);
}
async function boarding077(page:Page,j:J){
  await j.walk(61.3);await feet(j,basket077,11);
  await j.keys([left,'KeyC'],1);
  await page.waitForFunction(()=>
    (((window as unknown as W).__game.scene as Play).player.hookTarget?.x??0)/16===56.5);
  for(let i=0;i<16&&(await basketState077(page)).x===50;i++)await j.tick(4);
  await feet(j,basket077,9);
}
async function returnWithDeck077(j:J){
  await j.walk(58.2);await feet(j,basket077,14);
  await j.keys([jump],36,12);await feet(j,basket077,12);
  await j.keys([jump],6);await j.keys([right,jump],17,23);await feet(j,basket077,11);
  await j.walk(75.5);
  for(const f of [10,7,4]){await j.keys([jump],39,12);await feet(j,basket077,f);}
  await j.keys([jump],17,1);await j.keys([jump],18,37);await feet(j,scree076,115);
}

test('Плетёная почта: с Осыпи через люк, настоящая поездка и одно сохранённое снятие задвижки',async({page},info)=>{
  const j=await boot(page,scree076,1,1,1,{flags:peakProof,bosses:[...originals.bosses,'leopard'],abilities:screeKit});
  const before=await j.raw();
  await upperToPostal077(page,j);await intoBasket077(j);
  expect(await basketState077(page)).toMatchObject({sealed:true,delivered:false});
  await j.snapshot(info,'077-east-hook');
  await boarding077(page,j);
  expect((await j.raw()).flags[postalFlag077]).toBeUndefined();
  await j.tick(80);await feet(j,basket077,9);
  expect(await basketState077(page)).toMatchObject({x:38,delivered:true,sealed:true});
  await j.snapshot(info,'077-docked-platform');
  for(let i=0;i<15&&(await j.read()).x>40.6;i++)await j.keys([left],3);
  await j.tick(6);await feet(j,basket077,9);
  await j.keys([jump],5);await j.keys([left,jump],33,25);await feet(j,basket077,11);
  await j.walk(33.5);await j.keys([up],1,12);
  const earned=await j.raw();
  expect(earned.flags[postalFlag077]).toBe(1);
  expect(earned).toMatchObject({coins:before.coins,bosses:before.bosses,abilities:before.abilities,collected:before.collected,saveId:scree076});
  // The persisted latch is immediate; the native shutter collider stays until 20+ opening ticks.
  for(let n=0;n<10&&(await basketState077(page)).sealed;n++)await j.tick(4);
  expect(await basketState077(page)).toMatchObject({sealed:false,reedsMouth:true,reedsLocked:false});
  await j.keys([up],1,5);
  expect(await j.raw()).toEqual(earned);
  await j.walk(42.5);await feet(j,basket077,14);
  await returnWithDeck077(j);
  await resume069(page,j);await feet(j,scree076,4);
  expect(await j.raw()).toMatchObject({saveId:scree076,flags:{[postalFlag077]:1},coins:before.coins,abilities:before.abilities});
});

test('Плетёная почта: ранний сход не снимает задвижку; сухой возврат и Continue',async({page})=>{
  // First carry is native, starting from an old legitimate imported Basket checkpoint.
  const j=await boot(page,basket077,1,1,1,{flags:{...peakProof,[leopard073]:1},abilities:screeKit});
  await feet(j,basket077,4);
  for(const f of [7,10]){await postalDrop076(j,28);await feet(j,basket077,f);}
  await j.walk(62.5);
  await boarding077(page,j);
  await j.keys([right],68,20);await feet(j,basket077,14);
  expect(await basketState077(page)).toMatchObject({delivered:false,sealed:true});
  expect((await j.raw()).flags[postalFlag077]).toBeUndefined();
  await returnWithDeck077(j);
  await resume069(page,j);await feet(j,basket077,4);
  expect((await j.raw()).flags[postalFlag077]).toBeUndefined();
});

test('Плетёная почта: старый адрес без победы возвращает на Оборотную площадку без подарков',async({page})=>{
  const j=await boot(page,basket077,1,1,1,{flags:peakProof,abilities:screeKit});
  await feet(j,turn076,5);
  expect(await j.raw()).toMatchObject({room:turn076,saveId:turn076,coins:originals.coins,collected:originals.collected,abilities:screeKit});
  expect((await j.raw()).flags[postalFlag077]).toBeUndefined();
});

const survey078='t_survey_lookout',quest078='q:tugai_survey',near078='t_survey_bridge',far078='t_survey_reeds';
async function surveyFork078(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return {west:[40,41,42,43,44].every(y=>p.map.get(0,y)===1),
      forkMouth:[43,44,45,46].every(x=>p.map.get(x,67)===0),
      forkGate:p.map.solids.find(g=>!g.oneWay&&g.x===43*16&&g.y===67*16&&g.w===4*16&&g.h===16)?.active,
      shutter:p.map.solids.find(g=>!g.oneWay&&g.x===119*16&&g.y===40*16)?.active,toasted:p.toast?.text};
  });
}
async function surveyFromBasket078(j:J){
  await j.walk(2.75,.2);
  await until(j,left,s=>s.room===survey078);await j.tick(14);
  await feet(j,survey078,45);
}
async function surveyToBasket078(j:J){
  await j.walk(117.3,.18);
  await until(j,right,s=>s.room===basket077);await j.tick(14);
  await feet(j,basket077,11);
}
async function surveyRise078(j:J){
  await j.walk(96.5);
  for(const f of [42,39,36,33]){await postalHop076(j);await feet(j,survey078,f);}
  await j.walk(56.5);
  for(const f of [31,28,25]){await postalHop076(j);await feet(j,survey078,f);}
}
async function surveyFall078(j:J){
  for(const f of [28,31,33]){await postalDrop076(j);await feet(j,survey078,f);}
  await j.walk(96.5);
  for(const f of [36,39,42,45]){await postalDrop076(j);await feet(j,survey078,f);}
}

test('Два створа: открыть почтовый ход настоящей поездкой, записать обе точки старого задания, вернуться и продолжить',async({page},info)=>{
  const j=await boot(page,basket077,1,1,1,{flags:{...peakProof,[quest078]:1},bosses:[...originals.bosses,'leopard'],abilities:screeKit});
  await feet(j,basket077,4);
  for(const f of [7,10]){await postalDrop076(j,28);await feet(j,basket077,f);}
  await j.walk(62.5);await boarding077(page,j);
  await j.tick(80);await feet(j,basket077,9);
  for(let i=0;i<15&&(await j.read()).x>40.6;i++)await j.keys([left],3);
  await j.tick(6);await feet(j,basket077,9);
  await j.keys([jump],5);await j.keys([left,jump],33,25);await feet(j,basket077,11);
  await j.walk(33.5);await j.keys([up],1,24);
  const opening=await j.raw();
  expect(opening.flags).toMatchObject({[postalFlag077]:1,[quest078]:1});
  expect(await basketState077(page)).toMatchObject({sealed:false,reedsMouth:true,reedsLocked:false});
  await surveyFromBasket078(j);
  await j.walk(106.5);await j.keys([up],1,7);
  const near=await j.raw();
  expect(near.flags).toMatchObject({[postalFlag077]:1,[quest078]:1,[near078]:1});
  expect(near.flags[far078]).toBeUndefined();
  expect((await surveyFork078(page)).toasted).toContain('корня');
  await j.snapshot(info,'078-near-sight-root');
  await j.keys([up],1,8);expect(await j.raw()).toEqual(near);
  await surveyRise078(j);await j.keys([jump],2);await j.keys([up],1,45);
  await feet(j,survey078,25);
  expect((await j.raw()).flags[far078]).toBeUndefined();
  await j.keys([up],1,8);
  const won=await j.raw();
  expect(won.flags).toMatchObject({[postalFlag077]:1,[quest078]:1,[near078]:1,[far078]:1});
  expect(won).toMatchObject({coins:opening.coins,abilities:opening.abilities,bosses:opening.bosses,collected:opening.collected});
  // The bottom gate does not update its collider from this distant high ledge.
  // The new native Fork spec physically walks to the grate and crosses after both observations.
  expect(await surveyFork078(page)).toMatchObject({west:false,forkMouth:true,shutter:false,toasted:expect.stringContaining('Птица')});
  await j.snapshot(info,'078-high-sight-nests');
  await j.keys([up],1,8);expect(await j.raw()).toEqual(won);
  await surveyFall078(j);await surveyToBasket078(j);
  await j.snapshot(info,'078-reciprocal-return');
  await resume069(page,j);await feet(j,basket077,4);expect(await j.raw()).toEqual(won);
});

test('Два створа: легальный почтовый адрес без карты не запускает задание, оба настила и возврат доступны',async({page},info)=>{
  const j=await boot(page,survey078,1,1,1,{flags:{...peakProof,[leopard073]:1,[postalFlag077]:1},abilities:screeKit});
  await feet(j,survey078,45);
  const postal=await j.raw();
  expect(postal).toMatchObject({room:survey078,saveId:survey078});
  await j.walk(106.5);await j.keys([up],1,8);
  expect((await surveyFork078(page)).toasted).toContain('Сначала возьми полевую карту');
  await surveyRise078(j);await j.keys([up],1,8);
  expect((await surveyFork078(page)).toasted).toContain('Сначала возьми полевую карту');
  expect((await j.read()).flags[quest078]).toBeUndefined();
  expect((await j.read()).flags[near078]).toBeUndefined();expect((await j.read()).flags[far078]).toBeUndefined();
  expect((await j.read()).coins).toBe(postal.coins);
  await j.snapshot(info,'078-visitor-no-borrowed-quest');
  await surveyFall078(j);await surveyToBasket078(j);
  expect(await j.raw()).toEqual(postal);
});

test('Два створа: старый адрес без почты и карты восстанавливается на почте, створки остаются закрытыми',async({page})=>{
  // Quest acceptance is independent and never substitutes for the postal latch.
  const j=await boot(page,survey078,1,1,1,{flags:{...peakProof,[leopard073]:1,[quest078]:-1},abilities:screeKit});
  await feet(j,basket077,4);
  const recovered=await j.raw();
  expect(recovered).toMatchObject({room:basket077,saveId:basket077,coins:73,abilities:screeKit,collected:originals.collected,
    flags:{[quest078]:-1}});
  expect(recovered.flags[postalFlag077]).toBeUndefined();
  // Independent closed-face probe after checking actual Continue recovery.
  await j.fixture(basket077,3.5,11);await j.tick(8);
  await j.keys([left],85,12);await feet(j,basket077,11);
  expect(await basketState077(page)).toMatchObject({sealed:true,reedsMouth:true,reedsLocked:false});
  expect(await j.preview()).not.toBe(survey078);
  await j.fixture(survey078,116.5,45);await j.tick(10);
  await j.keys([right],85,12);await feet(j,survey078,45);
  expect(await surveyFork078(page)).toMatchObject({west:false,forkMouth:true,forkGate:true,shutter:true});
  expect(await j.preview()).not.toBe(basket077);
  expect(await j.raw()).toEqual(recovered);
});

const camp079='t_camp',rangerRoute079='t_survey_route';
async function campStone079(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const join=p.ents.find(e=>'flag'in e&&e.flag==='all:design:discover_t_whisper,ab:swim'&&e.x===13*16&&e.y===16*16) as unknown as {solid:{active:boolean};isOpen(p:Play):boolean}|undefined;
    const allowed=p.has('swim')&&p.save.flags['design:discover_t_whisper']===1;
    return [43,44,45,46].every(x=>p.map.get(x,50)===0)&&[13,14,15,16].every(x=>p.map.get(x,16)===0)&&!!join&&join.isOpen(p)===allowed&&join.solid.active!==allowed; // Real Swamp mouth plus strict new Whisper grate.
  });
}

async function lookoutCampGate079(j:J){
  await j.walk(96.5);
  for(const f of [42,39,36,33]){await postalHop076(j);await feet(j,survey078,f);}
  await j.walk(22.5);
  for(const f of [36,39,42,45]){await postalDrop076(j);await feet(j,survey078,f);}
  await j.walk(3.2);
}

async function campClimb079(j:J){
  await feet(j,camp079,28);await j.walk(72.5);
  for(const [next,f] of [[69.5,25],[67.5,22],[65.5,19],[63.5,16],[61.5,13]]){
    await j.keys([jump],36,13);await feet(j,camp079,f);await j.walk(next);await feet(j,camp079,f);
  }
  await j.keys([jump],6);await j.keys([jump,left],29,23);await feet(j,camp079,11);
  await j.walk(49.5);
}

async function campDescent079(j:J){
  await j.walk(63.5);await feet(j,camp079,13);
  for(const [x,f] of [[63.5,16],[67.4,19],[69.6,22],[72.2,25]]){
    await j.walk(x);await j.keys([down,jump],2,24);await feet(j,camp079,f);
  }
  await j.walk(86.5);await feet(j,camp079,28);
}

async function campReadMap079(page:Page,j:J){
  await j.keys([up],1,15);
  await page.waitForFunction(()=>!!((window as unknown as W).__game.scene as Play).modal);
  expect(await sceneDialog074(page)).toMatchObject({line:0,length:2});
}

test('Кордон: вход только по почтовой отметке, отдых, прерванная и полная карта, обратный створ',async({page},info)=>{
  const j=await boot(page,survey078,1,1,1,{flags:{...peakProof,[leopard073]:1,[postalFlag077]:1},abilities:screeKit});
  const before=await j.raw();await feet(j,survey078,45);
  await lookoutCampGate079(j);
  expect(await j.preview()).toBe(camp079);
  await until(j,left,s=>s.room===camp079);await j.tick(12);await feet(j,camp079,28);
  expect((await j.read()).flags[quest078]).toBeUndefined();
  expect(await campStone079(page)).toBe(true);
  await j.keys([right],45,10);await feet(j,camp079,28);
  expect(await j.preview()).toBeUndefined();
  await campClimb079(j);
  await j.snapshot(info,'079-arzu-and-map-table');
  expect(await sceneDialog074(page)).toBeNull(); // Passing the table does not start the map.
  await j.walk(24.5);await feet(j,camp079,11);
  await j.keys([up],1,12);
  expect(await j.raw()).toMatchObject({room:camp079,saveId:camp079,coins:before.coins,collected:before.collected,abilities:before.abilities});
  expect((await j.raw()).flags[quest078]).toBeUndefined();
  await j.snapshot(info,'079-native-samovar-without-map');
  await resume069(page,j);await feet(j,camp079,11);
  expect(await j.read()).toMatchObject({x:expect.closeTo(24.5,0),g:true,hp:5,deaths:0});
  await j.walk(49.5);await campReadMap079(page,j);
  await j.keys(['Enter'],1,2);await j.keys(['Enter'],1,9);
  expect(await sceneDialog074(page)).toMatchObject({line:1,text:expect.stringContaining('полевую карту')});
  expect((await j.raw()).flags[quest078]).toBeUndefined();
  await resume069(page,j);await feet(j,camp079,11);
  expect((await j.raw()).flags[quest078]).toBeUndefined();
  await j.walk(49.5);await campReadMap079(page,j);
  await finishScene074(page,j);
  const after=await j.raw();
  expect(after.flags).toMatchObject({[postalFlag077]:1,[quest078]:1});
  expect(after).toMatchObject({saveId:camp079,coins:before.coins,abilities:before.abilities});
  expect(after.flags[rangerRoute079]).toBeUndefined();
  await campDescent079(j);expect(await j.preview()).toBe(survey078);
  await until(j,right,s=>s.room===survey078);await j.tick(12);await feet(j,survey078,45);
});

test('Кордон: старую карту принимают без почтовой отметки; прежние +55 сохраняются ровно один раз',async({page})=>{
  const flags={...peakProof,[quest078]:1,[near078]:1,[far078]:1,[rangerRoute079]:1};
  const j=await boot(page,camp079,1,1,1,{flags,abilities:originals.abilities});
  await feet(j,camp079,11);
  expect((await j.raw()).flags[postalFlag077]).toBeUndefined();
  await j.walk(49.5);await j.keys([up],1,15);
  expect(await sceneDialog074(page)).toMatchObject({line:0,length:3});
  await finishScene074(page,j);
  const done=await j.raw();
  expect(done).toMatchObject({coins:originals.coins+55,saveId:camp079,flags:{[quest078]:2,[rangerRoute079]:1}});
  await resume069(page,j);await feet(j,camp079,11);
  await j.walk(49.5);await j.keys([up],1,15);
  expect(await sceneDialog074(page)).toMatchObject({line:0,length:1});
  await finishScene074(page,j);
  expect(await j.raw()).toEqual(done);
  await campDescent079(j);expect(await j.preview()).toBe(survey078);
  await until(j,right,s=>s.room===survey078);await j.tick(12);await feet(j,survey078,45);
  await j.walk(3.2);expect(await j.preview()).toBe(camp079);
  await until(j,left,s=>s.room===camp079);await j.tick(12);await feet(j,camp079,28);
  expect(await campStone079(page)).toBe(true);
});

test('Кордон: отрицательная старая карта не заменяет отметку; обе стороны закрыты без доказательств',async({page})=>{
  const j=await boot(page,camp079,1,1,1,{flags:{...peakProof,[leopard073]:1,[quest078]:-1,[rangerRoute079]:-1},abilities:screeKit});
  await feet(j,basket077,4);
  const before=await j.raw();
  expect(before).toMatchObject({room:basket077,saveId:basket077,coins:originals.coins,flags:{[quest078]:-1}});
  // Negative probes only: no production arrival is allowed in this state.
  await j.fixture(survey078,3.2,45);await j.tick(12);
  expect(await j.preview()).toBeUndefined();
  await j.keys([left],50,10);await feet(j,survey078,45);
  await j.fixture(camp079,86.5,28);await j.tick(12);
  expect(await j.preview()).toBeUndefined();await j.keys([right],50,10);await feet(j,camp079,28);
  expect(await campStone079(page)).toBe(true);
  expect(await j.raw()).toEqual(before);
});

test('Кордон: перенесённая отметка дороги без карты не выдаёт награду',async({page})=>{
  const flags={...peakProof,[leopard073]:1,[postalFlag077]:1,[rangerRoute079]:1};
  const j=await boot(page,camp079,1,1,1,{flags,abilities:screeKit});
  await feet(j,camp079,11);
  const before=await j.raw();
  expect(before.flags[quest078]).toBeUndefined();
  await j.walk(49.5);await campReadMap079(page,j);
  await finishScene074(page,j);
  const after=await j.raw();
  expect(after.coins).toBe(before.coins);
  expect(after.flags).toMatchObject({[quest078]:1,[rangerRoute079]:1});
  expect(after.flags[near078]).toBeUndefined();
  expect(after.flags[far078]).toBeUndefined();
  await resume069(page,j);await feet(j,camp079,11);
  await j.walk(49.5);await j.keys([up],1,15);
  expect(await sceneDialog074(page)).toBeNull();
  expect(await j.raw()).toEqual(after);
});

const reeds080='t_reeds',reedPurse080='coins:t_reeds:42,9';
function reedState080(page:Page){
  return page.evaluate(()=>{
    const w=window as unknown as W,g=w.__game,p=g.scene as Play;
    const hopper=p.ents.find(e=>'mobLook' in e&&e.mobLook==='hopper') as
      {cx:number;state:number;windup:number;vy:number;hp:number;dead:boolean}|undefined;
    const cache=p.ents.find(e=>'key' in e&&e.key==='coins:t_reeds:42,9');
    const join=p.ents.find(e=>'flag'in e&&e.flag==='all:ab:double,ab:swim'&&e.x===149*16&&e.y===40*16) as unknown as {solid:{active:boolean};isOpen(p:Play):boolean}|undefined;
    const allowed=p.has('double')&&p.has('swim');
    return {seals:[23,24,25,26,27].every(y=>p.map.get(0,y)===0)&&
      [40,41,42,43,44].every(y=>p.map.get(149,y)===0)&&!!join&&join.isOpen(p)===allowed&&join.solid.active!==allowed&&
      [73,74,75,76].every(x=>p.map.get(x,0)===1)&&
      [103,104,105,106].every(x=>p.map.get(x,67)===0), // Old Grove and new strict Whisper mouths are real; other frontier stays sealed.
      cue:p.toast?.text,hopper:hopper?{x:hopper.cx/16,state:hopper.state,windup:hopper.windup,vy:hopper.vy,
        hp:hopper.hp,dead:hopper.dead,visible:hopper.cx>=p.cam.x&&hopper.cx<=p.cam.x+p.cam.viewW}:null,
      cache:cache?{dead:cache.dead,veiled:p.map.get(127,51)===8&&p.fakeAlpha>.5}:null};
  });
}
async function reedIn080(j:J){
  await feet(j,camp079,11);await j.walk(2.8,.2);
  await until(j,left,s=>s.room===reeds080);await j.tick(12);await feet(j,reeds080,28);
}
async function reedOut080(j:J){
  await j.walk(146.8,.2);
  await until(j,right,s=>s.room===camp079);await j.tick(12);
  expect(await j.read()).toMatchObject({room:camp079,f:11,g:true,wet:false,air:600,deaths:0});
}
const walkHop080=(j:J,key:string,frames:number)=>j.keys([key,jump],frames,25);
async function reedLowJump080(j:J,dir:string){
  // Cut the jump under the reed bank’s actual low stone overhang before
  // spending horizontal Dash; a held jump catches the top of the cutout.
  await j.keys([dir,jump],5);
  await j.keys([dir],2);
  await j.keys([dir,'KeyC'],1);
  await j.keys([dir],12,24);
}
async function reedFeet080(j:J,f:number){
  const state=await j.read();
  expect(state,`reed bank x=${state.x}, f=${state.f}, hp=${state.hp}`).toMatchObject({room:reeds080,f,g:true,wet:false,air:600,deaths:0});
}
async function rushReeds080(page:Page,j:J,to:number){
  const dir=to<(await j.read()).x?left:right;
  // Native recorded-style input: traverse the combat bank with regular two
  // jumps and dashes. Physics, enemies and their damage remain live.
  const reached=await page.evaluate(({to,leftward,bits})=>{
    const w=window as unknown as W,g=w.__game,p=g.scene as Play,inp=g.input;
    const dir=leftward?bits.left:bits.right;
    try{
      for(let i=0;i<900;i++){
        const pl=p.player,x=pl.cx/16;
        if(leftward?x<=to:x>=to)return true;
        if(p.hp<=0||p.def.id!=='t_reeds')return false;
        const nearby=p.ents.some(e=>e.enemy&&!e.dead&&Math.abs(e.cx-pl.cx)<78&&Math.abs(e.cy-pl.cy)<33&&
          (leftward?e.cx<pl.cx:e.cx>pl.cx));
        let m=dir;
        if(nearby&&pl.state==='normal'&&pl.onGround&&i%5!==0)m|=bits.jump;
        if(nearby&&pl.state==='normal'&&!pl.onGround&&i%7===0&&pl.dashAvail&&pl.dashCd<=1)m|=bits.dash;
        if(pl.state==='dash')m=0;
        inp.playback=[m];inp.playIndex=0;g.update();
      }
    }finally{inp.playback=null;inp.playIndex=0;}
    return false;
  },{to,leftward:dir===left,bits:peakBits});
  expect(reached,JSON.stringify(await j.read())).toBe(true);
  await j.tick(16);
}

test('Камышовое море: открытый кордон без карты, ранний шорох, сухой промах, живой прыгун и весь берег обратно',async({page},info)=>{
  const j=await boot(page,survey078,1,1,1,{flags:{...peakProof,[leopard073]:1,[postalFlag077]:1},abilities:screeKit});
  await feet(j,survey078,45);
  await lookoutCampGate079(j);
  await until(j,left,s=>s.room===camp079);await j.tick(12);await feet(j,camp079,28);
  await campClimb079(j);
  expect(await sceneDialog074(page)).toBeNull();
  await j.walk(24.5);await feet(j,camp079,11);
  await j.keys([up],1,12);
  const before=await j.raw();
  expect(before).toMatchObject({room:camp079,saveId:camp079});
  expect(before.flags[quest078]).toBeUndefined();
  await page.waitForFunction(()=>Boolean(((window as unknown as W).__game.scene as Play).modal));
  await j.tick(12);
  await j.keys(['Escape'],1,12);
  expect(await sceneDialog074(page)).toBeNull();
  await reedIn080(j);
  await j.walk(133.5);
  const sound=await reedState080(page);
  expect(sound).toMatchObject({cue:expect.stringContaining('шорох'),hopper:{state:0,hp:4,visible:false},seals:true,
    cache:{dead:false,veiled:true}});
  await j.snapshot(info,'080-rustle-before-the-hopper');
  await j.walk(122.8,.10);await j.tick(31);await reedFeet080(j,32);
  await j.walk(125.4);await postalHop076(j);await reedFeet080(j,30);await postalHop076(j);await reedFeet080(j,28);
  expect((await j.read()).hp).toBe(5);
  await j.snapshot(info,'080-dry-catch-and-return');
  await j.walk(125.6);await reedLowJump080(j,left);await reedFeet080(j,28);
  for(let i=0;i<110;i++){
    const s=await j.read(),mob=(await reedState080(page)).hopper;
    if(mob?.state===1)break;
    if(mob&&s.x>mob.x+7.5)await j.keys([left],2);else await j.tick(2);
  }
  const telegraph=await reedState080(page);
  expect(telegraph.hopper,JSON.stringify({telegraph,hero:await j.read()})).toMatchObject({state:1,windup:expect.any(Number),dead:false});
  await j.snapshot(info,'080-actual-hopper-warning');
  for(let i=0;i<34&&(await reedState080(page)).hopper?.state!==2;i++)await j.tick(1);
  expect((await reedState080(page)).hopper).toMatchObject({state:2,vy:expect.any(Number)});
  for(let i=0;i<34;i++){
    const s=await j.read(),mob=(await reedState080(page)).hopper;
    if(!mob||Math.abs(mob.x-s.x)<3.3)break;
    await j.keys([left],1);
  }
  await j.keys([left,'KeyC'],1);await j.keys([left],27,14);
  expect((await j.read()).hp).toBe(5);
  expect((await reedState080(page)).hopper).toMatchObject({hp:4,dead:false});
  await rushReeds080(page,j,52.4);
  await j.walk(51.65,.15);await walkHop080(j,left,34);await reedFeet080(j,28);
  await rushReeds080(page,j,9.2);
  expect(await j.read()).toMatchObject({room:reeds080,g:true,wet:false,deaths:0});
  await j.snapshot(info,'080-far-stone-frontier');
  await rushReeds080(page,j,44.3);
  await j.walk(46.15,.14);
  if((await j.read()).f===25)await postalDrop076(j);
  await reedFeet080(j,28);
  await walkHop080(j,right,34);await reedFeet080(j,28);
  await rushReeds080(page,j,120.1);
  await j.walk(120.9);await reedLowJump080(j,right);await reedFeet080(j,28);
  await reedOut080(j);
  expect(await j.raw()).toEqual(before);
});

async function reedPursePath080(j:J){
  await j.walk(141.5);
  for(const f of [31,34,37,40,43]){await postalDrop076(j);await reedFeet080(j,f);}
  await j.walk(134.5);
  for(const f of [46,49,52]){await postalDrop076(j);await reedFeet080(j,f);}
  await j.walk(127.4);await reedFeet080(j,52);
}
async function reedPurseBack080(j:J){
  await j.walk(134.5);
  for(const f of [49,46,43]){await postalHop076(j);await reedFeet080(j,f);}
  await j.walk(141.5);
  for(const f of [40,37,34,31,28]){await postalHop076(j);await reedFeet080(j,f);}
}

test('Камышовое море: тайник со старым ключом даёт +5 один раз, после Continue комнату и сухой возврат не ломает',async({page},info)=>{
  const j=await boot(page,camp079,1,1,1,{flags:{...peakProof,[leopard073]:1,[postalFlag077]:1},abilities:screeKit});
  const before=await j.raw();
  await reedIn080(j);
  expect(await reedState080(page)).toMatchObject({seals:true,cache:{dead:false,veiled:true}});
  await reedPursePath080(j);
  const once=await j.raw();
  expect(once).toMatchObject({coins:before.coins+5,abilities:before.abilities,bosses:before.bosses,saveId:camp079});
  expect(once.collected).toEqual([...before.collected,reedPurse080]);
  await j.snapshot(info,'080-concealed-root-purse');
  await reedPurseBack080(j);await reedOut080(j);
  await resume069(page,j);await feet(j,camp079,11);
  expect(await j.raw()).toEqual(once);
  await reedIn080(j);await reedPursePath080(j);
  expect(await reedState080(page)).toMatchObject({cache:null,seals:true});
  expect(await j.raw()).toEqual(once);
  await reedPurseBack080(j);await reedOut080(j);
});

test('Камышовое море: старый адрес без доступа на Кордон возвращается к почте без выданной карты или монет',async({page})=>{
  const j=await boot(page,reeds080,1,1,1,{flags:{...peakProof,[leopard073]:1},abilities:screeKit});
  await feet(j,basket077,4);
  expect(await j.raw()).toMatchObject({room:basket077,saveId:basket077,coins:73,collected:originals.collected,abilities:screeKit});
  expect((await j.raw()).flags[quest078]).toBeUndefined();
  expect((await j.raw()).flags[postalFlag077]).toBeUndefined();
});

const edge081='t_edge';
function edgeState081(page:Page){
  return page.evaluate(cityKey=>{
    const p=(window as unknown as W).__game.scene as Play;
    const h=p.ents.find(e=>'mobLook' in e&&e.mobLook==='hopper') as
      {cx:number;state:number;windup:number;vy:number;hp:number;dead:boolean}|undefined;
    const city=p.ents.find((e):e is Gate=>'flag'in e&&e.flag===cityKey&&'solid'in e&&'style'in e&&e.style==='shutter'&&e.x===0&&e.y===11*16);
    return {room:p.def.id,star:p.perk('starjump'),wings:p.has('double'),
      eastGate:p.map.solids.some(s=>!s.oneWay&&s.active&&s.x===89*16&&s.y===6*16),
      reedGate:p.map.solids.some(s=>!s.oneWay&&s.active&&s.x===0&&s.y===23*16),
      cityRim:Array.from({length:6},(_,i)=>p.map.get(0,10+i)),
      cityGate:city?{flag:city.flag,x:city.x/16,y:city.y/16,w:city.w/16,h:city.h/16,closed:city.solid.active,
        physical:p.map.solidRect(city.x+1,city.y+1,city.w-2,city.h-2)}:null,
      mob:h?{x:h.cx/16,state:h.state,windup:h.windup,vy:h.vy,hp:h.hp,dead:h.dead}:null};
  },TUGAI_CITY_RETURN_GATE);
}
const closedCity081={cityRim:[1,0,0,0,0,1],cityGate:{flag:TUGAI_CITY_RETURN_GATE,x:0,y:11,w:1,h:4,closed:true,physical:true}};

async function denyEarlyCity081(page:Page,j:J,before:Awaited<ReturnType<J['raw']>>){
  // Independent negative approach: early Wings and even a forged ab:double
  // must not grant the new late story route. Keep the actual old playthrough
  // separate and exercise the shutter using normal leftward input.
  await j.fixture(edge081,5.5,15);await j.tick(10);await feet(j,edge081,15);
  expect(await edgeState081(page)).toMatchObject(closedCity081);
  expect((await j.read()).flags.c_dispatch_done).toBeFalsy();
  expect((await j.read()).flags.c_caller_met).toBeFalsy();
  await j.keys([left],90,12);await feet(j,edge081,15);
  const stayed=await j.read();
  expect(stayed.x).toBeGreaterThan(1);
  expect(stayed.visited).not.toContain('c_underpass');
  expect(await j.preview()).toBeUndefined();
  expect(await edgeState081(page)).toMatchObject(closedCity081);
  expect(await j.raw()).toEqual(before);
}

async function crossReedBank081(page:Page,j:J){
  await j.walk(125.6);await reedLowJump080(j,left);await reedFeet080(j,28);
  for(let i=0;i<110;i++){
    const s=await j.read(),mob=(await reedState080(page)).hopper;
    if(mob?.state===1)break;
    if(mob&&s.x>mob.x+7.5)await j.keys([left],2);else await j.tick(2);
  }
  expect((await reedState080(page)).hopper).toMatchObject({state:1,dead:false});
  for(let i=0;i<34&&(await reedState080(page)).hopper?.state!==2;i++)await j.tick(1);
  for(let i=0;i<34;i++){
    const s=await j.read(),mob=(await reedState080(page)).hopper;
    if(!mob||Math.abs(mob.x-s.x)<3.3)break;
    await j.keys([left],1);
  }
  await j.keys([left,'KeyC'],1);await j.keys([left],27,14);
  await rushReeds080(page,j,52.4);
  await j.walk(51.65,.15);await walkHop080(j,left,34);await reedFeet080(j,28);
  await rushReeds080(page,j,9.2);
  await j.walk(2.75,.19);await reedFeet080(j,28);
}

test('Край тугаёв: настоящие Крылья, сухой ранний промах, живой прыгун и обратный путь',async({page},info)=>{
  const j=await boot(page,reeds080,1,1,1,{flags:{...peakProof,[leopard073]:1,[postalFlag077]:1},abilities:screeKit});
  const before=await j.raw();
  expect(before.abilities).toContain('double');
  await crossReedBank081(page,j);
  const honest=await j.read();
  expect(await j.preview()).toBe(edge081);
  await until(j,left,s=>s.room===edge081);await j.tick(13);
  const edgeFeet=async(f:number)=>expect(await j.read()).toMatchObject({room:edge081,f,g:true,wet:false,hp:honest.hp,deaths:0});
  await edgeFeet(11);
  expect(await edgeState081(page)).toMatchObject({wings:true,star:false,eastGate:false,...closedCity081,mob:{state:0,dead:false,hp:4}});
  await j.walk(66.5);await edgeFeet(15);
  await j.keys([jump],3,1);await j.keys([jump],36,15);await edgeFeet(15);
  await j.snapshot(info,'081-dry-catch-before-second-jump');
  for(let i=0;i<105&&(await edgeState081(page)).mob?.state!==1;i++)await j.keys([left],3);
  expect((await edgeState081(page)).mob).toMatchObject({state:1,windup:expect.any(Number),dead:false});
  await j.snapshot(info,'081-native-warning');
  await j.keys([right],37,8);await edgeFeet(15);
  expect((await edgeState081(page)).mob).toMatchObject({hp:4,dead:false});
  await j.walk(66.5);
  await j.keys([jump],17,1);await j.keys([jump],36,15);await edgeFeet(9);
  await j.snapshot(info,'081-delayed-wings-supported-deck');
  await j.walk(86.8);await edgeFeet(11);
  await until(j,right,s=>s.room===reeds080);await j.tick(14);
  expect(await j.read()).toMatchObject({room:reeds080,f:28,g:true,wet:false,deaths:0});
  await resume069(page,j);await feet(j,reeds080,28);
  expect(await j.raw()).toEqual(before);
  await denyEarlyCity081(page,j,before);
  await resume069(page,j);await feet(j,reeds080,28);
  expect(await j.raw()).toEqual(before);
});

test('Край тугаёв: звёздный прыжок и поддельный флаг не открывают створки; старый слот отступает безопасно',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('expedition4:pamir_shadow_ach','["allstars"]');
    localStorage.setItem('expedition4:pamir_shadow_skin','star');
  });
  const abilities=screeKit.filter(a=>a!=='double');
  const j=await boot(page,edge081,1,1,1,{flags:{...peakProof,[leopard073]:1,[postalFlag077]:1,[quest078]:1,'ab:double':1},abilities});
  await feet(j,reeds080,28);
  const before=await j.raw();
  expect(before).toMatchObject({room:reeds080,saveId:reeds080,abilities,coins:originals.coins,flags:{'ab:double':1}});
  expect(await edgeState081(page)).toMatchObject({star:true,wings:false,reedGate:true});
  // These independent locked-face probes position only the impossible old
  // profile. Positive transitions above use real room entry and motion.
  await j.fixture(reeds080,3.4,28);await j.tick(10);
  expect(await j.preview()).toBeUndefined();
  await j.keys([left],46,13);await feet(j,reeds080,28);
  await j.fixture(edge081,86.5,11);await j.tick(10);
  expect(await edgeState081(page)).toMatchObject({wings:false,star:true,eastGate:true,...closedCity081});
  expect(await j.preview()).toBeUndefined();
  await j.keys([right],45,14);await feet(j,edge081,11);
  expect(await j.raw()).toEqual(before);
  await denyEarlyCity081(page,j,before);
  await resume069(page,j);await feet(j,reeds080,28);
  expect(await j.raw()).toEqual(before);
});

// Watch Gully dynamic pilot: tests-only, actual Play/Input with old route fixtures.
const gullyPilot='p_watch_gully',boardPilot='p_watch_board',windyPilot='p_wind',pinPilot='p_watch_route_clear';
type GullyDir='left'|'right';
async function gullyState(page:Page){
  return page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,q=p.player;
    return {room:p.def.id,x:q.cx/16,f:q.bottom/16,g:q.onGround,wind:p.wind(),
      phase:p.time%248,time:p.time,wet:q.inWater,hp:p.hp,deaths:p.save.deaths,device:g.input.device,
      abilities:[...p.save.abilities],flags:{...p.save.flags},equipped:[...p.save.equipped],
      vents:p.ents.filter(e=>e.x===96*16&&e.y===4*16||e.x===80*16&&e.y===4*16).length,
      roof:[73,74,75,76].map(x=>p.map.get(x,0))};
  });
}
async function enterGullyPilot(j:J){
  await feet(j,boardPilot,28);
  await j.walk(2.5);expect(await j.preview()).toBe(gullyPilot);
  await until(j,left,s=>s.room===gullyPilot);await j.tick(14);await feet(j,gullyPilot,11);
}
async function leaveGullyPilot(j:J){
  await j.walk(117.5,.22);expect(await j.preview()).toBe(boardPilot);
  await until(j,right,s=>s.room===boardPilot);await j.tick(14);await feet(j,boardPilot,28);
}
async function stageGullyPilot(page:Page,j:J,dir:GullyDir,phase:number){
  const start=dir==='left'?100.5:55;
  await j.tick(12);await j.walk(start,.14);await j.tick(12);
  const settled=await gullyState(page);
  expect(settled).toMatchObject({room:gullyPilot,f:11,g:true,wet:false,hp:5,deaths:0,wind:0,vents:2,roof:[1,1,1,1]});
  expect(Math.abs(settled.x-start)).toBeLessThan(.25);
  const wait=(phase-settled.phase+248)%248;
  await j.tick(wait);
  const s=await gullyState(page);
  expect(s.phase).toBe(phase);expect(s.x).toBe(settled.x);
  return s;
}
async function dryGullyPilot(page:Page,j:J,dir:GullyDir,phase:number){
  const before=await stageGullyPilot(page,j,dir,phase);
  const end=dir==='left'?55:100.5,sign=dir==='left'?-1:1,move=dir==='left'?left:right;
  await page.keyboard.down(move);
  let ticks:number;
  try{
    ticks=await page.evaluate(({end,sign})=>{
      const g=(window as unknown as W).__game,p=g.scene as Play;
      let n=0;
      while((end-p.player.cx/16)*sign>0&&n<380){
        g.update();n++;
        if(p.def.id!=='p_watch_gully'||p.player.bottom!==11*16||p.wind()!==0||p.player.inWater||p.hp!==5||p.save.deaths!==0)
          throw Error('the old lower path lost dry sheltered movement');
      }
      return n;
    },{end,sign});
  }finally{await page.keyboard.up(move);}
  const final=await gullyState(page);
  expect((end-final.x)*sign).toBeLessThanOrEqual(0);
  expect(final.time-before.time).toBe(ticks);
  expect(ticks).toBeGreaterThan(310);expect(ticks).toBeLessThan(330);
  return ticks;
}
async function highGullyPilot(page:Page,j:J,phase:number,miss=false,phone=false,info?:TestInfo,label=''){
  const start=await stageGullyPilot(page,j,'left',phase);
  const touch=phone?new FannTouch(page,await page.context().newCDPSession(page)):null;
  const held=new Set<string>();
  const apply=async(want:string[])=>{
    if(want.length===held.size&&want.every(k=>held.has(k)))return;
    if(touch){
      // Only end a gesture actually established by the previous apply.
      // The pointer-up events clear native touchMask before the next fingers.
      if(held.size)await touch.releaseAtNextFrame();
      await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);
      if(want.includes(left))await touch.stick(-45,0);
      if(want.includes(jump))await touch.button('jump');
      if(want.length)await touch.mask((want.includes(left)?peakBits.left:0)|(want.includes(jump)?peakBits.jump:0));
    }else{
      for(const k of held)if(!want.includes(k))await page.keyboard.up(k);
      for(const k of want)if(!held.has(k))await page.keyboard.down(k);
    }
    held.clear();for(const k of want)held.add(k);
  };
  let s=start,first=false,second=false,caught=false,launch=-1,n=0,air=0,maxWind=0;
  let firstShot=false,gapShot=false,twoShot=false;
  const first20:{x:number;f:number;phase:number;wind:number}[]=[];
  const keyHistory:string[][]=[];
  const auditStart=phone?await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard):0;
  try{
    while(s.x>55&&n<600){
      const want=[left];
      const onFirst=s.g&&s.f===8&&s.x>=86;
      if(onFirst)first=true;
      if(first&&onFirst&&s.x<=86.5&&launch<0)launch=n;
      if(s.g&&s.f===8&&s.x<82)second=true;
      if(first&&!second&&s.x<85&&s.g&&s.f===11)caught=true;
      if(n<20||launch>=0&&n-launch<22&&!miss)want.push(jump);
      if(s.wind!==0){expect(s.wind).toBeLessThan(0);air++;maxWind=Math.max(maxWind,-s.wind);}
      if(info&&onFirst&&!firstShot){await j.snapshot(info,label+'-first-real-landing');firstShot=true;}
      if(info&&s.x>81&&s.x<86&&!s.g&&!gapShot){await j.snapshot(info,label+'-actual-gap');gapShot=true;}
      if(info&&second&&!twoShot){await j.snapshot(info,label+'-second-real-landing');twoShot=true;}
      await apply(want);keyHistory.push([...want]);
      await j.tick(1);s=await gullyState(page);n++;
      if(n<=20)first20.push({x:s.x-start.x,f:s.f,phase:s.phase,wind:s.wind});
      if(s.room!==gullyPilot||s.hp!==5||s.deaths!==0||s.wet)throw Error('gully relay interrupted '+JSON.stringify(s));
      if(phone)expect(s.device).toBe('touch');
    }
    expect(s.x).toBeLessThanOrEqual(55);expect(s.f).toBe(11);
    expect(n).toBe(s.time-start.time);expect(n).toBeLessThan(600);
    if(phone){
      const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
      expect(audit.keyboard).toBe(auditStart);expect(audit.synthetic).toBe(0);
      expect(audit.maxActive).toBeGreaterThanOrEqual(2);
    }
    return {n,first,second,caught,air,maxWind,launch,first20,keyHistory,finish:s};
  }finally{await apply([]);}
}
async function actualGullyPin(j:J,info:TestInfo){
  await j.walk(107.5,.24);
  await j.keys([down,'KeyX'],4,30);await j.keys([jump],30,38);
  expect((await j.raw()).flags[pinPilot]).toBeUndefined();
  await j.snapshot(info,'gully-frozen-real-pin-before-downstroke');
  await j.keys([jump],30);expect((await j.read()).g).toBe(false);
  await j.keys([down,'KeyX'],13,36);await feet(j,gullyPilot,11);
  const earned=await j.raw();expect(earned.flags[pinPilot]).toBe(1);
  await j.keys([jump],30);await j.keys([down,'KeyX'],13,32);
  expect(await j.raw()).toEqual(earned);
  await j.snapshot(info,'gully-real-release');
  return earned;
}
test('Gully relief draft: actual board entry and pin, same sheltered route, two jumps, missed jump and true seams',async({page},info)=>{
  test.setTimeout(620000);
  const j=await boot(page,boardPilot,1,1,1,{flags:{'design:rear':1},quality:1});
  const original=await j.raw();await enterGullyPilot(j);
  await j.keys([right],54,16);await feet(j,gullyPilot,11);expect(await j.preview()).toBeUndefined();
  expect((await j.raw()).flags[pinPilot]).toBeUndefined();
  const closedDry=await dryGullyPilot(page,j,'left',62);
  const closedReverse=await dryGullyPilot(page,j,'right',62);
  const closedHigh=await highGullyPilot(page,j,62,false,false,info,'gully-closed');
  expect(closedHigh.air).toBe(0);expect(closedHigh.maxWind).toBe(0);
  await dryGullyPilot(page,j,'right',62);
  const earned=await actualGullyPin(j,info);
  const realBosses=Object.fromEntries(original.bosses.map((id:string)=>['boss:'+id,1]));
  expect(earned.flags).toEqual({...original.flags,...realBosses,[pinPilot]:1});
  expect(earned).toMatchObject({...originals,room:boardPilot,saveId:boardPilot});
  const openDry=await dryGullyPilot(page,j,'left',62);
  const openReverse=await dryGullyPilot(page,j,'right',62);
  expect(Math.abs(openDry-closedDry)).toBeLessThanOrEqual(3);
  expect(Math.abs(openReverse-closedReverse)).toBeLessThanOrEqual(3);
  const strong=await highGullyPilot(page,j,62,false,false,info,'gully-open-strong');
  expect(strong).toMatchObject({first:true,second:true,caught:false});
  expect(strong.n).toBeLessThan(235);expect(strong.n).toBeLessThan(closedHigh.n);
  expect(strong.air).toBeGreaterThan(100);expect(strong.maxWind).toBeGreaterThan(.75);
  expect(strong.keyHistory.slice(0,20)).toEqual(closedHigh.keyHistory.slice(0,20));
  await dryGullyPilot(page,j,'right',186);
  const lull=await highGullyPilot(page,j,186,false,false,info,'gully-open-lull');
  expect(lull).toMatchObject({first:true,second:true,caught:false});
  expect(lull.n).toBeLessThan(235);
  await dryGullyPilot(page,j,'right',62);
  const failed=await highGullyPilot(page,j,62,true,false,info,'gully-missed-transfer');
  expect(failed).toMatchObject({first:true,second:false,caught:true});
  expect(failed.n).toBeLessThan(350);
  expect(await j.raw()).toEqual(earned);
  await dryGullyPilot(page,j,'right',62);await leaveGullyPilot(j);
  expect(await j.raw()).toEqual(earned);
  // Independent, unchanged lower route to the actual west seam and reciprocal east entry.
  await enterGullyPilot(j);await j.walk(109.5);
  for(const [keys,n] of [[[left],140],[[left],330],[[right],28],[[down,jump],2],[[left],330]] as const)await j.keys([...keys],n,47);
  await until(j,left,s=>s.room===windyPilot);await j.tick(15);
  expect(await j.read()).toMatchObject({room:windyPilot,f:45,g:true,wet:false,deaths:0});
  expect(await j.preview()).toBe(gullyPilot);
  await until(j,right,s=>s.room===gullyPilot);await j.tick(14);
  expect(await j.read()).toMatchObject({room:gullyPilot,f:62,g:true,wet:false,deaths:0});
  expect(await j.raw()).toEqual(earned);
  // Continue from the genuinely earned checkpoint, not a synthetic room or new flag.
  await page.reload();await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  await j.tick(15);await j.keys(['Enter'],3,2);
  if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page)==='news')await j.keys(['Escape'],2,2);
  await j.keys(['Enter'],2,70);await feet(j,boardPilot,28);
  expect(await j.raw()).toEqual(earned);
  await enterGullyPilot(j);
  expect((await gullyState(page)).flags[pinPilot]).toBe(1);
  expect(await j.preview()).toBe(boardPilot);
});

test('Gully relief draft: old positive clear and real owned Heavy Boots reduce the same airflow',async({page},info)=>{
  test.setTimeout(240000);
  const j=await boot(page,boardPilot,1,1,1,{flags:{'design:rear':1,[pinPilot]:1},amulets:['anchor'],equipped:['anchor'],quality:1});
  const old=await j.raw();await enterGullyPilot(j);
  expect((await gullyState(page)).equipped).toEqual(['anchor']);
  const boots=await highGullyPilot(page,j,62,false,false,info,'gully-heavy-boots');
  expect(boots).toMatchObject({first:true,second:true,caught:false});
  expect(boots.n).toBeGreaterThan(245);expect(boots.n).toBeLessThan(310);
  expect(boots.maxWind).toBeGreaterThan(.17);expect(boots.maxWind).toBeLessThanOrEqual(.2151);
  await dryGullyPilot(page,j,'right',62);await leaveGullyPilot(j);
  expect(await j.raw()).toEqual(old);
});

for(const viewport of [{width:844,height:390},{width:390,height:844}]){
  test.describe('Gully relief draft touch '+viewport.width+'x'+viewport.height,()=>{
    test.use({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1});
    test('ordinary two jumps through a genuine released vent, Low and trusted touch',async({page},info)=>{
      test.setTimeout(240000);
      await auditTouches(page);
      const j=await boot(page,boardPilot,1,1,1,{flags:{'design:rear':1,[pinPilot]:1},quality:1});
      const before=await j.raw();await enterGullyPilot(j);
      // Actual title/ingress staged by keyboard as before. After alignment at the foot,
      // the entire measured two-jump run uses only real CDP touch, no keyboard.
      const route=await highGullyPilot(page,j,62,false,true,info,'gully-touch-'+viewport.width);
      expect(route).toMatchObject({first:true,second:true,caught:false});
      expect(route.n).toBeLessThan(235);expect(route.air).toBeGreaterThan(100);
      expect(await j.raw()).toEqual(before);
    });
  });
}
