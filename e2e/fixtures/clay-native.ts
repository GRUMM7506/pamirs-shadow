/** Card 159: all positive seam travel goes through real inputs after lawful Continue. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import {D,J,L,R,U,wellBoot} from './well-native';
import {hopToward} from './road-native';
import {stepDown,straightUp} from './measure-native';
import {boardLowerCage,brake,dock,dryOiler,lift,oilerBoot,readOiler,releaseRealBrake,waitCage} from './oiler-native';

export {brake,lift};
export const CLAY='r_clay',GATE='r_sogd_gate_top',ASH='r_ash',DYE='r_dye';
export const PUBLIC='sogd_public:open',DARK='boss:dark',IMPRINT='r_clay_imprint';
export const oldGate=Object.freeze({r_threshold_lifted:1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1});
export const dryClay={...dryOiler,ground:true};
export type ClayKeys=Awaited<ReturnType<typeof clayBoot>>;
export const known=['l_cave','r_sogd_cloth',GATE,lift];
type W=Window&{__game:Game};
type Tile=[number,number,number,number];

export async function clayBoot(page:Page,room:string,extra:Partial<SaveData>={}){
  const {flags, ...rest}=extra;
  const j=await wellBoot(page,{room,saveId:room,visited:known,abilities:['swim'],bosses:['nahang','bronze'],coins:63,
    collected:['coins:k_root:31,14'],lightMax:3,routeGuidance:'explore',...rest,flags:{...oldGate,[PUBLIC]:1,...flags}},
    'en',false,{flashes:false,sfx:0,music:0});
  return {...j,page};
}
export function clayRead(page:Page,draw=false){
  return page.evaluate(({draw,clay,empty,stone,key})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
    if(draw)g.render(1);
    const matrix=p.ents.find(e=>'detent'in e&&'warm'in e) as {detent:number;warm:number;cx:number;cy:number}|undefined;
    const note=p.ents.find(e=>'text'in e&&Math.abs(e.cx/16-23.5)<.8) as unknown as {text:string;show:number;isVisible?:(p:Play)=>boolean}|undefined;
    const adj=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    const stoneRow=(y:number)=>[43,44,45,46].every(x=>p.map.get(x,y)===stone);
    const gates=p.ents.flatMap(e=>'flag'in e&&typeof e.flag==='string'&&'solid'in e&&!!e.solid&&typeof e.solid==='object'
      &&'active'in e.solid&&'w'in e.solid&&'h'in e.solid?
      [{flag:e.flag,closed:e.solid.active,face:[e.x/16,e.y/16,Number(e.solid.w)/16,Number(e.solid.h)/16] as Tile}]:[]);
    return {room:p.def.id,x:h.cx/16,feet:h.bottom/16,head:h.y/16,ground:h.onGround,wet:h.inWater,air:h.air,hp:p.hp,
      deaths:p.save.deaths,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),shape:p.def.footprint?.join('/'),abilities:[...p.save.abilities],
      bosses:[...p.save.bosses],flags:{...p.save.flags},visited:[...p.save.visited],coins:p.save.coins,collected:[...p.save.collected],
      lighting:p.lighting,charge:p.light,imprint:p.save.flags[key]??0,gates,matrix:matrix?{detent:matrix.detent,warm:matrix.warm,x:matrix.cx/16,y:matrix.cy/16}:null,
      plug:p.def.id===clay?[p.map.get(26,9),p.map.get(26,10)]:[],note:note?{show:note.show,visible:note.isVisible?.(p)??true,text:note.text}:null,
      ashMouth:p.def.id===clay&&[43,44,45,46].every(x=>p.map.get(x,0)===empty),dyeMouth:p.def.id===clay&&[43,44,45,46].every(x=>p.map.get(x,50)===empty),ashSeparate:p.def.id===clay&&stoneRow(11),
      preview:adj?.current?.room.id??null,toast:p.toast?.raw??p.toast?.text??null};
  },{draw,clay:CLAY,empty:T.EMPTY,stone:T.SOLID,key:IMPRINT});
}
export const clayInventory=(s:SaveData)=>({coins:s.coins,collected:s.collected,heartShards:s.heartShards,abilities:s.abilities,bosses:s.bosses,
  brake:s.flags[brake]??0,oil:s.flags.k_oiler_repaired??0,edict:s.flags['sogd_edict:open']??0,cloth:s.flags['sogd_cloth:open']??0,
  public:s.flags[PUBLIC]??0,ward:s.flags.hisor_trace_read??0});

const liftConnector=[39,36,33,30,27,24,21,18,15] as const;
const liftRoof=[12,9,6,3] as const;
const claySteps=[14,17,20,23,26,28] as const;
export async function realUpperLift(page:Page,released=true){
  const j=await oilerBoot(page,{flags:released?{[brake]:1}:{}});
  await j.boot();await j.stand(lift,dock.start);
  await boardLowerCage(j);await waitCage(j,dock.middle,true);
  if(released)await waitCage(j,dock.floor,true);else await releaseRealBrake(j);
  await j.walk(110.5,.23);await j.stand(lift,42);
  return j;
}
export async function liftOldCallToClayRoof(j:ClayKeys){
  await j.walk(124.5,.22);await j.stand(lift,42);
  for(const f of liftConnector)await straightUp(j,lift,f);
  await j.walk(164.5,.22);await j.stand(lift,15);
  for(const f of liftRoof)await straightUp(j,lift,f);
}
export async function enterClayFromLift(j:ClayKeys){
  await j.through([J],CLAY,90);await j.drive([],18);
  await j.stand(CLAY,14);
}
export async function clayShaftToUpper(j:ClayKeys){
  await j.walk(18.5,.22);await j.drive([],14);await j.stand(CLAY,16);
  await straightUp(j,CLAY,13);await straightUp(j,CLAY,10);
  await hopToward(j.page,j,CLAY,22.5,8);
  await measuredKilnHop(j,27.5,11);
  await j.walk(34.5,.22);await j.stand(CLAY,11);
}
/** From the actual hard cap, the arc covers a drop below its starting floor. */
async function measuredKilnHop(j:ClayKeys,x:number,floor:number){
  await j.drive([],2);
  await j.page.keyboard.down(J);
  try{
    for(let i=0;i<24;i++){
      const pos=await j.state(),dx=x-pos.x;
      await j.drive(Math.abs(dx)<.19?[]:[dx<0?L:R],1);
    }
  }finally{await j.page.keyboard.up(J);}
  for(let i=0;i<85;i++){
    const pos=await j.state(),dx=x-pos.x;
    if(pos.grounded&&pos.bottom===floor&&Math.abs(dx)<.47){await j.drive([],9);return j.stand(CLAY,floor);}
    await j.drive(Math.abs(dx)<.19?[]:[dx<0?L:R],1);
  }
  return j.stand(CLAY,floor);
}
export async function upperClayToD437(j:ClayKeys){
  await j.walk(31.5,.22);await hopToward(j.page,j,CLAY,29.3,9);
  await hopToward(j.page,j,CLAY,24,8);
  await j.walk(18.5,.22);await j.stand(CLAY,10);
  await j.walk(14.5,.22);await j.stand(CLAY,11);
  await stepDown(j,CLAY,14);
}
export async function leaveClayViaLift(j:ClayKeys){
  await upperClayToD437(j);
  await j.drive([D,J],2);await j.through([],lift,85);await j.drive([],17);
  await j.stand(lift,3);
}
export async function liftRoofToOldCall(j:ClayKeys){
  await j.walk(164.5,.22);
  for(const f of [6,9,12,15])await stepDown(j,lift,f);
  await j.walk(124.5,.22);
  for(const f of [18,21,24,27,30,33,36,39,42])await stepDown(j,lift,f);
  await j.walk(110.5,.22);await j.stand(lift,42);
}
export async function clayEastToUpper(j:ClayKeys){
  await j.walk(63.5,.22);await j.stand(CLAY,28);
  for(const f of [26,23,20,17,14,11])await straightUp(j,CLAY,f);
  await j.walk(34.5,.22);await j.stand(CLAY,11);
}
export async function clayUpperToEast(j:ClayKeys){
  await j.walk(63.5,.22);await j.stand(CLAY,11);
  for(const f of claySteps)await stepDown(j,CLAY,f);
  await j.walk(85.5,.22);await j.stand(CLAY,28);
}
export async function enterClayFromGate(j:ClayKeys){
  await j.walk(4.5,.22);await j.stand(GATE,28);
  await j.through([L],CLAY,125);await j.drive([],18);await j.stand(CLAY,28);
}
export async function leaveClayViaGate(j:ClayKeys){
  await j.through([R],GATE,125);await j.drive([],18);await j.stand(GATE,28);
}
export async function turnClay(j:ClayKeys){
  await j.drive([],2);await j.drive([U],1);
  return (await clayRead(j.page)).matrix;
}
export const liftGates=(state:Awaited<ReturnType<typeof clayRead>>)=>state.gates.filter(g=>g.flag.includes(DARK));
export const oldLiftNative=readOiler;
export async function standAtMatrix(j:ClayKeys){
  await j.walk(34.5,.20);await j.stand(CLAY,11);
  expect(await clayRead(j.page)).toMatchObject({room:CLAY,...dryClay});
}
