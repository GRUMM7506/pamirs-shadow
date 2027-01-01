import { quietPassages } from './quiet-passages';
import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Loop} from '../src/engine/loop';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import type {Title} from '../src/ui/title';
import type {DialogModal} from '../src/ui/dialog';
import type {Gate, Lever, MovingPlatform} from '../src/game/entities/mech';
import type {MillBalance} from '../src/game/entities/mill';
import type {AdjacentCells} from '../src/gfx/adjacent-cells';
import {BIT} from '../src/engine/input';
import {auditTouches,type FannWindow} from './fann-input';
quietPassages();

type Native=Window & {__game:Game;__loop:Loop};
const slot='expedition4:pamir_shadow_slot_0';
const pass='v_pass',store='v_mill_store',sluice='v_mill_sluice',shaft='v_mill_counterweight';
const left='ArrowLeft',right='ArrowRight',up='ArrowUp',down='ArrowDown',jump='Space';
const quest='q:mill_flour',sack='qi:mill_flour',purse='coins:v_mill_store:26,10';
const drive='v_mill_drive',gallery='v_mill_drying',brake='mill_brake',sackWinch='mill_return';
const clutch='mill_clutch',shaftPurse='coins:v_mill_counterweight:25,3';

type Fixture={room?:string;abilities?:SaveData['abilities'];flags?:Record<string,number>;legacy?:boolean};
async function boot(page:Page,mode:Fixture|boolean=false){
  const fixture:Fixture=typeof mode==='boolean'?{legacy:mode}:mode;
  await page.addInitScript(({slot,pass,quest,sack,fixture})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;v.stop();}});
    localStorage.setItem('expedition4:pamir_shadow_last','0');
    localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:'ru',sfx:0,music:0}));
    if(!localStorage.getItem(slot))localStorage.setItem(slot,JSON.stringify({
      version:3,room:fixture.room??pass,saveId:fixture.room??pass,coins:11,lightMax:3,maxHp:5,abilities:fixture.abilities??[],deaths:0,difficulty:'normal',
      flags:{...(fixture.legacy?{[quest]:1,[sack]:1,'talk:q_mill_return':1,'talk:unrelated':1}:{}),...fixture.flags},visited:[pass],bosses:[],ending:null,
    }));
  },{slot,pass,quest,sack,fixture});
  const tick=(n:number)=>page.evaluate(n=>{const g=(window as unknown as Native).__game;for(let t=0;t<n;t++)g.update();},n);
  const key=async(keys:string[],n:number,after=0)=>{
    for(const k of keys)await page.keyboard.down(k);
    try{await tick(n);}finally{for(const k of keys)await page.keyboard.up(k);}
    if(after)await tick(after);
  };
  const read=(paint=false)=>page.evaluate(paint=>{
    const g=(window as unknown as Native).__game,p=g.scene as Play;
    if(paint)g.render(1);
    const m=p.modal&&'script' in p.modal?p.modal as DialogModal:null;
    const foe=p.ents.find(e=>'anim' in e&&String(e.anim).startsWith('hopper')&&!e.dead);
    const hopper=foe&&'state' in foe&&'windup' in foe?{x:foe.cx/16,state:foe.state,windup:foe.windup}:null;
    const gate=p.ents.find(e=>'flag' in e&&e.flag==='ab:double') as Gate|undefined;
    const twin=p.ents.find(e=>'flag' in e&&e.flag==='all:mill_clutch,mill_brake'&&'isOpen' in e) as Gate|undefined;
    const carrier=p.ents.find(e=>'dxT' in e&&'dyT' in e) as MovingPlatform|undefined;
    const cage=p.ents.find(e=>'low' in e&&'high' in e&&'target' in e&&'solid' in e) as MillBalance|undefined;
    const lever=p.ents.find(e=>'flag' in e&&e.flag==='mill_clutch'&&'on' in e) as Lever|undefined;
    const margin=(p as unknown as {adjacent?:AdjacentCells}).adjacent?.margin(false,p.save.visited,
      flag=>p.ents.some(e=>'flag' in e&&e.flag===flag&&(e as Gate).isOpen(p)),p.player.cx,p.player.cy);
    const solid=(x:number,y:number)=>p.map.get(x,y)===1;
    // Card 148 authored the two west faces. Probe the real physical lock
    // across the former rock span; the unaffected east borders stay rock.
    const westGate=p.map.solids.find(s=>!s.oneWay&&s.x===0&&s.w===16&&s.h===80&&
      s.y===(p.def.id==='v_mill_store'?6:23)*16);
    const west=(a:number,b:number)=>!!westGate&&
      Array.from({length:b-a+1},(_,i)=>p.map.get(0,a+i)===0).every(Boolean)&&westGate.active;
    return {room:p.def.id,x:p.player.cx/16,f:p.player.bottom/16,ground:p.player.onGround,wet:p.player.inWater,
      hp:p.hp,deaths:p.save.deaths,flags:p.save.flags,coins:p.save.coins,items:p.save.collected,abilities:p.save.abilities,
      saveRoom:p.save.room,saveId:p.save.saveId,gate:gate?.isOpen(p),twinGate:twin?.isOpen(p),
      carrier:carrier?{t:carrier.t,x:carrier.x/16,y:carrier.y/16,riding:p.player.bottom===carrier.y&&
        p.player.x+p.player.body.w>carrier.x&&p.player.x<carrier.x+carrier.w}:null,
      preview:margin&&'selected' in margin?{x:margin.x,y:margin.y,known:margin.selected?.room.id}:null,
      cage:cage?{f:cage.y/16,target:cage.target/16,low:cage.low/16,high:cage.high/16}:null,
      clutchLever:lever?.on,
      shaftEast:p.def.id==='v_mill_counterweight'&&[6,7,8,9,10].every(y=>solid(59,y)),
      shaftLower:p.def.id==='v_mill_counterweight'&&Array.from({length:60},(_,x)=>
        x>=43&&x<=46?p.map.get(x,67)===0:solid(x,67)).every(Boolean),
      sluiceRoof:p.def.id==='v_mill_sluice'&&Array.from({length:60},(_,x)=>
        x>=13&&x<=16?p.map.get(x,0)===0:solid(x,0)).every(Boolean),
      future:p.def.id==='v_mill_sluice'&&[
        [5,11,12].every(y=>solid(59,y)),
        west(23,27),
        [40,41,42,43,44].every(y=>solid(59,y)),
      ].every(Boolean),
      hopper,
      passage:p.def.id==='v_mill_store'?{
        roof:[13,14,15,16].every(x=>solid(x,0)||p.map.solids.some(s=>s.x<=x*16&&s.x+s.w>x*16&&s.y===0&&s.active&&!s.oneWay)),
        west:west(6,10),
        hall:[13,14,15,16].every(x=>p.map.get(x,33)===0),
      }:null,
      fake:p.fakeAlpha,
      dialog:m?{i:m.i,lines:m.script.map(l=>l.text)}:null};
  },paint);
  const raw=()=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as SaveData,slot);
  const start=async()=>{
    await page.goto('/?world=expedition&hd=1');
    await page.waitForFunction(()=>!!(window as unknown as Native).__loop);
    await tick(15);
    expect(await page.evaluate(()=>((window as unknown as Native).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
    await key(['Enter'],3,2);
    if(await page.evaluate(()=>((window as unknown as Native).__game.scene as Title).page)==='news')await key(['Escape'],2,2);
    await key(['Enter'],2,70);
    await page.waitForFunction(()=>!!((window as unknown as Native).__game.scene as Play).def);
    await tick(28);
  };
  const walk=async(to:number,tol=.4)=>{
    for(let n=0;n<36;n++){
      const s=await read(),d=to-s.x;if(Math.abs(d)<=tol)return;
      await key([d>0?right:left],Math.max(1,Math.min(64,Math.floor((Math.abs(d)-tol)*7))),9);
    }
    throw Error('walk '+to+' '+JSON.stringify(await read()));
  };
  const stand=async(room:string,f:number)=>{
    for(let n=0;n<5;n++){
      const s=await read();
      if(s.room!==room||s.f!==f||s.ground)break;
      await tick(1);
    }
    expect(await read()).toMatchObject({room,f,ground:true,wet:false,hp:5,deaths:0});
  };
  const leap=()=>key([jump],32,15);
  const drop=()=>key([down,jump],1,25);
  const photo=async(info:TestInfo,name:string)=>{
    await read(true);
    await page.screenshot({path:info.outputPath(name+'.png')});
  };
  const next=async()=>{
    const i=(await read()).dialog?.i;
    for(let n=0;n<6;n++){
      await tick(10);await key(['Enter'],1,1);
      if((await read()).dialog?.i!==i)return;
    }
    throw Error('dialogue never advanced '+JSON.stringify(await read()));
  };
  const finish=async()=>{for(let n=0;n<10&&(await read()).dialog;n++)await next();expect((await read()).dialog).toBeNull();};
  await start();
  const waitNative=async(criteria:'boardHoist'|'topHoist'|'trayLeft'|'trayRight'|'trayCarryLeft'|'ground'|
    'serviceBoard'|'serviceTop'|'cageLow'|'cageHigh'|'cageFirstFrame'|'cageSecondFrame'|'cageScale'|'clutchWindup'|'brakeFloor',limit:number)=>{
    const found=await page.evaluate(({criteria,limit})=>{
      const g=(window as unknown as Native).__game,p=g.scene as Play;
      const service=criteria==='serviceBoard'||criteria==='serviceTop';
      const e=p.ents.find(e=>'dxT' in e&&'dyT' in e&&(!service||e.dyT===-34)) as MovingPlatform|undefined;
      const cage=p.ents.find(e=>'low' in e&&'high' in e&&'target' in e&&'solid' in e) as MillBalance|undefined;
      const r=p.player;
      const riding=()=>!!e&&r.bottom===e.y&&r.cx>=e.x&&r.cx<=e.x+e.w;
      const matched=()=>{
        if(criteria==='ground')return r.onGround;
        if(criteria==='clutchWindup')return r.body.vy>0&&r.bottom/16>=9.05&&!r.onGround;
        if(criteria==='brakeFloor')return r.bottom===39*16&&r.onGround;
        if(criteria==='cageLow')return !!cage&&cage.y===cage.low;
        if(criteria==='cageHigh')return !!cage&&cage.y===cage.high;
        if(criteria==='cageFirstFrame')return !!cage&&cage.y/16<=40&&cage.y/16>=38&&r.bottom===cage.y;
        if(criteria==='cageSecondFrame')return !!cage&&cage.y/16<=34&&cage.y/16>=32&&r.bottom===cage.y;
        if(criteria==='cageScale')return !!cage&&r.bottom===cage.y&&r.onGround&&r.bottom/16<43.8;
        if(!e)return false;
        if(criteria==='boardHoist'||criteria==='serviceBoard')return r.onGround&&riding();
        if(criteria==='topHoist')return r.onGround&&riding()&&r.bottom/16<=6.95;
        if(criteria==='serviceTop')return r.onGround&&riding()&&r.bottom/16<5.55;
        if(criteria==='trayLeft')return e.x/16<29;
        if(criteria==='trayRight')return e.t%200<5;
        return e.x/16<23&&riding();
      };
      for(let i=0;i<limit&&!matched();i++)g.update();
      return matched();
    },{criteria,limit});
    expect(found,criteria+' '+JSON.stringify(await read())).toBe(true);
  };
  return {tick,key,read,raw,start,walk,stand,leap,drop,photo,next,finish,waitNative};
}
type J=Awaited<ReturnType<typeof boot>>;

async function approach(j:J){
  await j.stand(pass,11);
  await j.walk(18.5);
  await j.walk(30.1);
  await j.key([right,jump],30,16);
  await j.stand(pass,12);
  await j.key([right,jump],26,22);
  await j.stand(pass,11);
  // Take the west edge of the first ladder before the grounded Hopper crosses
  // it; walking under the middle of that shelf at this time costs a heart.
  await j.walk(39.8);
  expect((await j.read()).hopper).not.toBeNull();
  await j.key([right,jump],24,23);
  await j.stand(pass,8);await j.walk(44.5);
  for(const f of [5,2]){await j.leap();await j.stand(pass,f);}
}
async function arrive(j:J){
  await j.leap();await j.walk(14.5);
  expect(await j.read()).toMatchObject({room:store,passage:{roof:true,west:true,hall:true},hp:5,deaths:0});
}
async function counter(j:J){
  for(let n=0;(await j.read()).f>23&&n<4;n++)await j.leap();
  await j.stand(store,23);await j.walk(7.4);await j.stand(store,23);
}
async function leave(j:J){
  await j.walk(14.5);
  for(const f of [26,29,32]){await j.drop();await j.stand(store,f);}
  await j.drop();await j.stand(pass,2);
}
async function open(j:J){
  await j.key([up],1,10);
  await expect.poll(async()=>!!(await j.read()).dialog).toBe(true);
}
async function inspectionShelf(j:J){
  await j.walk(19);
  await j.key([jump,right],22,24);
  await j.walk(23.5);await j.stand(store,20);
  await j.leap();await j.stand(store,17);await j.walk(24.3);
}

test('091 Mill Store: Pass Hopper and both walking seams, only a deliberate niche pays +35',async({page},info)=>{
  const j=await boot(page);
  await approach(j);await j.photo(info,'091-pass-before-upward-seam');
  await arrive(j);await j.photo(info,'091-entrance-bottom-hoist');
  await counter(j);await j.photo(info,'091-dry-counter-and-cargo');
  expect(await j.read()).toMatchObject({items:[],abilities:[],coins:11});expect((await j.read()).flags[quest]).toBeUndefined();
  await leave(j);await j.photo(info,'091-pass-return');
  await arrive(j);await counter(j);
  await inspectionShelf(j);
  expect(await j.read()).toMatchObject({fake:1,coins:11,items:[]});
  await j.photo(info,'091-shelf-with-secret-still-hidden');
  await j.walk(27.5);await j.stand(store,17);
  expect(await j.raw()).toMatchObject({coins:46,collected:[purse]});
  await j.photo(info,'091-deliberate-niche');
  await j.walk(23.3);await j.walk(20.2);await j.walk(14.5);await j.stand(store,23);
  await leave(j);
  await j.start();await approach(j);await arrive(j);await counter(j);await inspectionShelf(j);await j.walk(27.5);
  expect(await j.raw()).toMatchObject({coins:46,collected:[purse]});
  expect((await j.raw()).flags[quest]).toBeUndefined();
});

test('091 Mill Store: leave unfinished Halim conversation, finish the order only voluntarily',async({page},info)=>{
  const j=await boot(page);
  await approach(j);await arrive(j);await counter(j);await open(j);
  const offer=(await j.read()).dialog?.lines.join(' ')??'';
  expect(offer).toContain('Шахта над лотком');
  expect(offer).toContain('решётка закрыта');
  expect(offer).not.toContain('Ремень поднимет решётку сушильни');
  await j.next();await j.photo(info,'091-halim-first-order');
  expect((await j.raw()).flags[quest]).toBeUndefined();
  // Abandon the pending dialogue by leaving the play session. It has not
  // delivered the onEnd gift; the next Continue must allow a fresh approach.
  await j.start();await approach(j);await arrive(j);await counter(j);await open(j);
  expect((await j.read()).dialog?.i).toBe(0);await j.finish();
  expect(await j.raw()).toMatchObject({coins:11,collected:[],flags:{[quest]:1}});
  expect((await j.raw()).flags[sack]).toBeUndefined();
  await leave(j);
});

test('091 Mill Store: imported genuine sack and old reading marker still deliver +70 once across Continue',async({page},info)=>{
  const j=await boot(page,true);
  await approach(j);await arrive(j);await counter(j);await open(j);
  expect((await j.read()).dialog?.lines.join(' ')).toContain('Юсуф');
  await j.next();expect(await j.raw()).toMatchObject({coins:11,flags:{[quest]:1,[sack]:1,'talk:q_mill_return':1}});
  await j.start();await approach(j);await arrive(j);await counter(j);await open(j);
  expect((await j.read()).dialog?.i).toBe(0);await j.finish();
  expect(await j.raw()).toMatchObject({coins:81,flags:{[quest]:2,'talk:unrelated':1}});
  await leave(j);await j.start();await approach(j);await arrive(j);await counter(j);await open(j);
  expect((await j.read()).dialog?.lines.join(' ')).toContain('Дозвонился');
  await j.photo(info,'091-halim-after-real-delivery');
  await j.finish();expect(await j.raw()).toMatchObject({coins:81,collected:[],flags:{[quest]:2,'talk:unrelated':1}});
});

async function riseStore(j:J){
  await j.walk(14.5);await j.leap();await j.stand(store,20);
  await j.waitNative('boardHoist',265);await j.waitNative('topHoist',140);
  await j.leap();await j.stand(store,4);
}
async function double(j:J,side?:string,second=14){
  const dir=side?[side]:[];
  await j.key([...dir,jump],second);
  await j.key(dir,1);
  await j.key([...dir,jump],25,24);
}
const forged={mill_return:1,mill_clutch:1,mill_brake:1,[sack]:1,[quest]:1,'ab:double':1};

test('092 Sluice: actual Wings, late tray miss, full carry and brake shelf, dry return to Store',async({page},info)=>{
  const j=await boot(page,{abilities:['double']});
  await approach(j);await j.leap();await j.walk(14.5);await counter(j);
  await riseStore(j);expect(await j.read()).toMatchObject({gate:true});
  await j.photo(info,'092-store-lip-and-open-grille');
  await j.leap();await j.stand(store,4); // An ordinary jump alone cannot cross the open grille.
  await double(j);await j.stand(sluice,48);
  expect(await j.read()).toMatchObject({gate:true,future:true,sluiceRoof:true,coins:11,items:[],abilities:['double']});
  await j.photo(info,'092-first-arrival-and-return');
  await j.walk(41);await j.leap();await j.stand(sluice,46);
  await j.photo(info,'092-loading-dock-and-tray-tell');
  await j.waitNative('trayLeft',230);await j.leap();await j.stand(sluice,46);
  expect((await j.read()).carrier?.riding).toBe(false);
  await j.waitNative('trayRight',230);
  await j.key([jump,left],17);await j.key([jump],18);
  expect((await j.read()).carrier?.riding).toBe(true);
  await j.waitNative('trayCarryLeft',105);
  expect((await j.read()).x).toBeLessThan(29);
  await j.photo(info,'092-live-carriage-to-shoulder');
  await double(j,left);await j.stand(sluice,39);await j.walk(19.6);
  await j.photo(info,'092-brake-shelf');
  await j.key([right],50,36);await j.walk(44.5);await j.stand(sluice,48);
  await j.drop();await j.waitNative('ground',30);await j.stand(store,4);
  expect(await j.read()).toMatchObject({coins:11,items:[],abilities:['double'],gate:true});
  for(const f of [sack,'mill_return','mill_brake','mill_clutch'])expect((await j.read()).flags[f]).toBeUndefined();
  await j.photo(info,'092-return-to-store');
});

test('092 Sluice: fake flags cannot open the roof and invalid Continue lands on the original Store floor',async({browser},info)=>{
  const ctx=await browser.newContext({serviceWorkers:'block'});
  try{
    const early=await boot(await ctx.newPage(),{flags:forged,abilities:['pogo','wall','swim','dash','hook']});
    await approach(early);await early.leap();await early.walk(14.5);await counter(early);
    await riseStore(early);expect(await early.read()).toMatchObject({gate:false,passage:{roof:true,west:false,hall:true}}); // Swim legitimately opens only the new west face
    await double(early);await early.stand(store,4);
    expect(await early.read()).toMatchObject({gate:false,coins:11,items:[],flags:forged});
    await early.photo(info,'092-roof-shut-despite-forged-flags');
  }finally{await ctx.close();}
  const old=await browser.newContext({serviceWorkers:'block'});
  try{
    const stale=await boot(await old.newPage(),{room:sluice,flags:forged,abilities:['wall']});
    await stale.stand(store,32);
    expect(await stale.read()).toMatchObject({saveRoom:store,saveId:'',hp:5,coins:11,flags:forged,abilities:['wall'],gate:false});
    await stale.start();await stale.stand(store,32);
    expect(await stale.read()).toMatchObject({hp:5,coins:11,flags:forged,abilities:['wall']});
  }finally{await old.close();}
});

test('092 Sluice: legitimate old Wings Continue keeps earlier quest and can return through the same low seam',async({page})=>{
  const j=await boot(page,{room:sluice,legacy:true,abilities:['double']});
  await j.stand(sluice,48);expect(await j.read()).toMatchObject({future:true,sluiceRoof:true,gate:true,flags:{[quest]:1,[sack]:1}});
  await j.walk(44.5);await j.drop();await j.waitNative('ground',30);await j.stand(store,4);
  expect(await j.read()).toMatchObject({flags:{[quest]:1,[sack]:1},abilities:['double'],coins:11,items:[]});
});

async function sluiceServiceRest(j:J,info:TestInfo,label:string){
  await j.stand(sluice,48);
  expect(await j.read()).toMatchObject({future:true,sluiceRoof:true,abilities:['double']});
  await j.walk(41);await j.leap();await j.stand(sluice,46);
  await j.waitNative('trayRight',230);await j.key([jump,left],17);await j.key([jump],18);
  expect((await j.read()).carrier?.riding).toBe(true);
  await j.waitNative('trayCarryLeft',105);
  // Late-game Wings are already owned for the regular lower route. From
  // the service cage up onward, only an ordinary first jump is ever sent.
  await double(j,left);await j.stand(sluice,39);await j.walk(14.5);
  await j.waitNative('serviceBoard',400);
  await j.photo(info,label+'-sluice-service-hoist-at-the-dock');
  await j.waitNative('serviceTop',220);
  await j.leap();await j.stand(sluice,3);
}
async function serviceShaft(j:J,info:TestInfo){
  await sluiceServiceRest(j,info,'093');
  await j.photo(info,'093-sluice-open-roof-no-new-gate');
  await j.leap();await j.stand(shaft,64);
  expect(await j.read()).toMatchObject({shaftLower:true,shaftEast:false,abilities:['double'],coins:11,
    items:[],cage:{f:64,target:64},clutchLever:false});
}
async function cageTo(j:J,to:11|64){
  await j.key([up],1);await j.waitNative(to===11?'cageHigh':'cageLow',200);
  await j.stand(shaft,to);
}
async function closeShaft(j:J){
  await j.walk(44.3);await j.drop();await j.waitNative('ground',65);
  await j.stand(sluice,3);
  expect(await j.read()).toMatchObject({sluiceRoof:true,future:true});
  await j.drop();await j.waitNative('brakeFloor',420);await j.stand(sluice,39);
}
async function strikeClutch(j:J){
  await j.walk(51.5);
  await j.key([jump],15);await j.waitNative('clutchWindup',35);
  await j.key([down,'KeyX'],13,38);
}

test('093 Counterweight: real Sluice seams, upper call and opposed load, no new ability or ordinary payout',async({page},info)=>{
  const j=await boot(page,{room:sluice,abilities:['double']});
  await serviceShaft(j,info);
  await j.walk(41.5);await j.tick(40);await j.stand(shaft,64);
  expect((await j.read()).cage).toMatchObject({target:64,f:64});
  await j.key([up],1);
  await j.waitNative('cageFirstFrame',130);await j.photo(info,'093-counterweight-above-the-rising-cage');
  await j.waitNative('cageSecondFrame',60);await j.photo(info,'093-counterweight-below-the-rising-cage');
  await j.waitNative('cageHigh',140);await j.stand(shaft,11);
  // Send the cage down while stepping onto the backed upper dock. With it
  // genuinely absent, the upper call must return it without input down below.
  await j.walk(44.6,.12);await j.stand(shaft,11);
  await j.key([up,right],1);await j.key([right,jump],22,30);await j.stand(shaft,11);
  expect((await j.read()).x).toBeGreaterThan(46);
  await j.waitNative('cageLow',185);await j.stand(shaft,11);
  await j.key([up],1);await j.waitNative('cageHigh',185);await j.stand(shaft,11);
  await strikeClutch(j);
  expect(await j.read()).toMatchObject({shaftEast:false,clutchLever:false,coins:11,items:[]});
  expect((await j.raw()).flags[clutch]).toBeUndefined();
  await j.photo(info,'093-upper-coupling-unearned-and-east-stone');
  await j.walk(41.5);await cageTo(j,64);
  await closeShaft(j);await j.photo(info,'093-return-from-shaft-to-dry-sluice');
  expect(await j.read()).toMatchObject({coins:11,items:[],abilities:['double']});
});

test('093 Counterweight: optional scale recess +45 once, dry missed cage, and only genuine Pogo writes clutch',async({page},info)=>{
  const j=await boot(page,{room:shaft,abilities:['double','pogo'],flags:{'talk:unrelated':1}});
  await j.stand(shaft,64);await j.walk(38.8);
  await j.key([up],1);await j.waitNative('cageScale',100);
  await j.key([left],25,24);await j.walk(21);await j.stand(shaft,44);
  expect(await j.read()).toMatchObject({fake:1,coins:11,items:[]});
  await j.photo(info,'093-regular-scale-ledge-keeps-purse-hidden');
  await j.walk(17.5);await j.stand(shaft,44);
  expect((await j.read()).fake).toBeLessThan(.9);
  expect(await j.raw()).toMatchObject({coins:56,collected:[shaftPurse]});
  await j.photo(info,'093-deliberate-scale-purse');
  // Leaving the recess after the cage went up drops into a dry incised bay.
  await j.key([right],145,80);await j.stand(shaft,64);
  expect((await j.read()).cage).toMatchObject({f:11,target:11});
  await j.walk(37.4);await j.key([up],1);await j.waitNative('cageLow',185);
  await j.walk(41.5);await cageTo(j,11);
  await j.walk(50.35);await j.key([right],1);await j.key(['KeyX'],1,32);
  expect(await j.read()).toMatchObject({clutchLever:false,coins:56});
  expect((await j.raw()).flags[clutch]).toBeUndefined();
  await strikeClutch(j);
  expect(await j.read()).toMatchObject({clutchLever:true,shaftEast:false,coins:56,items:[shaftPurse]});
  expect(await j.raw()).toMatchObject({flags:{[clutch]:1,'talk:unrelated':1},coins:56,collected:[shaftPurse]});
  for(const f of [sack,'mill_brake','mill_return'])expect((await j.raw()).flags[f]).toBeUndefined();
  await strikeClutch(j);expect((await j.raw()).coins).toBe(56);
  await j.walk(56.5);await j.stand(shaft,11);
  await j.photo(info,'093-legitimate-clutch-at-drive-threshold');
  await j.start();await j.stand(shaft,64);
  expect(await j.read()).toMatchObject({clutchLever:true,shaftEast:false,coins:56,items:[shaftPurse]});
  await j.walk(38.8);await j.key([up],1);await j.waitNative('cageScale',100);
  await j.key([left],25,24);await j.walk(17.5);await j.stand(shaft,44);
  expect(await j.raw()).toMatchObject({flags:{[clutch]:1},coins:56,collected:[shaftPurse]});
});

test('093 Counterweight: an old unsupported Continue preserves real progress but restores the dry Store',async({page})=>{
  const j=await boot(page,{room:shaft,abilities:['pogo'],flags:{[clutch]:1,[sack]:1,'ab:double':1}});
  await j.stand(store,32);
  expect(await j.read()).toMatchObject({saveRoom:store,saveId:'',abilities:['pogo'],coins:11,
    flags:{[clutch]:1,[sack]:1,'ab:double':1}});
  await j.start();await j.stand(store,32);
});

async function driveSeam(j:J,enter:boolean){
  const to=enter?drive:shaft, k=enter?right:left;
  for(let i=0;i<15&&(await j.read()).room!==to;i++)await j.key([k],8,1);
  await j.stand(to,11);
}

async function driveBrakeDock(j:J,fromWest:boolean){
  if(fromWest){
    await j.walk(13.4);await j.walk(21.2);await j.stand(drive,13);
    await j.key([jump,right],26,22);await j.walk(31.6);await j.stand(drive,11);
  }else{
    await j.walk(26.4);await j.walk(17.8);await j.stand(drive,13);
    await j.key([jump,left],26,22);await j.walk(10.4);await j.stand(drive,11);
  }
}

async function auditRatchet(page:Page){
  await page.evaluate(()=>{
    const p=(window as unknown as Native).__game.scene as Play;
    const d=p.def.ents?.find(e=>e.type==='millBrake');
    if(!d)throw Error('No authored ratchet');
    const e=p.ents.find(e=>e.x===d.x*16&&e.hittable&&e.y>=d.y*16&&e.y<(d.y+1)*16);
    if(!e)throw Error('No live ratchet');
    const original=e.onHit.bind(e);
    const log:string[]=[];
    Object.assign(window,{__ratchetHits:log});
    e.onHit=(...args)=>{log.push(args[3]);return original(...args);};
  });
  return ()=>page.evaluate(()=>(window as unknown as {__ratchetHits:string[]}).__ratchetHits);
}

async function downOnRatchet(j:J){
  await j.walk(31.6,.2);
  await j.key([jump],24);
  await j.key([down,'KeyX'],13,42);
  await j.stand(drive,11);
}

async function driveSeamState(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as Native).__game.scene as Play;
    const eastGate=p.ents.find(e=>'flag' in e&&e.flag==='all:mill_clutch,mill_brake'&&'isOpen' in e) as Gate|undefined;
    return {
      eastSeam:[6,7,8,9,10].every(y=>p.map.get(119,y)===0),
      eastLocked:eastGate?.isOpen(p)===false,
      chute:[73,74,75,76].every(x=>p.map.get(x,33)===0),
      bottomCollar:[72,77].every(x=>p.map.get(x,33)===1),
    };
  });
}

