/** Stage 136: inspect the real native Orchard scene, never move its actors directly. */
import {expect,type Page} from '@playwright/test';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import type {Ram,Sheep} from '../../src/game/entities/flock';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import {healthy,pasture} from './asht-trail-native';
import {orchard,type PastureNative} from './asht-pasture-native';
import {hopToward} from './road-native';
import {D,J} from './well-native';

export const orchardLamb='lamb:orchard';
export const fold='a_fold',crown='l_crown';
export const oldOrchardCoins=['coins:a_orchard:35,7','coins:a_orchard:53,7'] as const;
type W=Window&{__game:Game};
type Purse=Play['ents'][number]&{key:string;revealed?:(p:Play)=>boolean};

export const orchardRead=(page:Page,render=false)=>page.evaluate(({tile,rock,pasture,orchard,fold,crown,keys,render})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
  if(render)g.render(1);
  const feet=(o:{y:number;h:number})=>(o.y+o.h)/tile;
  const live=p.ents.filter(e=>!e.dead);
  const lambs=live.flatMap(e=>'found'in e&&'id'in e&&typeof e.id==='string'?[{id:e.id,x:e.cx/tile,feet:feet(e)}]:[]);
  const sheep=live.filter(e=>'sprung'in e&&'fluffy'in e) as Sheep[];
  const rams=live.filter(e=>e.enemy&&e.w===22&&e.h===14) as Ram[];
  const visibility=(key:string)=>{
    const e=live.find(o=>'key'in o&&o.key===key) as Purse|undefined;
    if(!e)return null;
    const c=new OffscreenCanvas(128,112).getContext('2d')!;
    let glow=0;
    e.lights(new Proxy(p,{get:(target,k)=>k==='lightLayer'?{add:()=>{glow++;}}:Reflect.get(target,k,target)}));
    e.render(c as unknown as CanvasRenderingContext2D,p,64,56);
    return {x:e.cx/tile,feet:feet(e),allowed:e.revealed?.(p)??true,glow,
      paint:c.getImageData(0,0,128,112).data.some((n,i)=>i%4===3&&n>0)};
  };
  const row=(x:number,y:number,n=4)=>Array.from({length:n},(_,i)=>p.map.get(x+i,y));
  const col=(x:number,y:number,n=5)=>Array.from({length:n},(_,i)=>p.map.get(x,y+i));
  const preview=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
  return {room:p.def.id,x:z.cx/tile,y:z.cy/tile,feet:z.bottom/tile,ground:z.onGround,wet:z.inWater,air:z.air,hp:p.hp,deaths:p.save.deaths,
    facing:z.facing,lang:p.game.settings.lang,coins:p.save.coins,shards:p.save.heartShards,abilities:[...p.save.abilities],checkpoint:p.save.saveId,
    flags:p.save.flags,visits:p.save.visited,collected:p.save.collected,
    hidden:p.def.secret===true,preview,cover:p.fakeAlpha,lighting:p.lighting,sense:p.save.equipped.includes('sense'),
    senseGlints:p.parts.life.reduce((n,life,i)=>n+(life>0&&p.parts.colors[p.parts.col[i]!]=== '#7dffb0'?1:0),0),
    mouths:{pastureTop:p.def.id===pasture?row(43,0):null,orchardLow:p.def.id===orchard?row(13,50):null},
    futureStone:p.def.id===orchard?[col(0,6).every(t=>t===rock),col(89,6).every(t=>t===rock)]:null,
    futureVisit:p.save.visited.filter(id=>id===fold||id===crown),
    lambs,
    notes:live.filter(e=>'show'in e&&'text'in e).map(o=>({text:o.text,show:o.show,x:o.cx/tile,feet:feet(o)})),
    sheep:sheep.map(o=>({x:o.cx/tile,feet:feet(o),enemy:o.enemy,damage:o.touchDamage})),
    ram:rams.map(o=>({x:o.cx/tile,feet:feet(o),move:o.state,t:o.stateT,tell:o.windup,face:o.facing,
      visible:o.cx>=p.cam.x&&o.cx<=p.cam.x+p.cam.viewW&&o.cy>=p.cam.y&&o.cy<=p.cam.y+p.cam.viewH})),
    reward:render?Object.fromEntries(keys.map(k=>[k,visibility(k)])):null,
    toast:p.toast?.raw??p.toast?.text??null};
},{tile:TILE,rock:T.SOLID,pasture,orchard,fold,crown,keys:oldOrchardCoins,render});
export type OrchardState=Awaited<ReturnType<typeof orchardRead>>;
export async function orchardUntil(j:PastureNative,keys:string[],ok:(s:OrchardState)=>boolean,label:string,limit=115,batch=1){
  for(let tick=0;tick<=limit;tick+=batch){
    const s=await orchardRead(j.page);
    if(ok(s))return s;
    await j.drive(keys,batch);
  }
  throw Error(label+': '+JSON.stringify(await orchardRead(j.page)));
}

