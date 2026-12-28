/** Scoped actual workshop fixtures; game progress comes only from continuing a save and native input. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Lang} from '../../src/game/settings';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import {proof,receipts} from './resonance-native';
import {arch,archBoot,dry,keeper,keys,mirror,resonance,shop,sill,type ArchNative} from './sharif-arch-native';
import {doubleToward,hopToward} from './road-native';
import {stepDown,straightUp} from './measure-native';
import {L,R,U} from './well-native';

export {arch,archBoot,dry,keeper,keys,mirror,resonance,shop,sill,proof,receipts};
export const passLanes={archWest:29,archEast:120,shopWest:0,shopEast:89,archBand:23,shopBand:6,archFloor:28,shopFloor:11};
export const workshop={actorX:43.5,actorFloor:14,archiveX:45.5} as const;
export const noBoot={heard:0,fixed:0,tested:0,open:0,call:0};
type W=Window&{__game:Game};
type Gate=Play['ents'][number]&{flag:string;solid:{x:number;y:number;w:number;h:number;active:boolean}};

export function shopBoot(page:Page,old:Partial<SaveData>={},lang:Lang='en'){
  return archBoot(page,{room:arch,saveId:arch,visited:[mirror,resonance,arch],
    abilities:[],coins:37,collected:[...receipts],...old,flags:{...proof,...old.flags}},lang);
}

export function readShop(page:Page,render=false){
  return page.evaluate(({render,arch,shop,sill,keys,lanes,tile})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player,b=z.body;
    if(render)g.render(1);
    const m=p.modal as unknown as {i?:number;shown?:number;t?:number;lines?:string[][];script?:readonly {who:string;text:string;speakerName?:string}[]}|null;
    const next=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
    const col=(x:number,y:number)=>Array.from({length:5},(_,i)=>p.map.get(x,y+i));
    const gates=p.ents.flatMap(e=>'flag'in e&&typeof e.flag==='string'&&'solid'in e&&e.solid&&typeof e.solid==='object'&&'active'in e.solid?
      [e as Gate]:[]).map(e=>({flag:e.flag,x:e.solid.x/16,y:e.solid.y/16,w:e.solid.w/16,h:e.solid.h/16,closed:e.solid.active}));
    const labels=(p as unknown as {labels:unknown[]}).labels.length;
    return {room:p.def.id,x:z.cx/16,feet:z.bottom/16,ground:z.onGround,wet:z.inWater,doubled:z.doubleAvail,hp:p.hp,air:z.air,
      deaths:p.save.deaths,clip:p.map.solidRect(b.x,b.y,b.w,b.h),state:z.state,checkpoint:p.save.saveId,slotRoom:p.save.room,
      shape:p.def.footprint?.join('/'),foundation:p.def.id===shop?p.def.rows.slice(14).every(r=>r==='#'.repeat(90))&&p.map.get(45,18)===tile.SOLID:null,coin:p.save.coins,items:[...p.save.collected],flags:{...p.save.flags},visits:[...p.save.visited],
      abilities:[...p.save.abilities],lang:g.settings.lang,flashes:g.settings.flashes,sfx:g.settings.sfx,lit:p.lighting,next,labels,
      proof:Object.fromEntries(Object.entries(keys).map(([k,v])=>[k,p.save.flags[v]??0])),
      future:p.def.id===arch?col(149,23).every(t=>t===tile.SOLID):null,futureVisit:p.save.visited.includes(sill),
      west:p.def.id===arch?col(lanes.archWest,lanes.archBand):p.def.id===shop?col(lanes.shopWest,lanes.shopBand):null,
      east:p.def.id===arch?col(lanes.archEast,lanes.archBand):p.def.id===shop?col(lanes.shopEast,lanes.shopBand):null,
      gates,toast:p.toast?.raw??p.toast?.text??null,
      modal:!!m,dialog:m?.script?{i:m.i??0,shown:m.shown??0,t:m.t??0,lines:m.script.map(a=>({who:a.who,text:a.text,name:a.speakerName??null})),
        text:m.script[m.i??0]?.text??null}:null,
    };
  },{render,arch,shop,sill,keys,lanes:passLanes,tile:T});
}

export async function archWestLanding(j:ArchNative){
  await j.walk(26.5,.22);await j.drive([],14);await j.stand(arch,15);
  for(const f of [18,21,24,26,28])await stepDown(j,arch,f);
  return readShop(j.page,true);
}

export async function westToShop(j:ArchNative){
  await j.walk(26.5,.22);await j.stand(arch,28);
  await j.through([R],shop,115);await j.drive([],20);
  const s=await readShop(j.page,true);
  expect(s).toMatchObject({room:shop,feet:passLanes.shopFloor,ground:true,...dry,shape:'111/000',foundation:true,proof:{open:1}});
  return s;
}

export async function shopToWest(j:ArchNative){
  let s=await readShop(j.page);
  if(s.feet===11&&s.x>=66){
    await j.walk(61.5,.22);await j.drive([],14);s=await readShop(j.page);
    expect(s).toMatchObject({room:shop,feet:14,ground:true,...dry});
  }
  if(s.feet===14){
    await j.walk(25.75,.22);await hopToward(j.page,j,shop,21.5,11);
  }
  await j.through([L],arch,220);await j.drive([],18);
  const got=await readShop(j.page,true);
  expect(got).toMatchObject({room:arch,feet:passLanes.archFloor,ground:true,...dry,proof:{open:1}});
  return got;
}

export async function toArchBench(j:ArchNative){
  await j.walk(26.5,.22);await j.stand(arch,28);
  for(const f of [26,24,21,18,15])await straightUp(j,arch,f);
}

export async function eastLiftRise(j:ArchNative){
  await j.walk(35.5,.22);await j.stand(arch,15);
  const jump=await doubleToward(j.page,j,arch,41.5,10,12);
  expect(jump.spent).toBe(true);
}

export async function eastAcrossArch(j:ArchNative){
  await j.walk(61.5,.22);await j.stand(arch,12);
  await j.walk(66.5,.22);await j.stand(arch,15);
  await hopToward(j.page,j,arch,71.5,12);
  await j.walk(98.5,.22);await j.stand(arch,14);
  await hopToward(j.page,j,arch,103.5,11);
  await j.walk(131.5,.22);await j.stand(arch,16);
  for(const f of [19,22,25,28])await stepDown(j,arch,f);
  return readShop(j.page,true);
}

export async function toRightOfArchBoard(j:ArchNative){
  await toArchBench(j);
  await j.walk(25.6,.17);
  await hopToward(j.page,j,arch,22.5,13);
  await j.walk(21.2,.22);
  await hopToward(j.page,j,arch,18.75,11);
  return readShop(j.page,true);
}

export async function enterShopEast(j:ArchNative){
  await j.through([L],shop,115);await j.drive([],18);
  const s=await readShop(j.page,true);
  expect(s).toMatchObject({room:shop,feet:passLanes.shopFloor,ground:true,...dry,shape:'111/000',foundation:true,proof:{open:1}});
  return s;
}

export async function shopToEast(j:ArchNative){
  const s=await readShop(j.page);
  if(s.feet===14){
    await j.walk(65.3,.22);await hopToward(j.page,j,shop,68.5,11);
  }
  await j.through([R],arch,235);await j.drive([],18);
  const got=await readShop(j.page,true);
  expect(got).toMatchObject({room:arch,feet:passLanes.archFloor,ground:true,...dry,proof:{open:1}});
  return got;
}

export async function toUsto(j:ArchNative){
  await j.walk(workshop.actorX,.22);await j.stand(shop,workshop.actorFloor);
  return readShop(j.page,true);
}

export async function speakAtUsto(j:ArchNative){
  await j.drive([],8);await j.drive([U],1);await j.drive([],13);
  return readShop(j.page,true);
}

export async function advanceOnce(j:ArchNative){await j.drive([],12);await j.drive(['Enter'],1);}

export async function finishShopSpeech(j:ArchNative){
  for(let i=0;i<55;i++){
    const live=await readShop(j.page);
    if(!live.modal)return;
    expect(live.dialog).not.toBeNull();
    await advanceOnce(j);
  }
  throw Error('Real workshop dialogue did not finish: '+JSON.stringify(await readShop(j.page)));
}