test('094 Drive: real free entry and retreat, brake needs earned clutch, side strike is not Pogo',async({page},info)=>{
  const j=await boot(page,{room:shaft,abilities:['double','pogo']});
  await j.walk(41.5);await cageTo(j,11);await j.walk(56.5);
  await driveSeam(j,true);await j.photo(info,'094-dry-west-arrival');
  await driveBrakeDock(j,true);
  let contacts=await auditRatchet(page);
  const before=await j.raw();
  await downOnRatchet(j);
  expect(await contacts()).toContain('pogo');
  expect((await j.read()).flags[brake]).toBeUndefined();
  expect((await j.raw()).flags[brake]).toBeUndefined();
  expect((await j.raw()).collected).toEqual(before.collected);
  await j.photo(info,'094-real-strike-refused-before-clutch');
  await driveBrakeDock(j,false);await driveSeam(j,false);
  await strikeClutch(j);expect((await j.raw()).flags[clutch]).toBe(1);
  await j.walk(56.5);await driveSeam(j,true);await driveBrakeDock(j,true);
  contacts=await auditRatchet(page);
  await j.walk(30.5,.15);await j.key([right],1);await j.key(['KeyX'],1,32);
  expect(await contacts()).toContain('melee');
  expect((await j.raw()).flags[brake]).toBeUndefined();
  await downOnRatchet(j);
  expect(await contacts()).toContain('pogo');
  expect((await j.raw()).flags).toMatchObject({[clutch]:1,[brake]:1});
  expect((await j.raw()).flags[sackWinch]).toBeUndefined();
  await j.photo(info,'094-ratchet-released-and-lower-mouth-remains-stone');
  expect(await driveSeamState(page)).toEqual({eastSeam:true,eastLocked:false,chute:true,bottomCollar:true});
  await driveBrakeDock(j,false);await driveSeam(j,false);
  expect(await j.read()).toMatchObject({room:shaft,hp:5,deaths:0,coins:11,items:[]});
  await j.start();expect((await j.raw()).flags).toMatchObject({[clutch]:1,[brake]:1});
});