export async function orchardHop(j:PastureNative,room:string,from:number,to:number,f:number){
  await j.walk(from,.23);await j.drive([],9);
  const start=await orchardRead(j.page);
  try{return await hopToward(j.page,j,room,to,f);}
  catch(e){throw new Error('Orchard footstep '+JSON.stringify({room,from:{x:start.x,f:start.feet},to,f}),{cause:e});}
}

/** The same ordinary stairs from the meadow continue above the Camp branch only after f13. */
export async function toPastureOrchardHatch(j:PastureNative){
  for(const [from,to,f] of [[49.5,45.5,25],[45.5,43.5,22],[45.5,47.5,19],[47.5,44.5,16],[44.5,45.5,13],
    [45.5,44.5,10],[44.5,45.5,7],[45.5,44.5,4],[44.5,44.5,2]] as const){
    await orchardHop(j,pasture,from,to,f);
  }
}
export async function enterOrchard(j:PastureNative){
  await j.through([J],orchard,45);await j.drive([],12);
  expect(await orchardRead(j.page,true)).toMatchObject({room:orchard,...healthy,feet:49});
}
export async function returnOrchard(j:PastureNative){
  await j.walk(14.5,.23);await j.drive([],8);
  expect(await orchardRead(j.page)).toMatchObject({room:orchard,feet:49,...healthy});
  await j.through([D,J],pasture,55);await j.drive([],18);
  expect(await orchardRead(j.page,true)).toMatchObject({room:pasture,feet:2,...healthy});
}
export async function descendPastureHatch(j:PastureNative){
  for(const f of [4,7,10,13]){
    await j.drive([],2);await j.drive([D,J],2);
    await orchardUntil(j,[],s=>s.room===pasture&&s.ground&&s.feet===f,'ordinary drop along the Pasture roof ladder',55);
  }
}

export async function orchardLowerBench(j:PastureNative){
  await orchardHop(j,orchard,15.5,18.5,46);
  await orchardHop(j,orchard,20.5,24.5,43);
}
export async function orchardBackToHatch(j:PastureNative){
  for(const [x,f] of [[22.5,46],[15.5,49]] as const){
    await j.walk(x,.23);await j.drive([],8);await j.drive([D,J],2);
    await orchardUntil(j,[],s=>s.room===orchard&&s.ground&&s.feet===f,'intentional drop toward the low footpath',60);
  }
}
export async function orchardUpperFork(j:PastureNative,face:'east'|'west'){
  await j.walk(39.5,.23);
  for(const [to,f] of [[42.5,40],[45.5,37],[43.5,34],[45.5,31],[43.5,28],
    [45.5,25],[43.5,22],[45.5,19]] as const){
    await hopToward(j.page,j,orchard,to,f);
  }
  await orchardHop(j,orchard,42.5,42.5,16);
  await orchardHop(j,orchard,face==='east'?42.5:38.5,face==='east'?46.5:35.5,14);
}
export async function orchardDownFromFork(j:PastureNative){
  await j.walk(42.5,.22);await j.drive([],15);
  expect(await orchardRead(j.page)).toMatchObject({room:orchard,...healthy,feet:16});
  for(const f of [19,22,25,28,31,34,37,40,43]){
    // The living sheep can bounce the character back up if we intentionally land on its back.
    if(f===43){await j.walk(47.2,.18);await j.drive([],6);}
    await j.drive([],2);await j.drive([D,J],2);
    await orchardUntil(j,[],s=>s.room===orchard&&s.ground&&s.feet===f,'return to Orchard floor f'+f,65);
  }
}
