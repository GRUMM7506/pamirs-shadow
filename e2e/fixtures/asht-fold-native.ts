/** 137: native Continue, actual room seams and keyboard; no mutations of gameplay state. */
import {expect,type Page} from '@playwright/test';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Khurshed} from '../../src/game/entities/bosses3';
import type {DialogModal} from '../../src/ui/dialog';
import {downPasture,returnPasture} from './asht-camp-native';
import {descendPastureHatch,enterOrchard,orchardBackToHatch,orchardDownFromFork,orchardHop,orchardLowerBench,orchardUpperFork,returnOrchard,toPastureOrchardHatch} from './asht-orchard-native';
import {orchard,type PastureNative} from './asht-pasture-native';
import {healthy,pasture} from './asht-trail-native';
import {D,J,L,R,U} from './well-native';

export const fold='a_fold',wool='a_wool',davlatRoom='p_kishlak';
export const khurshed='khurshed',victory='boss:khurshed',foldLamb='lamb:fold',foldShard='heart:a_fold:3,14';
export const invite='asht_brother_invited',answer='asht_brother_answered';
type W=Window&{__game:Game};
type Reward=Play['ents'][number]&{key:string;poolRevealed?:(p:Play)=>boolean};
type Gate=Play['ents'][number]&{flag:string;open:number;solid:{active:boolean}};
type Menu={sp?:object;stops?:{id:string}[];sel?:number;items?:(p:Play)=>string[]};

export const foldRead=(page:Page,render=false)=>page.evaluate(({tile,stone,khurshed,fold,wool,shard,render})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
  if(render)g.render(1);
  const live=p.ents.filter(e=>!e.dead);
  const boss=live.find(e=>'bossId'in e&&e.bossId===khurshed) as Khurshed|undefined;
  const r=live.find(e=>'key'in e&&e.key===shard) as Reward|undefined;
  const reward=()=>{
    if(!r)return null;
    const c=new OffscreenCanvas(128,112).getContext('2d')!;
    let glow=0;
    r.lights(new Proxy(p,{get:(t,k)=>k==='lightLayer'?{add:()=>{glow++;}}:Reflect.get(t,k,t)}));
    r.render(c as unknown as CanvasRenderingContext2D,p,64,56);
    return {x:r.cx/tile,y:r.cy/tile,allowed:r.poolRevealed?.(p)??true,glow,
      paint:c.getImageData(0,0,128,112).data.some((n,i)=>i%4===3&&n>0)};
  };
  const modal=(p.modal as DialogModal|null)?.script?p.modal as DialogModal:null;
  const menu=p.modal as Menu|null;
  const preview=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
  const gates=live.filter(e=>'flag'in e&&'open'in e&&'solid'in e) as Gate[];
  return {room:p.def.id,x:z.cx/tile,y:z.cy/tile,feet:z.bottom/tile,ground:z.onGround,wet:z.inWater,hp:p.hp,air:z.air,
    deaths:p.save.deaths,coins:p.save.coins,shards:p.save.heartShards,abilities:p.save.abilities,
    visits:p.save.visited,flags:p.save.flags,bosses:p.save.bosses,collected:p.save.collected,checkpoint:p.save.saveId,
    introLine:p.bossIntro?.sub??null,flashes:g.settings.flashes,shake:g.settings.shake,actualShake:p.cam.shakeEnabled,
    hidden:p.def.secret===true,preview,lighting:p.lighting,sense:p.save.equipped.includes('sense'),
    senseGlints:p.parts.life.reduce((n,life,i)=>n+(life>0&&p.parts.colors[p.parts.col[i]!]=== '#7dffb0'?1:0),0),
    woolRock:p.def.id===fold&&[13,14,15,16].every(x=>p.map.get(x,16)===stone),
    woolHatchClosed:p.def.id===fold?p.map.solids.find(s=>!s.oneWay&&s.x===13*tile&&s.y===16*tile&&s.w===4*tile&&s.h===tile)?.active??null:null,
    woolVisit:p.save.visited.includes(wool),
    boss:boss?{x:boss.cx/tile,y:boss.cy/tile,feet:(boss.y+boss.h)/tile,face:boss.facing,awake:boss.awake,
      intro:boss.introT,phase:boss.phase,hp:boss.hp,max:boss.maxHp,move:boss.state,t:boss.stateT,tell:boss.windup,
      retort:boss.retortT,dying:boss.dyingT,active:p.bossActive===boss}:null,
    locked:p.lockedDoors,cameraLocked:!!p.cam.lock,difficulty:p.save.difficulty,
    gates:gates.map(e=>({flag:e.flag,x:e.x/tile,open:e.open,solid:e.solid.active})),
    people:live.flatMap(e=>'id'in e&&(e.id===khurshed||e.id==='chopon'||e.id==='umed')?
      [{id:e.id,x:e.cx/tile,feet:(e.y+e.h)/tile}]:[]),
    lambs:live.flatMap(e=>'found'in e&&'id'in e&&e.id==='fold'?[{x:e.cx/tile,feet:(e.y+e.h)/tile}]:[]),
    reward:render?reward():null,
    dialogue:modal?{i:modal.i,shown:modal.shown,full:modal.lines[modal.i]?.join(' ').length??0,lines:modal.script.map(l=>l.text)}:null,
    toast:p.toast?.raw??p.toast?.text??null,
    savepoints:live.flatMap(e=>'saveId'in e&&'sitting'in e?[{id:e.saveId,x:e.cx/tile,feet:(e.y+e.h)/tile,sitting:e.sitting}]:[]),
    teaItems:menu?.sp?menu.items?.(p)??[]:[],stops:menu?.stops?.map(d=>d.id)??[],selection:menu?.sel??null};
},{tile:TILE,stone:T.SOLID,khurshed,fold,wool,shard:foldShard,render});
export type FoldState=Awaited<ReturnType<typeof foldRead>>;

