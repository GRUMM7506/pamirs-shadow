import {installPureObservers} from './preview-source-observers';
/** Card206 actual historical Continue and real physical input. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {AdjacentCells} from '../../src/gfx/adjacent-cells';
import {bootRigger} from './rigger-native';
import {continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {sixFine,sixHop} from './pamir-track-six-native';
import {trackTenRead,untilTen,D,J,L,R,U} from './pamir-track-ten-native';
export {D,J,L,R,U};
export const PIVOT='r_measure_pivot',COIN='r_coin',SCALE='k_scale',DISCOVER='design:discover_r_coin',ENTRY='all:sogd_public:open,design:lift,r_measure_left,r_measure_right';
export const four=['sogd_public:open','design:lift','r_measure_left','r_measure_right'] as const;
export const flags={r_threshold_witnessed:1,r_threshold_lifted:1,'temple:open':1,r_sogd_rail:1,'q:market_measure':1,...Object.fromEntries(four.map(k=>[k,1]))};
export const visits=['l_cave','r_hall1','r_sogd_daylight','r_measure_workshop',PIVOT];
export const F={pivot:[0,6,1,5],east:[59,23,1,5],west:[0,6,1,5],scale:[29,108,1,5]} as const;
type W=Window&{__game:Game};
export async function coinBoot(page:Page,room=PIVOT,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room,saveId:room,abilities:[],visited:room===PIVOT?visits:[...visits,COIN],flags,...extra});await j.boot();return j;
}
export async function coinState(page:Page){
 const s=await trackTenRead(page);
 await installPureObservers(page);const e=await page.evaluate(async()=>{
  const p=(window as unknown as W).__game.scene as Play,q=p.player;
  const mp='/__pamir_e2e_pure_observers.js',wp='/__pamir_e2e_pure_observers.js';
  const [m,w]=await Promise.all([import(/* @vite-ignore */ mp),import(/* @vite-ignore */ wp)]) as [typeof import('../../src/ui/worldmap'),typeof import('../../src/world/world')];
  const room=w.getRoom('r_coin'),adj=(p as unknown as {adjacent:AdjacentCells}).adjacent;
  const margin=adj?.margin(false,p.save.visited,f=>p.ents.some(e=>'flag'in e&&e.flag===f&&'isOpen'in e&&(e as unknown as {isOpen(p:Play):boolean}).isOpen(p)),q.cx,q.cy);
  const actor=p.ents.find(e=>'cagePhase'in e&&'carriedX'in e) as unknown as {phase:string;cagePhase:string;checked:readonly boolean[];loaded:boolean;carriedX:number;carriedY:number;alignedWitness:boolean;launchWitness:boolean;earned:boolean;cage:{x:number;y:number;w:number;dx?:number;dy?:number;active:boolean;oneWay?:boolean}}|undefined;
  return {actor:actor?{phase:actor.phase,cagePhase:actor.cagePhase,checked:[...actor.checked],loaded:actor.loaded,carriedX:actor.carriedX,carriedY:actor.carriedY,alignedWitness:actor.alignedWitness,launchWitness:actor.launchWitness,earned:actor.earned,cage:{...actor.cage},rider:q.bottom===actor.cage.y&&q.x+q.body.w>actor.cage.x&&q.x<actor.cage.x+actor.cage.w}:null,
   mapKnown:room?m.known(p,room):null,mapRoom:room?.id??null,mapRoomSecret:room?.secret??false,secret:p.def.secret===true,margin:margin?{x:margin.x,y:margin.y}:null,
   platformDx:q.platformDx,markers:p.ents.filter(e=>'to'in e&&e.to==='r_coin').length,
   pin:p.ents.filter(e=>'part'in e&&e.part==='pin').length};
 });return {...s,...e};
}
export const settle=(j:TrackNative,h:Stroke,f:number,n=120)=>untilTen(j,[],s=>s.ground&&!s.wet&&s.f===f,n,h,1);
export async function coinDrop(j:TrackNative,h:Stroke,f:number){await h([],2);await h(['ArrowDown',J],1);await settle(j,h,f);}
export async function pivotRise(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await untilTen(j,[L],s=>s.x<=22.5,320,h,3);await settle(j,h,38);await sixFine(j,22.5,38,h);
 await sixHop(j,21.5,35,h);for(const f of [32,29,26,23,20,17,14,11])await sixHop(j,22.5,f,h);
 await sixFine(j,7.5,11,h);
}
export async function pivotToCoin(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await untilTen(j,[L],s=>s.room===COIN,200,h,1);await h([],25);
 expect(await trackTenRead(j.page)).toMatchObject({room:COIN,f:28,ground:true,hp:5,wet:false,clip:false,deaths:0});await sixFine(j,54.5,28,h);
}
export async function coinToPivot(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await untilTen(j,[R],s=>s.room===PIVOT,250,h,1);await h([],25);
 expect(await trackTenRead(j.page)).toMatchObject({room:PIVOT,f:11,ground:true,hp:5,wet:false,clip:false,deaths:0});await sixFine(j,7.5,11,h);
}
export async function coinWest(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,30.5,28,h);await untilTen(j,[L],s=>s.x<=24.5,120,h,1);await settle(j,h,31);
 await sixFine(j,5.5,31,h);for(const f of [29,26,23,20,17,14,11])await sixHop(j,5.5,f,h);
 await sixFine(j,5.5,11,h);
}
export async function coinToScale(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await untilTen(j,[L],s=>s.room===SCALE,180,h,1);await h([],25);expect(await trackTenRead(j.page)).toMatchObject({room:SCALE,f:113,ground:true,hp:5,wet:false,clip:false,deaths:0});await sixFine(j,25.5,113,h);
}
export async function scaleToCoin(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await untilTen(j,[R],s=>s.room===COIN,180,h,1);await h([],25);expect(await trackTenRead(j.page)).toMatchObject({room:COIN,f:11,ground:true,hp:5,wet:false,clip:false,deaths:0});await sixFine(j,5.5,11,h);
}
export async function coinEast(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,5.5,11,h);for(const f of [14,17,20,23,26,29,31])await coinDrop(j,h,f);
 await sixFine(j,27.5,31,h);await sixHop(j,27.5,29,h);await sixHop(j,31.5,28,h);await sixFine(j,54.5,28,h);
}

