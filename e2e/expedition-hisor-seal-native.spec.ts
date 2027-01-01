import { quietPassages } from './quiet-passages';
import { mkdir, writeFile } from 'node:fs/promises';
import type { BossBot } from '../src/bot';
import { BIT } from '../src/engine/input';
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
import type { BossShot, GiantHand, Phantom, Shadow } from '../src/game/entities/bosses';
import type { Sign } from '../src/game/entities/items';
import { T } from '../src/engine/tilemap';
import type { TouchControls } from '../src/ui/touch';
import { auditTouches,FannTouch,type FannWindow } from './fann-input';
import type { TowerSignalBasket } from '../src/game/entities/tower-signal';
import { TOWER_SIGNAL } from '../src/world/expedition-hisor-tower';
quietPassages();

test.use({serviceWorkers:'block',viewport:{width:960,height:540}});
type W=Window & {__game:Game;__loop:Loop;__BossBot:typeof BossBot};
const slot='expedition4:pamir_shadow_slot_0',gate='h_gate',trial='h_seal_test',alley='c_alley';
const RAW='hisor_pressure_seen',READ='hisor_trace_read',KEPT='hisor_watch_kept',watch='h_watch_change',wall='h_wall',tower='h_tower',ledger='h_open_ledger';
const left='ArrowLeft',right='ArrowRight',up='ArrowUp',down='ArrowDown',jump='Space',light='KeyV';
const oldFlags={'boss:serpent':1,'boss:dev':1,'boss:nahang':1,p_return_report_sent:1,'q:observatory':1};
const oldList=['bronze','dark','leopard'];
const LEDGER_DUTY='h_ledger_order_read',LEDGER_RECEIPT='h_ledger_receipt_read',LEDGER_DONE='h_ledger_witnessed';
const hall='h_hall',HALL_OPEN='hall:open',BOWLS=['lamp:h_hall:3,13','lamp:h_hall:4,5','lamp:h_hall:26,5'] as const;
const dungeon='h_dungeon',DUNGEON_FRESCO='hisor_dungeon',DUNGEON_VESSEL='vessel:h_dungeon:15,9';
const throne='h_throne',SHADOW='boss:shadow',READY='hisor_finale_ready',HATCH='h_hatch';
const towerCoin='coins:h_tower:24,6',towerSecret='secret:h_tower:24,9',towerLetter='qi:let_astronom';
const payload={coins:117,collected:['coins:k_root:31,14','heart:p_star:4,14'],frescoes:['pamir_star'],
  equipped:[],amulets:['anchor'],maxHp:5,lightMax:3,deaths:0};
type Options={room?:string;flags?:Record<string,number>;bosses?:string[];withoutLight?:boolean;withoutReport?:boolean;collected?:string[];swim?:boolean;visited?:string[];abilities?:SaveData['abilities'];noSideGear?:boolean;quiet?:boolean;preview?:'direct'|'editor'};

async function boot(page:Page,opts:Options={}) {
  const room=opts.room??gate,flags:Record<string,number>={...oldFlags,...opts.flags},bosses=opts.bosses??oldList;
  if(opts.withoutReport)delete flags.p_return_report_sent;
  const abilities:SaveData['abilities']=opts.abilities??(opts.withoutLight?[]:['light']);
  if(opts.swim)abilities.push('swim');
  await page.addInitScript(({slot,room,flags,bosses,abilities,payload,visited,quiet})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:'ru',sfx:0,music:0,...(quiet?{flashes:false,shake:false,quality:1}:{})}));
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room,saveId:room,...payload,flags,bosses,abilities,visited:['c_teahouse','c_alley','h_gate',room,...visited],
      ending:null,difficulty:'normal',
    }));
  },{slot,room,flags,bosses,abilities,quiet:!!opts.quiet,visited:opts.visited??[],payload:{...payload,...(opts.collected?{collected:opts.collected}:{}),
    ...(opts.noSideGear?{collected:[],frescoes:[],amulets:[]}:{}),}});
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
  if(opts.preview){
    const base=opts.preview==='editor'?(process.env.PREVIEW_DEV_URL??''):'';
    const query='/?world=expedition&hd=1&room=h_open_ledger&tx=44&ty=2&ab=light';
    await page.goto(base+query+(opts.preview==='editor'?'&pack=draft&flags='+READ+','+KEPT:''));
    await page.waitForFunction(()=>!!(window as unknown as W).__loop);
    if(opts.preview==='direct')await page.evaluate(keys=>{
      const p=(window as unknown as W).__game.scene as Play;
      // Supply only the earlier story prerequisites to this disposable-room fixture.
      // Neither book nor the witness is seeded; the player reads both normally.
      for(const key of keys)p.save.flags[key]=1;
    },[READ,KEPT]);
    await tick(30);
  }else{await page.goto('/?world=expedition&hd=1');await start();}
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
    const shadow=p.ents.find(e=>'bossId' in e&&e.bossId==='shadow') as Shadow|undefined;
    const choice=p.modal&&'confirming' in p.modal&&'selected' in p.modal
      ?p.modal as unknown as {confirming:boolean;selected:number}:null;
    const activeAt=(x:number,y:number)=>p.map.solids.some(q=>q.x===x*16&&q.y===y*16&&q.active&&!q.oneWay);
    const golem=p.def.id==='h_hall'?target as Golem|undefined:undefined;
    const bowls=p.def.id==='h_hall'?p.ents.filter(e=>'charge' in e&&'need' in e&&'lit' in e) as Lamp[]:[];
    const hallWarning=p.def.id==='h_hall'?p.ents.find(e=>'text' in e && String(e.text).includes('Слева слышны шаги голема')) as Sign|undefined:undefined;
    const intakeCue=p.def.id==='h_dungeon'?p.ents.find(e=>'text' in e&&String(e.text).includes('Нырни вправо под камень')) as Sign|undefined:undefined;
    const carving=p.ents.find(e=>e.x===17&&e.y===27*16&&'show' in e) as Sign|undefined;
    const dialog=(p.modal&&'script' in p.modal)?p.modal as DialogModal:null;
    return {room:p.def.id,x:p.player.cx/16,f:p.player.bottom/16,g:p.player.onGround,vy:p.player.body.vy,wet:p.player.inWater,
      hp:p.hp,light:p.light,lit:p.lighting,ending:p.save.ending,deaths:p.save.deaths,
      flags:p.save.flags,toast:p.toast?.text,pulse:s?.pulse,charge:s?.charge,shift:w?.shift,
      watchStone:p.def.id!=='h_watch_change'||([13,14,15,16].every(x=>p.map.raw(x,0)===0)&&p.ents.some(e=>'flag'in e&&e.flag==='all:ab:hook,h_hatch'&&e.x===13*16&&e.y===0&&(e as Gate).solid.active&&!(e as Gate).isOpen(p)&&p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2))),
      wallStone:p.def.id!=='h_wall'||[6,7,8,9,10].every(y=>p.map.get(119,y)===1)
        &&[13,14,15,16].every(x=>p.map.get(x,33)===1),
      gateWestStone:p.def.id!=='h_gate'||[6,7,8,9,10].every(y=>p.map.get(0,y)===1),
      lockedBottom:p.def.id==='h_watch_change'&&p.map.solids.some(q=>q.x===13*16&&q.y===33*16&&q.active&&!q.oneWay),
      eagle:p.def.id==='h_wall'&&target&&!target.dead?{state:target.state,windup:target.windup,x:target.cx/16,y:target.cy/16}:null,
      knight:p.def.id==='h_tower'&&target&&!target.dead?{state:target.state,windup:target.windup,x:target.cx/16}:null,
      activeFight:!!p.bossActive,locked:p.lockedDoors,endingT:p.endingT,
      shadow:shadow&&!shadow.dead?{awake:shadow.awake,hp:shadow.hp,maxHp:shadow.maxHp,introT:shadow.introT,windup:shadow.windup,phase:shadow.phase}:null,
      arenaBars:p.def.id==='h_throne'?[activeAt(60,6),activeAt(91,6)]:[],
      throneWest:p.def.id==='h_throne'&&activeAt(0,40),throneRoof:p.def.id==='h_throne'&&activeAt(43,0),
      gateThroneHatch:p.def.id==='h_gate'&&activeAt(13,33),dungeonThrone:p.def.id==='h_dungeon'&&activeAt(119,6),
      expanseStone:p.def.id!=='h_throne'||[6,7,8,9,10,11,23,24,25,26,27,40,41,42,43,44].every(y=>p.map.get(y<17?119:59,y)===1),
      fake:p.fakeAlpha,choice:choice?{selected:choice.selected,confirming:choice.confirming}:null,hallWarning:hallWarning?.show,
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
      carving:carving?.show,carvingVisible:carving?.isVisible(p),dashCd:p.player.dashCd,plate:[p.map.get(3,26),p.map.get(3,27)],
      towerClosed:p.def.id!=='h_tower'||[23,24,25,26,27].every(y=>p.map.get(0,y)===1)
        &&[43,44,45,46].every(x=>p.map.get(x,0)===1),
      archiveClosed:p.def.id!=='h_open_ledger'||[6,7,8,9,10].every(y=>p.map.get(0,y)===0)
        &&p.ents.some(e=>'flag'in e&&e.flag==='design:discover_k_paper'&&e.x===0&&e.y===6*16&&(e as Gate).solid.active&&!(e as Gate).isOpen(p))
        &&[13,14,15,16].every(x=>p.map.get(x,0)===1)
        &&[43,44,45,46].every(x=>p.map.get(x,33)===1),
      dialog:dialog?{i:dialog.i,len:dialog.script.length,text:dialog.script[dialog.i]?.text,age:dialog.t}:null,
      ledgerEntry:p.modal&&'selected'in p.modal&&'feedback'in p.modal?{selected:p.modal.selected,feedback:p.modal.feedback}:null,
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

