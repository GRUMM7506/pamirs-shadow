import { expect,test,type Page,type TestInfo } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';
import type { SaveData } from '../src/game/save';
import type { Title } from '../src/ui/title';
import type { SealTrial,WatchRelief } from '../src/game/entities/hisor-seal';
import type { TouchControls } from '../src/ui/touch';

test.use({serviceWorkers:'block',viewport:{width:960,height:540}});
type W=Window & {__game:Game;__loop:Loop};
const slot='expedition4:pamir_shadow_slot_0',gate='h_gate',trial='h_seal_test',alley='c_alley';
const RAW='hisor_pressure_seen',READ='hisor_trace_read',KEPT='hisor_watch_kept',watch='h_watch_change';
const left='ArrowLeft',right='ArrowRight',up='ArrowUp',down='ArrowDown',jump='Space',light='KeyV';
const oldFlags={'boss:serpent':1,'boss:dev':1,'boss:nahang':1,p_return_report_sent:1,'q:observatory':1};
const oldList=['bronze','dark','leopard'];
const payload={coins:117,collected:['coins:k_root:31,14','heart:p_star:4,14'],frescoes:['pamir_star'],
  equipped:[],amulets:['anchor'],maxHp:5,lightMax:3,deaths:0};
type Options={room?:string;flags?:Record<string,number>;bosses?:string[];withoutLight?:boolean};

async function boot(page:Page,opts:Options={}) {
  const room=opts.room??gate,flags={...oldFlags,...opts.flags},bosses=opts.bosses??oldList;
  const abilities:SaveData['abilities']=opts.withoutLight?[]:['light'];
  await page.addInitScript(({slot,room,flags,bosses,abilities,payload})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:'ru',sfx:0,music:0}));
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room,saveId:room,...payload,flags,bosses,abilities,visited:['c_teahouse','c_alley','h_gate',room],
      ending:null,difficulty:'normal',
    }));
  },{slot,room,flags,bosses,abilities,payload});
  const tick=(n:number)=>page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update();},n);
  const key=async(keys:string[],n:number,after=0)=>{
    for(const k of keys)await page.keyboard.down(k);
    try{await tick(n);}finally{for(const k of keys)await page.keyboard.up(k);}
    if(after)await tick(after);
  };
  const start=async()=>{
    await page.waitForFunction(()=>!!(window as unknown as W).__loop);
    await tick(15);
    expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
    await key(['Enter'],3,2);
    if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page)==='news')await key(['Escape'],2,2);
    await key(['Enter'],2,70);
    await page.waitForFunction(()=>{
      const g=(window as unknown as W).__game;
      if(!(g.scene as Play).def)g.update();
      return !!(g.scene as Play).def;
    });
  };
  await page.goto('/?world=expedition&hd=1');await start();
  const raw=()=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as SaveData,slot);
  const read=(render=false)=>page.evaluate(render=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    if(render)g.render(1);
    const s=p.ents.find(e=>'pulse' in e && 'charge' in e) as SealTrial|undefined;
    const w=p.ents.find(e=>'shift' in e) as WatchRelief|undefined;
    return {room:p.def.id,x:p.player.cx/16,f:p.player.bottom/16,g:p.player.onGround,vy:p.player.body.vy,wet:p.player.inWater,
      hp:p.hp,light:p.light,lit:p.lighting,ending:p.save.ending,deaths:p.save.deaths,
      flags:p.save.flags,toast:p.toast?.text,pulse:s?.pulse,charge:s?.charge,shift:w?.shift,
      watchStone:p.def.id!== 'h_watch_change'||[13,14,15,16].every(x=>p.map.get(x,0)===1&&p.map.get(x,33)===1),
      hatch:p.def.id==='h_gate'&&[43,44,45,46].every(x=>p.map.get(x,0)===0),
      westLocked:p.def.id==='h_seal_test'&&p.map.solids.some(s=>s.x===0&&s.y===6*16&&s.active&&!s.oneWay),
    };
  },render);
  const walk=async(x:number)=>{
    for(let i=0;i<36;i++){
      const s=await read(),d=x-s.x;if(Math.abs(d)<.22)return s;
      await key([d>0?right:left],Math.max(1,Math.min(80,Math.floor((Math.abs(d)-.22)*7))),8);
    }
    throw Error('walk '+x+': '+JSON.stringify(await read()));
  };
  const enter=async(k:string,room:string)=>{
    for(let i=0;i<48;i++){if((await read()).room===room)return;await key([k],4);}
    throw Error('cannot enter '+room+': '+JSON.stringify(await read()));
  };
  const standing=async(room:string,f:number)=>expect(await read()).toMatchObject({room,f,g:true,wet:false,hp:5,deaths:0,ending:null});
  const reload=async()=>{await page.reload();await start();};
  const snapshot=async(info:TestInfo,name:string)=>{
    await read(true);await page.screenshot({path:info.outputPath(name+'.png')});
  };
  return {tick,key,raw,read,walk,enter,standing,reload,snapshot};
}
type H=Awaited<ReturnType<typeof boot>>;

