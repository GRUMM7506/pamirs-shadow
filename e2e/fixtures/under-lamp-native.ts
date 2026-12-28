/** Card180 actual native route helpers. Only read scene state and drive real input. */
import {expect,type Page} from '@playwright/test';

import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {UNDER_LAMP_HALL_SLATE} from '../../src/story/expedition-under-lamp';
import {TILE} from '../../src/config';
import {frameBoot,oldHall,frame,hall,keep,purse,midGallery,crossGap,lowerView,returnFrame,returnHall,pressView} from './under-frame-native';
import {cut,retake,chalk,waves,positions,choosePosition,D,J,L,R,U} from './under-cut-native';
import {stepDown,straightUp} from './measure-native';
import {hopToward,doubleToward} from './road-native';
import type {HallNative} from './under-hall-native';

export {cut,waves,retake,chalk,frame,hall,keep,purse,D,J,L,R,U,returnFrame,returnHall,pressView};
export const lamp='x_lamp',letter='x_lamp_letter';
export const lampSafe={ground:true,hp:5,deaths:0,wet:false,air:600,clip:false};
export async function oldCutForLamp(page:Page,extra:Partial<SaveData>={},lang:Lang='en'){
 return frameBoot(page,{room:cut,saveId:cut,visited:[...oldHall.visited,frame,chalk,retake,waves,cut],...extra},lang);
}
export async function oldFrameForLamp(page:Page,extra:Partial<SaveData>={},lang:Lang='en'){
 return frameBoot(page,{room:frame,saveId:frame,visited:[...oldHall.visited,frame],...extra},lang);
}
export async function oldLamp(page:Page,via:'cut'|'frame'='cut',extra:Partial<SaveData>={},lang:Lang='en'){
 return frameBoot(page,{room:lamp,saveId:lamp,visited:via==='cut'?[...oldHall.visited,frame,chalk,cut,lamp]:[...oldHall.visited,frame,lamp],...extra},lang);
}
type Trial={phase:string;tick:number;apertureX:number;halfWidth:number;jumped:boolean;crossed:boolean;quiet:number;letterVisible:boolean};
type W=Window&{__game:Game};
export function lampRead(page:Page){
 return page.evaluate(({lamp,letter,frame,cut,hall,slate,tile})=>{
  const p=(window as unknown as W).__game.scene as Play,z=p.player;
  const actor=p.ents.find(e=>'phase'in e&&'apertureX'in e&&'jumped'in e&&'crossed'in e&&'quiet'in e) as unknown as Trial|undefined;
  // The shipped bundle renames classes. Identify the unique actual Hall
  // slate at its authored physical mount; retain its native visible() and
  // static mounted() methods rather than reimplementing earned/LOS checks.
  const hallLetterActors=p.ents.filter(e=>p.def.id===hall&&!e.dead&&
    e.x===(slate[0]+.5)*tile&&e.y===(slate[1]+1)*tile&&e.w===tile&&e.h===tile&&
    'visible'in e&&typeof e.visible==='function'&&'mounted'in e.constructor&&typeof e.constructor.mounted==='function');
  if(hallLetterActors.length>1)throw Error('Duplicate native Hall letter actors');
  const hallLetterActor=hallLetterActors[0] as unknown as {visible(p:Play):boolean;constructor:{mounted(p:Play):boolean}}|undefined;
  if(hallLetterActor&&!hallLetterActor.constructor.mounted(p))throw Error('Native Hall letter has no genuine mount');
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
   [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active}]:[]);
  const row=(x:number,y:number)=>Array.from({length:4},(_,i)=>p.map.get(x+i,y));
  const col=(x:number,y:number)=>Array.from({length:5},(_,i)=>p.map.get(x,y+i));
  return {room:p.def.id,x:z.cx/16,f:z.bottom/16,ground:z.onGround,wet:z.inWater,air:z.air,clip:p.map.solidRect(z.x,z.y,z.body.w,z.body.h),
   hp:p.hp,deaths:p.save.deaths,bodyX:z.cx,bodyVx:z.body.vx,mode:z.state,double:z.doubleAvail,light:p.light,
   coins:p.save.coins,flags:{...p.save.flags},bosses:[...p.save.bosses],collected:[...p.save.collected],amulets:[...p.save.amulets],abilities:[...p.save.abilities],visits:[...p.save.visited],saveId:p.save.saveId,saveRoom:p.save.room,
   proof:p.save.flags[letter]??0,actor:actor?{phase:actor.phase,tick:actor.tick,apertureX:actor.apertureX,halfWidth:actor.halfWidth,jumped:actor.jumped,crossed:actor.crossed,quiet:actor.quiet,letterVisible:actor.letterVisible}:null,
   letterActor:!!hallLetterActor,hallLetterVisible:hallLetterActor?.visible(p)??false,stops:p.ents.filter(e=>'saveId'in e&&'sitting'in e).length,
   gates,shape:p.def.footprint?.join('/')??null,
   side:p.def.id===cut?col(0,6):p.def.id===lamp?col(89,6):null,roof:p.def.id===lamp?row(43,0):p.def.id===frame?row(43,50):null,
   frameNet:p.def.id===frame?row(43,47):null,net:p.def.id===lamp?row(44,44):null,hard:p.def.id===lamp?row(44,47):null,
   toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,boss:!!p.bossActive,locked:p.lockedDoors,
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
   letterMount:p.def.id===hall?[p.map.get(34,9),p.map.get(34,10),p.map.get(34,11)]:null};
 },{lamp,letter,frame,cut,hall,slate:UNDER_LAMP_HALL_SLATE,tile:TILE});
}
export async function fromCut(j:HallNative){
 await choosePosition(j,2.5);
 await j.through([L],lamp,80);await j.drive([],20);await j.stand(lamp,11);
}
export async function toCut(j:HallNative){
 await j.walk(87.5,.22);await j.stand(lamp,11);
 await j.through([R],cut,80);await j.drive([],20);await j.stand(cut,11);
}
export async function fromFrame(j:HallNative){
 await j.walk(60.5,.22);await j.stand(frame,11);
 await midGallery(j);await crossGap(j);await lowerView(j);await j.walk(44.5,.22);await j.stand(frame,47);
 await j.through([D,J],lamp,100);await j.drive([],25);await j.stand(lamp,3);
}
export async function downRoof(j:HallNative){
 await j.walk(44.5,.22);
 for(const f of [7,11])await stepDown(j,lamp,f);
}
export async function liftRoof(j:HallNative,f:number){
 await j.drive([],2);await j.drive([J],17);await j.drive([],1);await j.page.keyboard.down(J);
 try{
  expect((await lampRead(j.page)).double).toBe(true);await j.drive([],1);
  expect((await lampRead(j.page)).double).toBe(false);await j.drive([],19);
 }finally{await j.page.keyboard.up(J);}
 await j.drive([],45);await j.stand(lamp,f);
}
export async function toFrame(j:HallNative){
 await j.walk(44.5,.22);await j.stand(lamp,11);
 for(const f of [7,3])await liftRoof(j,f);
 await j.through([J],frame,70);await j.drive([],30);await j.stand(frame,47);
}
export async function downSwitchback(j:HallNative){
 await j.walk(14.5,.22);await j.stand(lamp,11);
 await stepDown(j,lamp,15);
 for(const [x,f] of [[17.5,19],[14.5,23],[17.5,27],[14.5,31],[17.5,35],[14.5,39],[17.5,41]] as const){
  await j.walk(x,.22);await j.drive([],25);await j.stand(lamp,f);
 }
 await j.walk(34.5,.22);await j.stand(lamp,41);
}
export async function upSwitchback(j:HallNative){
 await j.walk(14.5,.22);await j.stand(lamp,41);
 await straightUp(j,lamp,39);
 for(const [x,f] of [[17.5,35],[14.5,31],[17.5,27],[14.5,23],[17.5,19],[14.5,15],[14.5,11]] as const){
  expect((await doubleToward(j.page,j,lamp,x,f,17)).spent).toBe(true);
 }
}
export async function lampUp(j:HallNative){
 await j.drive([],3);await j.drive([U],1);await j.drive([],3);
 return lampRead(j.page);
}
export async function waitPhase(j:HallNative,phase:string,limit=300){
 for(let i=0;i<limit;i+=2){const s=await lampRead(j.page);if(s.actor?.phase===phase)return s;await j.drive([],2);}
 throw Error('Lamp phase not reached '+phase+' '+JSON.stringify(await lampRead(j.page)));
}
export async function armLamp(j:HallNative){
 await j.walk(34.5,.22);await j.stand(lamp,41);
 const s=await lampUp(j);expect(s.actor?.phase).toBe('warning');
 return s;
}
export async function gapCatch(j:HallNative){
 await j.walk(43.5,.22);await j.stand(lamp,41);
 await j.drive([R,J],6);await j.drive([R],14);await j.drive([],42);await j.stand(lamp,44);
 await hopToward(j.page,j,lamp,43.5,41);
 await j.walk(45.5,.22);await j.drive([],25);await j.stand(lamp,44);
 await stepDown(j,lamp,47);
 await straightUp(j,lamp,44);
 await hopToward(j.page,j,lamp,43.5,41);
}
export async function gapBack(j:HallNative){
 await j.walk(48.5,.22);await j.stand(lamp,41);
 expect((await doubleToward(j.page,j,lamp,43.5,41,17)).spent).toBe(true);
}
export async function hallLetter(j:HallNative){
 await j.walk(27.5,.22);await j.drive([],18);await j.stand(hall,14);
 await j.walk(29.5,.22);await hopToward(j.page,j,hall,33.5,11);
 await j.walk(34.5,.22);await j.stand(hall,11);
 return lampUp(j);
}
export {positions};

