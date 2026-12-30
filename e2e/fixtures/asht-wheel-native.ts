/** Card 190: actual old West checkpoint inputs, no direct pose for positive travel. */
import {expect,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import {shearsBoot,GAUGE,ROCK,SPUR,STEP,SATCHEL,SHEARS,WEST,WHEEL,SETTLED,CLOUD,toStation,shearsRead} from './shears-native';
import type {LineJourney} from './line-native';
import {stepBoot} from './salt-step-native';
import {netRaw,netWrites,watchNetWrites} from './high-net-native';
import {D,J,L,R,U} from './well-native';
import {hopToward} from './road-native';
export {GAUGE,ROCK,SPUR,STEP,SATCHEL,SHEARS,WEST,WHEEL,SETTLED,CLOUD,D,J,L,R,U,toStation,shearsRead,netRaw,netWrites,watchNetWrites};
type W=Window&{__game:Game};
type Rect=readonly[number,number,number,number];
type Trial={phase:string;bridgeX:number;angle:number;direction:number;rideDistance:number;dockRemaining:number;windowOpen:boolean;
 cargoPose:string;pressureProgress:number;canPress(p:Play):boolean;canTake(p:Play):boolean;nameVisible(p:Play):boolean;
 bridge:{x:number;y:number;w:number;active:boolean;oneWay:boolean}};
export const safeWheel={ground:true,hp:5,wet:false,air:600,deaths:0,clip:false};
export const history=[GAUGE,ROCK,SPUR,STEP,SATCHEL,SHEARS];
export const oldShearsArchive={abilities:['wall'] as SaveData['abilities'],visited:history,flags:{[WEST]:1}};
export const oldSpurArchive={abilities:['swim','double'] as SaveData['abilities'],visited:[GAUGE,ROCK,SPUR],flags:{[WEST]:true as unknown as number}};
export async function oldShears(page:Page,extra:Partial<SaveData>={}){
 const j=await shearsBoot(page,SHEARS,{...oldShearsArchive,...extra});
 await j.boot();return j;
}
export async function oldSpur(page:Page,extra:Partial<SaveData>={}){
 const j=await stepBoot(page,SPUR,{...oldSpurArchive,...extra});
 await j.boot();return j;
}
export async function archiveWheel(page:Page,save:Partial<SaveData>={}){
 const j=await shearsBoot(page,WHEEL,{...oldShearsArchive,visited:[...history,WHEEL],saveId:WHEEL,...save});
 await j.boot();return j;
}
export function wheelRead(page:Page,rects:readonly Rect[]=[],render=false){
 return page.evaluate(({rects,render})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
  if(render)g.render(1);
  const trial=p.ents.find(e=>'bridgeX'in e&&'cargoPose'in e&&'windowOpen'in e) as unknown as Trial|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
    [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2),
     overlaps:h.x<e.x+e.w&&h.x+h.body.w>e.x&&h.y<e.y+e.h&&h.bottom>e.y,
     allowed:'isOpen'in e?(e as unknown as {isOpen(p:Play):boolean}).isOpen(p):null}]:[]);
  return {room:p.def.id,roomTime:p.roomTime,x:h.cx/16,y:h.cy/16,f:h.bottom/16,hp:p.hp,ground:h.onGround,wet:h.inWater,wading:h.wading,air:h.air,
    deaths:p.save.deaths,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),vx:h.body.vx,vy:h.body.vy,state:h.state,wall:h.wallDir,
    abilities:[...p.save.abilities],flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],bosses:[...p.save.bosses],
    heartShards:p.save.heartShards,light:p.light,lighting:p.lighting,saveId:p.save.saveId,visits:[...p.save.visited],shape:p.def.footprint?.join('/'),gates,
    actor:trial?{phase:trial.phase,bridgeX:trial.bridgeX/16,angle:trial.angle,direction:trial.direction,rideDistance:trial.rideDistance/16,
     dockRemaining:trial.dockRemaining,windowOpen:trial.windowOpen,cargoPose:trial.cargoPose,pressureProgress:trial.pressureProgress,
     canPress:trial.canPress(p),canTake:trial.canTake(p),nameVisible:trial.nameVisible(p),
     bridge:{x:trial.bridge.x/16,y:trial.bridge.y/16,w:trial.bridge.w/16,active:trial.bridge.active,oneWay:trial.bridge.oneWay,
       riding:h.onGround&&h.bottom===trial.bridge.y&&h.x+h.body.w>trial.bridge.x&&h.x<trial.bridge.x+trial.bridge.w}}:null,
    tiles:rects.map(([x,y,w,h])=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)))),
    preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
    toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,stops:(p.def.ents??[]).filter(e=>e.type==='save').length};
 },{rects,render});
}
export type WheelState=Awaited<ReturnType<typeof wheelRead>>;
export type Stroke=(keys:string[],n:number)=>Promise<unknown>;
export async function untilWheel(j:LineJourney,keys:string[],want:(s:WheelState)=>boolean,limit:number,stroke:Stroke=j.drive){
 let s=await wheelRead(j.page);
 if(stroke===j.drive){
  for(const k of keys)await j.page.keyboard.down(k);
  try{for(let t=0;t<limit&&!want(s);t+=3){await j.drive([],3);s=await wheelRead(j.page);}}
  finally{for(const k of keys)await j.page.keyboard.up(k);}
 }else for(let t=0;t<limit&&!want(s);t+=3){await stroke(keys,3);s=await wheelRead(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export async function dryWheelWalk(j:LineJourney,room:string,x:number,f:number){
 await j.walk(x,.22);await untilWheel(j,[],s=>s.room===room&&s.ground&&s.f===f&&!s.wet,100);return j.stand(room,f);
}
export async function captureWheel(j:LineJourney,info:TestInfo,name:string,n=0){
 if(n)await j.page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++){g.update();g.render(1);}},n);
 await j.capture(info,name);
}
export const wheelInventory=(s:WheelState)=>({abilities:s.abilities,coins:s.coins,collected:s.collected,bosses:s.bosses,
 heartShards:s.heartShards,light:s.light,flags:s.flags});