export async function foldUntil(j:PastureNative,keys:string[],ok:(s:FoldState)=>boolean,label:string,limit=120,batch=2){
  for(let i=0;i<=limit;i+=batch){
    const s=await foldRead(j.page);
    if(ok(s))return s;
    await j.drive(keys,batch);
  }
  throw Error(label+' '+JSON.stringify(await foldRead(j.page)));
}

export async function orchardToFoldMouth(j:PastureNative,deaths=0){
  await orchardLowerBench(j);await orchardUpperFork(j,'west');
  await orchardHop(j,orchard,20.5,17.5,13);
  await orchardHop(j,orchard,17.5,16.5,10);
  await orchardHop(j,orchard,16.5,13.5,8);
  await j.walk(2.2,.24);await j.drive([],16);
  expect(await foldRead(j.page)).toMatchObject({room:orchard,feet:11,...healthy,deaths});
}
export async function foldFromCamp(j:PastureNative,deaths=0){
  if(deaths===0){
    await returnPasture(j);await downPasture(j);
    await toPastureOrchardHatch(j);await enterOrchard(j);
  }else{
    // The body and slot are unchanged after death; allow the asserted new
    // death count in the same ordinary path rather than resetting it.
    j={...j,stand:async(room:string,bottom:number)=>{
      const state=await j.state();
      expect(state).toMatchObject({room,bottom,hp:5,deaths,grounded:true,wet:false,air:600});
      return state;
    }};
    await foldUntil(j,[R],s=>s.room===pasture,'physical retry leaves saved Camp',400);
    await j.walk(45.5,.23);await j.drive([],20);
    for(const f of [16,19,22,25]){
      await j.drive([],2);await j.drive([D,J],2);
      await foldUntil(j,[],s=>s.ground&&s.feet===f,'descend old Pasture shelf '+f,75);
    }
    await j.walk(51.5,.23);await j.drive([],18);
    await toPastureOrchardHatch(j);
    await foldUntil(j,[J],s=>s.room===orchard,'actual Orchard retry roof jump',65);await j.drive([],12);
    expect(await foldRead(j.page)).toMatchObject({room:orchard,...healthy,deaths,feet:49});
  }
  await orchardToFoldMouth(j,deaths);await enterFold(j,deaths);
}
export async function enterFold(j:PastureNative,deaths=0){
  await foldUntil(j,[L],s=>s.room===fold,'actual d391 entrance from Orchard');
  await j.drive([],16);
  expect(await foldRead(j.page,true)).toMatchObject({room:fold,...healthy,deaths,feet:11});
}
export async function backToOrchard(j:PastureNative){
  await foldUntil(j,[R],s=>s.room===orchard,'actual d393 exit back to Orchard',370);
  await j.drive([],16);
  expect(await foldRead(j.page,true)).toMatchObject({room:orchard,...healthy,feet:11});
}
export async function leaveFoldArena(j:PastureNative){
  await orchardHop(j,fold,95.5,97.5,13);
  await orchardHop(j,fold,98.5,101.5,11);
  await backToOrchard(j);
}
export async function returnCampFromOrchard(j:PastureNative){
  await orchardHop(j,orchard,6.5,10.5,8);
  await j.walk(16.8,.22);await j.drive([],20);
  expect(await foldRead(j.page)).toMatchObject({room:orchard,...healthy,feet:10});
  await j.drive([D,J],2);
  await foldUntil(j,[],s=>s.ground&&s.feet===13,'leave the separate Orchard upper route',65);
  await j.walk(21.5,.23);await j.drive([],18);
  expect(await foldRead(j.page)).toMatchObject({room:orchard,...healthy,feet:14});
  await j.walk(36.5,.24);await j.drive([],9);
  await orchardDownFromFork(j);await orchardBackToHatch(j);await returnOrchard(j);await descendPastureHatch(j);
  await orchardHop(j,pasture,45.5,40.5,11);
  await foldUntil(j,[L],s=>s.room==='a_camp','old dry return to the Camp samovar',530,4);
  await j.drive([],18);
  expect(await foldRead(j.page)).toMatchObject({room:'a_camp',...healthy,feet:11});
}

