/** Card 142 native browser movement and read-only observations. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import type {SoundApi} from '../../src/audio/sound';
import {T} from '../../src/engine/tilemap';
import {D,J,L,R,U} from './well-native';
import {hopToward} from './road-native';
import {boardCabin,deck,dry,enterResonance,exitResonance,lowerArrived,mirror,readResonance,resonance,
  resonanceBoot,rideLift,upperArrived,waitLift} from './resonance-native';

export {deck,dry,mirror,resonance,exitResonance,readResonance};
export const arch='k_sharif_arch',shop='k_sharif_shop',sill='k_sill_01';
export const keeper=31.5,bench=15;
export const keys={heard:'fj_sharif_heard',fixed:'fj_sharif_fixed',tested:'fj_sharif_tested',open:'fj_sharif_open',call:'fj_sharif_call'};
export const closed=[29,120,149] as const;
type W=Window&{__game:Game;__sound:SoundApi;__archEvents?:Event[]};
type Event={n:string;x:number;feet:number;vel:number;pitch:number;ground:boolean;room:string;tick:number};
export const archBoot=(page:Page,old:Partial<SaveData>={},lang:Lang='ru')=>resonanceBoot(page,old,lang);
export type ArchNative=Awaited<ReturnType<typeof archBoot>>;

export function readArch(page:Page,render=false){
  return page.evaluate(({render,arch,closed,ids,tile,keys})=>{
    const w=window as unknown as W,g=w.__game,p=g.scene as Play,z=p.player,b=z.body;
    if(render)g.render(1);
    const near=p.ents.find(e=>'sitting'in e&&'saveId'in e&&'steam'in e);
    const kettle=near&&'sitting'in near&&'saveId'in near?{x:near.cx/16,bottom:(near.y+near.h)/16,sit:near.sitting,id:near.saveId}:null;
    const next=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
    const rock=(x:number,y:number)=>Array.from({length:5},(_,i)=>p.map.get(x,y+i));
    const lines=p.ents.flatMap(e=>'show'in e&&'text'in e&&typeof e.text==='string'?[
      {x:e.cx/16,y:e.y/16,text:e.text,show:Number(e.show)}]:[]);
    const modal=p.modal as unknown as {items?:(p:Play)=>string[];t?:number;stops?:{id:string}[]}|null;
    return {room:p.def.id,x:z.cx/16,feet:z.bottom/16,ground:z.onGround,wet:z.inWater,
      headWet:p.map.at(z.cx,b.y+4)===tile.WATER,air:z.air,clip:p.map.solidRect(b.x,b.y,b.w,b.h),deaths:p.save.deaths,
      hp:p.hp,hits:p.hitsTaken,deathT:p.deathT,respawnT:p.respawnT,state:z.state,checkpoint:p.save.saveId,
      shape:p.def.footprint?.join('/'),lang:g.settings.lang,lit:p.lighting,sfx:g.settings.sfx,flashes:g.settings.flashes,
      canvasW:(document.getElementById('game') as HTMLCanvasElement).width,
      funds:p.save.coins,items:[...p.save.collected],abilities:[...p.save.abilities],flags:{...p.save.flags},visits:[...p.save.visited],
      proof:Object.fromEntries(Object.entries(keys).map(([k,v])=>[k,p.save.flags[v]??0])),
      lines,kettle,next,toast:p.toast?.raw??p.toast?.text??null,tea:modal?.items?.(p)??[],teaTick:modal?.t??0,
      travel:modal?.stops?.map(r=>r.id)??[],
      mouth:p.def.id===arch?rock(0,6):null,future:p.def.id===arch?closed.map(x=>rock(x,23).every(t=>t===tile.SOLID)):null,
      futureVisits:ids.filter(id=>p.save.visited.includes(id)),
    };
  },{render,arch,closed,ids:[shop,sill],tile:T,keys});
}

export function watchArchSteps(page:Page){
  return page.evaluate(()=>{
    const w=window as unknown as W,s=w.__sound;
    w.__archEvents=[];
    const original=s.sfx;
    s.sfx=function(n,pitch,volume){
      const p=w.__game.scene as Play;
      if((n==='step'||n==='clink')&&p.player){
        const z=p.player;
        w.__archEvents!.push({n,x:z.cx/16,feet:z.bottom/16,vel:z.body.vx,ground:z.onGround,pitch:pitch??1,room:p.def.id,tick:p.time});
      }
      original.call(this,n,pitch,volume);
    };
  });
}
export const archEvents=(page:Page)=>page.evaluate(()=>(window as unknown as W).__archEvents??[]);
export const properSteps=(events:Event[])=>events.filter(e=>e.room===arch&&e.feet===11&&e.x>11.35&&e.x<17.65&&e.ground&&Math.abs(e.vel)>1);

export async function fromMirrorToLower(j:ArchNative){
  await enterResonance(j);
  await j.walk(deck.waitX,.22);
  await waitLift(j,upperArrived);
  await boardCabin(j,deck.top);
  return rideLift(j.page,deck.bottom);
}
export async function intoArch(j:ArchNative){
  const approach=await readResonance(j.page,true);
  expect(approach).toMatchObject({room:resonance,feet:deck.bottom,...dry,future:false});
  await j.through([R],arch,375);
  await j.drive([],15);
  const arrived=await readArch(j.page,true);
  expect(arrived).toMatchObject({room:arch,feet:11,ground:true,...dry,shape:'11111/10001/10001',
    mouth:Array(5).fill(T.EMPTY),future:[false,false,false],futureVisits:[]});
  return arrived;
}
export async function toSamovar(j:ArchNative){
  await j.walk(keeper,.22);
  expect(await readArch(j.page)).toMatchObject({room:arch,feet:bench,ground:true,...dry,kettle:{x:keeper,bottom:bench,id:arch}});
}
export async function restArch(j:ArchNative){
  await toSamovar(j);await j.drive([],8);await j.drive([U],1);
  await expect.poll(async()=>{
    const s=await readArch(j.page);
    if(s.tea.length===0||s.teaTick<12)await j.drive([],3);
    return s.tea.length>0&&s.teaTick>=12;
  }).toBe(true);
  const seated=await readArch(j.page,true);
  expect(seated).toMatchObject({room:arch,feet:bench,x:keeper-10/16,state:'sit',ground:true,...dry,checkpoint:arch,kettle:{sit:true}});
  expect(await j.save()).toMatchObject({room:arch,saveId:arch});
  return seated;
}
export async function riseFromRest(j:ArchNative){
  await j.drive(['Escape'],1);await j.drive([],10);
  expect(await readArch(j.page)).toMatchObject({room:arch,state:'normal',kettle:{sit:false}});
}

export async function archTravelStops(j:ArchNative){
  const seated=await readArch(j.page);
  expect(seated.tea.indexOf('В путь')).toBe(1);
  await j.drive([D],1);await j.drive([],2);await j.drive(['Enter'],1);
  await expect.poll(async()=>{
    const s=await readArch(j.page,true);
    if(!s.travel.length||s.teaTick<12)await j.drive([],3);
    return s.travel.length>0&&s.teaTick>=12;
  }).toBe(true);
  const s=await readArch(j.page,true);
  await j.drive(['Escape'],1);await j.drive([],5);
  return s.travel;
}

export async function leaveArch(j:ArchNative){
  let s=await readArch(j.page);
  if(s.feet===bench){
    await j.walk(26.5,.22);await hopToward(j.page,j,arch,22.5,13);
    s=await readArch(j.page);
  }
  if(s.feet===13){
    await j.walk(21.25,.22);await hopToward(j.page,j,arch,18.6,11);
  }
  expect(await readArch(j.page)).toMatchObject({room:arch,feet:11,ground:true,...dry});
  await j.through([L],resonance,240);await j.drive([],18);
  const s2=await readResonance(j.page,true);
  expect(s2).toMatchObject({room:resonance,feet:deck.bottom,ground:true,...dry,reachedFuture:true});
  return s2;
}
export async function backToMirror(j:ArchNative){
  await j.walk(deck.waitX,.22);await waitLift(j,lowerArrived);
  await boardCabin(j,deck.bottom);await rideLift(j.page,deck.top);
  return exitResonance(j);
}
export async function underLooseBoard(j:ArchNative){
  await j.walk(8.4,.22);await j.drive([],8);
  await j.hop(R,0,19,29);
  const above=await readArch(j.page);
  expect(above).toMatchObject({room:arch,feet:11,ground:true,...dry});
  expect(above.x).toBeGreaterThan(11.35);expect(above.x).toBeLessThan(17.65);
  await j.drive([D,J],1);await j.drive([],30);
  expect(await readArch(j.page)).toMatchObject({room:arch,feet:14,ground:true,...dry});
}