test('094 Drive: imported brake-only state is preserved without granting clutch or opening the grille',async({page})=>{
  const j=await boot(page,{room:shaft,abilities:['double'],flags:{[brake]:1,[sack]:1,'talk:unrelated':1}});
  await j.walk(41.5);await cageTo(j,11);await j.walk(56.5);await driveSeam(j,true);
  expect(await driveSeamState(page)).toEqual({eastSeam:true,eastLocked:true,chute:true,bottomCollar:true});
  expect(await j.read()).toMatchObject({flags:{[brake]:1,[sack]:1,'talk:unrelated':1},coins:11,items:[]});
  expect((await j.raw()).flags[clutch]).toBeUndefined();
  await driveSeam(j,false);
  expect(await j.read()).toMatchObject({room:shaft,hp:5,deaths:0});
});

test('094 Drive: loading station preparation and real ascent do not bypass gallery requirements',async({page},info)=>{
  const j=await boot(page,{room:shaft,abilities:['double']});
  await j.walk(41.5);await cageTo(j,11);await j.walk(56.5);await driveSeam(j,true);
  await driveBrakeDock(j,true);
  await j.walk(37.6);await j.key([jump,right],24,26);await j.walk(55.5);await j.stand(drive,10);
  await j.walk(74.2);await j.stand(drive,29);
  expect((await j.raw()).flags[sackWinch]).toBeUndefined();
  await j.key([right],1);await j.key(['KeyX'],1,28);
  expect((await j.raw()).flags[sackWinch]).toBe(1);
  expect((await j.raw()).flags[brake]).toBeUndefined();
  expect((await j.raw()).flags[clutch]).toBeUndefined();
  expect(await driveSeamState(page)).toEqual({eastSeam:true,eastLocked:true,chute:true,bottomCollar:true});
  await j.photo(info,'094-loading-linkage-and-stone-floor');
  for(let i=0;i<24&&(await j.read()).x>=59;i++)await j.key([jump,left],14,29);
  await j.walk(54.5);await j.stand(drive,10);
  await j.walk(31.6);await j.stand(drive,11);
  await driveBrakeDock(j,false);await driveSeam(j,false);
  expect(await j.read()).toMatchObject({room:shaft,hp:5,deaths:0,flags:{[sackWinch]:1}});
});