test('086 Tower: a physical side cut persists before discovering the inscription, with no route or pickup',async({page},info)=>{
  test.setTimeout(230_000);
  const h=await boot(page,{room:wall,flags:{[READ]:1,[KEPT]:9},abilities:['light','dash']});
  await intoTower(h);
  await h.snapshot(info,'086-real-east-seam');
  await towerMain(h);
  await h.walk(47);await passKnight(h,left,info);
  await h.walk(5);await h.standing(tower,28);
  const before=await h.raw(),canonical=(await h.read()).flags;
  await h.key([left],38,6);
  await h.key([left,'KeyC'],1);
  expect((await h.read()).dashCd).toBeGreaterThan(0);
  await h.tick(35);
  await h.key([light],40);
  expect(await h.read()).toMatchObject({towerClosed:true,plate:[T.BREAK,T.BREAK],carving:0,carvingVisible:false,lit:true,
    coins:payload.coins,collected:payload.collected});
  expect(await h.raw()).toEqual(before);
  await h.snapshot(info,'086-intact-plate-no-hidden-inscription-even-with-light');
  await h.walk(5.4);await h.key([left],5,8);await h.key(['KeyX'],1,23);
  expect(await h.read()).toMatchObject({towerClosed:true,plate:[0,0],carving:0,carvingVisible:false,coins:payload.coins,ending:null});
  const cut=await h.raw();
  const marks=cut.collected.slice(payload.collected.length);
  expect(marks).toEqual([expect.stringMatching(/^wall:h_tower:3,2[67]$/)]);
  expect(cut.flags).toEqual(canonical);
  expect(cut.coins).toBe(before.coins);
  await h.snapshot(info,'086-real-side-cut-saved-before-inside-reading');
  await h.reload();await h.standing(wall,12);
  await intoTower(h);await towerMain(h);
  await h.walk(47);await passKnight(h,left);
  await h.walk(5);await h.standing(tower,28);
  expect(await h.read()).toMatchObject({towerClosed:true,plate:[0,0],carving:0,carvingVisible:false});
  await h.walk(1.65);await h.standing(tower,28);await h.tick(24);
  const revealed=await h.read();
  expect(revealed.carving).toBeGreaterThan(.6);
  expect(revealed.carvingVisible).toBe(true);
  expect(revealed.collected.slice(payload.collected.length)).toEqual(marks);
  for(const k of ['sim:well','h_hatch','hisor_finale_ready',towerLetter])expect(revealed.flags[k]).toBeUndefined();
  await h.key([left],36,4);
  expect(await h.read()).toMatchObject({room:tower,towerClosed:true,plate:[0,0],coins:payload.coins,ending:null});
  await h.snapshot(info,'086-restored-inscription-and-solid-dead-end-after-Continue');
  await h.walk(5);await passKnight(h,right,info);
  await towerHome(h);
  expect(await h.raw()).toEqual(cut);
});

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
async function classifyArchiveRecord(h:H){
  const before=await h.raw();
  // Two conflicting readings and repeated confirmation must never write a witness.
  await h.key(['Enter'],1,3);
  expect((await h.read()).ledgerEntry).toMatchObject({selected:0,feedback:expect.stringContaining('Печать цела')});
  await h.key([down],1,3);
  expect((await h.read()).ledgerEntry).toEqual({selected:1,feedback:''});
  expect(await h.raw()).toEqual(before);
  await h.key(['Enter'],1,3);
  expect((await h.read()).ledgerEntry).toMatchObject({selected:1,feedback:expect.stringContaining('нет подписи')});
  expect((await h.read()).dialog).toBeNull();expect(await h.raw()).toEqual(before);
  await h.key([down],1,3);
  expect((await h.read()).ledgerEntry).toEqual({selected:2,feedback:''});
  expect((await h.read()).dialog).toBeNull();expect(await h.raw()).toEqual(before);
  await h.key(['Enter'],1,3);
  expect((await h.read()).dialog).toMatchObject({i:0,len:4});
  expect((await h.raw()).flags[LEDGER_DONE]).toBeUndefined();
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
  await classifyArchiveRecord(h);
  await nextArchiveLine(h);
  expect((await h.read()).dialog).toMatchObject({i:1});
  expect((await h.raw()).flags[LEDGER_DONE]).toBeUndefined();
  await h.reload();await h.standing(tower,28);
  expect((await h.raw()).flags).toMatchObject({[READ]:1,[KEPT]:1,[LEDGER_DUTY]:1,[LEDGER_RECEIPT]:1});
  expect((await h.raw()).flags[LEDGER_DONE]).toBeUndefined();
  for(let i=0;i<3;i++)await h.key(['KeyF'],1,25);
  await descendFromTower(h);await archiveLower(h);
  await h.walk(28.5);await h.key([up],1,4);
  await classifyArchiveRecord(h);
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

// Test the visible canvas itself, including the blank right portion of each row.
// No injected Input queue actions; CDP sends real browser touch events.
test('087 Archive: full-width phone taps select, explain, cancel and write only after the final line',async({browser})=>{
  const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await context.newPage();
    const h=await boot(page,{room:ledger,flags:{[READ]:1,[KEPT]:1}});
    await h.standing(ledger,3);
    for(const f of [6,9,12,15]){await h.key([down,jump],1,29);await h.standing(ledger,f);}
    await archiveDuty(h);await h.key([up],1,4);
    await archiveLower(h);await h.walk(64.5);await h.key([up],1,4);
    await h.walk(28.5);await h.standing(ledger,26);
    const before=await page.evaluate(k=>localStorage.getItem(k),slot);
    await page.evaluate(k=>{
      const w=window as unknown as W&{ledgerWrites:string[]};w.ledgerWrites=[];
      const original=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){
        if(this===localStorage&&key===k)w.ledgerWrites.push(value);
        return original.call(this,key,value);
      };
    },slot);
    const persisted=()=>page.evaluate(k=>({raw:localStorage.getItem(k),writes:(window as unknown as W&{ledgerWrites:string[]}).ledgerWrites}),slot);
    const entry=()=>page.evaluate(()=>{
      const p=(window as unknown as W).__game.scene as Play,m=p.modal;
      return m&&'selected' in m&&'feedback' in m?{selected:m.selected,feedback:m.feedback}:null;
    });
    const cdp=await context.newCDPSession(page);
    const tap=async(x:number,y:number,holdFrames=1,beforeConfirm?:()=>Promise<void>)=>{
      const point=await page.evaluate(({x,y})=>{
        const w=window as unknown as W&{__view:()=>{w:number;h:number;ox:number;oy:number;rot:boolean}};
        // First render registers the new rows; the second publishes them to hitTap().
        w.__game.render(1);w.__game.render(1);
        const v=w.__view(),r=document.querySelector('canvas')!.getBoundingClientRect();
        const scale=(v.rot?r.height:r.width)/v.w;
        const u=(x+v.ox-v.w/2)*scale,b=(y+v.oy-v.h/2)*scale;
        return {x:r.left+r.width/2+(v.rot?-b:u),y:r.top+r.height/2+(v.rot?u:b),id:1};
      },{x,y});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
      try{
        await h.tick(holdFrames);
        await beforeConfirm?.();
      }finally{
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }
      await h.tick(10-holdFrames);
    };
    const unchanged=async()=>expect(await persisted()).toEqual({raw:before,writes:[]});
    await h.key([up],1,4);expect(await entry()).toEqual({selected:0,feedback:''});
    await tap(240,113);expect(await entry()).toMatchObject({selected:0,feedback:expect.stringContaining('Печать цела')});await unchanged();
    await tap(400,135,1,async()=>{
      // The first queued down tick has highlighted entry 2, but no confirm.
      expect(await entry()).toEqual({selected:1,feedback:''});await unchanged();
    });
    expect(await entry()).toMatchObject({selected:1,feedback:expect.stringContaining('нет подписи')});await unchanged();
    await tap(240,179);expect(await entry()).toBeNull();expect((await h.read()).dialog).toBeNull();await unchanged();
    await h.key([up],1,4);expect(await entry()).toEqual({selected:0,feedback:''});
    await tap(240,113);expect(await entry()).toMatchObject({selected:0,feedback:expect.stringContaining('Печать цела')});
    // Two down edges (down, idle, down) precede the queued confirm.
    await tap(400,157,3,async()=>{
      expect(await entry()).toEqual({selected:2,feedback:''});
      expect((await h.read()).dialog).toBeNull();await unchanged();
    });
    expect(await entry()).toBeNull();expect((await h.read()).dialog).toMatchObject({i:0,len:4});await unchanged();
    for(let i=0;i<4;i++){
      await h.tick(12);await tap(240,135);await tap(240,135);
      if(i<3){expect((await h.read()).dialog?.i).toBe(i+1);await unchanged();}
    }
    expect((await h.read()).dialog).toBeNull();
    const after=await persisted();
    expect(after.writes).toEqual([after.raw]);
    expect((await h.raw()).flags).toMatchObject({[READ]:1,[KEPT]:1,[LEDGER_DUTY]:1,[LEDGER_RECEIPT]:1,[LEDGER_DONE]:1});
    await h.key([up],1,4);expect(await persisted()).toEqual(after);
  }finally{await context.close();}
});

