/** Card 182: legal legacy Sump Continue, actual gate traversal and local sorting inputs. */
import {type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {oldBellows,sumpRead,sump,bellows,drain,siphon,kit,oldFlags,oldBosses,dry,original,L,R,D,U,J,toDeepPool,type SumpNative} from './fann-sump-native';
import {hopToward} from './road-native';

export {sump,bellows,drain,siphon,kit,oldFlags,oldBosses,dry,original,L,R,D,U,J,toDeepPool,sumpRead};
export type {SumpNative};
export const tools='k_tools',pipe='k_pipe',rim='rim_shift_road';
const oldVisits=['l_cave','r_sogd_names',drain,siphon,bellows,sump];
type W=Window&{__game:Game};
type Actor={spots:readonly [number,number];held:number;solved:boolean;noteVisible?:(p:Play)=>boolean};
export async function oldSump(page:Page,overrides:Partial<SaveData>={}){
 return oldBellows(page,{room:sump,saveId:sump,visited:oldVisits,...overrides});
}
export function toolsRead(page:Page,render=false){
 return page.evaluate(({tools,sump,render})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
  if(render)g.render(1);
  const actor=p.ents.find(e=>'spots'in e&&'held'in e&&'solved'in e) as unknown as Actor|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
    [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2)}]:[]);
  const row=(x:number,y:number,w:number)=>Array.from({length:w},(_,i)=>p.map.get(x+i,y));
  const col=(x:number,y:number,h:number)=>Array.from({length:h},(_,i)=>p.map.get(x,y+i));
  return {room:p.def.id,x:z.cx/16,f:z.bottom/16,ground:z.onGround,wet:z.inWater,air:z.air,hp:p.hp,deaths:p.save.deaths,clip:p.map.solidRect(z.x,z.y,z.body.w,z.body.h),
   flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],heartShards:p.save.heartShards,
   abilities:[...p.save.abilities],bosses:[...p.save.bosses],amulets:[...p.save.amulets],light:p.light,lighting:p.lighting,
   saveId:p.save.saveId,visits:[...p.save.visited],stops:p.ents.filter(e=>'saveId'in e&&'sitting'in e).length,
   toast:p.toast?.raw??p.toast?.text??null,actor:actor?{spots:[...actor.spots],held:actor.held,solved:actor.solved,
    noteVisible:actor.noteVisible?.(p)??null}:null,
   gates,shape:p.def.footprint?.join('/')??null,
   seam:p.def.id===tools?col(0,6,5):p.def.id===sump?col(119,40,5):null,
   future:p.def.id===tools?[col(89,6,5),row(13,16,4)]:null,
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null};
 },{tools,sump,render});
}
export const initialSort={spots:[0,1],held:-1,solved:false};
export const upper=11,lower=29;
export const station={first:18.5,rackUp:36.5,second:53.5,rackDown:80.5,note:84.5,shaftLeft:68.5,shaftRight:71.5} as const;

export async function fromSump(j:SumpNative){
 await j.walk(112.5,.22);await j.drive([],10);await j.stand(sump,41);
 await j.walk(114.75,.16);await j.drive([],10);await j.stand(sump,43);
 await j.walk(117.5,.22);await j.drive([],10);await j.stand(sump,45);
 await j.through([R],tools,75);await j.drive([],25);await j.stand(tools,11);
}
export async function toSump(j:SumpNative){
 await j.walk(2.5,.22);await j.stand(tools,11);
 await j.through([L],sump,75);await j.drive([],25);await j.stand(sump,45);
 await j.walk(116.5,.22);
 await hopToward(j.page,j,sump,114.5,43);
 await hopToward(j.page,j,sump,112.5,41);
}
export async function toStation(j:SumpNative,x:number){
 const old=await toolsRead(j.page);
 if(old.f===upper&&((old.x<45&&x>48)||(old.x>48&&x<45))){
  // A deliberate ordinary walk into the shallow retry recess is valid in
  // both directions; the next jump climbs the real two-tile bank.
  await j.walk(46.5,.22);await j.drive([],20);await j.stand(tools,13);
  await hopToward(j.page,j,tools,x>48?49.75:43.5,11);
 }
 await j.walk(x,.22);await j.drive([],8);
}
export async function fresh(j:SumpNative,n=1){
 await j.drive([],3);await j.drive([U],n);await j.drive([],3);return toolsRead(j.page);
}
export async function downShaft(j:SumpNative){
 await toStation(j,station.shaftLeft);await j.stand(tools,11);
 await j.drive([D,J],2);await j.drive([],35);await j.stand(tools,14);
 for(const [x,f] of [[station.shaftRight,17],[station.shaftLeft,20],[station.shaftRight,23],[station.shaftLeft,26],[station.shaftRight,29]] as const){
  await j.walk(x,.22);await j.drive([],18);await j.stand(tools,f);
 }
}
export async function upShaft(j:SumpNative){
 await j.walk(station.shaftLeft,.22);await j.stand(tools,29);
 for(const [x,f] of [[station.shaftLeft,26],[station.shaftRight,23],[station.shaftLeft,20],[station.shaftRight,17],[station.shaftLeft,14],[station.shaftLeft,11]] as const)
  await hopToward(j.page,j,tools,x,f);
}