test('094 Drive: the actual two-touch Down + Attack releases the ratchet while airborne',async({browser,baseURL},info)=>{
  const context=await browser.newContext({viewport:{width:667,height:375},hasTouch:true,isMobile:true,baseURL});
  try{
    const page=await context.newPage();
    await auditTouches(page);
    const j=await boot(page,{room:shaft,abilities:['double','pogo'],flags:{[clutch]:1}});
    await j.walk(41.5);await cageTo(j,11);await j.walk(56.5);await driveSeam(j,true);await driveBrakeDock(j,true);
    await j.walk(31.6,.2);
    const contacts=await auditRatchet(page),cdp=await context.newCDPSession(page);
    const [jumpTouch,attackTouch,baseStick,downStick]=await page.evaluate(()=>{
      const w=window as unknown as FannWindow,v=w.__view(),rect=document.getElementById('game')!.getBoundingClientRect();
      const buttons=w.__touch.buttons();
      const a=buttons.find(b=>b.id==='jump')!,b=buttons.find(b=>b.id==='attack')!;
      const stickY=v.h-v.it-v.ib-55;
      return [[a.x,a.y,1],[b.x,b.y,2],[64,stickY,3],[64,stickY+20,3]].map(([x,y,id])=>{
        const u=(x!+v.il)/v.w,k=(y!+v.it)/v.h;
        return v.rot?{id,x:rect.right-k*rect.width,y:rect.top+u*rect.height}:
          {id,x:rect.left+u*rect.width,y:rect.top+k*rect.height};
      });
    });
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const keyboard=(await audit()).keyboard;
    const send=(type:'touchStart'|'touchMove'|'touchEnd',points:(typeof jumpTouch)[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(p=>p!)});
    await send('touchStart',[jumpTouch]);await j.tick(24);await send('touchEnd',[]);
    await send('touchStart',[baseStick]);await send('touchMove',[downStick]);await send('touchStart',[downStick,attackTouch]);
    const armed=await page.evaluate(()=>(window as unknown as Native).__game.input.touchMask);
    expect(armed&(BIT.down|BIT.attack)).toBe(BIT.down|BIT.attack);
    await j.tick(13);await send('touchEnd',[]);await j.tick(42);
    expect(await contacts()).toContain('pogo');
    expect((await j.raw()).flags[brake]).toBe(1);
    expect(await audit()).toMatchObject({keyboard,synthetic:0,maxActive:2});
    await j.photo(info,'094-real-two-touch-downstrike');
  }finally{await context.close();}
});

