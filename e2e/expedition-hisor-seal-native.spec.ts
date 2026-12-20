import type { AdjacentCells } from '../src/gfx/adjacent-cells';
import { expect,test,type Page,type TestInfo } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';
import type { SaveData } from '../src/game/save';
import type { DialogModal } from '../src/ui/dialog';
import type { Title } from '../src/ui/title';
import type { SealTrial,WatchRelief } from '../src/game/entities/hisor-seal';
import type { Gate,Lamp } from '../src/game/entities/mech';
import type { Eagle,Knight,Golem,Fish,Jelly } from '../src/game/entities/enemies';
import type { Sign } from '../src/game/entities/items';
import type { TouchControls } from '../src/ui/touch';

test.use({serviceWorkers:'block',viewport:{width:960,height:540}});
type W=Window & {__game:Game;__loop:Loop};
const slot='expedition4:pamir_shadow_slot_0',gate='h_gate',trial='h_seal_test',alley='c_alley';
const RAW='hisor_pressure_seen',READ='hisor_trace_read',KEPT='hisor_watch_kept',watch='h_watch_change',wall='h_wall',tower='h_tower',ledger='h_open_ledger';
const left='ArrowLeft',right='ArrowRight',up='ArrowUp',down='ArrowDown',jump='Space',light='KeyV';
const oldFlags={'boss:serpent':1,'boss:dev':1,'boss:nahang':1,p_return_report_sent:1,'q:observatory':1};
const oldList=['bronze','dark','leopard'];
const LEDGER_DUTY='h_ledger_order_read',LEDGER_RECEIPT='h_ledger_receipt_read',LEDGER_DONE='h_ledger_witnessed';
const hall='h_hall',HALL_OPEN='hall:open',BOWLS=['lamp:h_hall:3,13','lamp:h_hall:4,5','lamp:h_hall:26,5'] as const;
const dungeon='h_dungeon',DUNGEON_FRESCO='hisor_dungeon',DUNGEON_VESSEL='vessel:h_dungeon:15,9';
const towerCoin='coins:h_tower:24,6',towerSecret='secret:h_tower:24,9',towerLetter='qi:let_astronom';
const payload={coins:117,collected:['coins:k_root:31,14','heart:p_star:4,14'],frescoes:['pamir_star'],
  equipped:[],amulets:['anchor'],maxHp:5,lightMax:3,deaths:0};
type Options={room?:string;flags?:Record<string,number>;bosses?:string[];withoutLight?:boolean;withoutReport?:boolean;collected?:string[];swim?:boolean;visited?:string[]};

