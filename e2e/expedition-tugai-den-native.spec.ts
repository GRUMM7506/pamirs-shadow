import { quietPassages, refillHearts } from './quiet-passages';
import {expect,test,type Page} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {Boar} from '../src/game/entities/bosses2';
import type {Gate} from '../src/game/entities/mech';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {den,poplars,poplarsBoot,reeds,reedsIntoGrove} from './fixtures/poplars-native';
import {D,J,L,R,type WellNative} from './fixtures/well-native';
quietPassages();

test.use({serviceWorkers:'block'});
const heart='heart:t_den:3,14',flag='boss:boar',slot='expedition4:pamir_shadow_slot_0';
type W=Window&{__game:Game};
const saved=(page:Page)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'{}'),slot);
const state=(page:Page)=>page.evaluate(({heart,flag})=>{
  const p=(window as unknown as W).__game.scene as Play;
  const b=p.ents.find(e=>!e.dead&&'bossId'in e&&e.bossId==='boar') as Boar|undefined;
  return {room:p.def.id,feet:p.player.bottom/16,x:p.player.cx/16,hp:p.hp,ground:p.player.onGround,
    deaths:p.save.deaths,coins:p.save.coins,difficulty:p.save.difficulty,shards:p.save.heartShards,
    collected:[...p.save.collected],victory:p.save.flags[flag]??0,locked:p.lockedDoors,
    boar:b?{hp:b.hp,awake:b.awake,intro:b.introT,windup:b.windup,move:b.state}:null,
    reward:p.ents.some(e=>!e.dead&&'key'in e&&e.key===heart),
    gates:p.ents.filter((e):e is Gate=>'flag'in e&&'open'in e&&'solid'in e).map(e=>({flag:e.flag,active:e.solid.active})),
    preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null};
},{heart,flag});
async function drop(j:WellNative,f:number,room:string){
  await j.drive([D,J],2);await j.drive([],30);await j.stand(room,f);
}
async function reachGrove(page:Page,load:'basic'|'battle'|'archive'){
  const j=await poplarsBoot(page,reeds,load==='battle'?{abilities:['dash','double','light'],lightMax:6}:load==='archive'?{
    abilities:['dash'],bosses:['serpent','dev','nahang','bronze','dark','leopard','boar'],
    heartShards:1,collected:['old-unrelated-object',heart],
  }:{});
  await j.boot();await reedsIntoGrove(j);
  await j.walk(74.5,.23);for(const f of [5,8])await drop(j,f,poplars);
  for(const [x,f] of [[65.5,11],[51.5,14],[45.5,17]]){
    await j.walk(x!, .23);await j.drive([],22);await j.stand(poplars,f!);
  }
  await j.walk(42.5,.24);await j.drive([],22);
  for(const f of [20,23])if((await j.state()).bottom<f)await drop(j,f,poplars);
  await j.walk(5.5,.24);await j.stand(poplars,25);await drop(j,28,poplars);
  return j;
}
async function enter(j:WellNative,dash=false){
  await j.through(dash?[L,'KeyC']:[L],den,300);await j.drive([],22);await j.stand(den,11);
}
async function exit(j:WellNative,dash=false){
  await j.through(dash?[R,'KeyC']:[R],poplars,340);await j.drive([],22);await j.stand(poplars,28);
}
async function waitBoar(page:Page,j:WellNative,ready:(s:Awaited<ReturnType<typeof state>>)=>boolean){
  for(let i=0;i<700;i+=4){const s=await state(page);if(ready(s))return s;await j.drive([],4);}
  throw Error('Boar state not reached: '+JSON.stringify(await state(page)));
}
async function winWithNativeInput(page:Page){
  return page.evaluate(({m,flag})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,b=p.bossActive as Boar;
    const old=g.input.playback,index=g.input.playIndex,phases=new Set<number>();
    let ticks=0,hits=0,previous=b.hp,hold=0;
    try{while(ticks<19000&&g.scene===p&&p.save.deaths===0&&!(p.save.flags[flag]??0)&&p.hp>0){
      const z=p.player,x=z.cx/16,feet=z.bottom/16,dx=b.cx/16-x,dir=dx>0?m.right:m.left;
      const evade=b.state===1||b.retortT>0||b.state===4||b.state===3&&b.stateT>=10&&b.stateT<=32;
      const shelf=feet===12&&(b.state===1&&b.stateT>=36||b.state===5||b.state===4);
      const heal=p.hp<5&&z.onGround&&p.light>=1&&(shelf||b.state===5&&Math.abs(dx)>3);
      let keys=0;
      if(p.focusT>0||heal)keys=m.heal;
      else{
        if(evade||p.hp<=3&&p.light>=1&&b.state===2){
          const target=x<49?40:59.8;
          if(Math.abs(target-x)>.35)keys|=target>x?m.right:m.left;
          if(z.onGround&&feet>12&&hold===0)hold=25;
          if(feet>12&&Math.abs(dx)<3.3&&z.dashAvail&&z.dashCd===0&&b.state===1&&b.stateT>=33)keys|=m.dash;
        }else if(b.introT===0&&b.dyingT===0){
          if(Math.abs(dx)>1.9&&b.retortT<=0||Math.abs(dx)>1&&Math.abs(dx)<2.5&&Math.sign(dx)!==z.facing)keys|=dir;
          if(Math.abs(dx)<2.4&&ticks%11===0)keys|=m.attack;
          if((b.state===5||b.state===6)&&Math.abs(dx)<9&&Math.abs(dx)>2.5&&feet===15&&p.light>=1&&b.hp<=3&&ticks%18===0)keys|=m.cast;
          if(Math.abs(dx)<7&&feet<14&&ticks%20===0)keys|=m.down|m.jump;
        }
        if(hold>0){keys|=m.jump;hold--;}
      }
      g.input.playback=[keys];g.input.playIndex=0;g.update();ticks++;
      if(b.hp<previous){hits++;previous=b.hp;}
      phases.add(b.phase);
    }}finally{g.input.playback=old;g.input.playIndex=index;}
    return {ticks,hits,hp:p.hp,deaths:p.save.deaths,bossHp:b.hp,phases:[...phases],won:p.save.flags[flag]??0};
  },{m:BIT,flag});
}