async function millUpward(j:J,dir:typeof right|typeof left,dest:number,limit=45){
  for(let i=0;i<limit;i++){
    const a=await j.read();
    if(dir===right?a.x>=dest:a.x<=dest)return;
    await j.key([jump,dir],14,29);
  }
  throw Error('Dry stair did not reach '+dest+': '+JSON.stringify(await j.read()));
}

async function driveEast(j:J){
  await driveBrakeDock(j,true);
  await j.walk(37.6);await j.key([jump,right],24,26);await j.walk(74.2);await j.stand(drive,29);
  await millUpward(j,right,91);
  await j.walk(116.8);await j.stand(drive,11);
}

for(const [label,flags] of [
  ['neither',{}],['clutch only',{[clutch]:1,[sackWinch]:1}],['brake only',{[brake]:1,[sackWinch]:1}],
] as const){
  test('095 Gallery: '+label+' does not open the east grille',async({page},info)=>{
    const j=await boot(page,{room:drive,abilities:['double','pogo'],flags});
    await j.stand(drive,11);await driveEast(j);
    expect(await j.read()).toMatchObject({room:drive,twinGate:false,hp:5,deaths:0});
    await j.key([right],65,12);await j.stand(drive,11);
    expect((await j.read()).x).toBeGreaterThan(117);
    expect((await j.raw()).flags[sack]).toBeUndefined();
    await j.photo(info,'095-east-denied-'+label.replace(' ','-'));
  });
}