for(const preview of ['direct','editor'] as const){
  test('087 Archive: actual '+preview+' preview reads, solves and preserves ordinary storage',async({page})=>{
    test.skip(preview==='editor'&&!process.env.PREVIEW_DEV_URL,'Run with PREVIEW_DEV_URL for the real DEV editor namespace.');
    const draft='expedition4:preview:pamir_shadow_slot_0';
    await page.addInitScript(({ordinary,draft})=>{
      for(const key of [ordinary,draft])localStorage.setItem(key,JSON.stringify({version:3,room:'c_roof',coins:817,flags:{'qa:ledger':1}}));
    },{ordinary:slot,draft});
    const h=await boot(page,{preview});
    const scene=()=>page.evaluate(()=>{
      const p=(window as unknown as W).__game.scene as Play;
      return {room:p.def.id,slot:p.slot,preview:p.disposablePreview,flags:p.save.flags};
    });
    expect(await scene()).toMatchObject({room:ledger,slot:preview==='editor'?0:-1,preview:true});
    const snapshots=()=>page.evaluate(({ordinary,draft})=>({ordinary:localStorage.getItem(ordinary),draft:localStorage.getItem(draft)}),{ordinary:slot,draft});
    const before=await snapshots();
    expect(JSON.parse(before.ordinary!).flags['qa:ledger']).toBe(1);
    await h.standing(ledger,3);
    for(const f of [6,9,12,15]){await h.key([down,jump],1,29);await h.standing(ledger,f);}
    await archiveDuty(h);await h.key([up],1,4);
    await archiveLower(h);await h.walk(64.5);await h.key([up],1,4);
    await h.walk(28.5);await h.key([up],1,4);
    // Wrong selections in either preview must not set the witness in memory.
    await h.key(['Enter'],1,3);await h.key([down],1,3);await h.key(['Enter'],1,3);
    expect((await scene()).flags[LEDGER_DONE]).toBeUndefined();
    await h.key([down],1,3);await h.key(['Enter'],1,3);
    for(let i=0;i<4;i++)await nextArchiveLine(h);
    expect((await scene()).flags).toMatchObject({[LEDGER_DUTY]:1,[LEDGER_RECEIPT]:1,[LEDGER_DONE]:1});
    const after=await snapshots();expect(after.ordinary).toBe(before.ordinary);
    if(preview==='editor')expect(JSON.parse(after.draft!).flags).toMatchObject({[LEDGER_DUTY]:1,[LEDGER_RECEIPT]:1,[LEDGER_DONE]:1});
    else expect(after.draft).toBe(before.draft);
  });
}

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
  expect(await h.read()).toMatchObject({dungeonGate:false});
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
  await classifyArchiveRecord(h);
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
  await h.walk(116.5);
  expect(await h.read()).toMatchObject({room:dungeon,dungeonThrone:false,margin:{known:throne},ending:null});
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