test('Den • real Grove approach, dormant retreat, rooted charge and a genuine Normal victory',async({page},info)=>{
  const j=await reachGrove(page,'battle'),before=await state(page);
  await j.capture(info,'129-rooted-Grove-door-preview');
  expect((await state(page)).preview).toBe(den);
  await enter(j);await j.capture(info,'129-rooted-receiving-bank');
  await j.drive([],90);
  expect(await state(page)).toMatchObject({boar:{awake:false},locked:false,victory:0,hp:5,deaths:0,difficulty:'normal',preview:poplars});
  await exit(j);await enter(j);
  await j.axes('walk on the real battle floor',den,[[L,'x','less',67.5,170,true]]);
  const active=await waitBoar(page,j,s=>s.boar?.awake===true&&s.locked&&s.gates.some(g=>g.flag===flag&&g.active));
  expect(active).toMatchObject({hp:5,victory:0});
  expect(active.gates.some(g=>g.flag==='all:'+flag&&g.active)).toBe(true);
  await j.walk(63.5,.24);await j.hop(L,6,23,24);
  const tell=await waitBoar(page,j,s=>!!s.boar&&s.boar.move===1&&s.boar.windup>=15&&s.boar.intro===0);
  expect(tell).toMatchObject({feet:12,ground:true,victory:0});
  await j.capture(info,'129-boar-telegraphs-below-the-f12-root');
  const recovered=await waitBoar(page,j,s=>s.boar?.move===5);
  expect(recovered).toMatchObject({feet:12,ground:true,hp:tell.hp,victory:0});
  const won=await winWithNativeInput(page);
  expect(won,JSON.stringify(won)).toMatchObject({won:1,bossHp:0,deaths:0,phases:[1,2,3]});
  expect(won.hits).toBeGreaterThan(1);
  expect((await saved(page)).flags[flag]).toBe(1);
  await j.drive([],50);await j.capture(info,'129-real-Normal-victory');
  expect((await state(page)).gates.every(g=>!g.active)).toBe(true);
  await j.walk(15.5,.2);await j.drive([],32);
  expect(await state(page)).toMatchObject({shards:before.shards+1,reward:false});
  expect((await saved(page)).collected.filter((k:string)=>k===heart)).toEqual([heart]);
  await refillHearts(page);
  await j.walk(71.6,.24);await j.hop(R,8,21,24);await j.hop(R,8,22,24);await exit(j);await enter(j);
  expect(await state(page)).toMatchObject({boar:null,reward:false,shards:before.shards+1,locked:false});
});

test('Den • actual dash round trip with an archived win and historical shard never pays twice',async({page})=>{
  const j=await reachGrove(page,'archive'),before=await state(page);
  await enter(j,true);
  expect(await state(page)).toMatchObject({boar:null,reward:false,locked:false,coins:before.coins,shards:before.shards});
  expect((await state(page)).gates.every(g=>!g.active)).toBe(true);
  await exit(j,true);await enter(j);
  expect(await state(page)).toMatchObject({boar:null,reward:false,coins:before.coins,shards:before.shards,collected:before.collected});
});