async function galleryRack(j:J){
  await j.stand(gallery,28);
  await j.walk(19);await j.stand(gallery,43);
  await millUpward(j,right,78.3,65);await j.stand(gallery,10);
}

async function galleryBack(j:J){
  await j.walk(19);await j.stand(gallery,43);
  await millUpward(j,left,6);
  await j.key([left],60,16);await j.stand(drive,11);
}

async function returnEastDriveToHalim(j:J){
  await j.walk(103.5);await j.key([jump,left],22,24);await j.stand(drive,10);
  await j.walk(75);await j.stand(drive,29);
  await millUpward(j,left,58.5);await j.walk(54.5);await j.stand(drive,10);
  await j.walk(31.6);await j.stand(drive,11);
  await driveBrakeDock(j,false);await driveSeam(j,false);
  await j.walk(48.5);await j.key([up],1);await j.waitNative('cageHigh',200);
  await j.walk(41.5);await cageTo(j,64);await closeShaft(j);
  await j.key([right],50,36);await j.walk(44.5);await j.stand(sluice,48);
  await j.drop();await j.waitNative('ground',30);await j.stand(store,4);
  for(let i=0;i<8&&(await j.read()).f<23;i++)await j.drop();
  await j.stand(store,23);await j.walk(7.4);
}

