import {installPureObservers} from './preview-source-observers';
/** Card 203: genuine old drying room Continue and physical vertical secret route. */
import {expect,type Page} from '@playwright/test';
import type {Play} from '../../src/game/play';
import type {Game} from '../../src/game/game';
import type {SaveData} from '../../src/game/save';
import type {AdjacentCells} from '../../src/gfx/adjacent-cells';
import {bootRigger} from './rigger-native';
import {dryTrackWalk,dropTrack,continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {sixFine,sixHop} from './pamir-track-six-native';
import {D,J,R,L,U,T,trackTenRead,untilTen} from './pamir-track-ten-native';
export {D,J,R,L,U,T};
export const DRY='v_mill_drying',LINEN='v_linen',ROOF='v_roof',CLUTCH='mill_clutch',BRAKE='mill_brake',DISCOVER='design:discover_v_linen';
export const millFlags={[CLUTCH]:1,[BRAKE]:1},millVisits=['v_pass','v_mill_store','v_mill_sluice','v_mill_counterweight','v_mill_drive',DRY];
export const linenFaces={dry:[13,17,4,1],lower:[43,33,4,1],linenRoof:[13,0,4,1],oldRoof:[133,33,4,1]} as const;
type W=Window&{__game:Game};
export async function oldDrying(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:DRY,saveId:DRY,abilities:['double'],bosses:[],visited:millVisits,flags:millFlags,...extra});await j.boot();return j;
}
export async function oldLinen(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:LINEN,saveId:LINEN,abilities:['double'],bosses:[],visited:[...millVisits,LINEN],flags:millFlags,...extra});await j.boot();return j;
}
export async function oldRoofLinen(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:ROOF,saveId:ROOF,abilities:['double'],bosses:[],visited:[...millVisits,ROOF],flags:millFlags,...extra});await j.boot();return j;
}
export async function linenState(page:Page){
 const s=await trackTenRead(page);
 await installPureObservers(page);const ext=await page.evaluate(async()=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,q=p.player,a=(p as unknown as {adjacent:AdjacentCells}).adjacent;
  const mapPath='/__pamir_e2e_pure_observers.js',worldPath='/__pamir_e2e_pure_observers.js';
  const [m,w]=await Promise.all([import(/* @vite-ignore */ mapPath),import(/* @vite-ignore */ worldPath)]) as [typeof import('../../src/ui/worldmap'),typeof import('../../src/world/world')];
  const linen=w.getRoom('v_linen');

  const margin=a?.margin(false,p.save.visited,f=>p.ents.some(e=>'flag'in e&&e.flag===f&&'isOpen'in e&&(e as unknown as {isOpen(p:Play):boolean}).isOpen(p)),q.cx,q.cy);
  return {mapKnown:linen?m.known(p,linen):null,rawFlags:{...p.save.flags},secret:!!p.def.secret,rawSlot:localStorage.getItem('expedition4:pamir_shadow_slot_0'),
   margin:margin?{x:margin.x,y:margin.y}:null,
   markers:p.ents.filter(e=>'to'in e&&(e.to==='v_linen'||e.to==='v_roof'||e.to==='v_mill_drying')).map(e=>{const m=e as unknown as {to:string;exitShown:boolean;available?:(p:Play)=>boolean};return {to:m.to,available:m.available?.(p)??true,shown:m.exitShown??false};}),
   roomHasSave:(p.def.ents??[]).some(e=>e.type==='save')};
 });
 return {...s,...ext};
}
export async function dryingToRoof(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await untilTen(j,[R],s=>s.x>=12.25,110,h,1);await h([],2);await untilTen(j,[],s=>s.ground&&s.f===34,110,h,1);
 await sixFine(j,13.5,34,h);
 for(const f of [31,28,25,22,20])await sixHop(j,14.5,f,h);
}
export async function enterLinen(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await h([],3);await untilTen(j,[J],s=>s.room===LINEN,120,h,1);await h([],45);
 expect(await trackTenRead(j.page)).toMatchObject({room:LINEN,f:31,ground:true,hp:5,clip:false,deaths:0});
}
export async function linenPickup(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,49.5,31,h);await sixHop(j,49.5,29,h);await h([],2);
 await untilTen(j,[J],s=>s.f<=26.95,45,h,1);await untilTen(j,[L,J],s=>s.x<=45.5,60,h,1);await h([],2);
 await untilTen(j,[],s=>s.ground&&s.f===27,100,h,1);await sixFine(j,44.5,27,h);
}
export async function linenPickupToBottom(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await untilTen(j,[L],s=>s.x<=37.5,100,h,1);await h([],2);await untilTen(j,[],s=>s.ground&&s.f===31,100,h,1);await sixFine(j,44.5,31,h);
}
export async function exitDrying(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await h([],3);await h([D,J],2);await untilTen(j,[],s=>s.room===DRY,120,h,1);await h([],45);
 expect(await trackTenRead(j.page)).toMatchObject({room:DRY,f:20,ground:true,hp:5,clip:false,deaths:0});
}
export async function dryingReturn(j:TrackNative){
 for(const f of [22,25,28,31])await dropTrack(j,DRY,f);
 await dryTrackWalk(j,DRY,13.5,31);await dropTrack(j,DRY,34);
}
export async function linenBottomToUpper(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,14.5,31,h);await sixHop(j,14.5,30,h);
 for(const f of [27,24,21,18,15,12,9,6,3])await sixHop(j,14.5,f,h);
}
export async function exitUpperRoof(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await h([],3);await untilTen(j,[J],s=>s.room===ROOF,120,h,1);await h([],45);
 expect(await trackTenRead(j.page)).toMatchObject({room:ROOF,f:32,ground:true,hp:5,clip:false,deaths:0});
}
export async function roofLinenRest(j:TrackNative){
 const h=continuousTrackKeys(j);await sixFine(j,134.5,32,h);for(const f of [29,26,23,20,17,14,11])await sixHop(j,134.5,f,h);await sixFine(j,140.5,11,h);
}
export async function roofRestToLinen(j:TrackNative){
 const h=continuousTrackKeys(j);await sixFine(j,134.5,11,h);for(const f of [14,17,20,23,26,29,32])await dropTrack(j,ROOF,f);
}
export async function enterLinenFromRoof(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,134.5,32,h);await h([],3);await h([D,J],2);await untilTen(j,[],s=>s.room===LINEN,120,h,1);await h([],45);
 expect(await trackTenRead(j.page)).toMatchObject({room:LINEN,f:3,ground:true,hp:5,clip:false,deaths:0});
}
export async function linenUpperToBottom(j:TrackNative){
 for(const f of [6,9,12,15,18,21,24,27,30])await dropTrack(j,LINEN,f);await dryTrackWalk(j,LINEN,44.5,31);
}
export async function linenHighToBottom(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await untilTen(j,[R],s=>s.x>=22.5,100,h,1);await h([],2);
 await untilTen(j,[],s=>s.ground&&s.f===31,120,h,1);await sixFine(j,44.5,31,h);
}
export async function linenDryArchiveRoofMouth(j:TrackNative){
 // Native Roof authored archive start on right dry f32, same support as new mouth.
 await dryTrackWalk(j,ROOF,134.5,32);
}
export async function linenFine(j:TrackNative,x:number,f:number,h:Stroke){return sixFine(j,x,f,h);}
export async function linenHop(j:TrackNative,x:number,f:number,h:Stroke){return sixHop(j,x,f,h);}

