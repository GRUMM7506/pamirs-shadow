/** Card 144: native input and read-only observation of authored routes. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import type {SoundApi} from '../../src/audio/sound';
import {T} from '../../src/engine/tilemap';
import {arch,archBoot,dry,eastAcrossArch,eastLiftRise,mirror,proof,receipts,resonance,shop,sill} from './sharif-shop-native';
import {stepDown,straightUp} from './measure-native';
import {D,J,L,R,U} from './well-native';

export {arch,dry,mirror,proof,receipts,resonance,shop,sill};
export const gallery='k_fann_gallery';
export const watermark='fj_watermark';
export const purse='coins:k_sill_01:27,12';
export const allKit=['dash','double','light'] satisfies SaveData['abilities'];
export const archGate='all:ab:double,ab:dash';
export const galleryGate='all:ab:light,ab:double';
export const archiveProof={'sogd_public:open':1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1};
export const archDock={x:149,band:23,floor:28} as const;
export const westMouth={x:0,band:6,floor:11} as const;
export const northMouth={x:13,row:0} as const;
export const southMouth={x:13,row:50} as const;
export const sillStart={x:3.5,floor:11} as const;
export const plateRoom={x:6.5,floor:37} as const;
export const plateXs=[3.5,6.5,9.5] as const;

type EchoEvent={t:number;pitch:number;volume:number};
type W=Window&{__game:Game;__sound:SoundApi;__sillEchoTrack?:EchoEvent[]};
type Gate=Play['ents'][number]&{flag:string;solid:{x:number;y:number;w:number;h:number;active:boolean}};
export type Native=Awaited<ReturnType<typeof archBoot>>;

export const sillBoot=(page:Page,extra:Partial<SaveData>={},lang:Lang='en')=>archBoot(page,{
  room:arch,saveId:arch,visited:[mirror,resonance,arch],abilities:allKit,coins:37,collected:[...receipts],
  ...extra,flags:{...proof,...archiveProof,...extra.flags},
},lang);

export function readWatermark(page:Page,draw=false){
  return page.evaluate(({draw,sill,arch,gallery,westMouth,northMouth,archDock,southMouth,mark,loot})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player,b=z.body;
    if(draw)g.render(1);
    const neighbor=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
    const col=(x:number,y:number)=>Array.from({length:5},(_,i)=>p.map.get(x,y+i));
    const row=(x:number,y:number)=>Array.from({length:4},(_,i)=>p.map.get(x+i,y));
    const gates=p.ents.flatMap(e=>'flag'in e&&typeof e.flag==='string'&&'solid'in e&&e.solid&&
      typeof e.solid==='object'&&'active'in e.solid?[e as Gate]:[])
      .map(e=>({flag:e.flag,closed:e.solid.active,x:e.solid.x/16,y:e.solid.y/16,w:e.solid.w/16,h:e.solid.h/16}));
    const prizes=p.ents.flatMap(e=>{
      if(!('key'in e)||e.key!==loot)return [];
      return [{x:e.cx/16,y:e.cy/16,dead:e.dead,
        light:draw&&p.lightLayer.lights.some(l=>l.x===e.cx&&l.y===e.cy&&l.color==='#ffd46b')}];
    });
    return {room:p.def.id,x:z.cx/16,feet:z.bottom/16,top:b.y/16,ground:z.onGround,doubled:z.doubleAvail,
      dash:z.dashT,vy:b.vy,wet:z.inWater,air:z.air,hp:p.hp,deaths:p.save.deaths,clip:p.map.solidRect(b.x,b.y,b.w,b.h),
      visited:[...p.save.visited],coins:p.save.coins,items:[...p.save.collected],checkpoint:p.save.saveId,
      slotRoom:p.save.room,flags:{...p.save.flags},mark:p.save.flags[mark]??0,abilities:[...p.save.abilities],
      lamp:p.lighting,fuel:p.light,lang:g.settings.lang,sfx:g.settings.sfx,flashes:g.settings.flashes,
      shape:p.def.footprint?.join('/'),neighbor,gates,prizes,toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,
      west:p.def.id===sill?col(westMouth.x,westMouth.band):null,
      east:p.def.id===arch?col(archDock.x,archDock.band):null,
      roof:p.def.id===sill?row(northMouth.x,northMouth.row):null,
      sillRoof:p.def.id===gallery?row(southMouth.x,southMouth.row):null,
    };
  },{draw,sill,arch,gallery,westMouth,northMouth,archDock,southMouth,mark:watermark,loot:purse});
}

export async function approachArchDock(j:Native){
  await eastLiftRise(j);
  await eastAcrossArch(j);
  await j.walk(145.5,.26);await j.drive([],10);
  expect(await readWatermark(j.page,true)).toMatchObject({room:arch,feet:archDock.floor,ground:true,...dry,east:Array(5).fill(T.EMPTY)});
}

export async function crossArchSill(j:Native,out=false){
  await j.through([out?L:R],out?arch:sill,150);await j.drive([],16);
  const s=await readWatermark(j.page,true);
  expect(s).toMatchObject({room:out?arch:sill,feet:out?archDock.floor:westMouth.floor,ground:true,...dry});
  return s;
}

export async function galleryLanding(j:Native){
  await j.walk(51.5,.23);
  for(const f of [31,34,37,40,43])await stepDown(j,gallery,f);
  await j.walk(14.5,.23);await j.drive([],9);
  await j.stand(gallery,43);
}

export async function descendTreads(j:Native,home:string,rows:readonly number[]){
  for(const f of rows)await stepDown(j,home,f);
}
export async function ascendTreads(j:Native,home:string,rows:readonly number[]){
  for(const f of rows)await straightUp(j,home,f);
}
export async function toPlateRoom(j:Native){
  await j.walk(plateRoom.x,.2);await j.stand(sill,11);
  await descendTreads(j,sill,[14,17,20,23,26,29,32,34,37]);
  return readWatermark(j.page,true);
}
export async function fromPlateRoom(j:Native){
  await j.walk(plateRoom.x,.2);await j.stand(sill,37);
  await ascendTreads(j,sill,[34,32,29,26,23,20,17,14,11]);
  return readWatermark(j.page,true);
}
export async function hearPlate(j:Native,x:number){
  await j.walk(x,.18);await j.stand(sill,plateRoom.floor);
  await j.drive([],4);await j.drive([U],1);
  return readWatermark(j.page,true);
}
export async function dropAcross(j:Native,to:string){
  await j.drive([D,J],2);await j.through([],to,90);await j.drive([],14);
  return readWatermark(j.page,true);
}


export async function watchSillEchoes(page:Page){
  await page.evaluate(()=>{
    const w=window as unknown as W,live=w.__sound,sfx=live.sfx.bind(live);
    w.__sillEchoTrack=[];
    live.sfx=(name,pitch,volume)=>{
      const p=w.__game.scene as Play;
      if(p.def?.id==='k_sill_01'&&name==='clink'&&pitch!==undefined&&volume!==undefined&&
         (volume===.7||volume===.32))w.__sillEchoTrack!.push({t:p.time,pitch,volume});
      sfx(name,pitch,volume);
    };
  });
}
export const sillEchoes=(page:Page)=>page.evaluate(()=>(window as unknown as W).__sillEchoTrack??[]);


export async function alignSillLaunch(j:Native){
  await j.walk(11.54,.095);await j.drive([],8);
  const state=await readWatermark(j.page,true);
  expect(state).toMatchObject({room:sill,feet:37,ground:true,wet:false,deaths:0,clip:false});
  expect(state.x).toBeGreaterThan(11.43);
  expect(state.x).toBeLessThan(11.65);
  return state;
}

/** Native keyboard keeps the directional input continuous and actually releases Jump
 * between impulses. Positive and deliberate misses differ only in the dash time. */
