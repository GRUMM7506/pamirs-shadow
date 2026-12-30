/** Stage 135: observe the authored Oqsukon course, advance only from physical input. */
import {expect,type Page} from '@playwright/test';
import {MOVE,TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import {ASHT_WATER as water} from '../../src/world/asht-water';
import {camp,campRead,salt} from './asht-camp-native';
import {healthy} from './asht-trail-native';
import {hopToward} from './road-native';
import {D,J,L,R,U,type WellNative} from './well-native';

export const saltPurse='coins:a_salt:53,7',saltVessel='vessel:a_salt:15,15',saltLamb='lamb:salt';
export const wool='a_wool',closet='a_closet';
type W=Window&{__game:Game};
type Hidden={key:string;cx:number;cy:number;revealed?:(p:Play)=>boolean;
  render:(ctx:CanvasRenderingContext2D,p:Play,x:number,y:number)=>void;lights:(p:Play)=>void};

export const saltRead=(page:Page,render=false)=>page.evaluate(({tile,solid,waterTile,camp,salt,purse,vessel,lamb,wool,closet,water,render})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
  if(render)g.render(1);
  const live=p.ents.filter(e=>!e.dead);
  const partState=live.filter(e=>'part'in e&&(e.part==='pin'||e.part==='valve')).map(e=>
    ({part:(e as unknown as {part:string}).part,x:e.x/tile,y:e.y/tile,opened:(e as unknown as {opened:number}).opened}));
  const here=(key:string):Hidden|undefined=>live.find(e=>'key'in e&&e.key===key) as unknown as Hidden|undefined;
  const visibility=(key:string)=>{
    const e=here(key);
    if(!e)return null;
    const c=new OffscreenCanvas(128,96).getContext('2d')!;
    let glow=0;
    e.lights(new Proxy(p,{get:(target,k)=>k==='lightLayer'?{add:()=>{glow++;}}:Reflect.get(target,k,target)}));
    e.render(c as unknown as CanvasRenderingContext2D,p,64,48);
    const pixels=c.getImageData(0,0,128,96).data;
    return {x:e.cx/tile,y:e.cy/tile,allowed:e.revealed?.(p)??true,glow,paint:pixels.some((n,i)=>i%4===3&&n>0)};
  };
  const stone=(x:number,y:number,n:number)=>[...Array(n)].every((_,i)=>p.map.get(x+i,y)===solid);
  const preview=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
  const threats=live.filter(e=>e.enemy&&'mobLook'in e&&(e.mobLook==='fish'||e.mobLook==='wolf')).map(e=>{
    const a=e as unknown as {state:number;stateT:number;windup:number;facing:number};
    return {x:e.cx/tile,y:e.cy/tile,kind:'mobLook'in e?e.mobLook:null,state:a.state,t:a.stateT,tell:a.windup,face:a.facing,wet:p.map.at(e.cx,e.cy)===waterTile};
  });
  return {room:p.def.id,x:z.cx/tile,y:z.cy/tile,feet:z.bottom/tile,ground:z.onGround,wet:z.inWater,swimming:z.swimming,
    headWet:p.map.at(z.cx,z.body.y+2)===waterTile,air:z.air,hp:p.hp,deaths:p.save.deaths,flow:p.current(z.cx,z.cy),
    checkpoint:p.save.saveId,lang:p.game.settings.lang,coins:p.save.coins,shards:p.save.heartShards,lightMax:p.save.lightMax,
    abilities:p.save.abilities,visited:p.save.visited,collected:p.save.collected,
    flags:Object.fromEntries([water.quest,water.pin,water.flowing,lamb,'talk:u1','fixture:unrelated'].map(k=>[k,p.save.flags[k]??0])),
    futureVisit:p.save.visited.some(h=>h===wool||h===closet),futureRock:p.def.id===salt&&[stone(73,0,4),stone(13,50,4)],
    closetBottom:p.def.id===salt?Array.from({length:4},(_,i)=>p.map.get(13+i,50)):null,
    closetBottomClosed:p.def.id===salt?p.map.solids.find(s=>!s.oneWay&&s.x===13*tile&&s.y===50*tile&&s.w===4*tile&&s.h===tile)?.active??null:null,
    woolRoofClosed:p.def.id===salt?p.map.solids.find(s=>!s.oneWay&&s.x===73*tile&&s.y===0&&s.w===4*tile&&s.h===tile)?.active??null:null,
    hidden:p.def.secret===true,preview,cover:p.fakeAlpha,lighting:p.lighting,sense:p.save.equipped.includes('sense'),
    senseGlints:p.parts.life.reduce((r,n,i)=>r+(n>0&&p.parts.colors[p.parts.col[i]!]=== '#7dffb0'?1:0),0),
    campWall:p.def.id===camp&&[6,7,8,9,10].every(y=>p.map.get(0,y)===solid),
    loot:{purse:render?visibility(purse):null,vessel:render?visibility(vessel):null},threats,parts:partState,
    lambs:live.filter(e=>'id'in e&&e.id==='salt'&&'found'in e).map(e=>({x:e.cx/tile,f:(e.y+e.h)/tile})),
    toast:p.toast?.raw??p.toast?.text??null };
},{tile:TILE,solid:T.SOLID,waterTile:T.WATER,camp,salt,purse:saltPurse,vessel:saltVessel,lamb:saltLamb,wool,closet,water,render});
export type SaltState=Awaited<ReturnType<typeof saltRead>>;
export async function saltUntil(page:Page,j:WellNative,keys:string[],ok:(s:SaltState)=>boolean,label:string,limit=230,batch=2){
  let minAir:number=MOVE.airMax;
  for(let tick=0;tick<=limit;tick+=batch){
    const s=await saltRead(page);
    minAir=Math.min(minAir,s.air);
    if(ok(s))return {s,minAir};
    await j.drive(keys,batch);
  }
  throw Error(label+': '+JSON.stringify(await saltRead(page)));
}
export async function campSaltMouth(page:Page,j:WellNative){
  await j.walk(26.5,.24);await hopToward(page,j,camp,20.5,11);
  await j.walk(2.3,.23);await j.drive([],14);
  expect(await campRead(page)).toMatchObject({room:camp,...healthy,feet:11,futureSolid:false});
}
export async function enterSalt(page:Page,j:WellNative){
  await j.through([L],salt,130);await j.drive([],22);
  expect(await saltRead(page,true)).toMatchObject({room:salt,...healthy,feet:28,flow:0});
}
export async function saltToCamp(page:Page,j:WellNative,hp=5){
  await j.through([R],camp,280);await j.drive([],22);
  expect(await saltRead(page,true)).toMatchObject({room:camp,...healthy,hp,feet:11,flow:0});
}
export async function crossCampPenGap(page:Page,j:WellNative){
  await j.walk(23.5,.21);await j.drive([],22);await j.stand(camp,14);
  await hopToward(page,j,camp,27.5,11);
}
export async function valveStance(page:Page,j:WellNative){
  await j.walk(72.5,.23);await j.drive([],15);
  expect(await saltRead(page,true)).toMatchObject({room:salt,...healthy,feet:28,flow:0,
    parts:expect.arrayContaining([expect.objectContaining({part:'valve',x:72,y:27})])});
}
export async function pressValve(page:Page,j:WellNative){
  await valveStance(page,j);await j.drive([U],1);await j.drive([],15);
  return saltRead(page,true);
}

