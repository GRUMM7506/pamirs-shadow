/** Card 186: actual legacy Stairs/Rock Continue, normal input, read-only proof witnesses. */
import {expect,type Page,type TestInfo} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {wellBoot,L,R,U,D,J} from './well-native';
import {hopToward} from './road-native';
import {HOME} from '../../src/world/flooded-home';
import {bell,kitchen,stairs,talkGulchehra,kitchenAdvance,kitchenDialog} from './kitchen-native';
import {kitchenMiddleToEastAir,returnToGulchehraFromKitchenEast} from './kitchen-plan';
export {L,R,U,D,J,HOME,bell,kitchen,stairs,talkGulchehra,kitchenAdvance,kitchenDialog,hopToward};
export const rock='l_rock',door='l_door',gauge='l_weight',C='KeyC';
export const roomProof='design:room',westProof='design:west';
export const oldBosses=['nahang','bronze','dark'],kit=['swim','double','dash','pogo','wall','light'] as const;
export const original={coins:72,collected:['vessel:k_root:39,8','coins:k_root:31,14'],heartShards:1};
export const dry={ground:true,wet:false,air:600,hp:5,deaths:0,clip:false};
export const oldFlags={'sogd_public:open':1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,fann_echo_addressed:1,'design:lift':1,'q:flood_record':2,lake_names_restored:1};
const rockVisits=['l_cave','r_sogd_names','k_fann_drain','k_siphon','k_bellows','k_bucket','k_lift','k_scale',gauge,rock];
const homeVisits=['l_pier','l_cave','l_guide_inlet','l_guide_current',bell,kitchen,stairs];
type W=Window&{__game:Game;__doorWrites:number};
export async function watchWrites(page:Page){
 await page.addInitScript(()=>{
  const w=window as unknown as W;w.__doorWrites=0;
  const set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key:string,value:string){
   if(key==='expedition4:pamir_shadow_slot_0')w.__doorWrites++;
   return set.call(this,key,value);
  };
 });
}
export const writes=(page:Page)=>page.evaluate(()=>(window as unknown as W).__doorWrites??0);
export const raw=(page:Page)=>page.evaluate(()=>localStorage.getItem('expedition4:pamir_shadow_slot_0'));
export async function oldStairs(page:Page,overrides:Partial<SaveData>={}){
 const j=await wellBoot(page,{room:stairs,saveId:stairs,visited:homeVisits,abilities:[...kit],bosses:oldBosses,...original,...overrides,
  flags:{...oldFlags,[HOME.quest]:1,[HOME.kitchen]:1,...overrides.flags}},'ru',false,{flashes:false,quality:0});
 await j.boot();return {...j,page};
}
export async function oldRock(page:Page,overrides:Partial<SaveData>={}){
 const j=await wellBoot(page,{room:rock,saveId:rock,visited:rockVisits,abilities:[...kit],bosses:oldBosses,...original,...overrides,
  flags:{...oldFlags,[westProof]:1,...overrides.flags}},'ru',false,{flashes:false,quality:0});
 await j.boot();return {...j,page};
}
export type DoorNative=Awaited<ReturnType<typeof oldRock>>;
export type Stroke=(keys:string[],n:number)=>Promise<unknown>;
type Actor={phase:'idle'|'inspected'|'opening'|'opened';progress:number;solid:{active:boolean;h:number};nameVisible?:(p:Play)=>boolean};
export function doorRead(page:Page,render=false){
 return page.evaluate(({T,rock,door,stairs,roomProof,westProof,HOME,render})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
  if(render)g.render(1);
  const actor=p.ents.find(e=>'phase'in e&&'progress'in e&&'nameVisible'in e&&'solid'in e) as unknown as Actor|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
    [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2)}]:[]);
  const row=(x:number,y:number,w:number)=>Array.from({length:w},(_,i)=>p.map.get(x+i,y));
  const col=(x:number,y:number,h:number)=>Array.from({length:h},(_,i)=>p.map.get(x,y+i));
  const raft=p.ents.find(e=>'top'in e&&'solid'in e) as unknown as {x:number;y:number;top:number;solid:{active:boolean;oneWay:boolean}}|undefined;
  return {room:p.def.id,x:z.cx/16,y:z.cy/16,f:z.bottom/16,ground:z.onGround,wet:z.inWater,swimming:z.swimming,
   air:z.air,hp:p.hp,deaths:p.save.deaths,clip:p.map.solidRect(z.x,z.y,z.body.w,z.body.h),vx:z.body.vx,vy:z.body.vy,state:z.state,dash:z.dashAvail,
   headWet:p.map.at(z.cx,z.y+2)===T.WATER,surface:p.map.at(z.cx,z.y+4)!==T.WATER,current:p.current(z.cx,z.cy),
   flags:{...p.save.flags},roomProof:p.save.flags[roomProof]??0,westProof:p.save.flags[westProof]??0,
   quest:p.save.flags[HOME.quest]??0,kitchen:p.save.flags[HOME.kitchen]??0,raised:p.save.flags[HOME.raised]??0,rubbing:p.save.flags[HOME.rubbing]??0,
   coins:p.save.coins,collected:[...p.save.collected],heartShards:p.save.heartShards,
   abilities:[...p.save.abilities],bosses:[...p.save.bosses],amulets:[...p.save.amulets],light:p.light,lighting:p.lighting,
   saveId:p.save.saveId,visits:[...p.save.visited],stops:p.ents.filter(e=>'saveId'in e&&'sitting'in e).length,
   toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,
   actor:actor?{phase:actor.phase,inspected:actor.phase!=='idle',progress:actor.progress,opened:actor.phase==='opened',shutterActive:actor.solid.active,shutterH:actor.solid.h/16,nameVisible:actor.nameVisible?.(p)??null}:null,
   gates,shape:p.def.footprint?.join('/')??null,
   raft:raft?{x:raft.x/16,y:raft.y/16,top:raft.top/16,active:raft.solid.active,oneWay:raft.solid.oneWay}:null,
   rockDoor:p.def.id===rock?row(103,84,4):null,doorRoof:p.def.id===door?row(13,0,4):null,
   doorEast:p.def.id===door?col(59,23,5):null,stairsWest:p.def.id===stairs?col(0,6,5):null,
   shutter:p.def.id===door?p.map.solidRect(40*16+1,18*16+1,14,6*16-2):null,
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null};
 },{T,rock,door,stairs,roomProof,westProof,HOME,render});
}
export type DoorState=Awaited<ReturnType<typeof doorRead>>;
export async function capture(j:DoorNative,info:TestInfo,label:string,n=0){
 await j.page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++){g.update();g.render(1);}},n);
 await j.capture(info,label);
}
export async function until(j:DoorNative,keys:string[],predicate:(s:DoorState)=>boolean,limit=180,stroke:Stroke=j.drive){
 let s=await doorRead(j.page);
 if(stroke===j.drive){
  for(const key of keys)await j.page.keyboard.down(key);
  try{for(let i=0;i<limit&&!predicate(s);i+=3){await j.drive([],3);s=await doorRead(j.page);}}
  finally{for(const key of keys)await j.page.keyboard.up(key);}
 }else for(let i=0;i<limit&&!predicate(s);i+=3){await stroke(keys,3);s=await doorRead(j.page);}
 expect(predicate(s),JSON.stringify(s)).toBe(true);return s;
}
export async function fresh(j:DoorNative,keys:string[],n=1,settle=3){
 await j.drive([],3);await j.drive(keys,n);if(settle)await j.drive([],settle);return doorRead(j.page);
}
export async function rockBasin(j:DoorNative){
 await j.stand(rock,30);await j.walk(22.1,.4);
 await j.drive([R,J],35);await j.drive([],20);await j.stand(rock,29);
 await j.walk(30.1,.4);await j.drive([R,J],31);await j.drive([],23);await j.stand(rock,27);
 await until(j,[R],s=>s.x>=50.5,170);await until(j,[D],s=>s.f>=32.8,130);
 await until(j,[R,D],s=>s.x>=62,170);await until(j,[U],s=>s.f<=27.82,145);
 await j.drive([R,J],21);await j.drive([],38);await j.stand(rock,27);
}
export async function oldKitchenBellReturn(j:DoorNative){
 // Actual prior wet Stairs east throat, Kitchen two air hoods, Bell west air, and dry deck.
 await j.waterLeg('Stairs east wet return to Kitchen',stairs,[[49.55,9.98,.35,.14],[57.7,9.85,.34,.18]],true);
 await j.through([R],kitchen,80);
 await j.waterLeg('Kitchen west refuge',kitchen,[[10.4,10.7,.36,.18],[15.75,10.65,.36,.18]],true);
 await j.pocket('Kitchen west dry refuge after new door hook');
 await j.waterLeg('Kitchen west to original middle dry hood',kitchen,[[16.15,9.98,.35,.15],[47.75,10.05,.4,.19,340]],true);
 await j.pocket('Kitchen original middle air');
 await kitchenMiddleToEastAir(j);
 await returnToGulchehraFromKitchenEast(j);
}
export const hook=12.5;
export async function stairsToHook(j:DoorNative,witness?:()=>Promise<unknown>){
 await j.stand(stairs,8);
 await until(j,[L],s=>s.x<=49.5,100);await until(j,[D],s=>s.y>=9.6,120);
 await until(j,[L],s=>s.x<=21.5,380);
 if(witness){expect((await doorRead(j.page))).toMatchObject({room:stairs,wet:true,hp:5,deaths:0});await witness();}
 await until(j,[U],s=>s.y<=6.8,125);await until(j,[U,L],s=>s.x<=19.5,100);
 await until(j,[],s=>s.ground&&!s.wet&&s.f===8,110);
 await j.walk(hook,.22);await j.drive([],12);await j.stand(stairs,11);
}
export async function hookToOldStairsAir(j:DoorNative){
 await j.walk(17.5,.22);await j.stand(stairs,11);await hopToward(j.page,j,stairs,19.5,8);
 await until(j,[R],s=>s.x>=22.5,110);await until(j,[D],s=>s.y>=9.6,120);
 await j.waterLeg('Real new west lip back to the old east bell wet keel',stairs,[[49.5,10.3,.33,.18,360]],true);
 await j.pocket('Old Stairs east dry bell after return');
 // The old refuge is an open wet keel, not a dry floor under its mouth.
 await until(j,[U],s=>s.surface,105);
 await until(j,[R,J],s=>s.x>=52.5,105);
 await until(j,[],s=>s.ground&&!s.wet&&s.f===8,100);
 await j.walk(52.5,.22);await j.drive([],60);await j.stand(stairs,8);
}
export async function fromStairs(j:DoorNative,stroke:Stroke=j.drive){
 await j.walk(3.5,.22);await j.drive([],10);await j.stand(stairs,11);
 if(stroke===j.drive)await j.through([L],door,100);
 else await until(j,[L],s=>s.room===door,100,stroke);
 await stroke([],25);await j.stand(door,28);
}
export async function toStairs(j:DoorNative,stroke:Stroke=j.drive){
 await j.walk(56.5,.22);await j.drive([],10);await j.stand(door,28);
 if(stroke===j.drive)await j.through([R],stairs,100);
 else await until(j,[R],s=>s.room===stairs,100,stroke);
 await stroke([],25);await j.stand(stairs,11);
}
async function drop(j:DoorNative,room:string,f:number,stroke:Stroke=j.drive){
 await stroke([D,J],2);await stroke([],38);await j.stand(room,f);
}
async function climb(j:DoorNative,room:string,f:number){
 await j.drive([J],39);await j.drive([],11);await j.stand(room,f);
}
export async function rockLower(j:DoorNative,witness?:(f:number)=>Promise<unknown>){
 await j.walk(104.5,.22);await j.stand(rock,27);await witness?.(27);
 for(const f of [30,33,36,39,42,45,48,51,54,57,60]){await drop(j,rock,f);if(f===48||f===60)await witness?.(f);}
 await j.walk(108.5,.22);await j.stand(rock,60);
 for(const f of [63,66])await drop(j,rock,f);
 await j.walk(106.5,.22);await j.stand(rock,66);
 for(const f of [69,72,75,78])await drop(j,rock,f);
 await j.walk(104.5,.22);await j.stand(rock,78);await drop(j,rock,82);await witness?.(82);
}
export async function fromRock(j:DoorNative,stroke:Stroke=j.drive,witness?:(f:number)=>Promise<unknown>){
 await rockLower(j,witness);
 if(stroke===j.drive)await j.through([D,J],door,110);
 else await until(j,[D,J],s=>s.room===door,110,stroke);
 await stroke([],25);await j.stand(door,3);
}
export async function doorLower(j:DoorNative,stroke:Stroke=j.drive){
 await j.walk(14.5,.22);await j.stand(door,3);
 for(const f of [6,9,12,15,18,21,24,28])await drop(j,door,f,stroke);
}
export async function doorRise(j:DoorNative){
 await j.walk(23.5,.22);await j.stand(door,28);
 for(const [x,f] of [[22.5,25],[18.5,24],[14.5,21]] as const)await hopToward(j.page,j,door,x,f);
 for(const f of [18,15,12,9,6,3])await climb(j,door,f);
}
export async function toRock(j:DoorNative,stroke:Stroke=j.drive){
 await j.walk(14.5,.22);await j.stand(door,3);
 if(stroke===j.drive)await j.through([J],rock,100);
 else await until(j,[J],s=>s.room===rock,100,stroke);
 await stroke([],35);await j.stand(rock,82);
}
export async function rockRise(j:DoorNative){
 const now=await doorRead(j.page);
 if(now.f===84){await j.walk(104.5,.22);await climb(j,rock,82);}
 await j.walk(104.5,.22);await j.stand(rock,82);
 await hopToward(j.page,j,rock,108.5,81);
 await hopToward(j.page,j,rock,104.5,78);
 for(const f of [75,72,69,66])await climb(j,rock,f);
 await j.walk(108.5,.22);await j.stand(rock,66);
 for(const f of [63,60])await climb(j,rock,f);
 await j.walk(104.5,.22);await j.stand(rock,60);
 for(const f of [57,54,51,48,45,42,39,36,33,30,27])await climb(j,rock,f);
}
export async function isolateProof(page:Page,key:typeof roomProof|typeof westProof,value:number|string){
 await page.evaluate(({key,value})=>{const p=(window as unknown as W).__game.scene as Play;p.save.flags[key]=value as number;},{key,value});
}
export async function reflectionVisit(j:DoorNative,stroke:Stroke=j.drive){
 await j.walk(12.5,.22);await j.stand(door,28);
 await until(j,[L],s=>s.x<=9.5,100,stroke);await until(j,[D],s=>s.y>=29.5,100,stroke);
 expect(await doorRead(j.page)).toMatchObject({room:door,wet:true,hp:5,deaths:0});
}
export async function reflectionReturn(j:DoorNative,stroke:Stroke=j.drive){
 await until(j,[U],s=>s.surface,105,stroke);
 await until(j,[R,J],s=>s.x>=12.5,75,stroke);await stroke([],35);
 await j.stand(door,28);
}
export async function bedroomLip(j:DoorNative){
 await j.walk(30.5,.22);await j.stand(door,28);
 await hopToward(j.page,j,door,34.5,25);await hopToward(j.page,j,door,38.5,24);
}
export async function bedroomApproach(j:DoorNative){
 await bedroomLip(j);await j.walk(46.5,.22);await j.drive([],15);await j.stand(door,24);
}
export async function bedroomReturn(j:DoorNative){
 await j.walk(34.5,.22);await j.drive([],18);await j.stand(door,25);
 await j.walk(26.5,.22);await j.drive([],18);await j.stand(door,28);
}