const throneProof={[READ]:1,[KEPT]:1,[HALL_OPEN]:1,[LEDGER_DONE]:1};
const coreKit:SaveData['abilities']=['dash','pogo','wall','swim','light','double','hook'];

async function intoThrone(h:H){
  await h.standing(dungeon,11);
  await h.walk(60.5);await h.key([right,jump],40,25);await h.standing(dungeon,11);
  await h.walk(117.5);
  expect(await h.read()).toMatchObject({dungeonThrone:false,margin:{known:throne}});
  await h.enter(right,throne);await h.tick(8);await h.standing(throne,45);
}
async function throneClimb(h:H){
  await h.walk(44.5);await h.standing(throne,45);
  for(const f of [42,39,36,33,30,27,24,21,18,15,12]){
    await h.key([jump],33,16);await h.standing(throne,f);
  }
}
async function throneDescent(h:H){
  await h.walk(44.5);await h.standing(throne,12);
  for(const f of [15,18,21,24,27,30,33,36,39,42,45]){
    await h.key([down,jump],1,29);await h.standing(throne,f);
  }
  await h.walk(1.7);await h.enter(left,dungeon);await h.tick(8);await h.standing(dungeon,11);
}
async function wakeShadow(h:H){
  await h.walk(65.5);
  expect(await h.read()).toMatchObject({shadow:{awake:true},arenaBars:[true,true],activeFight:true,locked:true,hp:5});
}
async function thruThroneRoof(h:H){
  await h.walk(44.5);
  for(const f of [9,6,3]){await h.key([jump],33,16);await h.standing(throne,f);}
  await h.key([jump],33,16);await h.standing(gate,30);
}
async function gateThroughThroneRoof(h:H){
  await h.walk(16.5);
  // Gate-side return can stand at f15 (samovar) or f30 after climbing the hatch.
  const f0=(await h.read()).f;
  for(const f of [18,21,24,27,30].filter(f=>f>f0)){
    await h.key([down,jump],1,29);await h.standing(gate,f);
  }
  await h.key([down,jump],1,29);await h.standing(throne,3);
  await h.walk(44.5);
  for(const f of [6,9,12]){await h.key([down,jump],1,29);await h.standing(throne,f);}
}
async function dismissThroneExplanation(h:H){
  const initial=await h.read();
  expect(initial.dialog).toMatchObject({i:0,len:5});
  for(const i of [1,2,3,4]){
    await nextArchiveLine(h);expect((await h.read()).dialog?.i).toBe(i);
    expect((await h.raw()).flags[READY]).toBeUndefined();
  }
  await nextArchiveLine(h);
  expect((await h.read()).dialog).toBeNull();
}

test('090 Throne: WATCH on both native seams, no early encounter on retreat, invalid history remains recoverable',async({browser},info)=>{
  for(const mode of ['watch','no-watch','old-throne','old-five'] as const){
    const c=await browser.newContext({serviceWorkers:'block'});
    try{
      const old=mode.startsWith('old'), five=mode==='old-five';
      const h=await boot(await c.newPage(),{room:old?throne:dungeon,flags:{...throneProof,[KEPT]:mode==='watch'?1:-1},
        withoutLight:true,withoutReport:true,...(five?{bosses:['dark','leopard']}: {})});
      if(old){
        await h.standing(five?alley:dungeon,five?13:11);
        expect(await h.raw()).toMatchObject({room:five?alley:dungeon,flags:{[KEPT]:-1,[HALL_OPEN]:1,[LEDGER_DONE]:1},ending:null});
        continue;
      }
      if(mode==='no-watch'){
        await h.walk(60.5);await h.key([right,jump],40,25);await h.walk(117.5);
        expect(await h.read()).toMatchObject({dungeonThrone:true,margin:{x:0}});
        await h.key([right],35,6);await h.standing(dungeon,11);
        continue;
      }
      await intoThrone(h);await throneClimb(h);await h.walk(58.5);
      expect(await h.read()).toMatchObject({shadow:{awake:false},locked:false,arenaBars:[false,false],throneRoof:true,expanseStone:true});
      await h.snapshot(info,'090-throne-retreat-before-wake');
      await throneDescent(h);
      expect((await h.raw()).flags[SHADOW]).toBeUndefined();
    }finally{await c.close();}
  }
});

