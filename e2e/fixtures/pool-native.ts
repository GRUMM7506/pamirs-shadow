/** 108: ordinary Continue, genuine Player/Input, and read-only route/oxygen observations. */
import {expect,type Page} from '@playwright/test';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import type {Loop} from '../../src/engine/loop';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Lang} from '../../src/game/settings';
import type {SaveData} from '../../src/game/save';
import {D,J,L,R,U,type WellNative} from './well-native';
import {drip,dripBoot,enterDrip,jumpOpenGap,toDripChock} from './drip-native';

export const pool='k_pool';
export const heart='heart:k_pool:27,9';
export const future=['k_glass'];
// Active dry outlet is below a separate solid cap; the old wet floor is
// still a deliberate side dive, not a new transition into the Chasm.
export const futureFaces=[[179,6,1,5],[163,30,4,1],[43,16,4,1]] as const;
export const oldFutureFlags={'map:secrets':1,fann_echo_addressed:1,h_hatch:1,
  'design:discover_k_glass':1,k_pool_open:1,k_glass_open:1,k_chasm_open:1,k_exit_open:1};
type W=Window&{__game:Game;__loop:Loop};
type Rect=readonly [number,number,number,number];

export function poolBoot(page:Page,options:Partial<SaveData>={},lang:Lang='ru'){
  return dripBoot(page,{abilities:[],heartShards:0,...options},lang);
}

export const readPool=(page:Page,closures:readonly Rect[]=[])=>page.evaluate(({heart,future,closures,solid,tile})=>{
  const p=(window as unknown as W).__game.scene as Play;
  const hero=p.player;
  const entity=p.ents.filter(e=>!e.dead).map(e=>e as unknown as {
    mobLook?:string; key?:string; cx:number; cy:number; windup?:number; state?:number; concealSense?:boolean;
  });
  const visibleSigns=p.ents
    .filter(e=>!e.dead&&'text' in e&&'show' in e&&typeof e.show==='number'&&e.show>.65)
    .map(e=>(e as unknown as {text:string}).text);
  const stone=([x,y,w,h]:Rect)=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)))
    .every(t=>t===solid);
  return {room:p.def.id,x:hero.cx/tile,y:hero.cy/tile,feet:hero.bottom/tile,
    hp:p.hp,deaths:p.save.deaths,air:hero.air,wet:hero.inWater,swimming:hero.swimming,
    onGround:hero.onGround,light:p.light,lit:p.lighting,shards:p.save.heartShards,
    coins:p.save.coins,collected:[...p.save.collected],capabilities:[...p.save.abilities],modal:!!p.modal,
    visibleSigns,toast:p.toast?.raw??p.toast?.text??null,localFlow:p.current(hero.cx,hero.cy),mapSecrets:Number(p.save.flags['map:secrets']??0),
    brace:Number(p.save.flags.k_drip_braced??0),visits:future.filter(id=>p.save.visited.includes(id)),
    pinkShardGlow:p.lightLayer.lights.slice(0,(p.lightLayer as unknown as {n:number}).n)
      .some(l=>l.color==='#ff5a8a'&&l.r===40&&Math.abs(l.x/tile-169.5)<.1&&Math.abs(l.y/tile-25.5)<.1),
    stone:closures.map(stone),
    glassGate:p.map.solids.find(s=>s.x===43*tile&&s.y===16*tile&&s.w===4*tile&&s.h===tile&&!s.oneWay)?.active??null,
    enemies:entity.filter(e=>e.mobLook&&['cbug','fish','jelly'].includes(e.mobLook))
      .map(e=>({look:e.mobLook,x:e.cx/tile,y:e.cy/tile,tell:e.windup??0,state:e.state??0})),
    hearts:entity.filter(e=>e.key===heart).map(e=>({x:e.cx/tile,y:e.cy/tile,concealed:!!e.concealSense})),
  };
},{heart,future,closures,solid:T.SOLID,tile:TILE});

export async function approachDripEast(page:Page,j:WellNative,braced=false){
  if((await j.state()).room!==drip)await enterDrip(j);
  await toDripChock(j);
  if(braced){
    await j.walk(62.7,.23);
    await j.stand(drip,12);
  } else await jumpOpenGap(j,page,R);
  await j.walk(110.8,.20);
  await j.drive([R],14);
  await j.stand(drip,12);
  await j.drive([R,J],19);
  await j.drive([],23);
  await j.stand(drip,11);
}

export async function enterPool(j:WellNative){
  await j.through([R],pool,100);
  await j.drive([],52);
  return j.stand(pool,11);
}
export async function leavePool(j:WellNative){
  await j.walk(2.9,.23);
  await j.stand(pool,11);
  await j.through([L],drip,110);
  await j.drive([],52);
  return j.stand(drip,11);
}


