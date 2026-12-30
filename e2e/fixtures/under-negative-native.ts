import {installPureObservers} from './preview-source-observers';
/** Card208 actual old legal Air and Frame paths, read-only native actor. */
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
export const AIR='k_fann_air',NEGATIVE='x_negative',FRAME='x_frame',HALL='x_hall',LATCH='k_fann_drain_latch',ENTRY='all:ab:double,k_fann_drain_latch',DISCOVER='design:discover_x_negative',OLDPASS='pass:k_root|x_drop@y19,-345';
export const flags={'sogd_public:open':1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,fann_echo_addressed:1,[LATCH]:1};
export const airVisits=['l_cave','r_sogd_names','k_fann_return','k_fann_drain',AIR],frameVisits=['k_root','x_drop',HALL,FRAME];
export const F={air:[119,6,1,5],west:[0,23,1,5],east:[59,6,1,5],frame:[30,6,1,5]} as const;
type W=Window&{__game:Game};
export async function negativeBoot(page:Page,room=AIR,extra:Partial<SaveData>={},star=false){
 if(star)await page.addInitScript(()=>{localStorage.setItem('expedition4:pamir_shadow_ach',JSON.stringify(['allstars']));localStorage.setItem('expedition4:pamir_shadow_skin','star');});
 const j=await bootRigger(page,{room,saveId:room,abilities:['double'],visited:room===AIR?airVisits:room===FRAME?frameVisits:[...airVisits,NEGATIVE],flags:room===FRAME?{...flags,[OLDPASS]:1}:flags,...extra});await j.boot();return j;
}
export async function negativeState(page:Page){
 const s=await trackTenRead(page);
 await installPureObservers(page);const e=await page.evaluate(async()=>{
  const p=(window as unknown as W).__game.scene as Play,q=p.player;
  const mp='/__pamir_e2e_pure_observers.js',wp='/__pamir_e2e_pure_observers.js';
  const [m,w]=await Promise.all([import(/* @vite-ignore */ mp),import(/* @vite-ignore */ wp)]) as [typeof import('../../src/ui/worldmap'),typeof import('../../src/world/world')];
  const room=w.getRoom('x_negative'),adj=(p as unknown as {adjacent:AdjacentCells}).adjacent;
  const margin=adj?.margin(false,p.save.visited,f=>p.ents.some(e=>'flag'in e&&e.flag===f&&'isOpen'in e&&(e as unknown as {isOpen(p:Play):boolean}).isOpen(p)),q.cx,q.cy);
  const a=p.ents.find(e=>'supportedDistance'in e&&'reversedWitness'in e) as unknown as {phase:string;ticks:number;progress:number;supportedDistance:number;boardedWitness:boolean;reversedWitness:boolean;landingWitness:boolean;earned:boolean;deck:{x:number;y:number;w:number;active:boolean;oneWay:boolean}}|undefined;
  return {actor:a?{phase:a.phase,ticks:a.ticks,progress:a.progress,supportedDistance:a.supportedDistance,boardedWitness:a.boardedWitness,reversedWitness:a.reversedWitness,landingWitness:a.landingWitness,earned:a.earned,deck:{...a.deck},riding:q.bottom===a.deck.y&&q.x+q.body.w>a.deck.x&&q.x<a.deck.x+a.deck.w&&q.onGround}:null,mapKnown:room?m.known(p,room):null,mapRoom:room?.id??null,mapRoomSecret:room?.secret??false,margin:margin?{x:margin.x,y:margin.y}:null,star:p.perk('starjump'),
   secret:p.def.secret===true,starAvail:q.starAvail,doubleAvail:q.doubleAvail,hasLight:p.has('light'),
   heldLight:p.input.down('light'),frescoes:[...p.save.frescoes],markers:p.ents.filter(e=>'to'in e&&e.to==='x_negative').length};
 });return {...s,...e};
}
export const stay=(j:TrackNative,h:Stroke,f:number,n=150)=>untilTen(j,[],s=>s.ground&&!s.wet&&s.f===f,n,h,1);
export async function negativeDrop(j:TrackNative,h:Stroke,f:number){await h([],2);await h([D,J],1);await stay(j,h,f);}
export async function airMouth(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,22.2,11,h);await sixHop(j,25.4,9,h);
 await sixFine(j,48.35,11,h);await sixHop(j,51.3,10,h);
 await sixFine(j,71.1,11,h);await sixHop(j,74.45,9,h);
 await sixFine(j,116.5,11,h);
}
export async function airToNegative(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await untilTen(j,[R],s=>s.room===NEGATIVE,180,h,1);await stay(j,h,28);await sixFine(j,5.5,28,h);
}
export async function negativeRise(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,10.5,28,h);for(const f of [26,23,20,17,14,11])await sixHop(j,10.5,f,h);
 await sixFine(j,20.5,11,h);
}
export async function negativeLower(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,10.5,11,h);for(const f of [14,17,20,23,26,28])await negativeDrop(j,h,f);
}
export async function negativeToAir(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await untilTen(j,[L],s=>s.room===AIR,180,h,1);await stay(j,h,11);await sixFine(j,116.5,11,h);
 await sixFine(j,85.3,11,h);await sixHop(j,81.05,9,h);await sixFine(j,60.1,11,h);await sixHop(j,56.25,10,h);await sixFine(j,36.95,11,h);await sixHop(j,33.1,9,h);await sixFine(j,5.5,11,h);
}
export async function negativeToFrame(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await untilTen(j,[R],s=>s.room===FRAME,220,h,1);await stay(j,h,11);await sixFine(j,40.5,11,h);await sixFine(j,80.5,11,h);
}
export async function frameToNegative(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,40.5,11,h);await untilTen(j,[L],s=>s.room===NEGATIVE,200,h,1);await stay(j,h,11);await sixFine(j,55.5,11,h);
}
export async function negativeCatch(j:TrackNative,h:Stroke,side:'left'|'right'){
 await untilTen(j,[side==='left'?R:L],s=>side==='left'?s.x>=28.5:s.x<=28.5,260,h,1);await stay(j,h,16);await sixFine(j,28.5,16,h);
}
export async function negativeCatchRise(j:TrackNative,h:Stroke,side:'left'|'right'){
 const before=await trackTenRead(j.page),x=side==='left'?24.5:32.5;
 await sixFine(j,x,16,h);await sixHop(j,x,14,h);await h([],2);
 await untilTen(j,[J],s=>s.f<=10.95,100,h,1);await untilTen(j,[side==='left'?L:R,J],s=>side==='left'?s.x<=22.5:s.x>=34.5,100,h,1);
 await stay(j,h,11);await sixFine(j,side==='left'?20.5:38.5,11,h);
 const after=await trackTenRead(j.page);expect(after.roomTime-before.roomTime).toBeLessThan(260);console.log('Actual negative safe catch retry ticks',after.roomTime-before.roomTime);
}