test('090 Throne: eligible mixed historic win, actual speaking stop/fresh controls, separate hatch and confirmation',async({page},info)=>{
  const h=await boot(page,{room:dungeon,flags:throneProof,bosses:[...oldList,'shadow'],withoutLight:true,withoutReport:true});
  await intoThrone(h);await throneClimb(h);
  expect(await h.read()).toMatchObject({shadow:null,locked:false,throneRoof:true,expanseStone:true,endingT:0});
  await h.walk(54.5);await h.key([up],1,2);
  expect((await h.raw()).flags[HATCH]).toBeUndefined();
  await h.walk(103.5);
  await h.key([jump,up],1,45);expect((await h.read()).dialog).toBeNull();
  await h.key([up],1,3);
  await nextArchiveLine(h);
  await h.key(['Escape'],1,8);
  expect((await h.raw()).flags[READY]).toBeUndefined();
  await h.key([up],1,3);await dismissThroneExplanation(h);
  expect(await h.raw()).toMatchObject({coins:payload.coins,ending:null,bosses:[...oldList,'shadow'],flags:{[READY]:1}});
  expect((await h.raw()).flags[SHADOW]).toBeUndefined();
  expect((await h.raw()).flags[HATCH]).toBeUndefined();
  expect((await h.read()).throneRoof).toBe(true);
  await h.snapshot(info,'090-keeper-fresh-acknowledgement');
  await h.key([up],1,10);expect((await h.read()).choice).toMatchObject({selected:0,confirming:false});
  await h.key([up],1,2);expect((await h.read()).choice?.selected).toBe(2);
  await h.key(['Enter'],1,10);expect((await h.read()).choice?.confirming).toBe(false);
  await h.key(['Escape'],1,10);expect((await h.read()).choice).toBeNull();
  expect((await h.raw()).ending).toBeNull();
  await h.walk(54.5);await h.key([up],1,4);
  expect((await h.raw()).flags[HATCH]).toBe(1);expect((await h.raw()).ending).toBeNull();
  await thruThroneRoof(h);expect((await h.read()).gateThroneHatch).toBe(false);
  await h.snapshot(info,'090-return-hatch-gate-floor');
  await gateThroughThroneRoof(h);
  await h.walk(103.5);await h.key([up],1,10);
  await h.key(['Enter'],26,3);
  expect((await h.read()).choice).toMatchObject({confirming:true});
  expect((await h.raw()).ending).toBeNull();
  await h.key(['Escape'],1,10);expect((await h.read()).choice?.confirming).toBe(false);
  await h.key(['Enter'],1,12);await h.key(['Enter'],1,3);
  expect(await h.raw()).toMatchObject({coins:payload.coins,ending:'duty',flags:{[READY]:1,[HATCH]:1,'ending:duty':1,hisor_finale_chosen:1}});
  expect((await h.raw()).flags['song:last']).toBeUndefined();
  expect((await h.raw()).flags.p_return_report_sent).toBeUndefined();
  expect((await h.read()).endingT).toBeGreaterThan(0);
});

test('090 Throne: actual attack and death return to the Gate samovar without ending or victory',async({page},info)=>{
  const h=await boot(page,{room:gate,flags:{...throneProof,[HATCH]:1},withoutReport:true,abilities:coreKit});
  await h.standing(gate,15);await gateThroughThroneRoof(h);await wakeShadow(h);
  const outcome=await page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    const b=p.bossActive as Shadow;let n=0,tell=false;
    while(n++<12000&&(p.save.deaths===0||p.def.id!=='h_gate')){
      g.update();if(b.windup>0)tell=true;
    }
    return {room:p.def.id,tell,deaths:p.save.deaths,flags:p.save.flags,ending:p.save.ending};
  });
  expect(outcome).toMatchObject({room:gate,tell:true,deaths:1,ending:null});
  expect(outcome.flags[SHADOW]).toBeUndefined();
  expect(outcome.flags[READY]).toBeUndefined();
  await h.tick(9);
  expect(await h.read()).toMatchObject({room:gate,f:15,g:true,hp:5});
  await h.snapshot(info,'090-death-real-gate-samovar');
});

test('090 Throne: a live Shadow warning remains in view with flashes and shake switched off',async({page},info)=>{
  const h=await boot(page,{room:gate,flags:{...throneProof,[HATCH]:1},withoutReport:true,abilities:coreKit,quiet:true});
  await h.standing(gate,15);await gateThroughThroneRoof(h);await wakeShadow(h);
  const warning=await page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,b=p.bossActive as Shadow;
    const visible=()=>b.cx>=p.cam.x+12&&b.cx<=p.cam.x+p.cam.viewW-12&&b.cy>p.cam.y&&b.cy<p.cam.y+p.cam.viewH;
    for(let i=0;i<290&&(b.windup<9||!visible());i++)g.update();
    return {flashes:g.settings.flashes,shake:g.settings.shake,actualShake:p.cam.shakeEnabled,quality:g.settings.quality,
      windup:b.windup,visible:visible(),phase:b.phase,hp:p.hp,victory:p.save.flags['boss:shadow']??0};
  });
  expect(warning).toMatchObject({flashes:false,shake:false,actualShake:false,quality:1,visible:true,phase:1,hp:5,victory:0});
  expect(warning.windup).toBeGreaterThanOrEqual(9);
  await h.snapshot(info,'090-live-shadow-warning-flashes-and-shake-off');
});

