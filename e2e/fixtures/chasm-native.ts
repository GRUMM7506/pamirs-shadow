/** 116: real Expedition player checkpoints and input; all probes are read-only. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import type {CrystalBug} from '../../src/game/entities/enemies';
import type {Sign} from '../../src/game/entities/items';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import {followDryTraverse,pool,poolBoot} from './pool-native';
import {arena,glow,panel,purse,wing} from './glow-native';
import {D,J,L,R,type WellNative} from './well-native';
import {stepDown,straightUp} from './measure-native';

export const chasm='k_chasm',glass='k_glass',air='k_fann_air';
export const chasmFutureProofs={'map:secrets':1,'design:discover_k_glass':1,k_glass_open:1,k_chasm_open:1,
  'design:discover_k_fann_air':1,fann_echo_addressed:1,'boss:dark':1,h_hatch:1};
type W=Window&{__game:Game;__dripSaveWrites:number};
type Rect=readonly [number,number,number,number];

export function chasmBoot(page:Page,room=pool,save:Partial<SaveData>={},lang:Lang='ru'){
  return poolBoot(page,{room,saveId:room,flags:{},abilities:[],routeGuidance:'explore',...save},lang);
}

export function readChasm(page:Page,rects:readonly Rect[]=[]){
  return page.evaluate(({tile,water,stone,rects,rooms,panel,purse,glassFlag})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,hero=p.player;
    const bug=p.ents.find(e=>!e.dead&&'mobLook'in e&&e.mobLook==='cbug') as CrystalBug|undefined;
    const next=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current;
    const marks=p.ents.filter(e=>!e.dead&&'text'in e&&'show'in e).map(e=>e as Sign)
      .filter(e=>e.isVisible(p)&&e.show>.62).map(e=>e.text);
    return {room:p.def.id,x:hero.cx/tile,y:hero.cy/tile,foot:hero.bottom/tile,grounded:hero.onGround,wet:hero.inWater,
      headWet:p.map.at(hero.cx,hero.body.y+4)===water,air:hero.air,hp:p.hp,deaths:p.save.deaths,
      velocity:[hero.body.vx,hero.body.vy],mode:hero.state,dashCd:hero.dashCd,
      charge:p.light,lit:p.lighting,skills:[...p.save.abilities],coins:p.save.coins,shards:p.save.heartShards,
      collected:[...p.save.collected],known:[...p.save.frescoes],bosses:[...p.save.bosses],
      flags:{...p.save.flags},checkpoint:p.save.saveId,writes:w.__dripSaveWrites,
      visited:rooms.filter(id=>p.save.visited.includes(id)),preview:next?.room.id??null,
      physicalFlags:p.map.solids.filter(s=>s.active&&!s.oneWay).map(s=>[s.x/tile,s.y/tile,s.w/tile,s.h/tile]),
      stone:rects.map(([x,y,a,b])=>Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a))).every(v=>v===stone)),
      faceTiles:rects.map(([x,y,a,b])=>Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a)))),
      // The completed map has a real four-tile Glass hatch; its static
      // aperture is not the lock. Observe the actual authored gate entity
      // and its dynamic collider, even when it is inactive.
      glassSeal:p.ents.flatMap(e=>'flag'in e&&e.flag===glassFlag&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
        [{x:e.x/tile,y:e.y/tile,w:e.w/tile,h:e.h/tile,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2)}]:[]),
      camLocked:!!p.cam.lock,parts:marks,modal:!!p.modal,
      panelCount:p.ents.filter(e=>!e.dead&&'id'in e&&e.id===panel).length,
      cacheCount:p.ents.filter(e=>!e.dead&&'key'in e&&e.key===purse).length,
      threats:p.ents.filter(e=>!e.dead&&e.enemy&&'mobLook'in e&&e.mobLook==='cbug').length,
      bug:bug?{x:bug.cx/tile,y:bug.cy/tile,state:bug.state,tell:bug.windup,side:bug.facing,clock:bug.stateT}:null,
      shots:p.ents.filter(e=>!e.dead&&'color'in e&&e.color==='#7ff0e0'&&'vx'in e)
        .map(e=>{const s=e as unknown as {cx:number;cy:number;vx:number;vy:number};
          return {x:s.cx/tile,y:s.cy/tile,vx:s.vx,vy:s.vy};}),
    };
  },{tile:TILE,water:T.WATER,stone:T.SOLID,rects,rooms:[wing,glow,chasm,pool,arena,glass,air],panel,purse,glassFlag:'design:discover_k_glass'});
}

/** An ordinary ledge-to-ledge jump using the actual keyboard and momentum. */
export async function chasmJump(page:Page,j:WellNative,room:string,x:number,floor:number){
  await page.keyboard.down(J);
  try{
    for(let f=0;f<53;){
      const s=await j.state(),dx=x-s.x;
      if(f>=24&&s.grounded&&s.bottom===floor&&Math.abs(dx)<.38)break;
      const step=Math.abs(dx)>.7?3:1;
      await j.drive(Math.abs(dx)>.18?[dx>0?R:L]:[],step);
      f+=step;
    }
  }finally{await page.keyboard.up(J);}
  await j.drive([],10);
  return j.stand(room,floor);
}