export async function untilNegative(j:TrackNative,h:Stroke,keys:string[],want:(s:Awaited<ReturnType<typeof negativeState>>)=>boolean,n=200){
 let s=await negativeState(j.page);for(let t=0;t<n&&!want(s);t++){await h(keys,1);s=await negativeState(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export async function negativeArm(j:TrackNative,h:Stroke){
 await sixFine(j,20.5,11,h);await h([],3);await h([U],1);await h([],1);
 expect((await negativeState(j.page)).actor).toMatchObject({phase:'forward',reversedWitness:false,deck:{active:false,oneWay:true}});
}
export async function negativeWalk(j:TrackNative,h:Stroke,onDeck?:()=>Promise<unknown>){
 const active=await negativeState(j.page);expect(active.actor).toMatchObject({phase:'active',reversedWitness:true,deck:{active:true,oneWay:true}});
 const board=await untilNegative(j,h,[R],s=>s.actor?.boardedWitness===true&&s.actor.riding,100);expect(board.f).toBe(11);expect(board.actor?.landingWitness).toBe(false);
 if(onDeck){await untilNegative(j,h,[R],s=>s.actor?.riding===true&&s.x>=27.5,65);await onDeck();}
 const far=await untilNegative(j,h,[R],s=>s.actor?.landingWitness===true&&s.ground&&s.f===11,140);expect(far.actor!.supportedDistance).toBeGreaterThanOrEqual(96);expect(far.actor).toMatchObject({phase:'active',boardedWitness:true,reversedWitness:true,landingWitness:true});
 await sixFine(j,38.5,11,h);await h([],8);return negativeState(j.page);
}
