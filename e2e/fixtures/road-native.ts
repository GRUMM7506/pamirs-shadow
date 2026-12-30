/** 119: read-only probes and real native inputs; no developer room swaps or mutation after boot. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {T} from '../../src/engine/tilemap';
import {dripBoot} from './drip-native';
import {stepDown,straightUp} from './measure-native';
import {J,L,R,U,type WellNative} from './well-native';

export const road='p_road',tower='c_tower',camp='v_camp',village='p_kishlak',ice='p_ice',dome='p_star';
export const letter='qi:let_alpinist',delivery='talk:q_let_alpinist',roadSecret='secret:p_road:1,13';
export const towerSecret='secret:c_tower:18,13',towerPurse='coins:c_tower:18,13';
export const crossFlag='v_river_crossing',dash='KeyC';
export const basic=['dash','pogo'] satisfies SaveData['abilities'];
export const strong=['dash','pogo','swim','wall','light','hook'] satisfies SaveData['abilities'];
export const established={v_road_done:1,v_river_sluice:1,v_cliff_braced:1,[crossFlag]:1,'boss:dev':1};
export const laterMadina={
  ...established,fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1,'design:rear':1,p_watch_route_clear:1,p_watch_route_call:1,p_watch_route_ready:1,
  pamir_rope_set:1,pamir_relief_done:1,p_return_vane_raised:1,p_return_report_sent:1,'boss:leopard':1,
};
export const dryRoad={room:road,grounded:true,wet:false,air:600,hp:5,deaths:0};
export const roadEdge={
  tower:[59,1,1,6],roadTower:[0,18,1,6],village:[29,23,1,5],roadVillage:[30,6,1,5],ice:[43,0,4,1],
} as const;
type W=Window&{__game:Game;__dripSaveWrites:number};
type Rect=readonly [number,number,number,number];
export function roadBoot(page:Page,room:string,extra:Partial<SaveData>={},lang:Lang='ru'){
  return dripBoot(page,{room,saveId:room,abilities:[...basic],bosses:['serpent','dev','nahang','bronze','dark'],
    routeGuidance:'explore',...extra,flags:{...established,...extra.flags}},lang);
}
export function readRoad(page:Page,boxes:readonly Rect[]=[]){
  return page.evaluate(({boxes,stone,water,fake,letter,delivery,roadSecret,towerSecret,towerPurse})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,z=p.player;
    const letterEntities=p.ents.filter(e=>!e.dead&&'id'in e&&e.id===letter.slice(3));
    const wolves=p.ents.filter(e=>!e.dead&&'mobLook'in e&&e.mobLook==='wolf')
      .map(e=>e as unknown as {cx:number;cy:number;facing:number;state:number;stateT:number;windup:number});
    const modal=p.modal as {i?:number;script?:{who:string;text:string}[]}|null;
    const signs=p.ents.filter(e=>!e.dead&&'show'in e&&'text'in e).map(e=>e as unknown as {text:string;show:number});
    const adjacent=p as unknown as {adjacent?:{current?:{room:{id:string}}}};
    return {room:p.def.id,feet:z.bottom/16,x:z.cx/16,y:z.cy/16,grounded:z.onGround,hp:p.hp,deaths:p.save.deaths,
      wet:z.inWater,headWet:p.map.at(z.cx,z.body.y+4)===water,air:z.air,double:z.doubleAvail,vy:z.body.vy,mode:z.state,
      flags:{...p.save.flags},letter:p.save.flags[letter]??0,reward:p.save.flags[delivery]??0,
      secrets:p.save.collected.filter(k=>[roadSecret,towerSecret,towerPurse].includes(k)),
      light:p.light,lighting:p.lighting,time:p.time,
      drones:p.ents.filter(e=>!e.dead&&'mobLook'in e&&e.mobLook==='drone')
        .map(e=>e as unknown as {cx:number;cy:number;state:number;stateT:number;windup:number})
        .map(e=>({x:e.cx/16,y:e.cy/16,state:e.state,t:e.stateT,tell:e.windup})),
      neon:p.ents.filter(e=>'phase'in e&&'word'in e&&e.x===20*16)
        .map(e=>e as unknown as {phase:()=>number;on:boolean;period:number})
        .map(e=>({phase:e.phase(),on:e.on,period:e.period})),
      writes:w.__dripSaveWrites,coins:p.save.coins,collected:[...p.save.collected],
      abilities:[...p.save.abilities],bosses:[...p.save.bosses],visits:[...p.save.visited],choice:p.save.saveId,
      preview:adjacent.adjacent?.current?.room.id??null,lockedCamera:!!p.cam.lock,
      letterEntities:letterEntities.map(e=>[e.cx/16,e.cy/16]),
      wolves:wolves.map(e=>({x:e.cx/16,y:e.cy/16,tell:e.windup,state:e.state,t:e.stateT,facing:e.facing})),
      signs:signs.filter(e=>e.show>.60).map(e=>e.text),line:modal?.i??null,talk:modal?.script??null,
      madina:p.ents.filter(e=>!e.dead&&'id'in e&&e.id==='alpinist').map(e=>({x:e.cx/16,f:(e.y+e.h)/16})),
      gates:p.map.solids.filter(s=>s.active&&!s.oneWay).map(s=>[s.x/16,s.y/16,s.w/16,s.h/16]),
      filled:boxes.map(([x,y,a,b])=>Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a))).every(c=>c===stone)),
      faux:boxes.map(([x,y,a,b])=>Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a))).every(c=>c===fake)),
    };
  },{boxes,stone:T.SOLID,water:T.WATER,fake:T.FAKE,letter,delivery,roadSecret,towerSecret,towerPurse});
}

/** Ordinary ledge jump guided only by read-only body position and actual keys. */
export async function hopToward(page:Page,j:WellNative,room:string,x:number,floor:number){
  await j.drive([],2);
  await page.keyboard.down(J);
  try{
    for(let i=0;i<24;i++){
      const s=await j.state(),dx=x-s.x;
      await j.drive(Math.abs(dx)<.19?[]:[dx<0?L:R],1);
    }
  }finally{await page.keyboard.up(J);}
  for(let i=0;i<38;i++){
    const s=await j.state(),dx=x-s.x;
    if(s.grounded&&s.bottom===floor&&Math.abs(dx)<.35){await j.drive([],5);return j.stand(room,floor);}
    await j.drive(Math.abs(dx)<.19?[]:[dx<0?L:R],1);
  }
  return j.stand(room,floor);
}