test('Den • lower receiving bay can be left without abilities or awakening the Boar',async({page},info)=>{
  const j=await reachGrove(page,'basic');await enter(j);await j.walk(80,.21);
  for(const f of [14,17,20,23,26,29])await drop(j,f,den);
  expect(await state(page)).toMatchObject({boar:{awake:false},locked:false,victory:0});
  await j.capture(info,'129-eastern-bay-real-f29-bottom');
  for(const f of [26,23,20,17,14,11]){
    await j.drive([J],38);await j.drive([],14);await j.stand(den,f);
  }
  await exit(j);
});

test('Den • actual hurt, death and fresh reciprocal retry after normal Continue',async({page},info)=>{
  const j=await reachGrove(page,'basic');await enter(j);
  const before=await state(page);
  await j.axes('enter the real Boar trigger',den,[[L,'x','less',67.5,170,true]]);
  await waitBoar(page,j,s=>s.boar?.awake===true&&s.locked&&s.gates.some(g=>g.flag===flag&&g.active));
  await j.drive([R],40);
  const blocked=await state(page);
  expect(blocked).toMatchObject({room:den,locked:true,victory:0});
  expect(blocked.x).toBeLessThan(74);
  const hurt=await page.evaluate(({den,hp,death})=>{
    const g=(window as unknown as W).__game,losses:number[]=[];
    let prior=hp;
    for(let n=0;n<6000;n++){
      g.update();
      const p=g.scene as Play;
      if(p.hp<prior)losses.push(p.hp);
      prior=p.hp;
      if(p.save.deaths===death+1&&p.def.id!==den&&p.hp===5)break;
    }
    return losses;
  },{den,hp:before.hp,death:before.deaths});
  expect(hurt.at(-1)).toBe(0);expect(hurt.length).toBeGreaterThanOrEqual(4);
  expect(await state(page)).toMatchObject({room:reeds,locked:false,victory:0,deaths:1,hp:5,
    coins:Math.ceil(before.coins/2),collected:before.collected});
  await j.boot();
  const fall=async()=>{await j.drive([D,J],2);await j.drive([],29);};
  await j.walk(141.5,.23);
  for(const f of [31,34,37,40,43]){await fall();expect((await j.state()).bottom).toBe(f);}
  await j.walk(142.65,.23);
  for(const f of [46,49,52,55,58]){await fall();expect((await j.state()).bottom).toBe(f);}
  await j.walk(134.5,.23);await j.drive([],22);await j.walk(104.5,.25);await j.drive([],20);
  await j.drive([D,J],85,poplars);await j.drive([],22);
  await j.walk(74.5,.23);await fall();await fall();
  for(const [x,f] of [[65.5,11],[51.5,14],[45.5,17]]){
    await j.walk(x!, .23);await j.drive([],22);expect((await j.state()).bottom).toBe(f);
  }
  await j.walk(42.5,.24);await j.drive([],22);
  for(const f of [20,23])if((await j.state()).bottom<f){await fall();expect((await j.state()).bottom).toBe(f);}
  await j.walk(5.5,.24);await fall();await j.drive([L],300,den);await j.drive([],22);
  expect(await state(page)).toMatchObject({room:den,feet:11,boar:{awake:false},hp:5,deaths:1,victory:0});
  await j.capture(info,'129-dry-respawn-and-genuine-retry');
});

test('Den • trusted one-thumb moves through both live entrances without abilities',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,
    deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);const j=await reachGrove(page,'basic');
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit(),touch=new FannTouch(page,await ctx.newCDPSession(page));
    for(const [dir,room] of [[-1,den],[1,poplars]] as const){
      await touch.stick(dir*45,0);await touch.mask(dir===-1?BIT.left:BIT.right);
      for(let i=0;i<40&&(await state(page)).room!==room;i++)await j.drive([],8);
      await touch.release(false,n=>j.drive([],n));await j.drive([],16);
      expect(await state(page)).toMatchObject({room,hp:5,deaths:0,victory:0});
    }
    const after=await audit();
    expect(after).toMatchObject({synthetic:0,keyboard:before.keyboard,maxActive:1});
    expect(after.trusted.pointerdown??0).toBeGreaterThan(before.trusted.pointerdown??0);
    await j.capture(info,'129-trusted-one-thumb-real-reciprocal-route');
  }finally{await ctx.close();}
});