test('090 Throne: Normal input-only Shadow victory leaves the real finale choices to the player',async({page},info)=>{
  const h=await boot(page,{room:dungeon,flags:throneProof,withoutReport:true,abilities:coreKit,noSideGear:true});
  await intoThrone(h);await throneClimb(h);
  await h.walk(63.5);
  for(let i=0;i<36&&!(await h.read()).activeFight;i++)await h.key([right],1);
  expect(await h.read()).toMatchObject({shadow:{awake:true,hp:119},arenaBars:[true,true],activeFight:true,locked:true,hp:5,light:3});
  const result=await page.evaluate(({bit})=>{
    const w=window as unknown as W,g=w.__game,p=g.scene as Play,b=p.bossActive as Shadow;
    const lo=61*16,hi=91*16,bot=new w.__BossBot([0,hi-lo]),lr=bit.left|bit.right;
    // BossBot's normal positional heuristics see the arena instead of the
    // containing room. Only the observations are projected, not Play state.
    const memo=new WeakMap<object,object>();
    const local=<T extends object>(thing:T):T=>{
      let proxy=memo.get(thing);
      if(!proxy){
        proxy=new Proxy(thing,{get:(o,k)=>{
          const v:unknown=Reflect.get(o,k,o);
          if((k==='x'||k==='cx'||k==='avoidX')&&typeof v==='number')return v-lo;
          if(k==='reach'&&typeof v==='function')return (x:number,y:number)=>Reflect.apply(v,o,[x+lo,y]);
          return v;
        }});
        memo.set(thing,proxy);
      }
      return proxy as T;
    };
    const map=new Proxy(p.map,{get:(o,k)=>k==='pw'?hi-lo:Reflect.get(o,k,o)});
    const view=new Proxy(p,{get:(o,k)=>{
      if(k==='map')return map;
      if(k==='player')return local(o.player);
      if(k==='bossActive')return o.bossActive&&local(o.bossActive);
      if(k==='ents')return o.ents.map(e=>local(e));
      return Reflect.get(o,k,o);
    }});
    const old=g.input.playback,index=g.input.playIndex;
    let air=0,rainBrake=0,brakes=0,ticks=0,firstWarning:unknown;
    const phases=new Set<number>(),moves=new Set<number>();
    const frames: { kind:string; png:string; phase:number; move:number; windup:number; age:number }[]=[];
    const frameKinds=new Set<string>();
    const frame=(kind:string)=>{
      if(frameKinds.has(kind))return;
      const c=p.cam;
      if(b.cx<c.x+16||b.cx>c.x+c.viewW-16||b.cy<c.y+16||b.cy>c.y+c.viewH-16)return;
      // Keep the actual whole frame including camera, boss HUD and other
      // threats. Read the composited game canvas, not a separate boss sprite.
      g.render(1);
      frames.push({kind,png:g.canvas.toDataURL('image/png'),phase:b.phase,move:b.state,windup:b.windup,age:b.stateT});
      frameKinds.add(kind);
    };
    const snapshot=(damage=false)=>{
      const q=p.player;
      return {t:ticks,bhp:b.hp,hp:p.hp,x:q.cx,y:q.bottom,vx:q.body.vx,vy:q.body.vy,rx:q.body.rx,ry:q.body.ry,
        move:b.state,age:b.stateT,windup:b.windup,rng:p.rng.state,time:p.time,
        shake:p.cam.shakeT,shakeEnabled:g.settings.shake,light:p.light,damage};
    };
    const wake=snapshot(),hits=[];
    const inputMask=()=>{
      if(!b.awake||b.introT||b.dyingT)return 0;
      const pl=p.player,dx=b.cx-pl.cx,dist=Math.abs(dx),dy=b.cy-pl.cy;
      const toward=dx>0?bit.right:bit.left,away=dx>0?bit.left:bit.right;
      const corner=away===bit.left?pl.cx-lo<76:hi-pl.cx<76;
      const canDash=pl.dashAvail&&pl.dashCd<=1&&pl.state==='normal'&&!(p.input.cur&bit.dash);
      let m=bot.step(view);
      if(pl.state==='normal'&&p.focusT===0&&corner&&canDash&&dist<42&&(!(m&bit.dash)||m&away)){
        m=(m&~(lr|bit.jump|bit.attack))|toward|bit.dash;
        bot.dashCd=22;
      }
      if(pl.state==='normal'&&Math.abs(dy)<14&&dist>54&&dist<186&&p.light>=(p.hp>=5?1:2)&&
        pl.facing===Math.sign(dx)&&p.castCd<=1&&!(m&(bit.dash|bit.jump|bit.heal)))m=(m&~bit.attack)|bit.cast;
      if(p.focusT>0)m=bit.heal;
      const threats=p.ents.filter(e=>e!==b&&!e.dead);
      const still=pl.state==='normal'&&pl.onGround,fresh=!(p.input.cur&bit.jump);
      const hand=threats.find((e):e is GiantHand=>"avoidX" in e && "tell" in e && "life" in e&&Math.abs(e.cx-pl.cx)<38&&(e as GiantHand).life<=(e as GiantHand).tell+10);
      const glider=threats.some((e):e is Phantom=>"lift" in e && "eta" in e && "tell" in e&&(e as Phantom).lift>0&&(pl.cx-e.cx)*(e as Phantom).dir>=-12&&
        Math.max(0,(e as Phantom).eta)+Math.max(0,(pl.cx-e.cx)*(e as Phantom).dir)/6.2<24);
      const impending=threats.some(e=>e.touchDamage>0&&Math.abs(e.cx-pl.cx)<92&&Math.abs(e.cy-pl.cy)<65);
      if(p.hp<5&&p.light>=1&&still&&!hand&&!impending&&
        (pl.invuln>=51||(dist>120&&b.state===0&&b.windup===0)))m=bit.heal;
      if(p.focusT>0&&(impending||hand)&&pl.invuln<10){
        if(canDash&&hand)m=(pl.cx<hand.cx?bit.left:bit.right)|bit.dash;
        else m=(p.light>0&&dist>82)?away:toward;
      }
      if(air>0&&!(m&bit.dash)&&!pl.inWater&&!hand){m=(m&~(lr|bit.attack|bit.cast|bit.heal))|bit.jump;air--;}
      if(pl.state==='normal'&&!hand&&!(m&bit.dash)&&b.retortT===0){
        const rush=threats.find((e):e is BossShot=>"friendly" in e && "horizontalBounds" in e && "grav" in e&&e.touchDamage>0&&
          Math.abs(e.cy-pl.cy)<17&&(pl.cx-e.cx)*(e as BossShot).vx>0&&Math.abs(e.cx-pl.cx)<37);
        if(rush){
          const dir=rush.cx>pl.cx?1:-1,key=dir>0?bit.right:bit.left,span=Math.abs(rush.cx-pl.cx);
          if(pl.facing===dir&&p.attackCd<=2&&!(p.input.cur&bit.attack)&&span>11)m=bit.attack;
          else if(canDash&&span<23)m=key|bit.dash;
          else if(still&&fresh&&span>15&&!glider){air=16;m=bit.jump;}
          else if(pl.facing!==dir&&span>=23)m=key;
        }
      }
      // When nearly stopped in the air, do not keep steering into a falling
      // spark's line. This holds the existing jump aim, with no horizontal input.
      if(rainBrake===0&&b.phase===3&&b.state===6&&b.hp<=9&&p.hp<=1&&!pl.onGround&&pl.body.vy>=4.8&&
        Math.abs(pl.body.vx)<.4&&threats.some(e=>"friendly" in e && "horizontalBounds" in e && "grav" in e&&e.touchDamage>0&&Math.abs((e as BossShot).vx)<.5&&
          (e as BossShot).vy>3&&pl.cy-e.cy>=46&&pl.cy-e.cy<=60&&Math.abs(pl.cx-e.cx)>=5&&Math.abs(pl.cx-e.cx)<=12&&
          !!(m&(e.cx<pl.cx?bit.left:bit.right)))){rainBrake=7;brakes++;}
      if(rainBrake>0){rainBrake--;return bit.jump;}
      return m;
    };
    try{
      while(ticks++<9000&&!b.dead&&p.deathT===0){
        const prior=snapshot(),mask=inputMask();
        // Only native input changes; no game, enemy, save or RNG state is seeded here.
        g.input.playback=[mask];g.input.playIndex=0;g.update();
        if(p.hp!==prior.hp)hits.push(snapshot(true));
        phases.add(b.phase);
        if(b.introT>0 && b.introT<50)frame('arrival');
        if(b.windup>0){
          if(!firstWarning)firstWarning={prior,current:snapshot()};
          moves.add(b.state);
          if(b.windup>=6)frame('phase-'+b.phase+'-warning');
        }
        if(b.phase===3 && b.state!==0 && b.windup===0 && b.stateT>=12 && b.hp>0)frame('phase-3-motion');
      }
    }finally{g.input.playback=old;g.input.playIndex=index;}
    return {ticks,wake,firstWarning,hits,brakes,final:snapshot(),phases:[...phases],moves:[...moves],hp:p.hp,coins:p.save.coins,
      ending:p.save.ending,locked:p.lockedDoors,deaths:p.save.deaths,flags:p.save.flags,frames};
  },{bit:BIT});
  const {frames,...battle}=result;
  console.log('090 battle',JSON.stringify(battle));
  await info.attach('090-native-normal-input-only',{body:JSON.stringify({...battle,frames:frames.map(({png,...meta})=>({...meta,pngBytes:png.length}))},null,2),contentType:'application/json'});
  await mkdir(info.outputDir,{recursive:true});
  for(const {kind,png} of frames)await writeFile(info.outputPath('090-shadow-'+kind+'.png'),
    Buffer.from(png.slice('data:image/png;base64,'.length),'base64'));
  expect(frames.map(({kind})=>kind)).toEqual(expect.arrayContaining(['phase-1-warning','phase-2-warning','phase-3-warning','phase-3-motion']));
  expect(battle,JSON.stringify(battle)).toMatchObject({final:{bhp:0},phases:[1,2,3],deaths:0,coins:payload.coins+40,
    ending:null,locked:false,flags:{[SHADOW]:1}});
  expect(result.moves.sort()).toEqual([1,2,3,5,6,7]);
  expect(result.flags[READY]).toBeUndefined();expect(result.flags[HATCH]).toBeUndefined();
  expect(await h.raw()).toMatchObject({coins:payload.coins+40,ending:null,flags:{[SHADOW]:1}});
  await h.snapshot(info,'090-normal-shadow-victory-still-no-ending');
  await h.reload();await h.standing(dungeon,11);
  await intoThrone(h);await throneClimb(h);
  expect(await h.read()).toMatchObject({shadow:null,locked:false,coins:payload.coins+40,endingT:0});
  await h.walk(103.5);await h.key([up],1,3);await dismissThroneExplanation(h);
  expect(await h.raw()).toMatchObject({coins:payload.coins+40,ending:null,flags:{[SHADOW]:1,[READY]:1}});
  expect((await h.raw()).flags[HATCH]).toBeUndefined();
  await h.walk(54.5);await h.key([up],1,4);
  expect((await h.raw()).flags[HATCH]).toBe(1);expect((await h.raw()).ending).toBeNull();
  await thruThroneRoof(h);await gateThroughThroneRoof(h);
  await h.walk(103.5);await h.key([up],1,10);
  await h.key(['Enter'],1,12);expect((await h.raw()).ending).toBeNull();
  await h.key(['Enter'],1,3);
  expect(await h.raw()).toMatchObject({coins:payload.coins+40,ending:'duty',flags:{[SHADOW]:1,[READY]:1,[HATCH]:1}});
  expect((await h.raw()).flags.p_return_report_sent).toBeUndefined();
});