test('095 Gallery: actual sack, dry unbroken return to Halim, and payout cannot respawn cargo',async({page},info)=>{
  const j=await boot(page,{room:drive,abilities:['double','pogo','wall'],flags:{[clutch]:1,[brake]:1,[quest]:1}});
  await j.stand(drive,11);await driveEast(j);
  expect(await j.read()).toMatchObject({room:drive,twinGate:true});
  await j.key([right],40,15);await j.stand(gallery,28);
  expect((await j.raw()).flags[sack]).toBeUndefined();
  await j.photo(info,'095-backed-intake');
  await galleryRack(j);
  await j.walk(80.3);await j.stand(gallery,10);
  expect((await j.raw()).flags[sack]).toBe(1);
  expect((await j.raw()).coins).toBe(11);
  const boundaries=await page.evaluate(()=>{
    const p=(window as unknown as Native).__game.scene as Play;
    const east=p.ents.find(e=>'flag'in e&&e.flag==='all:mill_brake,mill_clutch,ab:double'&&'solid'in e) as Gate|undefined;
    const linen=p.ents.find(e=>'flag'in e&&e.flag==='all:mill_clutch,mill_brake,ab:double'&&'solid'in e) as Gate|undefined;
    return {
      // Card 149's newly connected face stays independent of Halim's sack.
      brakeFace:[6,7,8,9,10].every(y=>p.map.get(89,y)===0)&&!!east&&east.isOpen(p)&&!east.solid.active,
      linenStrictFace:[13,14,15,16].every(x=>p.map.get(x,17)===0)&&!!linen&&linen.isOpen(p)&&!linen.solid.active,
      linenUndiscovered:!p.save.visited.includes('v_linen')&&p.save.flags['design:discover_v_linen']===undefined&&!p.ents.some(e=>'to'in e&&e.to==='v_linen'),
    };
  });
  expect(boundaries).toEqual({brakeFace:true,linenStrictFace:true,linenUndiscovered:true});
  await j.photo(info,'095-ready-grain-rack');
  await galleryBack(j);await returnEastDriveToHalim(j);
  await open(j);await j.finish();
  expect(await j.raw()).toMatchObject({coins:81,flags:{[quest]:2,[clutch]:1,[brake]:1}});
  expect((await j.raw()).flags[sack]).toBeUndefined();
  await j.photo(info,'095-halim-receives-authentically-earned-sack');
  // The fixture remains on its original Drive checkpoint, but Continue uses
  // the actual saved state written at the end of Halim's dialogue.
  await j.start();
  if((await j.read()).room===store){
    await counter(j);await open(j);await j.finish();
  }else{
    await j.stand(drive,11);await driveEast(j);await j.key([right],40,15);
    await galleryRack(j);await j.walk(80.3);
  }
  expect((await j.raw()).coins).toBe(81);
  expect((await j.raw()).flags[sack]).toBeUndefined();
});

test('095 Gallery: Continue after old completed order draws no live cargo and cannot collect it again',async({page})=>{
  const j=await boot(page,{room:gallery,abilities:['double','pogo','wall'],flags:{[clutch]:1,[brake]:1,[quest]:2}});
  await galleryRack(j);await j.walk(80.3);await j.stand(gallery,10);
  expect(await j.read()).toMatchObject({coins:11,flags:{[quest]:2},items:[]});
  expect((await j.raw()).flags[sack]).toBeUndefined();
  await galleryBack(j);
  expect(await j.read()).toMatchObject({room:drive,twinGate:true,hp:5,deaths:0});
});

test('095 Gallery: old unsupported checkpoints recover on the right stage without dropping a genuine item',async({browser,baseURL})=>{
  for(const [abilities,flags,room,f] of [
    [['double'],{[brake]:1,[sack]:1},drive,11],
    [['pogo'],{[clutch]:1,[brake]:1,[sack]:1},store,32],
  ] as const){
    const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});
    try {
      const page=await ctx.newPage(),j=await boot(page,{room:gallery,abilities:[...abilities],flags:{...flags,'talk:unrelated':1}});
      await j.stand(room,f);
      expect(await j.read()).toMatchObject({room,saveRoom:room,saveId:'',flags:{...flags,'talk:unrelated':1},coins:11,abilities});
      await j.start();await j.stand(room,f);
    }finally{await ctx.close();}
  }
});

test('095 Gallery: trusted touch crosses the formerly tight upper turn without a wall move',async({browser,baseURL},info)=>{
  const context=await browser.newContext({viewport:{width:667,height:375},hasTouch:true,isMobile:true,baseURL});
  try{
    const page=await context.newPage();
    await auditTouches(page);
    const j=await boot(page,{room:gallery,abilities:['double'],flags:{[clutch]:1,[brake]:1}});
    await j.stand(gallery,28);await j.walk(19);await millUpward(j,right,56);
    await j.walk(57.4);await j.stand(gallery,21);
    const cdp=await context.newCDPSession(page);
    const [jumpTouch,baseStick,rightStick]=await page.evaluate(()=>{
      const w=window as unknown as FannWindow,v=w.__view(),r=document.getElementById('game')!.getBoundingClientRect();
      const b=w.__touch.buttons().find(b=>b.id==='jump')!,sy=v.h-v.it-v.ib-55;
      return [[b.x,b.y,1],[64,sy,2],[84,sy,2]].map(([x,y,id])=>{
        const u=(x!+v.il)/v.w,k=(y!+v.it)/v.h;
        return v.rot?{id,x:r.right-k*r.width,y:r.top+u*r.height}:{id,x:r.left+u*r.width,y:r.top+k*r.height};
      });
    });
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const keyboard=(await audit()).keyboard;
    const send=(type:'touchStart'|'touchMove'|'touchEnd',points:(typeof jumpTouch)[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(p=>p!)});
    await send('touchStart',[baseStick]);await send('touchMove',[rightStick]);await send('touchStart',[rightStick,jumpTouch]);
    const mask=await page.evaluate(()=>(window as unknown as Native).__game.input.touchMask);
    expect(mask&(BIT.right|BIT.jump)).toBe(BIT.right|BIT.jump);
    await j.tick(23);await send('touchEnd',[]);await j.tick(29);
    await j.stand(gallery,20);
    expect((await j.read()).x).toBeGreaterThan(60.3);
    expect(await audit()).toMatchObject({keyboard,synthetic:0,maxActive:2});
    await j.photo(info,'095-trusted-touch-upper-turn');
  }finally{await context.close();}
});
const chute='v_mill_bag_chute';
async function gotoChuteLoading(j:J){
  await j.stand(drive,11);
  await driveBrakeDock(j,true);
  await j.walk(37.6);await j.key([jump,right],24,26);
  await j.walk(74.2);await j.stand(drive,29);
}
async function chuteDrop(j:J){
  await gotoChuteLoading(j);
  await j.key([down],38,20);
  const landing=await j.read();
  expect(landing).toMatchObject({room:chute,ground:true,wet:false,hp:5,deaths:0});
  expect(landing.x).toBeGreaterThan(30); // entrance is in the second cell, not the lower west exit
}
async function chuteWestGate(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as Native).__game.scene as Play;
    const g=p.ents.find(e=>'flag' in e&&e.flag==='mill_return'&&'isOpen' in e) as Gate|undefined;
    return g?{open:g.isOpen(p),active:g.solid.active}:null;
  });
}
async function chuteLeft(j:J){
  await j.walk(1.8);await j.waitNative('ground',32);await j.stand(chute,45);
}
async function chuteTop(j:J){
  for(let i=0;i<36&&(await j.read()).x<42.7;i++)await j.key([right,jump],16,28);
  await j.walk(44.5,.2);await j.stand(chute,3);
}
async function chuteClimb(j:J){
  await chuteTop(j);await j.leap();await j.stand(drive,29);
}
test('096 Chute: native Down descent and ascent before the return linkage, with only Wings',async({page},info)=>{
  test.setTimeout(120000);
  const j=await boot(page,{room:drive,abilities:['double']});
  await chuteDrop(j);await j.photo(info,'096-arrival-at-open-drive-throat');
  expect(await chuteWestGate(page)).toEqual({open:false,active:true});
  await chuteLeft(j);await j.key([left],95,20);await j.stand(chute,45);
  await j.photo(info,'096-closed-west-and-return-stair');
  await chuteClimb(j);await j.photo(info,'096-physical-return-to-loading-boards');
  expect(await j.read()).toMatchObject({abilities:['double'],coins:11,items:[]});
  expect((await j.raw()).flags[sackWinch]).toBeUndefined();
});
test('096 Chute: actual Drive linkage opens both directions without granting clutch or brake',async({page},info)=>{
  test.setTimeout(120000);
  const j=await boot(page,{room:drive,abilities:['double'],legacy:true});
  await gotoChuteLoading(j);
  await j.key([right],1);await j.key(['KeyX'],1,28);
  expect((await j.raw()).flags).toMatchObject({[sackWinch]:1,[quest]:1,[sack]:1});
  expect((await j.raw()).flags[clutch]).toBeUndefined();
  expect((await j.raw()).flags[brake]).toBeUndefined();
  await j.key([down],38,20);await j.stand(chute,3);
  await chuteLeft(j);expect(await chuteWestGate(page)).toEqual({open:true,active:false});
  await j.key([left],18,16);await j.stand(sluice,11);
  expect(await chuteWestGate(page)).toEqual({open:true,active:false});
  await j.photo(info,'096-actual-shortcut-sluice-side');
  await j.key([right],39,15);await j.stand(chute,45);
  await chuteClimb(j);expect((await j.raw()).flags).toMatchObject({[sackWinch]:1,[quest]:1,[sack]:1});
  await j.photo(info,'096-reciprocal-loop');
  await j.walk(74.8,.2);await j.key([down],38,20);await j.stand(chute,3);
  await chuteLeft(j);await j.key([left],18,16);await j.stand(sluice,11);
  await j.walk(40.5);await j.stand(sluice,12);
  await j.walk(27.7);await j.stand(sluice,14);
  await j.key([left,jump],25,34);await j.stand(sluice,11);
  await j.walk(14.5);
  if((await j.read()).f<39)await j.drop();
  await j.waitNative('brakeFloor',420);await j.stand(sluice,39);
  await j.key([right],50,36);await j.walk(44.5);await j.stand(sluice,48);
  await j.drop();await j.waitNative('ground',30);await j.stand(store,4);
  for(let i=0;i<8&&(await j.read()).f<23;i++)await j.drop();
  await j.stand(store,23);await j.walk(7.4);
  await open(j);await j.finish();
  expect(await j.raw()).toMatchObject({coins:81,flags:{[quest]:2,[sackWinch]:1,'talk:unrelated':1}});
  expect((await j.raw()).flags[sack]).toBeUndefined();
  await j.photo(info,'096-halim-return-through-the-shortcut');
});