export const rawOpen=(r:Rect)=>Array(r[2]*r[3]).fill(T.EMPTY);
export const gateAt=(r:Rect,closed:boolean)=>expect.objectContaining({flag:WEST,x:r[0],y:r[1],w:r[2],h:r[3],closed,physical:closed,allowed:!closed});
export async function isolateOldShearsWithoutWall(page:Page){
 // Only in separate diagnostic archive: remove imported Wall after successful legal old Continue,
 // then all new West-only travel is proven by genuine controls.
 return page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;
  p.save.abilities=p.save.abilities.filter(x=>x!=='wall');
  return [...p.save.abilities];
 });
}

/** Existing authored Spur ascent: the old five-tile stages require Double,
 * independently of the new ordinary West-only roof. */
export async function spurOldAscent(j:LineJourney){
 await dryWheelWalk(j,SPUR,45.5,65);
 const rise=async(f:number)=>{await j.drive([J],38);await j.drive([],12);await j.stand(SPUR,f);};
 for(const f of [62,59,56,53,50,47])await rise(f);
 await j.walk(56.5,.48);await j.drive([R,J],17);await j.drive([],33);await j.stand(SPUR,44);
 await j.walk(64.5,.44);await rise(41);
 await j.walk(68.7,.42);await j.drive([R,J],24);await j.drive([],28);await j.stand(SPUR,38);
 await j.walk(74.5,.42);
 for(const f of [35,32])await rise(f);
 for(const f of [27,22,17]){
  await j.drive([J],19);await j.drive([],1);await j.drive([J],38);await j.drive([],12);await j.stand(SPUR,f);
 }
 for(const f of [14,11])await rise(f);
}
export async function spurOldDescent(j:LineJourney){
 await dryWheelWalk(j,SPUR,74.5,11);
 const drop=async(f:number,n=38)=>{await j.drive([D,J],2);await j.drive([],n);await j.stand(SPUR,f);};
 for(const f of [14,17,22,27,32,35,38,41])await drop(f,Math.ceil(Math.sqrt(f)*6));
 await j.walk(66,.44);await drop(44,35);await j.walk(58.5,.44);await drop(47,35);
 await j.walk(45.5,.5);for(const f of [50,53,56,59,62,65])await drop(f,31);
}
export async function freshWheel(j:LineJourney,keys:string[],n=1,settle=3,stroke:Stroke=j.drive){
 await stroke([],3);await stroke(keys,n);if(settle)await stroke([],settle);return wheelRead(j.page);
}
export async function dropWheel(j:LineJourney,room:string,f:number,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([D,J],2);await untilWheel(j,[],s=>s.room===room&&s.ground&&s.f===f,140,stroke);
 return j.stand(room,f);
}
export async function riseWheel(j:LineJourney,room:string,f:number,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([J],3);await untilWheel(j,[J],s=>s.room===room&&s.ground&&s.f===f,130,stroke);
 await stroke([],7);return j.stand(room,f);
}
/** Diagnostic only: change genuine ownership in an isolated loaded archive to
 * exercise strict gate projection; these mutations never count as a positive route. */