export async function doubleToward(page:Page,j:WellNative,room:string,x:number,floor:number,release=19){
  let spent=false;
  for(let i=0;i<67;i++){
    const s=await readRoad(page),dx=x-s.x;
    if(i>release&&s.room===room&&s.grounded&&s.feet===floor&&Math.abs(dx)<.39)break;
    const keys:string[]=Math.abs(dx)<.18?[]:[dx<0?L:R];
    if(i<release||i>release&&i<37)keys.push(J);
    // Separate pressed edges from held button frames.
    if(keys.includes(J))await page.keyboard.down(J);
    else await page.keyboard.up(J);
    await j.drive(keys.filter(k=>k!==J),1);
    if(!(await readRoad(page)).double)spent=true;
  }
  await page.keyboard.up(J);
  await j.drive([],8);
  return {spent,landed:await j.stand(room,floor)};
}

async function approachX(page:Page,room:string,dir:typeof L|typeof R,x:number,ground:boolean,limit=130){
  await page.keyboard.down(dir);
  try{
    const observed=await page.evaluate(({room,right,x,ground,limit})=>{
      const g=(window as unknown as W).__game;
      let p=g.scene as Play;
      const ok=()=>p.def.id===room&&(right?p.player.cx/16>x:p.player.cx/16<x)&&(!ground||p.player.onGround);
      for(let i=0;i<limit&&p.def.id===room&&p.hp===5&&!ok();i++){g.update();p=g.scene as Play;}
      return {x:p.player.cx/16,foot:p.player.bottom/16,room:p.def.id,hp:p.hp,ground:p.player.onGround,ok:ok()};
    },{room,right:dir===R,x,ground,limit});
    expect(observed,JSON.stringify(observed)).toMatchObject({ok:true,room,hp:5});
    return observed;
  }finally{await page.keyboard.up(dir);}
}