export async function talkAt(j:PastureNative,id:string){
  const {people}=await foldRead(j.page);
  const who=people.find(o=>o.id===id);
  expect(who).toBeDefined();
  await j.walk(who!.x,.23);await j.drive([],10);await j.drive([U],1);
  const s=await foldUntil(j,[],a=>a.dialogue!==null,'natural dialogue with '+id,75,3);
  return s.dialogue!;
}
export async function finishFoldTalk(j:PastureNative,finalUnconfirmed=false){
  for(let i=0;i<70;i++){
    await j.drive([],12);
    const d=(await foldRead(j.page)).dialogue;
    if(!d){expect(finalUnconfirmed,'final line must still be live').toBe(false);return;}
    if(finalUnconfirmed&&d.i===d.lines.length-1&&d.shown>=d.full)return;
    await j.drive(['Enter'],1);
  }
  throw Error('Native dialogue did not reach its final line');
}
export async function teaTravel(j:PastureNative,want:string){
  const here=await foldRead(j.page);
  const sp=here.savepoints.find(o=>o.id===here.room)!;
  expect(sp).toBeDefined();
  await j.walk(sp.x,.21);await j.drive([],9);await j.drive([U],1);
  const tea=await foldUntil(j,[],a=>a.teaItems.includes('В путь'),'require a real visited-teahouse travel menu',90,3);
  await j.drive([],15);
  for(let i=tea.selection!;i<tea.teaItems.indexOf('В путь');i++){await j.drive([D],1);await j.drive([],2);}
  await j.drive(['Enter'],1);
  const travel=await foldUntil(j,[],s=>s.stops.includes(want),'show the actual visited destination '+want,85,3);
  const delta=travel.stops.indexOf(want)-travel.selection!;
  await j.drive([],14);
  for(let i=0;i<Math.abs(delta);i++){await j.drive([delta>0?D:U],1);await j.drive([],2);}
  expect((await foldRead(j.page)).stops[(await foldRead(j.page)).selection!]).toBe(want);
  await j.drive(['Enter'],1);await j.drive([],30);
  expect(await foldRead(j.page)).toMatchObject({room:want,checkpoint:want,...healthy});
}