export async function sillJump(j:Native,dashFrame:number){
  const kb=j.page.keyboard;
  await kb.down(R);await kb.down(J);
  try{
    await j.drive([],21);
    await kb.up(J);await j.drive([],1);
    await kb.down(J);await j.drive([],1);
    const second=await readWatermark(j.page);
    expect(second.doubled).toBe(false);
    await j.drive([],dashFrame-23);
    await kb.up(J);
    await j.drive(['KeyC'],1);
    const rush=await readWatermark(j.page,true);
    if(rush.hp===second.hp)expect(rush.dash).toBeGreaterThan(0);
    // Maintain the commanded horizontal motion only until a stable landing or
    // the first wobble below its underside; then stop rather than burn HP.
    let pose=rush;
    for(let t=dashFrame+1;t<88&&!pose.ground&&pose.hp===rush.hp;t++){
      await j.drive([],1);pose=await readWatermark(j.page);
    }
    return {second,rush,pose};
  }finally{await kb.up(J);await kb.up(R);}
}


export async function returnFromSillLip(j:Native){
  await j.walk(21.56,.10);await j.drive([],5);await j.stand(sill,32);
  const kb=j.page.keyboard;
  await kb.down(L);await kb.down(J);
  try{
    await j.drive([],22);await kb.up(J);await j.drive(['KeyC'],1);
    expect((await readWatermark(j.page)).dash).toBeGreaterThan(0);
    for(let n=0;n<70&&(await readWatermark(j.page)).x>10.75;n++)await j.drive([],1);
  }finally{await kb.up(J);await kb.up(L);}
  await j.drive([],44);
  const back=await readWatermark(j.page,true);
  expect(back).toMatchObject({room:sill,feet:37,ground:true,...dry});
  expect(back.x).toBeLessThan(11);
  return back;
}