export async function campToVillage(page:Page,j:WellNative){
  for(const [x,f] of [[18.5,27],[13.5,24],[17.25,21],[13.5,18],[17.25,15],[13.5,12],[13.5,9]] as const)
    await hopToward(page,j,camp,x,f);
  await j.walk(14.8,.22);
  await j.drive([R,J],17);
  await j.drive([R,dash],11);
  await approachX(page,camp,R,26.2,true);
  await j.stand(camp,11);
  await j.through([R],village,115);
  await j.drive([],18);
  return j.stand(village,11);
}
export async function villageTerrace(j:WellNative){
  await j.walk(8.65,.24);
  await j.drive([R,J],34);
  await j.drive([],9);
  if((await j.state()).bottom===10){
    await j.drive([R,J],25);
    await j.drive([],15);
  }
  return j.stand(village,8);
}
export async function villageRoadApproach(j:WellNative){
  await j.walk(24.5,.22);
  for(const f of [11,14,17,20,23,26,28])await stepDown(j,village,f);
  return j.stand(village,28);
}
export async function roadFromVillage(j:WellNative){
  await j.through([R],road,130);
  await j.drive([],23);
  return j.stand(road,11);
}
export async function roadToVillage(j:WellNative){
  await j.through([L],village,155);
  await j.drive([],24);
  return j.stand(village,28);
}
export async function roadFromTower(j:WellNative){
  await j.through([R],road,135);
  await j.drive([],24);
  return j.stand(road,24);
}
export async function roadToTower(j:WellNative){
  // After the upper-to-lower drop, the dry shelf extends more than 35 tiles west.
  await j.through([L],tower,295);
  await j.drive([],24);
  return j.stand(tower,7);
}
export async function domeToMadina(j:WellNative){
  await j.walk(44.5,.23);
  await j.stand(dome,45);
  await straightUp(j,dome,43);
  await j.walk(47.6,.22);
  await j.hop(R,6,21,35);
  await j.stand(dome,42);
  await j.walk(70.5,.22);
  return j.stand(dome,42);
}
export async function returnFromCache(page:Page,j:WellNative){
  await j.walk(40.6,.22);
  for(const f of [28,24])expect((await doubleToward(page,j,road,40.6,f,17)).spent).toBe(true);
  return j.stand(road,24);
}
export async function openMadina(j:WellNative){
  await j.drive([U],1);
  await j.drive([],20);
}
export async function advanceLetter(page:Page,j:WellNative,finish:boolean){
  const seen=new Set<number>();
  await openMadina(j);
  for(let i=0;i<20;i++){
    const s=await readRoad(page);
    if(s.line===null)break;
    expect(s.talk).toHaveLength(3);
    expect(s.reward).toBe(0);
    seen.add(s.line);
    if(!finish&&s.line===2){expect([...seen]).toEqual([0,1,2]);return s;}
    await j.drive(['Enter'],1);
    await j.drive([],14);
  }
  expect([...seen]).toEqual([0,1,2]);
  return readRoad(page);
}

/** Preserve the existing neon and drone challenge instead of loading at the eastern mouth. */
export async function towerFromOldStart(page:Page,j:WellNative){
  await j.walk(9.5,.22);
  await j.stand(tower,11);
  let lit=false;
  for(let i=0;i<420;i++){
    const data=await readRoad(page);
    // Wait through a real dark cycle until the hovering drone has
    // drifted west rather than taking off straight into its face.
    if(data.time>=490&&data.neon.some(e=>e.on&&e.phase<4)){lit=true;break;}
    await j.drive([],1);
  }
  expect(lit,'fresh early phase of original neon sign').toBe(true);
  await j.drive([R],12);
  await j.drive([R,J],25);
  await j.drive([R,dash],11);
  await approachX(page,tower,R,20.65,true);
  await approachX(page,tower,R,22.15,true);
  for(const [x,f] of [[34,11],[46,11]] as const){
    if(process.env.ROAD_TRACE)console.log('tower takeoff',JSON.stringify(await readRoad(page)));
    await j.drive([R,J],18);
    await j.drive([R],1);
    await j.drive([R,J],17);
    if(process.env.ROAD_TRACE)console.log('tower before dash',JSON.stringify(await readRoad(page)));
    await j.drive([R,dash],11);
    if(process.env.ROAD_TRACE)console.log('tower after dash',JSON.stringify(await readRoad(page)));
    await approachX(page,tower,R,x,true);
    await j.stand(tower,f);
    if(x===34)await approachX(page,tower,R,35.1,true);
  }
  await j.walk(50.75,.22);
  return j.stand(tower,11);
}
export async function towerCatwalk(page:Page,j:WellNative){
  await j.walk(50.75,.22);
  await j.drive([J],17);
  await j.drive([],2);
  await page.keyboard.down(R);await page.keyboard.down(J);
  let used;
  try{
    await j.drive([],1);
    used=await readRoad(page);
    await j.drive([],16);
  }finally{await page.keyboard.up(J);await page.keyboard.up(R);}
  await j.drive([],25);
  return {used,landed:await j.stand(tower,5)};
}
export async function upperRoadShore(j:WellNative){
  await j.walk(37.5,.22);
  for(const f of [15,19,24])await stepDown(j,road,f);
  return j.stand(road,24);
}
export async function roadToCache(j:WellNative){
  await j.walk(40.55,.22);
  await stepDown(j,road,28);
  await stepDown(j,road,32);
  return j.stand(road,32);
}