export async function settleChasmFace(j:WellNative,room:string,floor:number){
  await j.drive([],32);
  return j.stand(room,floor);
}

/** A distinct fresh ordinary drop, not a teleport to another checkpoint. */
export async function viaDrop(j:WellNative,to:string,frames=125){
  return j.through([D,J],to,frames);
}

export async function readActualTell(page:Page,j:WellNative,limit=250){
  let last=await readChasm(page);
  for(let i=0;i<limit;i+=2){
    expect(last).toMatchObject({room:chasm,hp:5,deaths:0});
    if(last.bug?.state===1&&last.bug.tell>0)return last;
    await j.drive([],2);
    last=await readChasm(page);
  }
  throw Error('The actual local beetle never telegraphed at the available ledge: '+JSON.stringify(last));
}

export const FACE={pool:[163,33,4,1],chasmPool:[103,0,4,1],
  chasmGlow:[13,16,4,1],glow:[133,0,4,1],glass:[73,0,4,1]} as const;

export async function poolChasmApproach(page:Page,j:WellNative){
  await followDryTraverse(page,j,151.9,R);
  await j.walk(151.9,.20);
  await j.stand(pool,11);
  for(const f of [14,17,20,23,26,29,31,33])await stepDown(j,pool,f);
  return j.stand(pool,33);
}
export async function poolToChasm(page:Page,j:WellNative){
  await poolChasmApproach(page,j);
  await j.through([R],chasm,130);
  return settleChasmFace(j,chasm,2);
}
export async function chasmInletBottom(j:WellNative){
  await j.walk(104.45,.21);
  for(const f of [5,8,11,14,17,20])await stepDown(j,chasm,f);
  await j.walk(94.1,.22);
  for(const f of [17,14])await straightUp(j,chasm,f);
  return j.stand(chasm,14);
}
export async function upperBeetleApproach(page:Page,j:WellNative){
  await j.walk(79.6,.22);
  await chasmJump(page,j,chasm,75.8,13);
  await j.walk(61.1,.22);
  await chasmJump(page,j,chasm,58.1,12);
  await j.walk(52.25,.21);
  return chasmJump(page,j,chasm,49.8,11);
}
export async function chasmGlowShoulder(page:Page,j:WellNative){
  if((await j.state()).x>53){
    await upperBeetleApproach(page,j);
    await chasmJump(page,j,chasm,45.2,9);
    await j.walk(39.2,.21);
    for(const [x,f] of [[34.6,11],[29.2,11],[24.4,12]] as const)await chasmJump(page,j,chasm,x,f);
    await j.walk(20,.22);
  }
  await j.walk(14.55,.22);
  return j.stand(chasm,13);
}
export async function chasmToGlow(page:Page,j:WellNative){
  await chasmGlowShoulder(page,j);
  await viaDrop(j,glow);
  return settleChasmFace(j,glow,2);
}
export async function glowShore(j:WellNative){
  await j.walk(134.45,.21);
  for(const f of [5,8,11])await stepDown(j,glow,f);
  return j.stand(glow,11);
}
export async function glowRoof(j:WellNative){
  await j.walk(134.45,.21);
  for(const f of [8,5,2])await straightUp(j,glow,f);
  return j.stand(glow,2);
}
export async function glowToChasm(j:WellNative){
  await j.stand(glow,2);
  await j.through([J],chasm,125);
  return settleChasmFace(j,chasm,13);
}
export async function chasmRecoverGlowLip(j:WellNative){
  await j.walk(14.55,.21);
  return straightUp(j,chasm,13);
}
export async function chasmPoolShaft(page:Page,j:WellNative){
  if((await j.state()).bottom===16)await chasmRecoverGlowLip(j);
  await j.walk(20.2,.22);
  for(const [x,f] of [[24.4,12],[29.2,11]] as const)await chasmJump(page,j,chasm,x,f);
  await j.walk(34.6,.22);
  await chasmJump(page,j,chasm,39.2,9);
  await j.walk(45.2,.22);
  for(const [x,f] of [[49.8,11],[55.6,12]] as const)await chasmJump(page,j,chasm,x,f);
  await j.walk(71.2,.22);
  await chasmJump(page,j,chasm,75.8,13);
  await j.walk(94.1,.22);
  await j.stand(chasm,14);
  for(const f of [17,20])await stepDown(j,chasm,f);
  await j.walk(104.45,.21);
  for(const f of [17,14,11,8,5,2])await straightUp(j,chasm,f);
  return j.stand(chasm,2);
}
export async function chasmToPool(j:WellNative){
  await j.stand(chasm,2);
  await j.through([J],pool,125);
  return settleChasmFace(j,pool,33);
}
export async function regainPoolDeck(j:WellNative){
  await j.walk(152.45,.21);
  for(const f of [31,29,26,23,20,17,14,11])await straightUp(j,pool,f);
  return j.stand(pool,11);
}