export const scaleFlags={'sogd_public:open':1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,fann_echo_addressed:1,'design:lift':1};
export const scaleVisits=['l_cave','r_sogd_names','k_fann_drain','k_siphon','k_bellows','k_bucket','k_lift',SCALE];
export async function untilCoin(j:TrackNative,h:Stroke,keys:string[],want:(s:Awaited<ReturnType<typeof coinState>>)=>boolean,n=180){
 let s=await coinState(j.page);for(let t=0;t<n&&!want(s);t++){await h(keys,1);s=await coinState(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export async function coinRetry(j:TrackNative,h:Stroke){
 await settle(j,h,31);const begin=await trackTenRead(j.page);
 await sixFine(j,26.5,31,h);await sixHop(j,26.5,29,h);await untilCoin(j,h,[],s=>s.actor?.cagePhase==='rest',150);await sixHop(j,25.5,26,h);await sixFine(j,24.5,26,h);
 const s=await coinState(j.page);expect(s).toMatchObject({room:COIN,f:26,ground:true,hp:5,actor:{phase:'miss',loaded:true,cagePhase:'rest',rider:true}});
 expect(s.roomTime-begin.roomTime).toBeLessThan(285);console.log('Actual loaded cage retry ticks',s.roomTime-begin.roomTime);
}
export async function coinMeasures(j:TrackNative,h:Stroke){
 for(const [x,expected] of [[39.5,[true,false]],[44.5,[true,true]]] as const){
  await sixFine(j,x,28,h);await h([U],1);await h([],4);expect((await coinState(j.page)).actor?.checked).toEqual(expected);
 }
 await sixFine(j,32.5,28,h);await h([U],1);await h([],4);expect((await coinState(j.page)).actor).toMatchObject({phase:'held',loaded:false});
 await sixFine(j,29.5,28,h);await sixHop(j,25.5,26,h);await sixFine(j,24.5,26,h);
 expect((await coinState(j.page)).actor).toMatchObject({phase:'held',rider:true,cagePhase:'rest'});
}
export async function coinLift(j:TrackNative,h:Stroke,when:'early'|'late'|'exact',atCrest?:()=>Promise<unknown>){
 await h([],2);await h([U],1);await h([],1);
 expect((await coinState(j.page)).actor).toMatchObject({phase:'riding',loaded:true,cagePhase:'rising'});
 let s=await untilCoin(j,h,[],s=>when==='exact'?s.actor?.cagePhase==='aligned':(when==='early'?s.actor?.cagePhase==='rising'&&s.actor.cage.y<=23*16:s.actor?.cagePhase==='falling'&&s.actor.cage.y>=23*16),160);
 if(when==='exact'){
  expect(s.actor).toMatchObject({phase:'riding',alignedWitness:true,rider:true,cagePhase:'aligned'});expect(s.actor!.carriedX).toBeGreaterThanOrEqual(96);expect(s.actor!.carriedY).toBeGreaterThanOrEqual(64);
 }else expect(s.actor?.rider).toBe(true);
 if(when==='exact'){if(atCrest)await atCrest();await sixHop(j,11.5,18,h);s=await coinState(j.page);}
 else{await h([L,J],1);await h([L,J],22);s=await untilCoin(j,h,[L],s=>s.ground&&s.vy>=0&&s.f===31,150);}
 await h([],5);
 if(when==='exact'){expect((await coinState(j.page)).actor).toMatchObject({phase:'landed',launchWitness:true});await sixFine(j,10.5,18,h);}
 else expect((await coinState(j.page)).actor).toMatchObject({phase:'miss',loaded:true,earned:false});
 return s;
}
/** Actual old native middle platform; read-only solid and rider overlap. */
export async function scaleMiddle(page:Page){
 return page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play,q=p.player;
  const a=p.ents.find(e=>'ox'in e&&e.ox===13*16&&'oy'in e&&e.oy===158*16&&'period'in e&&e.period===1010) as unknown as {t:number;solid:{x:number;y:number;w:number;dy:number}}|undefined;
  if(!a)return null;return {t:a.t,deck:a.solid.y/16,dy:a.solid.dy,riding:q.bottom===a.solid.y&&q.x+q.body.w>a.solid.x&&q.x<a.solid.x+a.solid.w&&q.body.vy>=0,x:q.cx/16,f:q.bottom/16,ground:q.onGround,vx:q.body.vx,vy:q.body.vy,hp:p.hp,deaths:p.save.deaths};
 });
}
export async function untilMiddle(j:TrackNative,h:Stroke,keys:string[],want:(s:NonNullable<Awaited<ReturnType<typeof scaleMiddle>>>)=>boolean,n=1200){
 let s=await scaleMiddle(j.page);for(let t=0;t<n&&s&&!want(s);t++){await h(keys,1);s=await scaleMiddle(j.page);}
 expect(s&&want(s),JSON.stringify(s)).toBe(true);return s!;
}
export async function scaleBoard(j:TrackNative,h:Stroke,dir:'up'|'down'){
 await sixFine(j,18.8125,113,h);
 let fine=(await scaleMiddle(j.page))!;for(let i=0;i<180&&!(Math.abs(fine.x-18.8125)<=.0625&&Math.abs(fine.vx)<.05&&fine.ground);i++){await h(Math.abs(fine.x-18.8125)<=.0625?[]:fine.x<18.8125?[R]:[L],1);fine=(await scaleMiddle(j.page))!;}
 expect(Math.abs(fine.x-18.8125)<=.0625&&Math.abs(fine.vx)<.05&&fine.ground,JSON.stringify(fine)).toBe(true);
 // Wait one actual old periodic cycle if necessary, not merely any already-passed height.
 const start=await scaleMiddle(j.page);expect(start).not.toBeNull();
 const target=dir==='up'?230:737,delay=(target-start!.t%1010+1010)%1010;
 if(delay)await h([],delay);
 const approach=await scaleMiddle(j.page);console.log('Actual old Scale board approach',dir,approach);
 expect(approach!.t%1010).toBe(target);expect(approach!.f).toBe(113);expect(Math.abs(approach!.x-18.8125)).toBeLessThanOrEqual(.0625);
 expect(dir==='up'?approach!.dy<0:approach!.dy>0).toBe(true);
 let observed=approach!;for(let t=0;t<80&&observed.x>16.5;t++){await h([L],1);observed=(await scaleMiddle(j.page))!;console.log('Actual Scale falling trace',dir,JSON.stringify(observed));}
 const board=await untilMiddle(j,h,[],s=>s.riding,160);
 console.log('Actual old Scale reboard',dir,board);
 return untilMiddle(j,h,[],s=>s.riding&&s.deck===(dir==='up'?75:158),1200);
}
export async function scaleDisembark(j:TrackNative,h:Stroke,dir:'up'|'down'){
 let s=(await scaleMiddle(j.page))!;for(let t=0;t<120&&!(Math.abs(s.x-17.5)<.125&&Math.abs(s.vx)<=.45&&s.riding);t++){await h(Math.abs(s.x-17.5)<.125?[]:s.x<17.5?[R]:[L],1);s=(await scaleMiddle(j.page))!;}
 expect(s.riding&&Math.abs(s.x-17.5)<.125,JSON.stringify(s)).toBe(true);await h([],8);
 await untilMiddle(j,h,[],s=>s.riding&&(dir==='up'?s.dy<0&&s.deck<=116:s.dy>0&&s.deck>=110),1200);
 await h([R,J],1);await untilTen(j,[R,J],s=>s.x>=20.5,80,h,1);await settle(j,h,113);await sixFine(j,25.5,113,h);
}

export async function coinLedgeToWest(j:TrackNative,h:Stroke){
 await untilTen(j,[L],s=>s.x<=5.5,140,h,1);
 const s=await untilTen(j,[],s=>s.ground&&s.vy>=0&&s.f!==18,150,h,1);
 expect([17,20,23,26,29,31]).toContain(s.f);
 await sixFine(j,5.5,s.f,h);
 const fList=[31,29,26,23,20,17,14,11];
 for(const f of fList.slice(fList.indexOf(s.f)+1))await sixHop(j,5.5,f,h);
}