async function saltTread(page:Page,j:WellNative,x:number,to:number,floor=28,hp=5){
  await j.walk(x,.14);await j.drive([],10);
  const from=await saltRead(page);
  try{await hopToward(page,j,salt,to,floor);}
  catch(e){throw new Error('Salt tread '+JSON.stringify({from:{x:from.x,f:from.feet,ground:from.ground},to,floor}),{cause:e});}
  expect(await saltRead(page)).toMatchObject({room:salt,...healthy,hp,feet:floor,flow:0});
}
export async function saltWest(page:Page,j:WellNative){
  for(const [x,to] of [[65.32,60.5],[54.32,49],[43.32,38.55],[31.32,28]] as const)
    await saltTread(page,j,x,to);
}
export async function saltEast(page:Page,j:WellNative,hp=5){
  for(const [x,to] of [[28.4,32],[38.6,43.6],[49.6,54.6],[61.6,65.6]] as const)
    await saltTread(page,j,x,to,28,hp);
}
export async function lowerIntoBrine(page:Page,j:WellNative){
  await saltTread(page,j,65.5,59.5);
  await j.drive([D,J],2);
  return saltUntil(page,j,[D],s=>s.room===salt&&s.swimming&&s.headWet&&s.y>38,'real owned Swim under the brine',200,2);
}
export async function approachPin(page:Page,j:WellNative){
  await saltUntil(page,j,[D],s=>s.room===salt&&s.y>39,'dive from the real air pocket',140,2);
  await saltUntil(page,j,[L,D],s=>s.room===salt&&s.x<41.9,'stop outside activation distance east of the actual pin support',130,1);
  await j.drive([],7);
  expect((await saltRead(page)).x).toBeGreaterThan(40.55);
  await saltUntil(page,j,[U],s=>s.y<41.4,'raise the body over the pin support while still submerged',80,1);
  await saltUntil(page,j,[L],s=>s.x<39.6,'reach the actual pin with the head underwater',85,1);
  await saltUntil(page,j,[D],s=>s.y>=41.08&&s.headWet,'align the wet body vertically to the real pin ring',70,1);
  const s=await saltRead(page,true);
  expect(s).toMatchObject({room:salt,wet:true,headWet:true,swimming:true,hp:5,deaths:0,flow:0});
  expect(s.air).toBeGreaterThan(100);return s;
}
export async function takePin(page:Page,j:WellNative){
  const at=await approachPin(page,j);
  await j.drive([],2);await j.drive([U],1);await j.drive([],5);
  const after=await saltRead(page,true);
  if(at.flags[water.quest]===1)expect(after.flags[water.pin],JSON.stringify({before:{x:at.x,y:at.y,flags:at.flags},after})).toBe(1);
  return {at,after};
}
export async function airBell(page:Page,j:WellNative){
  await saltUntil(page,j,[L,D],s=>s.room===salt&&s.x<47.5,'masonry bell has a real lower mouth',230,1);
  await j.drive([D],10);
  const from=await saltRead(page);
  expect(from.air).toBeLessThan(MOVE.airMax);
  await saltUntil(page,j,[U],s=>s.room===salt&&!s.headWet,'head genuinely enters the trapped dry air',100,1);
  const bell=await saltUntil(page,j,[],s=>!s.headWet&&s.air===MOVE.airMax,'actual air is restored under the bell',135,2);
  expect(bell.s).toMatchObject({room:salt,hp:5,deaths:0,flow:0});
  return {from,to:bell.s};
}
export async function rejoinEastBank(page:Page,j:WellNative){
  await saltUntil(page,j,[L],s=>s.room===salt&&s.x<30.2,'swim to the western surface',145,1);
  await saltUntil(page,j,[U],s=>s.room===salt&&(s.y-.625)<31,'actually surface before leaving the lake',185,1);
  await j.drive([],1);
  await saltUntil(page,j,[U,J,L],s=>s.room===salt&&s.ground&&s.x<27.5,'native surface jump onto west dry bank',110,1);
  await saltUntil(page,j,[],s=>s.air===MOVE.airMax&&!s.wet,'restore the remaining oxygen on actual dry footing',30,1);
  expect(await saltRead(page)).toMatchObject({room:salt,...healthy,flow:0,feet:31});
  await j.walk(21.5,.23);await hopToward(page,j,salt,25.5,28);
  await saltEast(page,j);
}