// Real saved start, old Wall→Tower ingress, ordinary jumps only. The fixture
// reads the actual carrier and player; never sets time, pose, proof or reward.
async function signalPocket(page:Page,h:H,info:TestInfo,phone:boolean){
  const s=TOWER_SIGNAL;
  await intoTower(h);await towerMain(h);await h.walk(98);await h.standing(tower,28);
  const before=await h.raw();
  // The copied historical slot records three of the six guardians only in
  // bosses. Play restores their canonical flags in memory on Continue; the
  // first genuine pickup subsequently persists that normalized save.
  expect(before.flags).toEqual({...oldFlags,[READ]:1,[KEPT]:1});
  expect(before.bosses).toEqual(oldList);
  const canonicalFlags={...before.flags,'boss:bronze':1,'boss:dark':1,'boss:leopard':1};
  const touch=phone?new FannTouch(page,await page.context().newCDPSession(page)):null;
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  const beforeAudit=phone?await audit():null;
  const read=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play,q=p.player;
    const b=p.ents.find(e=>'dxT'in e&&'dyT'in e&&'period'in e&&'solid'in e&&e.x===96*16) as TowerSignalBasket|undefined;
    if(!b)throw Error('no physical Tower signal basket');
    return {room:p.def.id,x:q.cx/16,f:q.bottom/16,ground:q.onGround,wet:q.inWater,hp:p.hp,
      coins:p.save.coins,collected:p.save.collected,flags:p.save.flags,deaths:p.save.deaths,
      py:b.y/16,t:b.t,solidY:b.solid.y/16,device:(window as unknown as W).__game.input.device,
      oldKit:p.save.abilities,ending:p.save.ending};
  });
  let current=await read(),held:string[]=[];
  expect(current.flags).toEqual(canonicalFlags);
  expect(current.coins).toBe(before.coins);
  expect(current.collected).toEqual(before.collected);
  const apply=async(want:string[])=>{
    if(want.length===held.length&&want.every(k=>held.includes(k)))return;
    if(touch){
      if(held.length)await touch.releaseAtNextFrame();
      await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);
      if(want.includes(left)||want.includes(right))await touch.stick(want.includes(left)?-45:45,0);
      if(want.includes(jump))await touch.button('jump');
      if(want.length)await touch.mask((want.includes(left)?BIT.left:0)|(want.includes(right)?BIT.right:0)|(want.includes(jump)?BIT.jump:0));
    }else{
      for(const k of held)if(!want.includes(k))await page.keyboard.up(k);
      for(const k of want)if(!held.includes(k))await page.keyboard.down(k);
    }
    held=[...want];
  };
  const step=async(want:string[],n=1)=>{
    await apply(want);await h.tick(n);current=await read();
    expect(current).toMatchObject({room:tower,wet:false,hp:5,deaths:0,ending:null,oldKit:[]});
    expect(current.py).toBe(current.solidY);
    if(phone&&want.length)expect(current.device).toBe('touch');
  };
  const until=async(kind:'dock'|'ride'|'early'|'high'|'edge'|'top'|'leave',max:number,keys:string[]=[])=>{
    await apply(keys);
    const met=await page.evaluate(({kind,max})=>{
      const g=(window as unknown as W).__game,p=g.scene as Play,q=p.player;
      const match=()=>{
        const b=p.ents.find(e=>'dxT'in e&&'dyT'in e&&'period'in e&&'solid'in e&&e.x===96*16) as TowerSignalBasket|undefined;
        if(!b)throw Error('signal basket departed');
        return kind==='dock'?b.y===25*16&&(b.t%240>=208||b.t%240<=4):
          kind==='ride'?q.onGround&&q.bottom===b.y:kind==='early'?b.y/16<=22.4:
          kind==='high'?b.y/16<=15.3:kind==='edge'?q.cx/16>=99.1:
          kind==='top'?b.y===15*16:q.cx/16<102.5;
      };
      for(let i=0;i<max&&!match();i++){
        g.update();if(p.def.id!=='h_tower'||p.hp!==5||q.inWater||p.save.deaths!==0)throw Error('signal movement interrupted');
      }
      return match();
    },{kind,max});
    current=await read();expect(met,JSON.stringify(current)).toBe(true);
    expect(current).toMatchObject({room:tower,wet:false,hp:5,deaths:0,ending:null,oldKit:[]});
    if(phone&&keys.length)expect(current.device).toBe('touch');
  };
  const fine=async(x:number)=>{
    for(let i=0;i<36&&Math.abs(current.x-x)>.22;i++){
      const d=x-current.x;await step([d>0?right:left],Math.max(1,Math.min(80,Math.floor((Math.abs(d)-.22)*7))));await step([],8);
    }
    expect(Math.abs(current.x-x),JSON.stringify(current)).toBeLessThanOrEqual(.22);
  };
  const board=async()=>{
    await until('dock',s.platform.period);
    await step([],2);await until('ride',44,[jump]);
  };
  try{
    await h.snapshot(info,'signal-unclaimed-gallery');
    await board();await until('early',120);
    await step([right,jump],28);await step([right],36);
    expect(current).toMatchObject({f:28,ground:true,coins:before.coins});
    expect(current.collected).toEqual(before.collected);
    expect(current.flags).toEqual(canonicalFlags);
    expect(await h.raw()).toEqual(before);
    await h.snapshot(info,'signal-early-miss-dry-retry');
    await fine(98);await board();await until('high',150);
    await until('edge',20,[right]);await step([],4);
    await until('top',45);
    await h.snapshot(info,'signal-moving-basket-upper-dock');
    await step([right,jump],28);await step([right],10);await step([],15);
    expect(current).toMatchObject({f:13,ground:true});
    await fine(110.5);expect(current.coins).toBe(before.coins+TOWER_SIGNAL.amount);
    expect(current.collected).toEqual([...before.collected,s.key]);
    expect(current.flags).toEqual(canonicalFlags);
    await h.snapshot(info,'signal-pocket-pay-and-note');
    const after=await h.raw();expect(after.coins).toBe(before.coins+s.amount);
    expect(after.collected).toEqual([...before.collected,s.key]);
    expect(after.flags).toEqual(canonicalFlags);
    expect(after.bosses).toEqual(before.bosses);
    expect(after.abilities).toEqual(before.abilities);
    expect(after.ending).toBe(before.ending);
    await until('leave',100,[left]);await step([],80);
    expect(current).toMatchObject({f:28,ground:true,coins:after.coins});
    expect(current.collected).toEqual(after.collected);
    expect(current.flags).toEqual(canonicalFlags);
    expect(await h.raw()).toEqual(after);
    if(phone){const a=await audit();expect(a.keyboard).toBe(beforeAudit!.keyboard);expect(a.synthetic).toBe(0);expect(a.maxActive).toBe(2);}
    await h.snapshot(info,'signal-ability-free-return');
    return after;
  }finally{await apply([]);}
}