async function climb(h:H){
  await h.standing(gate,15);
  expect(await h.read()).toMatchObject({hatch:true});
  await h.walk(53.25);await h.key([jump],32,14);await h.standing(gate,12);
  await h.walk(51.6);await h.key([jump,left],24,22);await h.standing(gate,9);
  await h.walk(45.1);
  for(const f of [6,3]){await h.key([jump],33,15);await h.standing(gate,f);}
  await h.key([jump],33,15);
  const arrived=await h.read();
  expect(arrived).toMatchObject({room:trial,wet:false,hp:5,deaths:0});
  if(arrived.f===33){await h.key([jump,right],22,23);await h.standing(trial,30);}
  else await h.standing(trial,30);
  await h.walk(16.5);
  for(const f of [27,24,21,18,15]){await h.key([jump],33,15);await h.standing(trial,f);}
  await h.walk(23.5);await h.standing(trial,15);
}

async function retreat(h:H){
  await h.walk(15.7);
  for(const f of [18,21,24,27,30]){await h.key([down,jump],1,28);await h.standing(trial,f);}
  await h.key([down,jump],1,28);
  const landing=await h.read();
  expect(landing).toMatchObject({room:gate,hp:5,g:true,wet:false,ending:null,deaths:0,hatch:true});
  for(const f of [3,6,9]){
    if((await h.read()).f!==f)continue;
    await h.key([down,jump],1,28);
  }
  await h.standing(gate,15);
  await h.walk(32.5);await h.standing(gate,15);
}

test('083 Seal: zero light, native round trips, refill and only the intentional 44-frame release reads',async({page},info)=>{
  const h=await boot(page);
  for(let i=0;i<3;i++)await h.key(['KeyF'],1,25);
  expect((await h.read()).light).toBe(0);
  await climb(h);
  expect((await h.read()).light).toBe(0);
  await retreat(h);
  expect((await h.read()).flags[RAW]).toBeUndefined();
  await climb(h);
  await h.key([up],1);await h.tick(68);
  expect(await h.read()).toMatchObject({pulse:69,light:0});
  expect((await h.raw()).flags[RAW]).toBeUndefined();
  await h.tick(1);
  expect((await h.raw()).flags[RAW]).toBe(1);
  await h.key([light],49,1);
  expect((await h.read()).charge).toBe(0);
  expect((await h.raw()).flags[READ]).toBeUndefined();
  await h.walk(29.8);await h.key(['KeyX'],1,23);
  // +1 from the crystal plus the ordinary successful-hit return of .34.
  expect((await h.read()).light).toBeCloseTo(1.34,2);
  await h.walk(23.5);
  await h.key([light],20,1);
  expect((await h.read()).charge).toBe(0);
  expect((await h.raw()).flags[READ]).toBeUndefined();
  await page.keyboard.down(light);
  await h.tick(44);
  expect(await h.read()).toMatchObject({charge:44,lit:true,westLocked:true});
  expect((await h.raw()).flags[READ]).toBeUndefined();
  await h.snapshot(info,'083-ready-still-held');
  await page.keyboard.up(light);
  expect((await h.raw()).flags[READ]).toBeUndefined();
  await h.tick(1);
  const read=await h.raw();
  expect(read).toMatchObject({...payload,saveId:gate,flags:{[RAW]:1,[READ]:1},ending:null});
  await h.snapshot(info,'083-intentional-release');
  await h.key([light],44,3);
  expect(await h.raw()).toEqual(read);
  await retreat(h);
  await h.reload();await h.standing(gate,15);
  expect((await h.raw()).flags[READ]).toBe(1);
});