async function boot(page:Page,opts:Options={}) {
  const room=opts.room??gate,flags:Record<string,number>={...oldFlags,...opts.flags},bosses=opts.bosses??oldList;
  if(opts.withoutReport)delete flags.p_return_report_sent;
  const abilities:SaveData['abilities']=opts.withoutLight?[]:['light'];
  if(opts.swim)abilities.push('swim');
  await page.addInitScript(({slot,room,flags,bosses,abilities,payload,visited})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:'ru',sfx:0,music:0}));
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room,saveId:room,...payload,flags,bosses,abilities,visited:['c_teahouse','c_alley','h_gate',room,...visited],
      ending:null,difficulty:'normal',
    }));
  },{slot,room,flags,bosses,abilities,visited:opts.visited??[],payload:opts.collected?{...payload,collected:opts.collected}:payload});
  const tick=(n:number)=>page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update();},n);
  const key=async(keys:string[],n:number,after=0)=>{
    for(const k of keys)await page.keyboard.down(k);
    try{await tick(n);}finally{for(const k of keys)await page.keyboard.up(k);}
    if(after)await tick(after);
  };
  const until=async(test:'wet'|'deep'|'out-depth'|'eastern'|'western'|'surface'|'westJump',keys:string[],limit:number)=>{
    for(const k of keys)await page.keyboard.down(k);
    try{
      return await page.evaluate(({test,limit})=>{
        const g=(window as unknown as W).__game,p=g.scene as Play;
        const q=p.player,match=()=>test==='wet'?q.inWater:test==='deep'?q.bottom/16>=32.35:test==='out-depth'?q.bottom/16>=30.15:
          test==='eastern'?q.cx/16>=19.08:test==='western'?q.cx/16<=12.9:
          test==='westJump'?q.cx/16<=19.55:p.map.at(q.cx,q.y+4)!==4;
        let air=q.air, hp=p.hp,hit:unknown=null;
        const telegraphs=new Set<string>();
        for(let i=0;i<limit&&!match();i++){
          g.update();air=Math.min(air,q.air);
          if(p.hp!==hp){hp=p.hp;hit={x:q.cx/16,f:q.bottom/16,foes:p.ents.filter(e=>e.enemy&&'anim' in e)
            .map(e=>({x:e.cx/16,y:e.cy/16,kind:'anim' in e?e.anim:null,state:'state' in e?e.state:null}))};}
          for(const e of p.ents)if(e.enemy&&!e.dead&&'anim' in e&&'windup' in e&&Number(e.windup)>0 &&
            (e.anim==='fish'||e.anim==='jelly'))telegraphs.add(e.anim);
        }
        return {met:match(),x:q.cx/16,f:q.bottom/16,air,hp:p.hp,hit,telegraphs:[...telegraphs]};
      },{test,limit});
    }finally{for(const k of keys)await page.keyboard.up(k);}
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
    const target=p.ents.find(e=>e.enemy&&'windup' in e) as Eagle|Knight|undefined;
    const hasGate=(key:string)=>p.ents.some(e=>'flag' in e&&e.flag===key&&'isOpen' in e&&(e as Gate).isOpen(p));
    const view=(p as unknown as {adjacent?:AdjacentCells}).adjacent?.margin(false,p.save.visited,hasGate,p.player.cx,p.player.cy);
    const wetFoes=p.def.id==='h_dungeon'?(p.ents.filter(e=>e.enemy&&('anim' in e)&&(e.anim==='fish'||e.anim==='jelly')) as (Fish|Jelly)[])
      .map(e=>({kind:e.anim,alive:!e.dead,state:e.state,windup:e.windup})):[];
    const golem=p.def.id==='h_hall'?target as Golem|undefined:undefined;
    const bowls=p.def.id==='h_hall'?p.ents.filter(e=>'charge' in e&&'need' in e&&'lit' in e) as Lamp[]:[];
    const hallWarning=p.def.id==='h_hall'?p.ents.find(e=>'text' in e && String(e.text).includes('Слева слышны шаги голема')) as Sign|undefined:undefined;
    const intakeCue=p.def.id==='h_dungeon'?p.ents.find(e=>'text' in e&&String(e.text).includes('Нырни вправо под камень')) as Sign|undefined:undefined;
    const carving=p.ents.find(e=>e.x===17&&e.y===27*16&&'show' in e) as Sign|undefined;
    const dialog=(p.modal&&'script' in p.modal)?p.modal as DialogModal:null;
    return {room:p.def.id,x:p.player.cx/16,f:p.player.bottom/16,g:p.player.onGround,vy:p.player.body.vy,wet:p.player.inWater,
      hp:p.hp,light:p.light,lit:p.lighting,ending:p.save.ending,deaths:p.save.deaths,
      flags:p.save.flags,toast:p.toast?.text,pulse:s?.pulse,charge:s?.charge,shift:w?.shift,
      watchStone:p.def.id!=='h_watch_change'||[13,14,15,16].every(x=>p.map.get(x,0)===1),
      wallStone:p.def.id!=='h_wall'||[6,7,8,9,10].every(y=>p.map.get(119,y)===1)
        &&[13,14,15,16].every(x=>p.map.get(x,33)===1),
      gateWestStone:p.def.id!=='h_gate'||[6,7,8,9,10].every(y=>p.map.get(0,y)===1),
      lockedBottom:p.def.id==='h_watch_change'&&p.map.solids.some(q=>q.x===13*16&&q.y===33*16&&q.active&&!q.oneWay),
      eagle:p.def.id==='h_wall'&&target&&!target.dead?{state:target.state,windup:target.windup,x:target.cx/16,y:target.cy/16}:null,
      knight:p.def.id==='h_tower'&&target&&!target.dead?{state:target.state,windup:target.windup,x:target.cx/16}:null,
      fake:p.fakeAlpha,hallWarning:hallWarning?.show,
      hallStone:p.def.id!=='h_hall'||[40,41,42,43,44].every(y=>p.map.get(119,y)===1)
        ||p.map.solids.some(q=>q.x===119*16&&q.y===40*16&&q.active&&!q.oneWay),
      intakeCue:intakeCue?.show,
      dungeonGate:p.def.id==='h_dungeon'&&p.map.solids.some(q=>q.x===0&&q.y===6*16&&q.active&&!q.oneWay),
      intake:p.def.id==='h_dungeon'&&p.map.solids.some(q=>q.x===11*16&&q.y===23*16&&q.active&&!q.oneWay),
      throneStone:p.def.id!=='h_dungeon'||[6,7,8,9,10].every(y=>p.map.get(119,y)===1),
      margin:view?{x:view.x,y:view.y,known:'selected' in view?view.selected?.room.id:undefined}:null,
      fresco:p.modal&&'fresh' in p.modal&&'id' in p.modal?{id:p.modal.id,fresh:p.modal.fresh}:null,
      wetFoes,air:p.player.air,headWater:p.map.at(p.player.cx,p.player.y+3)===4,
      hallCollar:p.def.id==='h_hall'?[13,14,15,16].map(x=>p.map.get(x,17)):[],
      bowls:bowls.map(l=>[l.lit,l.charge]),golem:golem?{state:golem.state,windup:golem.windup,dead:golem.dead}:null,
      carving:carving?.show,plate:[p.map.get(3,26),p.map.get(3,27)],
      towerClosed:p.def.id!=='h_tower'||[23,24,25,26,27].every(y=>p.map.get(0,y)===1)
        &&[43,44,45,46].every(x=>p.map.get(x,0)===1),
      archiveClosed:p.def.id!=='h_open_ledger'||[6,7,8,9,10].every(y=>p.map.get(0,y)===1)
        &&[13,14,15,16].every(x=>p.map.get(x,0)===1)
        &&[43,44,45,46].every(x=>p.map.get(x,33)===1),
      dialog:dialog?{i:dialog.i,len:dialog.script.length,text:dialog.script[dialog.i]?.text,age:dialog.t}:null,
      collected:p.save.collected,coins:p.save.coins,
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
  const standing=async(room:string,f:number,hp=5)=>expect(await read()).toMatchObject({room,f,g:true,wet:false,hp,deaths:0,ending:null});
  const reload=async()=>{await page.reload();await start();};
  const snapshot=async(info:TestInfo,name:string)=>{
    await read(true);await page.screenshot({path:info.outputPath(name+'.png')});
  };
  return {tick,key,raw,read,walk,enter,standing,reload,snapshot,until};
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

async function watchWell(h:H){
  await h.walk(15.2);await h.standing(watch,13);
  for(const f of [16,19,22,25,28,31]){
    await h.key([down,jump],1,29);await h.standing(watch,f);
  }
}
async function dropWall(h:H){
  await watchWell(h);await h.key([down,jump],1,29);await h.standing(wall,3);
}
async function wallHome(h:H,hp=5){
  await h.walk(15.35);await h.standing(wall,12,hp);
  for(const f of [9,6,3]){await h.key([jump],33,18);await h.standing(wall,f,hp);}
  await h.key([jump],33,18);
  const returned=await h.read();
  expect(returned).toMatchObject({room:watch,g:true,hp,ending:null,deaths:0});
  for(const f of [31,28,25,22,19,16,13]){
    if((await h.read()).f===f&&f!==13)await h.key([jump],33,18);
  }
  await h.standing(watch,13,hp);
}
async function firstToCairn(h:H,info?:TestInfo,legacy=false){
  await h.walk(49);await h.standing(wall,12);
  await h.walk(54.1);await h.tick(15);await h.standing(wall,14);
  await h.key([left,jump],20,28);await h.standing(wall,12);
  await h.walk(51.5);await h.key([right,jump],34,28);await h.standing(wall,11);
  await h.walk(59.5);
  for(let i=0;i<180&&(await h.read()).eagle?.state!==1;i++)await h.tick(1);
  const warn=await h.read();
  expect(warn.eagle).toMatchObject({state:1,windup:expect.any(Number)});
  expect(warn.eagle!.windup).toBeGreaterThan(0);
  if(info)await h.snapshot(info,'085-eagle-warning');
  for(let i=0;i<28&&(await h.read()).eagle?.state===1;i++)await h.tick(1);
  expect((await h.read()).eagle?.state).toBe(2);
  await h.key([right],45,8);
  await h.walk(86.5);
  const hp=(await h.read()).hp;
  expect(hp).toBeGreaterThan(0);
  await h.standing(wall,11,legacy?hp:5);
  return hp;
}
async function backFromCairn(h:H,hp=5){
  // Lure a distinct return-side warning, step beneath the stone, then cross
  // during the bird's recovery instead of jumping at the start of its dive.
  await h.tick(140);await h.standing(wall,11,hp);
  for(let i=0;i<62;i++){
    const approach=await h.read();
    if(approach.eagle?.state!==0||approach.x<=74.6)break;
    await h.key([left],3);
  }
  for(let i=0;i<160&&(await h.read()).eagle?.state===0;i++)await h.tick(1);
  expect((await h.read()).eagle?.state).toBe(1);
  await h.walk(78.3);
  for(let i=0;i<90&&(await h.read()).eagle?.state!==0;i++)await h.tick(1);
  expect((await h.read()).eagle?.state).toBe(0);
  await h.standing(wall,11,hp);
  await h.walk(56.85);await h.key([left,jump],34,28);await h.standing(wall,12,hp);
  await wallHome(h,hp);
}

test('085 Wall: genuine Watch shaft, ordinary return, eagle warning/dive and honest fresh cairn',async({page},info)=>{
  const h=await boot(page,{room:watch,flags:{[READ]:1,[KEPT]:9},withoutLight:true});
  await h.standing(watch,11);
  await westToSafar(h);
  await dropWall(h);
  await h.tick(114);await h.standing(wall,3);
  expect(await h.read()).toMatchObject({eagle:{state:0},wallStone:true});
  await h.snapshot(info,'085-dry-arrival');
  for(const f of [6,9,12]){await h.key([down,jump],1,29);await h.standing(wall,f);}
  await wallHome(h);
  await dropWall(h);
  for(const f of [6,9,12]){await h.key([down,jump],1,29);await h.standing(wall,f);}
  await firstToCairn(h,info);
  expect((await h.read()).toast).toContain('Каменный тур');
  expect(await h.raw()).toMatchObject({...payload,abilities:[],ending:null,flags:{[READ]:1,[KEPT]:9}});
  for(const k of ['q:flags','qi:flag_wall','h_hatch','hisor_finale_ready'])expect((await h.raw()).flags[k]).toBeUndefined();
  await h.snapshot(info,'085-flag-cairn');
  await backFromCairn(h);
  expect(await h.read()).toMatchObject({flags:{[READ]:1,[KEPT]:9},ending:null});
});

test('085 Wall: a real no-WATCH shaft is blocked; incompatible imported Wall uses the true previous samovar',async({page,browser})=>{
  const h=await boot(page,{room:watch,flags:{[READ]:1,[KEPT]:-1},withoutLight:true});
  await westToSafar(h);
  await watchWell(h);await h.key([down,jump],1,35);
  await h.standing(watch,33);
  expect((await h.read()).lockedBottom).toBe(true);
  await h.key([down,jump],1,35);await h.standing(watch,33);
  expect((await h.raw()).flags[KEPT]).toBe(-1);
  const context=await browser.newContext({serviceWorkers:'block'});
  try{
    const p=await context.newPage(),old=await boot(p,{room:wall,flags:{[KEPT]:9,'q:flags':1,'qi:flag_eagle':1}});
    await old.standing(gate,15);
    expect(await old.read()).toMatchObject({x:32.5,gateWestStone:true});
    expect(await old.raw()).toMatchObject({...payload,room:gate,saveId:gate,ending:null,flags:{[KEPT]:9,'q:flags':1,'qi:flag_eagle':1}});
    expect((await old.raw()).flags[READ]).toBeUndefined();
  }finally{await context.close();}
});

test('085 Wall: an eligible imported old flag order plants only its original wall flag',async({page})=>{
  const h=await boot(page,{room:wall,flags:{[READ]:1,[KEPT]:1,'q:flags':1,'qi:flag_eagle':1},withoutLight:true});
  await h.standing(wall,12);
  const hp=await firstToCairn(h,undefined,true);
  const saved=await h.raw();
  expect(saved).toMatchObject({...payload,room:wall,saveId:wall,ending:null,abilities:[],
    flags:{[READ]:1,[KEPT]:1,'q:flags':1,'qi:flag_eagle':1,'qi:flag_wall':1}});
  await h.tick(18);expect(await h.raw()).toEqual(saved);
  await backFromCairn(h,hp);
  await h.reload();await h.standing(wall,12);
  expect((await h.raw()).flags['qi:flag_wall']).toBe(1);
});

async function intoTower(h:H){
  await h.standing(wall,12);
  await h.walk(11.4);
  await h.key([left,jump],19,28);
  await h.standing(wall,11);
  await h.enter(left,tower);await h.tick(9);await h.standing(tower,28);
}
async function towerMain(h:H){
  await h.walk(182.5);await h.tick(14);await h.standing(tower,31);
  await h.key([left,jump],20,28);await h.standing(tower,28);
}
async function towerHome(h:H){
  await h.walk(180.4);await h.tick(14);await h.standing(tower,31);
  await h.key([right,jump],25,28);await h.standing(tower,28);
  await h.walk(207.5);
  await h.enter(right,wall);await h.tick(8);await h.standing(wall,11);
}
async function passKnight(h:H,dir:string,info?:TestInfo){
  for(let i=0;i<170&&(await h.read()).knight?.state!==1;i++)await h.key([dir],1);
  expect((await h.read()).knight).toMatchObject({state:1,windup:expect.any(Number)});
  expect((await h.read()).knight!.windup).toBeGreaterThan(0);
  if(info)await h.snapshot(info,dir===left?'086-knight-west-tell':'086-knight-east-tell');
  await h.key([dir,jump],34,15);
  const passed=await h.read();
  await h.standing(tower,28);
  expect(passed.knight).not.toBeNull();
  if(dir===left)expect(passed.x).toBeLessThan(passed.knight!.x);
  else expect(passed.x).toBeGreaterThan(passed.knight!.x);
}
async function descendTowerSecret(h:H){
  await h.walk(81.3);await h.standing(tower,28);
  for(const f of [31,34,37,40,43,46]){
    await h.key([down,jump],1,29);await h.standing(tower,f);
  }
  await h.walk(67.5);await h.standing(tower,46);
}
async function ascendTowerSecret(h:H){
  await h.walk(81.3);
  for(const f of [43,40,37,34,31,28]){
    await h.key([jump],34,17);await h.standing(tower,f);
  }
  await h.walk(93.3);await h.standing(tower,28);
}

test('086 Tower: real Wall mouth, both Knight warnings, east-facing strike and no fake route or pickup',async({page},info)=>{
  const h=await boot(page,{room:wall,flags:{[READ]:1,[KEPT]:9},withoutLight:true});
  await intoTower(h);
  await h.snapshot(info,'086-real-east-seam');
  await towerMain(h);
  await h.walk(47);await passKnight(h,left,info);
  await h.walk(5);await h.standing(tower,28);
  const before=await h.read();
  expect(before).toMatchObject({towerClosed:true,carving:0,coins:payload.coins,collected:payload.collected});
  expect(before.plate.every(n=>n!==0&&n!==1)).toBe(true);
  await h.walk(5.4);await h.key([left],5,8);await h.key(['KeyX'],1,23);
  expect(await h.read()).toMatchObject({towerClosed:true,plate:[0,0],coins:payload.coins,ending:null});
  await h.walk(1.65);await h.standing(tower,28);
  const revealed=await h.read();
  expect(revealed.carving).toBeGreaterThan(0);
  expect(revealed.collected.slice(payload.collected.length)).toEqual([expect.stringMatching(/^wall:h_tower:3,2[67]$/)]);
  for(const k of ['sim:well','h_hatch','hisor_finale_ready',towerLetter])expect(revealed.flags[k]).toBeUndefined();
  await h.snapshot(info,'086-east-seal-closed-wall');
  await h.walk(5);await passKnight(h,right,info);
  await towerHome(h);
  await intoTowerFromLip(h);
  expect(await h.read()).toMatchObject({towerClosed:true,plate:[0,0],coins:payload.coins,collected:revealed.collected});
});
async function intoTowerFromLip(h:H){
  await h.standing(wall,11);
  await h.enter(left,tower);await h.tick(9);await h.standing(tower,28);
}

test('086 Tower: deliberately hidden +5 and archived letter persist exactly once through native Continue',async({page})=>{
  const h=await boot(page,{room:wall,flags:{[READ]:1,[KEPT]:1},withoutLight:true});
  await intoTower(h);await towerMain(h);
  await descendTowerSecret(h);
  const saved=await h.raw();
  expect(saved).toMatchObject({...payload,coins:payload.coins+5,abilities:[],ending:null,
    flags:{[READ]:1,[KEPT]:1,[towerLetter]:1},collected:[...payload.collected,towerSecret,towerCoin]});
  await ascendTowerSecret(h);await towerHome(h);
  await h.reload();await h.standing(wall,12);
  await intoTower(h);await towerMain(h);await descendTowerSecret(h);
  expect(await h.raw()).toEqual(saved);
  await ascendTowerSecret(h);await towerHome(h);
});

test('086 Tower: both archived plate coordinates restore the group, while an unearned Tower slot lands at Gate',async({browser})=>{
  const context=await browser.newContext({serviceWorkers:'block'});
  try{
    for(const row of [26,27]){
      // Each loop receives a separate profile, not the saved data of a prior run.
      const slotContext=await browser.newContext({serviceWorkers:'block'});
      try{
        const p=await slotContext.newPage(),h=await boot(p,{room:tower,flags:{[READ]:1,[KEPT]:1},withoutLight:true,
          collected:[...payload.collected,`wall:h_tower:3,${row}`]});
        await h.standing(tower,28);
        expect(await h.read()).toMatchObject({plate:[0,0],towerClosed:true});
      }finally{await slotContext.close();}
    }
    const h=await boot(await context.newPage(),{room:tower,flags:{[READ]:1},withoutLight:true});
    await h.standing(gate,15);
    expect(await h.raw()).toMatchObject({...payload,room:gate,saveId:gate,ending:null,flags:{[READ]:1}});
    expect((await h.raw()).flags[KEPT]).toBeUndefined();
  }finally{await context.close();}
});

async function descendFromTower(h:H){
  await h.standing(tower,28);await towerMain(h);
  await h.walk(47);await passKnight(h,left);
  await h.walk(15.3);await h.standing(tower,28);
  for(const f of [31,34,37,40,43,46,49,52,55,58,61,64]){
    await h.key([down,jump],1,29);await h.standing(tower,f);
  }
  await h.key([down,jump],1,29);await h.standing(ledger,3);
  for(const f of [6,9,12,15]){
    await h.key([down,jump],1,29);await h.standing(ledger,f);
  }
}
async function archiveDuty(h:H){
  await h.walk(39.7);await h.key([jump],33,16);await h.standing(ledger,13);
  await h.walk(38.5);await h.key([jump,left],26,28);await h.standing(ledger,11);
  await h.walk(29.5);await h.standing(ledger,11);
}
async function archiveLower(h:H){
  await h.walk(52.3);await h.standing(ledger,15);
  for(const f of [18,21,24,26]){
    await h.key([down,jump],1,29);await h.standing(ledger,f);
  }
}
async function archiveToTower(h:H){
  await h.walk(52.3);
  for(const f of [24,21,18,15]){await h.key([jump],33,16);await h.standing(ledger,f);}
  await h.walk(44.5);
  for(const f of [12,9,6,3]){await h.key([jump],33,16);await h.standing(ledger,f);}
  await h.key([jump],33,16);
  const arrival=await h.read();
  expect(arrival).toMatchObject({room:tower,g:true,hp:5,ending:null,deaths:0,towerClosed:true});
  for(const f of [64,61,58,55,52,49,46,43,40,37,34,31]){
    if((await h.read()).f===f)await h.key([jump],33,16);
  }
  await h.standing(tower,28);
}
async function nextArchiveLine(h:H){
  // First tap finishes type-in; the second is an actual acknowledgement.
  await h.tick(12);
  await h.key(['Enter'],1,3);
  await h.key(['Enter'],1,2);
}

test('087 Archive: native dry Tower approach, empty report independent, grounded papers and only the last line writes',async({page},info)=>{
  const h=await boot(page,{room:tower,flags:{[READ]:1,[KEPT]:1},withoutReport:true});
  for(let i=0;i<3;i++)await h.key(['KeyF'],1,25);
  expect((await h.read()).light).toBe(0);
  await descendFromTower(h);expect(await h.read()).toMatchObject({archiveClosed:true,light:0});
  await archiveDuty(h);
  await h.key([jump,up],1,45);await h.standing(ledger,11);
  expect((await h.raw()).flags[LEDGER_DUTY]).toBeUndefined();
  // Deliberately take the recess that was a dead end before the backed step.
  await h.walk(19.5);await h.tick(12);await h.standing(ledger,13);
  await h.key([down,jump],1,29);await h.standing(ledger,15);
  await h.key([jump],33,16);await h.standing(ledger,13);
  await h.snapshot(info,'087-west-shelf-return-no-hook');
  await h.key([right,jump],24,25);await h.standing(ledger,11);
  await h.walk(29.5);await h.standing(ledger,11);
  await h.key([up],1,4);
  expect((await h.raw()).flags[LEDGER_DUTY]).toBe(1);
  expect((await h.raw()).flags[LEDGER_RECEIPT]).toBeUndefined();
  await h.snapshot(info,'087-orders-and-optional-hook-rings');
  await archiveLower(h);
  await h.walk(28.5);await h.key([up],1,4);
  expect((await h.read()).toast).toContain('обе книги');
  expect((await h.read()).dialog).toBeNull();
  await h.walk(64.5);await h.key([up],1,4);
  expect(await h.read()).toMatchObject({light:0,toast:expect.stringContaining('нет подписи')});
  expect((await h.raw()).flags[LEDGER_RECEIPT]).toBe(1);
  await h.walk(28.5);await h.key([up],1,4);
  expect((await h.read()).dialog).toMatchObject({i:0,len:4});
  await nextArchiveLine(h);
  expect((await h.read()).dialog).toMatchObject({i:1});
  expect((await h.raw()).flags[LEDGER_DONE]).toBeUndefined();
  await h.reload();await h.standing(tower,28);
  expect((await h.raw()).flags).toMatchObject({[READ]:1,[KEPT]:1,[LEDGER_DUTY]:1,[LEDGER_RECEIPT]:1});
  expect((await h.raw()).flags[LEDGER_DONE]).toBeUndefined();
  for(let i=0;i<3;i++)await h.key(['KeyF'],1,25);
  await descendFromTower(h);await archiveLower(h);
  await h.walk(28.5);await h.key([up],1,4);
  for(const i of [1,2,3]){
    await nextArchiveLine(h);
    expect((await h.read()).dialog).toMatchObject({i,len:4});
    expect((await h.raw()).flags[LEDGER_DONE]).toBeUndefined();
  }
  await nextArchiveLine(h);
  expect((await h.read()).dialog).toBeNull();
  const saved=await h.raw();
  expect(saved).toMatchObject({...payload,abilities:['light'],room:tower,saveId:tower,ending:null,
    flags:{[READ]:1,[KEPT]:1,[LEDGER_DUTY]:1,[LEDGER_RECEIPT]:1,[LEDGER_DONE]:1}});
  for(const k of ['p_return_report_sent','boss:shadow','h_hatch','hisor_finale_ready'])expect(saved.flags[k]).toBeUndefined();
  await h.snapshot(info,'087-witnessed-open-line');
  await h.key([up],1,8);expect(await h.raw()).toEqual(saved);
  await archiveToTower(h);
});

test('087 Archive: historical witness stays read-only; optional report does not invent an arrival or an ending',async({page})=>{
  const h=await boot(page,{room:ledger,flags:{[READ]:1,[KEPT]:1,[LEDGER_DONE]:7},withoutLight:true});
  await h.standing(ledger,3);
  for(const f of [6,9,12,15]){await h.key([down,jump],1,29);await h.standing(ledger,f);}
  await archiveLower(h);
  await h.walk(28.5);await h.key([up],1,10);
  expect((await h.read()).dialog).toBeNull();
  expect((await h.raw()).flags[LEDGER_DONE]).toBe(7);
  expect((await h.raw()).flags[LEDGER_RECEIPT]).toBeUndefined();
  await h.walk(64.5);await h.key([up],1,6);
  const after=await h.read();
  expect(after.toast).toContain('нет подписи');expect(after.toast).toContain('Мадина');
  expect(after).toMatchObject({archiveClosed:true,ending:null,flags:{[LEDGER_DONE]:7,[LEDGER_RECEIPT]:1,p_return_report_sent:1}});
  await archiveToTower(h);
  expect((await h.raw()).abilities).toEqual([]);
});

test('087 Archive: unearned imported spots recover to the previous real samovar or Alley without fabricating proof',async({browser})=>{
  for(const five of [false,true]){
    const c=await browser.newContext({serviceWorkers:'block'});
    try{
      const h=await boot(await c.newPage(),{room:ledger,flags:{[READ]:1,[LEDGER_DONE]:7},withoutLight:true,
        ...(five?{bosses:['bronze','dark']}:{}),withoutReport:true});
      await h.standing(five?alley:gate,five?13:15);
      expect(await h.raw()).toMatchObject({...payload,room:five?alley:gate,saveId:five?'':gate,ending:null,
        flags:{[READ]:1,[LEDGER_DONE]:7},abilities:[]});
      expect((await h.raw()).flags[KEPT]).toBeUndefined();
      expect((await h.raw()).flags[LEDGER_DUTY]).toBeUndefined();
    }finally{await c.close();}
  }
});

async function archiveToHall(h:H){
  await h.walk(104.5);await h.standing(ledger,15);
  for(const f of [12,9,6,3]){await h.key([jump],33,16);await h.standing(ledger,f);}
  await h.key([jump],33,16);await h.standing(hall,12);
}
async function hallDown(h:H, start:number){
  const settle=29;
  for(const f of [18,21,24,27,30,33,36,39,42])if(f>start){
    await h.key([down,jump],1,settle);await h.standing(hall,f);
  }
}
async function hallUp(h:H){
  await h.key([jump,left],17,35);await h.standing(hall,42);
  await h.walk(107.5);
  for(const f of [39,36,33,30,27,24,21,18,15]){await h.key([jump],33,16);await h.standing(hall,f);}
  await h.walk(105.5);await h.key([jump,left],27,28);await h.standing(hall,12);
}
async function hallToArchive(h:H){
  await h.walk(14.5);await h.standing(hall,12);
  await h.key([down,jump],1,29);await h.standing(ledger,3);
}
test('088 Hall: both Archive directions, empty Light, two persistent bowls then grounded third without witness',async({page},info)=>{
  const h=await boot(page,{room:ledger,flags:{[READ]:1,[KEPT]:1,hall:9},withoutReport:true});
  await h.standing(ledger,3);
  for(const f of [6,9,12,15]){await h.key([down,jump],1,29);await h.standing(ledger,f);}
  for(let i=0;i<3;i++)await h.key(['KeyF'],1,25);
  expect((await h.read()).light).toBe(0);
  await archiveToHall(h);
  expect(await h.read()).toMatchObject({hallCollar:[0,0,0,0]});
  await h.snapshot(info,'088-native-archive-arrival');
  await h.walk(25.5);await h.key([light],48,2);
  expect((await h.read()).light).toBe(0);
  expect((await h.raw()).flags[BOWLS[0]]).toBeUndefined();
  await h.walk(19.9);await h.key([right],4,3);await h.key(['KeyX'],1,23);
  expect((await h.read()).light).toBeGreaterThan(0.99);
  await h.walk(25.5);
  await h.key([light],39);
  expect((await h.raw()).flags[BOWLS[0]]).toBeUndefined();
  await h.key([light],1,2);
  expect((await h.raw()).flags).toMatchObject({hall:1,[BOWLS[0]]:1});
  await h.walk(72.5);await h.key([light],40,4);
  expect((await h.raw()).flags).toMatchObject({hall:2,[BOWLS[0]]:1,[BOWLS[1]]:1});
  expect((await h.raw()).flags[HALL_OPEN]).toBeUndefined();
  await hallToArchive(h);
  await h.reload();await h.standing(ledger,3);
  for(const f of [6,9,12,15]){await h.key([down,jump],1,29);await h.standing(ledger,f);}
  await archiveToHall(h);expect((await h.read()).bowls.map(l=>l[0])).toEqual([true,true,false]);
  await h.walk(107.5);await h.standing(hall,15);await hallDown(h,15);
  await h.tick(12);expect((await h.read()).hallWarning).toBeGreaterThan(.8);
  await h.snapshot(info,'088-warning-on-safe-approach');
  await h.walk(112.5);await h.tick(18);await h.standing(hall,45);
  expect((await h.read()).hallWarning).toBeLessThan(.05);
  for(let i=0;i<30 && !(await h.read()).golem?.windup;i++)await h.tick(4);
  expect((await h.read()).golem).toMatchObject({state:3,windup:expect.any(Number),dead:false});
  expect((await h.read()).golem!.windup).toBeGreaterThan(0);
  await h.snapshot(info,'088-third-bowl-under-cover');
  await h.tick(42);await h.standing(hall,45);
  expect((await h.read()).golem).toMatchObject({state:2,dead:false});
  await h.key([light],40,4);
  await h.snapshot(info,'088-third-bowl-lit');
  expect((await h.raw()).flags).toMatchObject({hall:3,[BOWLS[0]]:1,[BOWLS[1]]:1,[BOWLS[2]]:1,[HALL_OPEN]:1});
  expect((await h.raw()).flags[LEDGER_DONE]).toBeUndefined();
  expect((await h.raw()).flags.p_return_report_sent).toBeUndefined();
  expect((await h.raw()).ending).toBeNull();
  const xs=await h.walk(117.5);expect(xs.hallStone).toBe(true);
  await h.key([right],40,12);await h.standing(hall,45);
  await h.walk(112.5);await hallUp(h);await hallToArchive(h);
  expect((await h.raw()).flags[HALL_OPEN]).toBe(1);
});
test('088 Hall: independent Tower path without Archive witness or Light, old completion and bedrock preserved',async({page},info)=>{
  const h=await boot(page,{room:tower,flags:{[READ]:1,[KEPT]:1,[HALL_OPEN]:4},withoutLight:true,withoutReport:true});
  await h.standing(tower,28);await towerMain(h);
  await h.walk(82.5);await h.standing(tower,28);
  for(const f of [31,34,37,40,43,46]){
    await h.key([down,jump],1,29);await h.standing(tower,f);
  }
  await h.walk(79.6);await h.key([down,jump],1,29);await h.standing(tower,49);
  await h.walk(74.5);await h.standing(tower,49);
  expect((await h.read()).fake).toBe(1);
  await h.key([down,jump],1,29);await h.standing(hall,3);
  for(const f of [6,9,12]){await h.key([down,jump],1,29);await h.standing(hall,f);}
  expect((await h.read()).bowls.map(l=>l[0])).toEqual([true,true,true]);
  await h.snapshot(info,'088-independent-tower-arrival');
  await h.walk(14.5);
  for(const f of [9,6,3]){await h.key([jump],33,16);await h.standing(hall,f);}
  await h.key([jump],33,16);await h.standing(tower,49);
  expect(await h.read()).toMatchObject({fake:1,collected:payload.collected});
  await h.snapshot(info,'088-tower-return-sill');
  await h.walk(79.6);await h.key([jump],33,16);await h.standing(tower,46);
  await h.walk(82.5);
  for(const f of [43,40,37,34,31]){await h.key([jump],33,16);await h.standing(tower,f);}
  await h.key([jump],33,16);await h.standing(tower,28);
  expect((await h.raw()).flags).toMatchObject({[HALL_OPEN]:4});
  expect((await h.raw()).flags[LEDGER_DONE]).toBeUndefined();
  expect((await h.raw()).abilities).toEqual([]);
});
test('088 Hall: eligible historic alternate save needs no WATCH, malformed guardian context safely restores at Alley',async({browser})=>{
  for(const variant of ['legacy','five','distinct','missing-light'] as const){
    const five=variant==='five',distinct=variant==='distinct',missing=variant==='missing-light';
    const c=await browser.newContext({serviceWorkers:'block'});
    try{
      const flags:Record<string,number>=missing?{hall:9}:distinct?{[BOWLS[0]]:1,[BOWLS[1]]:2,[BOWLS[2]]:3}:{[HALL_OPEN]:4};
      const h=await boot(await c.newPage(),{room:hall,flags,withoutLight:true,withoutReport:true,
        ...(five?{bosses:['bronze','dark']}: {})});
      await h.standing(five?alley:hall,five?13:12);
      expect(await h.raw()).toMatchObject({room:five?alley:hall,saveId:five?'':hall,ending:null,
        flags:distinct?{...flags,hall:3,[HALL_OPEN]:1}:flags,abilities:[]});
      expect((await h.raw()).flags[KEPT]).toBeUndefined();
      expect((await h.raw()).flags[LEDGER_DONE]).toBeUndefined();
      if(missing){
        await h.walk(25.5);await h.key([light],55,1);
        expect((await h.read()).bowls.map(l=>l[0])).toEqual([false,false,false]);
        expect((await h.raw()).flags[HALL_OPEN]).toBeUndefined();
        expect((await h.raw()).flags[BOWLS[0]]).toBeUndefined();
      }else if(!five)expect((await h.read()).bowls.map(l=>l[0])).toEqual([true,true,true]);
    }finally{await c.close();}
  }
});

async function dryDownFromArchiveRoof(h:H){
  await h.standing(ledger,3);
  for(const f of [6,9,12,15]){await h.key([down,jump],1,29);await h.standing(ledger,f);}
}
async function hallDungeonLip(h:H){
  await h.walk(107.5);await h.standing(hall,15);await hallDown(h,15);
  await h.walk(112.5);await h.tick(18);await h.standing(hall,45);
  await h.walk(117.5);await h.standing(hall,45);
}
async function dungeonEnter(h:H){
  await hallDungeonLip(h);
  expect(await h.read()).toMatchObject({hallStone:false,margin:{known:dungeon,x:expect.any(Number)}});
  expect((await h.read()).margin!.x).toBeGreaterThan(0);
  await h.enter(right,dungeon);await h.tick(10);await h.standing(dungeon,11);
  expect(await h.read()).toMatchObject({throneStone:true,dungeonGate:false});
}
async function dungeonExit(h:H){
  await h.walk(1.6);
  expect(await h.read()).toMatchObject({margin:{known:hall,x:expect.any(Number)}});
  expect((await h.read()).margin!.x).toBeLessThan(0);
  await h.enter(left,hall);await h.tick(10);await h.standing(hall,45);
}
async function finishArchiveWitness(h:H){
  await archiveDuty(h);await h.key([up],1,4);
  await archiveLower(h);
  await h.walk(64.5);await h.key([up],1,4);
  await h.walk(28.5);await h.key([up],1,4);
  expect((await h.read()).dialog).toMatchObject({i:0,len:4});
  for(let i=0;i<4;i++)await nextArchiveLine(h);
  expect((await h.raw()).flags).toMatchObject({[LEDGER_DUTY]:1,[LEDGER_RECEIPT]:1,[LEDGER_DONE]:1});
  expect((await h.raw()).flags.p_return_report_sent).toBeUndefined();
  await h.walk(52.3);
  for(const f of [24,21,18,15]){await h.key([jump],33,16);await h.standing(ledger,f);}
}

test('089 Dungeon: actual no-report Archive witness unlocks both cameras; dry catch and fresco need no extra ability',async({page},info)=>{
  const h=await boot(page,{room:ledger,flags:{[READ]:1,[KEPT]:1,[HALL_OPEN]:4},withoutLight:true,withoutReport:true});
  await dryDownFromArchiveRoof(h);await archiveToHall(h);await hallDungeonLip(h);
  expect(await h.read()).toMatchObject({hallStone:true,margin:{x:0}});
  await h.key([right],48,6);await h.standing(hall,45);
  expect((await h.raw()).flags[LEDGER_DONE]).toBeUndefined();
  await h.snapshot(info,'089-west-locked-no-witness');
  await h.walk(112.5);await hallUp(h);await hallToArchive(h);
  await dryDownFromArchiveRoof(h);await finishArchiveWitness(h);
  await archiveToHall(h);await dungeonEnter(h);
  await h.snapshot(info,'089-west-new-real-door');
  expect((await h.raw()).frescoes).not.toContain(DUNGEON_FRESCO);
  expect((await h.read()).intake).toBe(true);
  await h.walk(11.5);
  for(const f of [14,17,20,23]){await h.key([down,jump],1,29);await h.standing(dungeon,f);}
  expect((await h.read()).air).toBe(600);
  for(const f of [20,17,14,11]){await h.key([jump],33,16);await h.standing(dungeon,f);}
  await h.walk(62.5);await h.tick(29);await h.standing(dungeon,14);
  await h.snapshot(info,'089-dry-catch-no-abilities');
  await h.key([left,jump],26,23);await h.standing(dungeon,11);
  await h.walk(60.5);await h.key([right,jump],40,25);await h.standing(dungeon,11);
  await h.walk(99.5);await h.standing(dungeon,11);
  expect((await h.raw()).frescoes).not.toContain(DUNGEON_FRESCO);
  await h.key([up],1,35);expect((await h.read()).fresco).toEqual({id:DUNGEON_FRESCO,fresh:true});
  await h.snapshot(info,'089-optional-fresco-not-ending');
  await h.key(['Enter'],1,5);
  expect((await h.raw()).frescoes.filter(f=>f===DUNGEON_FRESCO)).toHaveLength(1);
  expect((await h.raw()).collected).not.toContain(DUNGEON_VESSEL);
  await h.key([right],87,8);
  expect(await h.read()).toMatchObject({room:dungeon,throneStone:true,margin:{x:0},ending:null});
  await h.walk(65.6);await h.key([left,jump],40,25);await h.standing(dungeon,11);
  await dungeonExit(h);
  await h.reload();await h.standing(ledger,3);
  expect(await h.raw()).toMatchObject({abilities:[],ending:null,flags:{[HALL_OPEN]:4,[LEDGER_DONE]:1}});
});

test('089 Dungeon: a wet out-and-back counts the old Vessel once, not the fresco',async({page},info)=>{
  const h=await boot(page,{room:hall,flags:{[HALL_OPEN]:4,[LEDGER_DONE]:2},withoutLight:true,withoutReport:true,swim:true});
  await h.standing(hall,12);await dungeonEnter(h);
  expect(await h.read()).toMatchObject({intake:false,wetFoes:[{kind:'fish',alive:true},{kind:'jelly',alive:true}]});
  let worst=600;
  const seen=new Set<string>();
  const until=async(...args:Parameters<H['until']>)=>{
    const s=await h.until(...args);expect(s.met,JSON.stringify([args,s])).toBe(true);expect(s.hp,JSON.stringify([args,s])).toBe(5);worst=Math.min(worst,s.air);
    for(const name of s.telegraphs)seen.add(name);
  };
  const intoIntake=async()=>{
    await h.walk(13.55);
    for(const f of [14,17,20]){await h.key([down,jump],1,29);await h.standing(dungeon,f);}
    expect((await h.read()).intakeCue).toBeGreaterThan(.7);
    await h.snapshot(info,'089-diving-cue-before-water');
    await h.key([down,jump],1,29);await until('wet',[],70);
  };
  const getToVessel=async()=>{
    await intoIntake();
    await until('out-depth',[down],110);
    await until('eastern',[right,down],175);
    await until('surface',[up],120);
    await h.key([up,right],24);
    await h.key([right,jump],32,25);await h.standing(dungeon,25);await h.walk(25.5);
  };
  await getToVessel();
  expect((await h.read()).air).toBe(600);
  for(let i=0;i<35&&!seen.has('jelly');i++){
    await h.tick(8);
    if((await h.read()).wetFoes.some(e=>e.kind==='jelly'&&e.windup>0))seen.add('jelly');
  }
  await h.standing(dungeon,25);
  expect(seen.has('jelly')).toBe(true);
  await h.snapshot(info,'089-vessel-bank-and-live-water');
  const saved=await h.raw();
  expect(saved).toMatchObject({frescoes:payload.frescoes,collected:[...payload.collected,DUNGEON_VESSEL],lightMax:4,abilities:['swim'],ending:null});
  await h.walk(24.6);await until('westJump',[left,jump],70);
  await until('deep',[down],145);await until('western',[left,down],165);await until('surface',[up],120);
  await h.key([up],6);await h.key([left,jump],27,25);await h.standing(dungeon,23);
  await h.key([right,jump],24,20);await h.standing(dungeon,20);
  await h.walk(12.5);
  for(const f of [17,14,11]){await h.key([jump],32,14);await h.standing(dungeon,f);}
  expect(worst).toBeGreaterThan(350);expect((await h.read()).air).toBe(600);
  expect(seen.has('fish')).toBe(true);
  await h.snapshot(info,'089-safe-return-with-air');
  await dungeonExit(h);
  await h.reload();await h.standing(hall,12);
  expect(await h.raw()).toEqual(saved);
  await dungeonEnter(h);await getToVessel();
  expect(await h.raw()).toEqual(saved);
});

test('089 Dungeon: each lone proof is a physical barrier; valid old save returns, others recover without new flags',async({browser},info)=>{
  for(const variant of ['missing-lamps','negative-witness','missing-lamps-no-report','missing-witness-no-report','old-valid','old-invalid','old-five'] as const){
    const c=await browser.newContext({serviceWorkers:'block'});
    try{
      const old=variant.startsWith('old'),valid=variant==='old-valid',five=variant==='old-five';
      const flags:Record<string,number>=variant.startsWith('missing-lamps')?{[LEDGER_DONE]:2}:
        valid||five?{[HALL_OPEN]:4,[LEDGER_DONE]:7}:variant==='missing-witness-no-report'?{[HALL_OPEN]:4}:{[HALL_OPEN]:4,[LEDGER_DONE]:-1};
      const h=await boot(await c.newPage(),{room:old?dungeon:hall,flags,withoutLight:true,withoutReport:variant.endsWith('no-report'),visited:['h_throne'],
        bosses:five?['bronze','dark','shadow']:[...oldList,'shadow']});
      if(old){
        const room=five?alley:valid?dungeon:hall;
        await h.standing(room,five?13:valid?11:12);
        expect(await h.raw()).toMatchObject({room,saveId:five?'':room,flags,ending:null,abilities:[]});
        if(valid)await dungeonExit(h);
        else expect((await h.raw()).flags[KEPT]).toBeUndefined();
      }else{
        await hallDungeonLip(h);
        expect(await h.read()).toMatchObject({hallStone:true,margin:{x:0}});
        await h.key([right],52,8);await h.standing(hall,45);
        if(variant==='missing-lamps')await h.snapshot(info,'089-witness-alone-gate-still-shut');
        expect((await h.raw()).flags).toMatchObject(flags);
      }
    }finally{await c.close();}
  }
});