test('Tower signal pocket: real early miss, moving basket, payoff, old Wall return and persisted single reward',async({page},info)=>{
  const h=await boot(page,{room:wall,flags:{[READ]:1,[KEPT]:1},withoutLight:true});
  const after=await signalPocket(page,h,info,false);await h.tick(2);await towerHome(h);await h.reload();
  // Continue is allowed to restore the normal checkpoint rather than the optional ledge.
  const restored=await h.read();expect(restored.coins).toBe(after.coins);
  expect(restored.collected).toEqual(after.collected);
  expect(restored.collected.filter(k=>k===TOWER_SIGNAL.key)).toHaveLength(1);
  expect(restored.flags).toEqual(after.flags);
  expect((await h.raw()).bosses).toEqual(after.bosses);
  expect(restored.ending).toBeNull();
});

test.describe('Tower signal trusted portrait touch',()=>{
  test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('physical dual touch on signal basket jump after old approach, Low quality',async({page},info)=>{
    await auditTouches(page);
    const h=await boot(page,{room:wall,flags:{[READ]:1,[KEPT]:1},withoutLight:true,quiet:true});
    // Keyboard stages old ingress only; every action of the optional challenge
    // is trusted touch from the low boarding point to the ability-free return.
    await signalPocket(page,h,info,true);
    expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  });
});
