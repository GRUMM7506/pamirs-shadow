/** Stage 109: launch the legitimate slot, then drive only ordinary Player/Input. */
import {expect,type Page} from '@playwright/test';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {MineCounterweight} from '../../src/game/entities/mine-counterweight';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {D,J,L,R,U,dry,type WellNative} from './well-native';
import {followDryTraverse,pool,poolBoot} from './pool-native';

export const mine='k_exit',depot='c_depot',yard='c_lamplighters_yard',metro='c_metro';
export const hatch='k_hatch',dark='boss:dark',rating='c_rating_wheel';
export const secret='secret:k_exit:18,13',purse='coins:k_exit:23,14',letter='qi:let_spelunker';
const maskKeys=[hatch,dark,rating,letter,'boss:serpent','qi:let_bobo','q:let_bobo','c_dispatch_done','c_depot_gate','map:secrets'];
type W=Window&{__game:Game;__dripSaveWrites:number};
type Rect=readonly [number,number,number,number];

export function mineBoot(page:Page,room:string=pool,overrides:Partial<SaveData>={},lang:Lang='ru'){
  return poolBoot(page,{room,saveId:room,abilities:['double'],...overrides},lang);
}
export function readMine(page:Page,rects:readonly Rect[]=[]){
  return page.evaluate(({tile,solid,maskKeys,purse,secret,depot,letter,mine,rects})=>{
    const p=(window as unknown as W).__game.scene as Play,pl=p.player;
    const flag=Object.fromEntries(maskKeys.map(k=>[k,Number(p.save.flags[k]??0)]));
    const stone=([x,y,w,h]:Rect)=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)))
      .every(t=>t===solid);
    const relevant=(p.def.id===mine||p.def.id===depot)
      ? p.map.solids.filter(s=>s.y<=16*tile&&s.w===4*tile)
        .map(s=>({x:s.x/tile,y:s.y/tile,w:s.w/tile,h:s.h/tile,active:s.active,oneWay:s.oneWay}))
      : [];
    return {room:p.def.id,writes:(window as unknown as W).__dripSaveWrites,doubleReady:pl.doubleAvail,vy:pl.body.vy,x:pl.cx/tile,y:pl.cy/tile,feet:pl.bottom/tile,ground:pl.onGround,air:pl.air,wet:pl.inWater,
      hp:p.hp,deaths:p.save.deaths,double:p.has('double'),coins:p.save.coins,collected:[...p.save.collected],flags:flag,
      visited:[...p.save.visited],tags:p.ents.filter(e=>!e.dead&&('key' in e||'id' in e))
        .map(e=>e as unknown as {key?:string;id?:string}).map(e=>e.key??e.id).filter(Boolean),
      hint:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,lighting:p.lighting,charge:p.light,
      barriers:relevant,tileSolid:rects.map(stone),hasReward:p.save.collected.includes(purse)||!!p.save.flags[letter],
      found:p.save.collected.includes(secret),lock:p.lockedDoors};
  },{tile:TILE,solid:T.SOLID,maskKeys,purse,secret,depot,letter,mine,rects});
}
export async function enterMineFromPool(page:Page,j:WellNative){
  const s=await j.state();
  expect(s,JSON.stringify(s)).toMatchObject({room:pool,...dry});
  await followDryTraverse(page,j,171.9,R);
  await j.through([R],mine,140);
  await j.drive([],48);
  return j.stand(mine,79);
}
export async function returnToPool(j:WellNative){
  await j.walk(3.4,.20);
  await j.stand(mine,79);
  await j.through([L],pool,130);
  await j.drive([],48);
  return j.stand(pool,11);
}
export async function closedDepotSide(j:WellNative){
  await j.through([L],depot,85); // actual approach from the old Metro
  await j.drive([],43);
  await j.axes('Depot: uninterrupted approach under the existing drone',depot,[[L,'x','less',15.45,140,true]]);
  await j.drive([D],18);
  await j.drive([],10);
  await j.stand(depot,13);
}
export async function dropIntoMine(j:WellNative){
  const start=await j.state();
  if(start.x>17)await j.axes('Depot: walk directly to the genuinely open hatch',depot,[[L,'x','less',15.25,140,true]]);
  else await j.walk(14.8,.21);
  await j.drive([D],14);
  if((await j.state()).room!==mine)await j.through([],mine,48);
  await j.drive([],16);
  return j.stand(mine,3);
}
export async function depotFromMine(j:WellNative){
  await j.walk(44.65,.19);
  await j.stand(mine,3);
  await j.through([U,J],depot,75);
  await j.drive([],45);
  expect(await j.state()).toMatchObject({room:depot,...dry});
}
export async function yardSide(j:WellNative,open:boolean){
  await j.walk(2.7,.21);
  await j.stand(yard,11);
  if(open){
    await j.through([L],mine,100);
    await j.drive([],52);
    return j.stand(mine,28);
  }
  await j.drive([L],100);
  return j.stand(yard,11);
}