/** Actual keyboard input kept across fixed updates. Read-only feedback adjusts
 * speed to the genuine moving aperture rather than changing the actor or save. */
export async function followLamp(j:HallNative,info:import('@playwright/test').TestInfo,label:string){
 let right=false,jumping=false,leap=-1,wasAirborne=false;
 const start=34.5*16,finish=55.5*16,overshoot=label==='bad-brake',short=label==='short';
 try{
  for(let i=0;i<220;i++){
   const s=await lampRead(j.page),a=s.actor;
   if(short&&a?.phase==='idle'){expect(leap>0&&wasAirborne).toBe(true);return a;}
   if(a?.phase==='brake'){
    expect(leap>0&&wasAirborne).toBe(true);
    expect(a).toMatchObject({jumped:true,crossed:true});
    // Native brake approach permits a few final pixels before the neutral
    // proof; do not silently consume the neutral interval under test.
    if(!overshoot&&s.bodyX<finish-6){
     if(!right){await j.page.keyboard.down(R);right=true;}
     if(jumping){await j.page.keyboard.up(J);jumping=false;}
     await j.drive([],1);continue;
    }
    return a;
   }
   if(a?.phase!=='moving')throw Error('Lost real aperture '+JSON.stringify(s));
   const target=start+(finish-start)*Math.min(1,(a.tick+1)/164);
   const want=s.bodyX<=target+2&&(overshoot||s.bodyX<finish-4);
   if(want!==right){if(want)await j.page.keyboard.down(R);else await j.page.keyboard.up(R);right=want;}
   if(leap<0&&s.ground&&s.bodyX>=43*16)leap=0;
   const wantJump=leap>=0&&(short?leap<5:leap<17||leap>=18&&leap<38);
   if(wantJump!==jumping){if(wantJump)await j.page.keyboard.down(J);else await j.page.keyboard.up(J);jumping=wantJump;}
   await j.drive([],1);
   if(leap>=0)leap++;
   const at=await lampRead(j.page);
   if(leap>=0&&!at.ground&&!wasAirborne){wasAirborne=true;await j.capture(info,'180-'+label+'-actual-takeoff-in-dark-window');}
   if(leap===20)await j.capture(info,'180-'+label+'-airborne-over-gap');
  }
  throw Error('Native Lamp travel budget exceeded');
 }finally{
  if(right)await j.page.keyboard.up(R);
  if(jumping)await j.page.keyboard.up(J);
 }
}