export async function setWestDiagnostic(page:Page,value:number|string|boolean){
 return page.evaluate(({key,value})=>{
  const p=(window as unknown as W).__game.scene as Play;
  p.save.flags[key]=value as number;return p.save.flags[key];
 },{key:WEST,value});
}

/** Exact new shaft steps follow native geometry, independent of any pole outcome. */
export async function shearsWheelDescent(j:LineJourney){
 await dryWheelWalk(j,SHEARS,22.5,14);await hopToward(j.page,j,SHEARS,25.5,12);await hopToward(j.page,j,SHEARS,29.5,11);
 await dryWheelWalk(j,SHEARS,102.5,11);await dryWheelWalk(j,SHEARS,104.5,11);
 for(const f of [14,17,20,23,26,29,32,35,38,41,44,48]){
  if(f===41)await dryWheelWalk(j,SHEARS,108.5,38);
  if(f===29)await dryWheelWalk(j,SHEARS,104.5,26);
  if(f===48)await dryWheelWalk(j,SHEARS,104.5,44);
  await dropWheel(j,SHEARS,f);
 }
}
export async function shearsToWheel(j:LineJourney,stroke:Stroke=j.drive){
 await dryWheelWalk(j,SHEARS,104.5,48);
 await untilWheel(j,[D,J],s=>s.room===WHEEL,90,stroke);
 await stroke([],25);await j.stand(WHEEL,3);
}
export async function shearsWheelAscent(j:LineJourney,witness?:(name:string)=>Promise<unknown>){
 await dryWheelWalk(j,SHEARS,104.5,48);await hopToward(j.page,j,SHEARS,108.5,47);await hopToward(j.page,j,SHEARS,108.5,44);
 if(witness){await dryWheelWalk(j,SHEARS,88.5,44);await j.drive([],24);await witness('190-actual-Shears-lower-rack-dry-support');await dryWheelWalk(j,SHEARS,108.5,44);}
 for(const f of [41,38,35,32,29,26,23,20,17,14,11]){
  if(f===35)await dryWheelWalk(j,SHEARS,104.5,38);
  if(f===29)await dryWheelWalk(j,SHEARS,104.5,32);
  await hopToward(j.page,j,SHEARS,f===41||f===38?108.5:104.5,f);
  if(f===41&&witness)await witness('190-actual-Shears-reinforced-f41-rest');
 }
 await dryWheelWalk(j,SHEARS,43.5,11);
}
export async function wheelRoofDown(j:LineJourney){
 await dryWheelWalk(j,WHEEL,14.5,3);for(const f of [6,9,12])await dropWheel(j,WHEEL,f);
}
export async function wheelRoofUp(j:LineJourney){
 await dryWheelWalk(j,WHEEL,14.5,12);for(const f of [9,6,3])await riseWheel(j,WHEEL,f);
}
export async function wheelToShears(j:LineJourney,stroke:Stroke=j.drive){
 await untilWheel(j,[J],s=>s.room===SHEARS,90,stroke);await stroke([],25);await j.stand(SHEARS,48);
}
export async function wheelBottomDown(j:LineJourney){
 await dryWheelWalk(j,WHEEL,44.5,12);await dropWheel(j,WHEEL,14);
}
export async function wheelToSpur(j:LineJourney,stroke:Stroke=j.drive){
 await untilWheel(j,[D,J],s=>s.room===SPUR,90,stroke);await stroke([],25);await j.stand(SPUR,3);
}
export async function spurRoofDown(j:LineJourney){
 await dryWheelWalk(j,SPUR,74.5,3);for(const f of [6,9,11])await dropWheel(j,SPUR,f);await dryWheelWalk(j,SPUR,82.5,11);
}
export async function spurRoofUp(j:LineJourney){
 await dryWheelWalk(j,SPUR,78.5,11);await hopToward(j.page,j,SPUR,75.5,9);await hopToward(j.page,j,SPUR,74.5,6);await hopToward(j.page,j,SPUR,74.5,3);
}
export async function spurToWheel(j:LineJourney,stroke:Stroke=j.drive){
 await untilWheel(j,[J],s=>s.room===WHEEL,90,stroke);await untilWheel(j,[],s=>s.room===WHEEL&&s.ground&&(s.f===12||s.f===14),120,stroke);
}
export async function wheelBottomUp(j:LineJourney){
 if((await wheelRead(j.page)).f===14){await dryWheelWalk(j,WHEEL,44.5,14);await riseWheel(j,WHEEL,12);}else await j.stand(WHEEL,12);
}
export async function isolateNoKit(page:Page){
 // The old Spur first proved its actual ascent with legacy Swim+Double.
 // Only a synthetic loaded diagnostic is then stripped to isolate new gate conditions.
 return page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;p.save.abilities=[];return [...p.save.abilities];
 });
}
export async function wheelLaunch(j:LineJourney){
 await dryWheelWalk(j,WHEEL,56.5,12);
 await j.drive([],3);await j.page.keyboard.down(J);
 try{
  await untilWheel(j,[],s=>s.f<=8.95,55);
  await untilWheel(j,[R],s=>s.x>=60.5,55);
 }finally{await j.page.keyboard.up(J);}
 await untilWheel(j,[],s=>s.ground&&s.f===9,90);await dryWheelWalk(j,WHEEL,61.5,9);
}
export async function wheelCatchRecovery(j:LineJourney){
 if((await wheelRead(j.page)).x>65.75)await untilWheel(j,[L],s=>s.x<=65.75,150);
 await j.drive([],8);await j.stand(WHEEL,15);
 await hopToward(j.page,j,WHEEL,65.5,12);await hopToward(j.page,j,WHEEL,62.5,9);
 await j.stand(WHEEL,9);
}
export async function wheelLock(j:LineJourney,stroke:Stroke=j.drive){
 await stroke([],3);await untilWheel(j,[],s=>s.actor?.canPress===true,270,stroke);
 const before=await wheelRead(j.page);expect(before.actor?.bridgeX).toBeGreaterThan(64);expect(before.actor?.bridgeX).toBeLessThanOrEqual(65.75);
 await stroke([U],1);expect((await wheelRead(j.page)).actor).toMatchObject({phase:'locked',cargoPose:'deck',rideDistance:0});
 await stroke([],1);
}
export async function wheelBoard(j:LineJourney,stroke:Stroke=j.drive){
 await untilWheel(j,[R],s=>s.x>=65.5,90,stroke);await stroke([],3);
 await untilWheel(j,[],s=>s.actor?.phase==='riding'&&s.actor.bridge.riding===true,70,stroke);
 const s=await wheelRead(j.page);expect(s).toMatchObject({room:WHEEL,f:9,...safeWheel,actor:{phase:'riding',bridge:{active:true,oneWay:true,riding:true}}});
}
export async function wheelDropFromRide(j:LineJourney,x:number,stroke:Stroke=j.drive){
 await untilWheel(j,[],s=>s.x>=x&&s.actor?.bridge.riding===true,100,stroke);
 const old=await wheelRead(j.page);expect(old.actor?.phase).toBe('riding');
 await stroke([D,J],2);await untilWheel(j,[],s=>s.room===WHEEL&&s.f===15&&s.ground,130,stroke);
 const fallen=await wheelRead(j.page);expect(fallen).toMatchObject({room:WHEEL,f:15,...safeWheel,actor:{phase:'cycling',rideDistance:0,cargoPose:'deck'}});
 return old;
}
export async function wheelPickup(j:LineJourney,stroke:Stroke=j.drive){
 await untilWheel(j,[],s=>s.actor?.phase==='ready'&&s.actor.bridge.riding===true,150,stroke);
 const carried=await wheelRead(j.page);expect(carried.actor?.rideDistance).toBeGreaterThanOrEqual(6);
 expect(carried.actor).toMatchObject({phase:'ready',cargoPose:'deck',canTake:false});
 // A fresh premature tap while still truly aboard cannot take the pole.
 await stroke([U],1);await stroke([],1);
 expect((await wheelRead(j.page)).actor).toMatchObject({phase:'ready',cargoPose:'deck',canTake:false});
 await untilWheel(j,[R],s=>s.x>=78.5,90,stroke);await stroke([],7);
 await untilWheel(j,[],s=>s.actor?.canTake===true,25,stroke);
 await stroke([U],1);await stroke([],3);
 expect((await wheelRead(j.page)).actor).toMatchObject({phase:'carrying',cargoPose:'held'});
}
export async function wheelGive(j:LineJourney,stroke:Stroke=j.drive){
 await untilWheel(j,[R],s=>s.x>=82.5,75,stroke);await stroke([],7);
 await stroke([U],1);await stroke([],3);
 return wheelRead(j.page);
}
