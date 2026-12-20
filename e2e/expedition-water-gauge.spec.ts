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
    return [[43,0],[44,0],[45,0],[46,0],[0,24],[0,25],[0,26],[0,27]].map(([x,y])=>p.map.get(x!,y!));
  });
  expect(stone).toEqual([0,0,0,0,1,1,1,1]);
  await roof();
  await j.keys([jump],24,45);
  expect(await j.read()).toMatchObject({room:rock,air:600,hp:5,wet:false,deaths:0});
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [[103,0],[104,0],[105,0],[106,0],[103,84],[104,84],[105,84],[106,84]].map(([x,y])=>p.map.get(x!,y!));
  })).toEqual([0,0,0,0,1,1,1,1]);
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
    await j.keys([right],70,30);await feet(j,pier,40);
    expect(await j.preview()).toBeUndefined(); // planned lower room still stone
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