export async function footOn(j:WellNative,floor:number){
  return j.stand(pool,floor);
}
export async function poolAxisX(j:WellNative,x:number){
  const before=await j.state();
  if(Math.abs(before.x-x)<.065)return;
  const direction=before.x<x?R:L;
  await j.axes('Pool: ground/passage approach',pool,[[direction,'x',direction===R?'more':'less',x,230]]);
}
export async function alignPool(j:WellNative,x:number){
  await poolAxisX(j,x);
  await j.drive([],10);
}
async function leap(j:WellNative,dir:typeof L|typeof R,drive:number,settle:number){
  await j.drive([dir,J],drive);
  await j.drive([],settle);
}
async function overWest(j:WellNative,dir:typeof L|typeof R){
  await alignPool(j,dir===R?20.28:24.75);
  await leap(j,dir,28,22);
  await footOn(j,11);
}
async function overBug(page:Page,j:WellNative,dir:typeof L|typeof R){
  // Let the aimed fan expend itself on the outer thick pillar before stepping
  // onto the one-way gantry. It can shoot upward; standing on wood isn't cover.
  await alignPool(j,dir===R?52:74.1);
  const shot=await page.evaluate(()=>{
    const g=(window as unknown as W).__game;
    const p=g.scene as Play;
    const bug=p.ents.find(e=>!e.dead&&'mobLook' in e&&e.mobLook==='cbug') as unknown as
      {cx:number;state:number;stateT:number;windup:number}|undefined;
    let told=false, fired=false, frames=0, min=Infinity, max=0;
    for(;frames<900&&bug&&p.hp===5;frames++){
      min=Math.min(min,bug.cx/16);max=Math.max(max,bug.cx/16);
      if(bug.state===1||bug.windup>0)told=true;
      else if(told){fired=true;break;}
      g.update();
    }
    return {fired,told,hp:p.hp,x:p.player.cx/16,frames,min,max,st:bug?.stateT};
  });
  expect(shot,JSON.stringify(shot)).toMatchObject({fired:true,hp:5});
  // The right-hand fan can reach above the landing. Wait on real stone
  // until that already-fired fan has cleared, before stepping up.
  if(dir===L){
    const clear=await page.evaluate(()=>{
      const g=(window as unknown as W).__game, p=g.scene as Play;
      const remains=()=>p.ents.filter(e=>!e.dead&&'color' in e&&e.color==='#7ff0e0'&&e.cx<76*16&&e.cy>6*16).length;
      let frames=0;
      for(;frames<105&&remains()>0&&p.hp===5;frames++)g.update();
      return {frames,remains:remains(),hp:p.hp};
    });
    expect(clear,JSON.stringify(clear)).toMatchObject({remains:0,hp:5});
  }
  await alignPool(j,dir===R?53.2:73.6);
  await leap(j,dir,17,23);
  await footOn(j,10);
  if(dir===L){
    await j.axes('Pool: jump over the already-aimed returning beetle fan',pool,[[[L,J],'x','less',66.15,35]]);
    await j.drive([R],8);
    await j.drive([],26);
    await footOn(j,10);
  }else await poolAxisX(j,61.9);
  await leap(j,dir,26,23);
  await footOn(j,10);
  await leap(j,dir,24,21);
}
async function overFord(j:WellNative,dir:typeof L|typeof R){
  await alignPool(j,dir===R?90.25:94.8);
  await leap(j,dir,28,22);
  await footOn(j,11);
}
export async function roughDryWalk(j:WellNative,x:number,dir:typeof L|typeof R){
  const target=dir===R?(at:number)=>at>=x:(at:number)=>at<=x;
  for(let i=0;i<170;i++){
    const s=await j.state();
    expect(s,JSON.stringify(s)).toMatchObject({room:pool,hp:5,deaths:0});
    if(target(s.x))return s;
    expect(s.wet,'the supported main traverse should not fall into either optional pool').toBe(false);
    await j.drive([dir],Math.min(5,Math.max(1,Math.ceil(Math.abs(x-s.x)*7))));
    const after=await j.state();
    if(Math.abs(after.x-s.x)<.07&&after.grounded){
      await j.drive([dir,J],17);
      await j.drive([dir],8);
    }
  }
  throw Error('Could not walk the native supported route: '+JSON.stringify(await j.state()));
}
export async function followDryTraverse(page:Page,j:WellNative,x:number,dir:typeof L|typeof R){
  const start=(await j.state()).x;
  if(dir===R){
    if(start<19.9&&x>28)await overWest(j,R);
    if(start<52.8&&x>74)await overBug(page,j,R);
    if(start<89.9&&x>96)await overFord(j,R);
  }else{
    if(start>97&&x<89){
      await roughDryWalk(j,99.5,L);
      await overFord(j,L);
    }
    if(start>74&&x<52)await overBug(page,j,L);
    if(start>25.1&&x<19.9)await overWest(j,L);
  }
  await roughDryWalk(j,x,dir);
  await j.drive([],10);
}
export async function diveTo(j:WellNative,y:number){
  await j.drive([],2);
  return j.axes('Pool: deliberate dive',pool,[[D,'y','more',y,240]]);
}
export async function underBell(j:WellNative,x:number,dir:typeof L|typeof R){
  return j.axes('Pool: move under a wide dry bell',pool,[[[dir,D],'x',dir===R?'more':'less',x,170]]);
}
export async function surfaceAt(page:Page,j:WellNative,x:number,floor:number,outer=false){
  await page.keyboard.down(U);
  let r;
  try{
    r=await page.evaluate(({water,outer})=>{
      const g=(window as unknown as W).__game;
      const max=outer?260:210;
      let p=g.scene as Play,air=p.player.air;
      const headAir=()=>p.map.at(p.player.cx,p.player.body.y+4)!==water;
      for(let i=0;i<max&&!headAir();i++){
        g.update();
        p=g.scene as Play;air=Math.min(air,p.player.air);
      }
      return {room:p.def.id,x:p.player.cx/16,y:p.player.cy/16,ok:headAir(),air,hp:p.hp,deaths:p.save.deaths};
    },{water:T.WATER,outer});
  }finally{await page.keyboard.up(U);}
  expect(r,JSON.stringify(r)).toMatchObject({room:pool,ok:true,hp:5,deaths:0});
  expect(r.air,'real held ascent must not exhaust oxygen').toBeGreaterThan(100);
  if(outer){
    await j.drive([U,J],18);
    await j.drive([],30);
  }else{
    await j.drive([r.x<x?R:L,J],15);
    await alignPool(j,x);
    await j.drive([],30);
  }
  return footOn(j,floor);
}
