/** Card 147: load through Continue, then drive the real Player and Input. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import {wellBoot,J,L,R} from './well-native';
import {routeProof,original} from './rigger-native';
import {hopToward} from './road-native';

export const beach='l_beach',spy='l_spy',net='design:net',album='l_spy_album';
export const inventory={...original,abilities:['dash','wall','pogo','light','swim','double'] satisfies SaveData['abilities']};
export const safe={hp:5,wet:false,air:600,deaths:0,ground:true,clip:false};
export const f=(room:string,feet:number)=>({room,feet,...safe});

type W=Window&{__game:Game};
export async function spyBoot(page:Page,overrides:Partial<SaveData>={}){
  const j=await wellBoot(page,{room:beach,saveId:beach,abilities:inventory.abilities,bosses:['nahang','bronze','dark'],
    coins:inventory.coins,collected:[...inventory.items],heartShards:inventory.heartShards,
    visited:['l_cave','r_sogd_names','l_crown',beach],routeGuidance:'explore',...overrides,
    flags:{...routeProof,[net]:1,...overrides.flags}},'en',false,{flashes:false,sfx:0,music:0});
  return {...j,page};
}
export type SpyNative=Awaited<ReturnType<typeof spyBoot>>;
export function readSpy(page:Page,draw=false){
  return page.evaluate(({beach,spy,net,album,draw,rock})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player,b=z.body;
    if(draw)g.render(1);
    const P=p.def.id;
    const face=P===beach?[150,74,78]:P===spy?[59,6,10]:null;
    const actual=p.ents.filter(e=>'flag'in e&&e.flag===net&&'solid'in e)
      .map(e=>({x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:(e as unknown as {solid:{active:boolean}}).solid.active}));
    const gates=face&&actual.filter(e=>e.y<face[2]+1&&e.y+e.h>face[1]&&Math.abs(e.x-face[0])<=2);
    const rearStone=P===spy?Array.from({length:p.map.h},(_,y)=>p.map.get(0,y)===rock).every(Boolean):null;
    const rimStone=P===spy?Array.from({length:p.map.w},(_,x)=>p.map.get(x,0)===rock&&p.map.get(x,p.map.h-1)===rock).every(Boolean):null;
    return {room:P,x:z.cx/16,feet:z.bottom/16,ground:z.onGround,hp:p.hp,deaths:p.save.deaths,wet:z.inWater,air:z.air,
      clip:p.map.solidRect(b.x,b.y,b.w,b.h),checkpoint:p.save.saveId,slotRoom:p.save.room,flags:{...p.save.flags},
      net:p.save.flags[net]??0,album:p.save.flags[album]??0,coins:p.save.coins,items:[...p.save.collected],
      heartShards:p.save.heartShards,visits:[...p.save.visited],abilities:[...p.save.abilities],
      modal:!!p.modal,shape:p.def.footprint?.join('/'),
      preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
      gates:gates??[],mouth:face&&Array.from({length:face[2]-face[1]+1},(_,i)=>p.map.get(face[0],face[1]+i)),
      rearStone,rimStone,
      toast:p.toast?.raw??p.toast?.text??null,
    };
  },{beach,spy,net,album,draw,rock:T.SOLID});
}

export async function beachUpper(j:SpyNative){
  expect(await readSpy(j.page)).toMatchObject(f(beach,45));
  await j.walk(61.1);
  await j.drive([R,J],12);await j.drive([R],1);await j.drive([R,'KeyC'],10);await j.drive([R],10);
  await j.drive([R,J],28);await j.drive([],35);await j.stand(beach,45);
  await j.walk(135.5);await j.stand(beach,49);
}
export async function beachLower(j:SpyNative){
  for(const [x,feet] of [[142.5,51],[146.5,54],[149.5,57],[155,59],[161.5,65],[167,70],[161.5,75]] as const){
    await j.walk(x,.23);await j.drive([],12);await j.stand(beach,feet);
  }
}
export async function beachApron(j:SpyNative){
  await j.walk(155.5,.27);await j.drive([],15);
  const r=await readSpy(j.page);
  expect(r,JSON.stringify(r)).toMatchObject({room:beach,...safe});
  expect([77,79]).toContain(r.feet);
}
export async function throughSpy(j:SpyNative){
  await j.through([L],spy,105);await j.drive([],14);
  expect(await readSpy(j.page,true)).toMatchObject({...f(spy,11),shape:'11',net:1});
}
export async function throughBeach(j:SpyNative){
  await j.through([R],beach,105);await j.drive([],20);
  const r=await readSpy(j.page,true);
  expect(r,JSON.stringify(r)).toMatchObject(f(beach,79));
  return r;
}

/** Stable per-frame observations for the lens. Values are sampled never set. */
export const spyModal=async (page:Page)=>page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play,m=p.modal;
  if(!m)return null;
  return Object.fromEntries(Object.entries(m).filter(([,v])=>typeof v==='number'||typeof v==='boolean'||typeof v==='string')) as Record<string,number|boolean|string>;
});

export async function backToOldBrace(j:SpyNative){
  await j.walk(155.1,.22);
  await hopToward(j.page,j,beach,155.5,77);
  await hopToward(j.page,j,beach,158.7,75);
  await j.stand(beach,75);
}