type ClothSolid={x:number;y:number;w:number;dx:number;dy:number;active:boolean;oneWay:boolean};
type ClothActor={phase:string;nearStage:string;farPhase:string;nearSolid:ClothSolid;farSolid:ClothSolid;loaded:boolean;clapWitness:boolean;farWitness:boolean;doubleWitness:boolean;earned:boolean};
export async function linenTrialRead(page:Page){
 const s=await trackTenRead(page);
 const ext=await page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play,q=p.player;
  const a=p.ents.find(e=>'nearSolid'in e&&'farSolid'in e&&'clapWitness'in e) as unknown as ClothActor|undefined;
  const skin=(s:ClothSolid)=>({x:s.x/16,f:s.y/16,w:s.w/16,dx:s.dx,dy:s.dy,active:s.active,oneWay:s.oneWay,
    on:q.onGround&&q.body.vy>=0&&q.bottom===s.y&&q.x+q.body.w>s.x&&q.x<s.x+s.w});
  return {doubleAvail:q.doubleAvail,actor:a?{phase:a.phase,nearStage:a.nearStage,farPhase:a.farPhase,loaded:a.loaded,clapWitness:a.clapWitness,farWitness:a.farWitness,doubleWitness:a.doubleWitness,earned:a.earned,near:skin(a.nearSolid),far:skin(a.farSolid)}:null};
 });
 return {...s,...ext};
}
export type LinenTrialState=Awaited<ReturnType<typeof linenTrialRead>>;
export async function untilCloth(j:TrackNative,h:Stroke,keys:string[],want:(s:LinenTrialState)=>boolean,cap:number){
 let s=await linenTrialRead(j.page);
 for(let t=0;t<cap&&!want(s);t++){await h(keys,1);s=await linenTrialRead(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
async function fineOnCloth(j:TrackNative,h:Stroke,x:number,which:'near'|'far'){
 for(let t=0;t<240;t++){
  const s=await linenTrialRead(j.page),dx=x-s.x;
  if(Math.abs(dx)<.15&&s.actor?.[which].on){
   await h([],4);const end=await linenTrialRead(j.page);expect(end.actor?.[which].on).toBe(true);expect(Math.abs(end.x-x)).toBeLessThan(.6);return end;
  }
  await h(Math.abs(dx)<.15?[]:dx>0?[R]:[L],1);
 }
 throw Error('Actual fabric fine '+JSON.stringify(await linenTrialRead(j.page)));
}
async function jumpOnCloth(j:TrackNative,h:Stroke,x:number,which:'near'|'far'){
 await h([],2);
 for(let t=0;t<100;t++){
  const s=await linenTrialRead(j.page),dx=x-s.x;
  if(t>0&&Math.abs(dx)<.15&&s.actor?.[which].on){await h([],4);expect((await linenTrialRead(j.page)).actor?.[which].on).toBe(true);return;}
  await h([...(Math.abs(dx)<.15?[]:dx>0?[R]:[L]),...(t<24?[J]:[])],1);
 }
 throw Error('Actual fabric jump '+JSON.stringify(await linenTrialRead(j.page)));
}
export async function linenLoad(j:TrackNative,h:Stroke,witness?:(s:string)=>Promise<unknown>,earlyLeave=false){
 await h([],4);await h([U],1);await h([],1);expect((await linenTrialRead(j.page)).actor).toMatchObject({phase:'held',loaded:false});
 if(witness)await witness('actual-picked-bundle');
 await sixFine(j,41.5,27,h);await jumpOnCloth(j,h,36.5,'near');
 await h([U],1);await h([],1);expect((await linenTrialRead(j.page)).actor).toMatchObject({phase:'loaded',loaded:true,nearStage:'sagging',near:{on:true}});
 if(earlyLeave){
  await untilTen(j,[R],s=>s.x>=39.5,90,h,1);await h([],35);let landed=await linenTrialRead(j.page);
  if(landed.f===29){await h([D,J],1);await h([],2);landed=await untilCloth(j,h,[],s=>s.ground&&s.f===31,90);}
  expect(landed).toMatchObject({ground:true,f:31,hp:5});
  const missed=await untilCloth(j,h,[],s=>s.actor?.nearStage==='settled',100);
  expect(missed.actor).toMatchObject({phase:'miss',loaded:true,clapWitness:false});
  if(witness)await witness('actual-early-departure-no-clap');
  await recoverLoaded(j,h);await h([U],1);await h([],1);
  expect((await linenTrialRead(j.page)).actor).toMatchObject({phase:'loaded',loaded:true,clapWitness:false});
 }
 const sag=await untilCloth(j,h,[],s=>s.actor?.nearStage==='clap',30);
 // Initial load sags 2 tiles; a genuine settled re-clap sags 8px, with the actual first flap ripple.
 expect(Math.abs(sag.actor!.near.f*16-(earlyLeave?24*16+8:28*16))).toBeLessThanOrEqual(3);
 if(witness)await witness('actual-loaded-sag-and-clap');
 const settled=await untilCloth(j,h,[],s=>s.actor?.phase==='ready',100);expect(settled.actor).toMatchObject({nearStage:'settled',clapWitness:true,near:{f:24,on:true}});
 if(witness)await witness('actual-settled-near');
}
export async function linenBoardFar(j:TrackNative,h:Stroke,witness?:(s:string)=>Promise<unknown>){
 await fineOnCloth(j,h,30.5,'near');await jumpOnCloth(j,h,26.5,'far');
 expect((await linenTrialRead(j.page)).actor).toMatchObject({phase:'far',farWitness:true});
 await fineOnCloth(j,h,24.5,'far');
 if(witness)await witness('actual-far-moving-loaded');
}
export async function linenCrest(j:TrackNative,h:Stroke,witness?:(s:string)=>Promise<unknown>){
 const crest=await untilCloth(j,h,[],s=>s.actor?.farPhase==='crest'&&s.actor.far.f===22&&s.actor.far.on,140);
 expect(crest.actor).toMatchObject({phase:'far',farWitness:true,nearStage:'settled'});if(witness)await witness('actual-crest-far');
 await h([J],22);await h([],1);expect(await linenTrialRead(j.page)).toMatchObject({doubleAvail:true,actor:{phase:'launch'}});
 await h([J],1);expect(await linenTrialRead(j.page)).toMatchObject({doubleAvail:false,actor:{phase:'double',doubleWitness:true}});
 await untilTen(j,[J],s=>s.f<=15.95,40,h,1);if(witness)await witness('actual-native-double');
 await untilTen(j,[L,J],s=>s.x<=20.5,70,h,1);await untilTen(j,[J],s=>s.ground&&s.f===16&&s.vy>=0,100,h,1);
 await sixFine(j,20.5,16,h);expect((await linenTrialRead(j.page)).actor).toMatchObject({phase:'landed',earned:false,clapWitness:true,farWitness:true,doubleWitness:true});
 if(witness)await witness('actual-unearned-map-perch');await h([],3);
}

export async function recoverLoaded(j:TrackNative,h:Stroke){
 const before=await linenTrialRead(j.page);
 if(before.f!==31){await h([D,J],1);await h([],2);await untilCloth(j,h,[D,J],s=>s.ground&&s.f===31,100);await h([],2);}
 await sixFine(j,28.5,31,h);await sixHop(j,28.5,28,h);await sixHop(j,28.5,26,h);
 await jumpOnCloth(j,h,31.5,'near');await fineOnCloth(j,h,31.5,'near');
 const after=await linenTrialRead(j.page);
 expect(after.actor).toMatchObject({phase:'miss',loaded:true,near:{on:true,f:24}});
 expect(after.roomTime-before.roomTime).toBeLessThan(240);
 console.log('Actual loaded retry',JSON.stringify({ticks:after.roomTime-before.roomTime,x:after.x,f:after.f,clap:after.actor!.clapWitness}));
}
export async function linenMissFromFar(j:TrackNative,h:Stroke,mode:'trough'|'early-double',witness?:(s:string)=>Promise<unknown>){
 const target=mode==='trough'?'trough':'crest';
 await untilCloth(j,h,[],s=>s.actor?.farPhase===target&&s.actor.far.on,150);
 if(witness)await witness('actual-'+mode+'-launch');
 await h([J],mode==='trough'?22:9);await h([],1);await h([J],1);
 expect((await linenTrialRead(j.page)).actor).toMatchObject({phase:'miss',loaded:true,clapWitness:true,earned:false});
 await untilTen(j,[L,J],s=>s.x<=22.5,75,h,1);await h([],2);await untilTen(j,[],s=>s.ground&&s.f===31,120,h,1);
 if(witness)await witness('actual-'+mode+'-catch');
 await recoverLoaded(j,h);await h([U],1);await h([],1);expect((await linenTrialRead(j.page)).actor).toMatchObject({phase:'ready',loaded:true,clapWitness:true});
}

export async function linenHighToRoof(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,18.5,16,h);await sixHop(j,15.5,15,h);await sixFine(j,14.5,15,h);
 for(const f of [12,9,6,3])await sixHop(j,14.5,f,h);
}