test('096 Chute: legacy Chute checkpoint without Wings recovers at Store without mutating cargo or unrelated bits',async({page})=>{
  const j=await boot(page,{room:chute,abilities:['wall'],legacy:true,flags:{'talk:other':1}});
  await j.stand(store,32);
  expect(await j.read()).toMatchObject({saveRoom:store,saveId:'',abilities:['wall'],coins:11,flags:{
    [quest]:1,[sack]:1,'talk:unrelated':1,'talk:other':1,
  }});
  expect((await j.read()).flags[sackWinch]).toBeUndefined();
});

test('096 Chute: the Sluice side cannot enter before the linkage and the Store return remains open',async({page},info)=>{
  test.setTimeout(120000);
  const j=await boot(page,{room:sluice,abilities:['double'],flags:{[clutch]:1,[brake]:1}});
  await sluiceServiceRest(j,info,'096');
  await j.walk(24);await j.waitNative('ground',32);await j.stand(sluice,11);
  await j.walk(35);await j.waitNative('ground',32);await j.stand(sluice,14);
  await millUpward(j,right,48.5);
  await j.walk(55.5);await j.stand(sluice,11);
  expect(await chuteWestGate(page)).toEqual({open:false,active:true});
  await j.key([right],70,22);await j.stand(sluice,11);
  expect((await j.read()).x).toBeGreaterThan(57);
  expect((await j.raw()).flags[sackWinch]).toBeUndefined();
  await j.photo(info,'096-sluice-locked-from-the-west');
  await j.walk(40.5);await j.stand(sluice,12);
  await j.walk(27.7);await j.stand(sluice,14);
  await j.key([left,jump],25,34);await j.stand(sluice,11);
  await j.walk(14.5);
  if((await j.read()).f<39)await j.drop();
  await j.waitNative('brakeFloor',420);await j.stand(sluice,39);
  await j.key([right],50,36);await j.walk(44.5);await j.stand(sluice,48);
  await j.drop();await j.waitNative('ground',30);await j.stand(store,4);
});

test('096 Chute: trusted touch holds Down, then jumps through the return hatch with one finger',async({browser,baseURL},info)=>{
  test.setTimeout(120000);
  const context=await browser.newContext({viewport:{width:667,height:375},hasTouch:true,isMobile:true,baseURL});
  try{
    const page=await context.newPage();await auditTouches(page);
    const j=await boot(page,{room:drive,abilities:['double']});
    await gotoChuteLoading(j);
    const cdp=await context.newCDPSession(page);
    const [baseStick,downStick,jumpTouch]=await page.evaluate(()=>{
      const w=window as unknown as FannWindow,v=w.__view(),rect=document.getElementById('game')!.getBoundingClientRect();
      const button=w.__touch.buttons().find(b=>b.id==='jump')!;
      const stickY=v.h-v.it-v.ib-55;
      return [[64,stickY,1],[64,stickY+20,1],[button.x,button.y,2]].map(([x,y,id])=>{
        const u=(x!+v.il)/v.w,k=(y!+v.it)/v.h;
        return v.rot?{id,x:rect.right-k*rect.width,y:rect.top+u*rect.height}:
          {id,x:rect.left+u*rect.width,y:rect.top+k*rect.height};
      });
    });
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const keyboard=(await audit()).keyboard;
    const send=(type:'touchStart'|'touchMove'|'touchEnd',points:(typeof jumpTouch)[])=>
      cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(p=>p!)});
    await send('touchStart',[baseStick]);await send('touchMove',[downStick]);await j.tick(38);
    expect(await page.evaluate(mask=>((window as unknown as Native).__game.input.touchMask&mask)!==0,BIT.down)).toBe(true);
    await send('touchEnd',[]);await j.tick(20);
    await j.stand(chute,3);await j.photo(info,'096-touch-at-chute-hatch');
    await send('touchStart',[jumpTouch]);await j.tick(32);await send('touchEnd',[]);await j.tick(22);
    await j.stand(drive,29);await j.photo(info,'096-touch-return');
    expect(await audit()).toMatchObject({keyboard,synthetic:0,maxActive:1});
    expect((await j.raw()).flags[sackWinch]).toBeUndefined();
  }finally{await context.close();}
});