test('083 Seal: pause and stale held Light cancel; a new real release works afterward',async({page})=>{
  const h=await boot(page);
  await climb(h);
  await page.keyboard.down(light);
  await h.key([up],1,72);
  expect((await h.raw()).flags[RAW]).toBe(1);
  await h.tick(48);expect((await h.read()).charge).toBe(0);
  await page.keyboard.up(light);await h.tick(1);
  expect((await h.raw()).flags[READ]).toBeUndefined();
  await page.keyboard.down(light);await h.tick(44);
  expect((await h.read()).charge).toBe(44);
  await h.key(['Escape'],1,2);
  await page.waitForFunction(()=>!!((window as unknown as W).__game.scene as Play).modal);
  // The modal rejects Escape for its first three ticks; count from actual import completion.
  await page.keyboard.up(light);await h.tick(4);
  expect((await h.raw()).flags[READ]).toBeUndefined();
  await h.key(['Escape'],1,4);
  await page.waitForFunction(()=>!((window as unknown as W).__game.scene as Play).modal);
  expect((await h.read()).charge).toBe(0);
  await h.key([light],44,1);
  expect((await h.raw()).flags[READ]).toBe(1);
});

test('083 Seal: mixed legacy six can resume without Light, while five preserve old reading and recover to the Alley',async({page,browser})=>{
  const h=await boot(page,{room:trial,withoutLight:true,flags:{[READ]:1}});
  await h.standing(trial,33);
  expect(await h.read()).toMatchObject({ending:null,westLocked:false,flags:{[READ]:1}});
  expect((await h.raw()).flags[RAW]).toBeUndefined();
  expect((await h.raw()).abilities).toEqual([]);
  // Isolated profile: this dawn-era slot carries a read but not the sixth victory.
  const context=await browser.newContext({serviceWorkers:'block'});
  try{
    const alternate=await context.newPage();
    const k=await boot(alternate,{room:trial,withoutLight:true,bosses:['bronze','dark'],flags:{[READ]:1}});
    await k.standing(alley,13);
    expect(await k.raw()).toMatchObject({...payload,room:alley,saveId:'',abilities:[],ending:null,flags:{[READ]:1}});
    expect((await k.raw()).flags[RAW]).toBeUndefined();
  }finally{await context.close();}
});

test('083 Seal: trusted Chromium touch cancellation does not read, genuine on-button lift does',async({browser})=>{
  const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  try{
    const page=await context.newPage();
    const h=await boot(page);
    await climb(h);
    await h.key([up],1,70);
    expect((await h.raw()).flags[RAW]).toBe(1);
    const point=await page.evaluate(()=>{
      const touch=(window as unknown as {__touch:TouchControls}).__touch;
      const canvas=document.querySelector('canvas')!,r=canvas.getBoundingClientRect();
      const b=touch.buttons().find(v=>v.id==='light')!;
      return {x:r.left+b.x*r.width/canvas.width,y:r.top+b.y*r.height/canvas.height,id:1};
    });
    const cdp=await context.newCDPSession(page);
    const start=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    const lift=(type:'touchCancel'|'touchEnd')=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[]});
    await start();await h.tick(44);expect((await h.read()).charge).toBe(44);
    await lift('touchCancel');await h.tick(1);
    expect((await h.raw()).flags[READ]).toBeUndefined();
    expect((await h.read()).charge).toBe(0);
    await start();await h.tick(44);expect((await h.read()).charge).toBe(44);
    expect((await h.raw()).flags[READ]).toBeUndefined();
    await lift('touchEnd');await h.tick(1);
    expect((await h.raw()).flags[READ]).toBe(1);
  }finally{await context.close();}
});

test('083 Seal: releasing Light on the native jump takeoff frame does not read',async({page})=>{
  const h=await boot(page);
  await climb(h);
  await h.key([up],1,70);
  await page.keyboard.down(light);
  await h.tick(44);
  expect(await h.read()).toMatchObject({charge:44,g:true});
  await page.keyboard.down(jump);
  await page.keyboard.up(light);
  await h.tick(1);
  const takeoff=await h.read();
  // Player samples ground at frame start, before executing the actual jump.
  expect(takeoff.g).toBe(true);
  expect(takeoff.vy).toBeLessThan(0);
  expect((await h.raw()).flags[READ]).toBeUndefined();
  await page.keyboard.up(jump);
  await h.tick(44);
  await h.standing(trial,15);
  await h.key([light],44,1);
  expect((await h.raw()).flags[READ]).toBe(1);
});

async function trialWest(h:H){
  await h.walk(16.5);await h.standing(trial,15);
  await h.key([left,jump],21,25);await h.standing(trial,13);
  await h.walk(12.5);
  await h.key([left,jump],17,25);await h.standing(trial,11);
  await h.walk(8.5);
}