export async function saltDryDrop(page:Page,j:WellNative,f:number){
  await j.drive([],2);await j.drive([D,J],1);
  await saltUntil(page,j,[],s=>s.room===salt&&s.ground&&s.feet===f,'reach dry shelf f'+f,70,1);
  expect(await saltRead(page)).toMatchObject({room:salt,...healthy,feet:f,flow:0});
}
export async function approachSaltFlock(page:Page,j:WellNative){
  await saltTread(page,j,23.5,18,31);
  await j.walk(13.5,.21);await j.drive([],8);
  expect(await saltRead(page)).toMatchObject({room:salt,...healthy,feet:31,lambs:[expect.objectContaining({f:31})]});
}
export async function saltWolfApproach(page:Page,j:WellNative){
  await saltTread(page,j,17.8,25.75,31);
  for(const f of [34,37,40,43])await saltDryDrop(page,j,f);
  return saltUntil(page,j,[],a=>a.threats.some(e=>e.kind==='wolf'&&e.state===1&&e.tell>0&&e.face>0),
    'native wolf telegraphs below the safe dry plank',150,1);
}
export async function waitThroughWolf(page:Page,j:WellNative){
  await saltUntil(page,j,[],a=>a.threats.some(e=>e.kind==='wolf'&&e.state===2),'real low lunge under this dry shelf',60,1);
  // Bait it east while staying above, then run west as its lunge commits.
  await j.walk(19.5,.23);
  expect(await saltRead(page)).toMatchObject({room:salt,...healthy,feet:43});
  await saltDryDrop(page,j,46);
}
export async function leaveSaltQuarry(page:Page,j:WellNative){
  // The wolf is still alive. Jump vertically before crossing its forward
  // lunge line; do not ask the alignment helper to repeatedly walk into it.
  await j.drive([J],6);
  await saltUntil(page,j,[R,J],s=>s.x>=19.4,'vault the live wolf from the actual cache toward the return stairs',155,1);
  await saltUntil(page,j,[],s=>s.ground,'settle at the base of the return stairs',38,1);
  const landed=await saltRead(page);
  expect(landed).toMatchObject({room:salt,feet:46,ground:true,wet:false,air:MOVE.airMax,deaths:0});
  // This optional live predator can wound the player once under the low
  // ceiling. The actual recovery must leave this bay alive with both loot
  // receipts, and the top approach/return remains wholly damage-free.
  expect(landed.hp).toBeGreaterThanOrEqual(4);
  const survivor={...j,stand:async(room:string,bottom:number)=>{
    const s=await j.state();
    expect(s).toMatchObject({room,bottom,grounded:true,hp:landed.hp,wet:false,deaths:0,air:MOVE.airMax});return s;
  }};
  for(const f of [43,40,37,34])await hopToward(page,survivor,salt,20.5,f);
  await hopToward(page,survivor,salt,22.5,31);
  await hopToward(page,survivor,salt,25.5,28);
  await saltEast(page,survivor,landed.hp);
  return landed.hp;
}