export async function mineAxis(j:WellNative,x:number,y?:number) {
  const s=await j.state();
  if(Math.abs(x-s.x)>.07){
    const dir=x>s.x?R:L;
    await j.axes('Mine: real horizontal approach',s.room,[[dir,'x',dir===R?'more':'less',x,240]]);
  }
  if(y!==undefined)await j.axes('Mine: true vertical descent',s.room,[[D,'y','more',y,175]]);
}
export async function ascendOrdinary(j:WellNative,floors:number[]){
  for(const floor of floors){
    await j.drive([J],20);
    await j.drive([],25);
    await j.stand(mine,floor);
  }
}
export async function climbMiddle(page:Page,j:WellNative,onlyToYard=false){
  await j.walk(22.6,.22);
  await j.stand(mine,79);
  await ascendOrdinary(j,[76,73,70,67,64,61,58,55,52,49]);
  const go=async(x:number,floor:number)=>{
    // Keep real Jump held while correcting the lateral momentum in the air.
    // Three-frame steering is ample on the wider old timbers; close approach
    // uses one-frame pulses, then releases to prove a valid next take-off.
    await page.keyboard.down(J);
    try{
      for(let f=0;f<46;){
        const before=await j.state();
        if(f>=24&&before.grounded&&before.bottom===floor&&Math.abs(before.x-x)<.55)break;
        const dx=x-before.x;
        const step=Math.abs(dx)>.8?3:1;
        await j.drive(Math.abs(dx)>.19?[dx>0?R:L]:[],step);
        f+=step;
      }
    }finally{await page.keyboard.up(J);}
    await j.drive([],12);
    return j.stand(mine,floor);
  };
  for(const [x,f] of [[26,46],[32,43],[38,40],[43,37],[46,34]] as const)await go(x,f);
  await ascendOrdinary(j,[31]);
  await go(44.5,28);
  if(onlyToYard)return j.stand(mine,28);
  await go(43,26);
  await go(44.5,24);
  await go(46,21);
  await ascendOrdinary(j,[18,15,12]);
  return j.stand(mine,12);
}

export async function climbToHatch(page:Page,j:WellNative){
  await j.walk(45.8,.19);
  await j.stand(mine,12);
  // A short first-hop steer toward the upper landing, then midair Jump.
  await page.keyboard.down(J);
  try{await j.drive([L],8);await j.drive([],11);}finally{await page.keyboard.up(J);}
  await j.drive([],1);
  expect(await readMine(page)).toMatchObject({double:true,doubleReady:true,ground:false});
  await j.drive([J],1);
  expect(await readMine(page)).toMatchObject({doubleReady:false,ground:false});
  await j.drive([J],17);
  await j.drive([],36);
  return j.stand(mine,6);
}

/** Observe only (all travel is through real Player/Input). */
export function readMineCounterweight(page:Page){return page.evaluate(()=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,q=p.player;
  const c=p.ents.find(e=>'solid'in e&&'target'in e&&'riding'in e&&e.x===12*16&&e.w===4*16) as MineCounterweight|undefined;
  return {room:p.def.id,frame:p.roomTime,x:q.cx/16,f:q.bottom/16,ground:q.onGround,wet:q.inWater,hp:p.hp,deaths:p.save.deaths,
    active:c?.solid.active??false,py:c?c.y/16:null,solidY:c?c.solid.y/16:null,target:c?c.target/16:null,
    riding:c?.riding(p)??false,device:g.input.device,kit:p.save.abilities,flags:p.save.flags,coins:p.save.coins,collected:p.save.collected};
});}