async function westToSafar(h:H){
  await h.enter(left,watch);await h.tick(8);await h.standing(watch,11);
  const hop=(dir:string,t=29)=>h.key([dir,jump],t,25);
  await h.walk(114.5);await h.tick(10);await h.standing(watch,14);
  await hop(right,18);await h.standing(watch,11);
  await h.walk(116.8);await hop(left);await h.standing(watch,11);
  await h.walk(109.7);await hop(left);await h.standing(watch,11);
  await h.walk(48.6);await h.standing(watch,16);
  await hop(left,26);await h.standing(watch,13);
  await h.walk(20.5);
}

async function safarToTrial(h:H){
  const hop=(t=29)=>h.key([right,jump],t,25);
  await h.walk(53.7);await h.standing(watch,16);
  await hop(23);await h.standing(watch,14);
  await h.walk(67.5);await hop(24);await h.standing(watch,11);
  await h.walk(104.5);await hop();await h.standing(watch,11);
  await h.walk(112.3);await hop();await h.standing(watch,11);
  await h.walk(147.5);await h.enter(right,trial);await h.tick(8);await h.standing(trial,11);
}

test('084 Watch: real Gate and Trial approaches, missed leap, interrupted handoff and timely 77→78 persistence',async({page},info)=>{
  const h=await boot(page,{flags:{[READ]:1}});
  await climb(h);await trialWest(h);await westToSafar(h);
  expect(await h.read()).toMatchObject({watchStone:true,shift:0});
  await h.key([up],1,30);expect((await h.read()).shift).toBe(31);
  await h.walk(26.5);expect((await h.read()).shift).toBe(0);
  expect((await h.raw()).flags[KEPT]).toBeUndefined();
  await h.walk(20.5);
  await h.key([up],1,76);expect((await h.read()).shift).toBe(77);
  await h.key(['Escape'],1,2);
  await page.waitForFunction(()=>!!((window as unknown as W).__game.scene as Play).modal);
  await h.tick(4);await h.key(['Escape'],1,4);
  expect((await h.read()).shift).toBe(0);
  expect((await h.raw()).flags[KEPT]).toBeUndefined();
  await h.key([up],1,76);expect((await h.read()).shift).toBe(77);
  expect((await h.raw()).flags[KEPT]).toBeUndefined();
  await h.snapshot(info,'084-safar-before');
  await h.tick(1);
  const saved=await h.raw();
  expect(saved).toMatchObject({...payload,ending:null,flags:{...oldFlags,[READ]:1,[KEPT]:1}});
  for(const flag of [RAW,'h_hatch','hisor_finale_ready','h_afterwatch_posted'])expect(saved.flags[flag]).toBeUndefined();
  await h.snapshot(info,'084-safar-held');
  await h.key([up],1,83);expect(await h.raw()).toEqual(saved);
  await safarToTrial(h);
  expect((await h.read()).flags[KEPT]).toBe(1);
  await h.reload();await h.standing(gate,15);
  expect((await h.raw()).flags[KEPT]).toBe(1);
});

test('084 Watch: fake and missing reading cannot cross or become a saved handoff',async({page,browser})=>{
  const h=await boot(page,{flags:{[READ]:-1,[RAW]:1}});
  await climb(h);await trialWest(h);
  await h.key([left],90,8);await h.standing(trial,11);
  expect((await h.read()).westLocked).toBe(true);
  expect((await h.raw()).flags[KEPT]).toBeUndefined();
  const context=await browser.newContext({serviceWorkers:'block'});
  try{
    const p=await context.newPage(),imported=await boot(p,{room:watch,flags:{[READ]:-1}});
    await imported.standing(gate,15);
    expect(await imported.raw()).toMatchObject({...payload,room:gate,saveId:gate,ending:null,flags:{[READ]:-1}});
    expect((await imported.raw()).flags[KEPT]).toBeUndefined();
  }finally{await context.close();}
});

test('084 Watch: a valid old Watch checkpoint preserves real reading and handoff, no false coda or ending',async({page})=>{
  const h=await boot(page,{room:watch,flags:{[READ]:1,[KEPT]:9}});
  await h.standing(watch,11);
  expect(await h.read()).toMatchObject({watchStone:true,shift:0,flags:{[READ]:1,[KEPT]:9}});
  const original=await h.raw();
  expect(original).toMatchObject({...payload,room:watch,saveId:watch,ending:null});
  await h.enter(right,trial);await h.tick(8);await h.standing(trial,11);
  expect(await h.raw()).toEqual(original);
});
