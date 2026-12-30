/** 189: genuine previous Cotton checkpoints and read-only boat/pile witnesses. */
import {expect,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {reedBoot,type ReedNative} from './reed-native';
import {COTTON,NET,SPOOR,WAVES,MOOR,PASS,L,R,U,D,J,oldSpoor,oldWaves,oldNet,oldCotton,spoorArchive,yardHistory,netRead,safeNet,netRaw,netWrites,watchNetWrites,
 isolateNoDouble,actualNetLowerFromSpoor,actualNetLowerFromWaves,cottonApproach,cottonReturnToOldRepair,fromNetCotton,toNetCotton,netRepairReturn,netToWaves,wavesRoofDown,
 cottonRead,safeCotton,untilCotton,captureCotton,freshCotton,reedInventory,hopToward,continuousKeys,cottonToTurn,cottonTurnReturnTop,cottonDryWalk,type Stroke} from './cotton-native';
export {COTTON,NET,SPOOR,WAVES,MOOR,PASS,L,R,U,D,J,oldSpoor,oldWaves,oldNet,oldCotton,spoorArchive,yardHistory,netRead,safeNet,netRaw,netWrites,watchNetWrites,
 isolateNoDouble,actualNetLowerFromSpoor,actualNetLowerFromWaves,cottonApproach,cottonReturnToOldRepair,fromNetCotton,toNetCotton,netRepairReturn,netToWaves,wavesRoofDown,
 cottonRead,safeCotton,untilCotton,captureCotton,freshCotton,reedInventory,hopToward,continuousKeys,cottonToTurn,cottonTurnReturnTop,cottonDryWalk,type Stroke};
export const RIM='rim_river_road';
export type MoorNative=ReedNative;
type W=Window&{__game:Game};
export const safeMoor={hp:5,ground:true,wet:false,air:600,deaths:0,clip:false};
type Trial={phase:string;boatX:number;boatY:number;progress:number;carriageX:number;rideDistance:number;pileWitness:boolean;carriage:{x:number;y:number;w:number;active:boolean;oneWay:boolean};catchable(p:Play):boolean;nameVisible(p:Play):boolean;receiptRead(p:Play):boolean};
export async function oldMoor(page:Page,save:Partial<SaveData>={}){
 const j=await reedBoot(page,MOOR,{...spoorArchive,visited:[...yardHistory,NET,COTTON,MOOR],abilities:['double'],...save},{quality:0});
 await j.boot();return j;
}
export function moorRead(page:Page,render=false){
 return page.evaluate(({COTTON,MOOR,RIM,PASS,render})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
  if(render)g.render(1);
  const trial=p.ents.find(e=>'phase'in e&&'boatX'in e&&'boatY'in e) as unknown as Trial|undefined;
  const lookout=p.ents.find(e=>'text'in e&&'show'in e&&Math.abs(e.cx/16-46.5)<.5) as unknown as {text:string;show:number;isVisible?:(p:Play)=>boolean}|undefined;
  const fare=p.ents.find(e=>'armed'in e&&'remaining'in e&&'active'in e) as unknown as {armed:boolean;remaining:number;active(p:Play):boolean}|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
   [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2),
     overlapsX:h.x<e.x+e.w&&h.x+h.body.w>e.x,allowed:'isOpen'in e?(e as unknown as {isOpen(p:Play):boolean}).isOpen(p):null}]:[]);
  const col=(x:number,t:number,b:number)=>Array.from({length:b-t+1},(_,i)=>p.map.get(x,t+i));
  const row=(l:number,r:number,y:number)=>Array.from({length:r-l+1},(_,i)=>p.map.get(l+i,y));
  return {room:p.def.id,x:h.cx/16,y:h.cy/16,f:h.bottom/16,hp:p.hp,ground:h.onGround,wet:h.inWater,wading:h.wading,swimming:h.swimming,air:h.air,
   deaths:p.save.deaths,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),vx:h.body.vx,vy:h.body.vy,double:h.doubleAvail,state:h.state,facing:h.facing,
   abilities:[...p.save.abilities],flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],bosses:[...p.save.bosses],
   heartShards:p.save.heartShards,light:p.light,lighting:p.lighting,saveId:p.save.saveId,visits:[...p.save.visited],shape:p.def.footprint?.join('/'),gates,
   receipt:p.save.flags[PASS]??0,fare:fare?{armed:fare.armed,remaining:fare.remaining,active:fare.active(p)}:null,actor:trial?{phase:trial.phase,boatX:trial.boatX/16,boatY:trial.boatY/16,progress:trial.progress,
     catchable:trial.catchable(p),nameVisible:trial.nameVisible(p),receiptRead:trial.receiptRead(p),carriageX:trial.carriageX/16,rideDistance:trial.rideDistance/16,pileWitness:trial.pileWitness,
     carriage:{x:trial.carriage.x/16,y:trial.carriage.y/16,w:trial.carriage.w/16,active:trial.carriage.active,oneWay:trial.carriage.oneWay,riding:trial.carriage.active&&h.onGround&&h.bottom===trial.carriage.y&&h.x+h.body.w>trial.carriage.x&&h.x<trial.carriage.x+trial.carriage.w}}:null,
   cottonMain:p.def.id===COTTON?col(0,23,27):null,cottonFare:p.def.id===COTTON?col(0,19,21):null,
   moorMain:p.def.id===MOOR?col(59,40,44):null,moorFare:p.def.id===MOOR?col(59,36,38):null,
   moorRim:p.def.id===MOOR?row(13,16,0):null,
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
   rimMarker:p.ents.some(e=>'to'in e&&e.to===RIM),lookout:lookout?{text:lookout.text,show:lookout.show,visible:lookout.isVisible?.(p)??true}:null,toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,
   stops:(p.def.ents??[]).filter(e=>e.type==='save').length};
 },{COTTON,MOOR,RIM,PASS,render});
}
export type MoorState=Awaited<ReturnType<typeof moorRead>>;
export async function untilMoor(j:MoorNative,keys:string[],want:(s:MoorState)=>boolean,limit:number,stroke:Stroke=j.drive){
 let s=await moorRead(j.page);
 if(stroke===j.drive){
  for(const k of keys)await j.page.keyboard.down(k);
  try{for(let t=0;t<limit&&!want(s);t+=3){await j.drive([],3);s=await moorRead(j.page);}}
  finally{for(const k of keys)await j.page.keyboard.up(k);}
 }else for(let t=0;t<limit&&!want(s);t+=3){await stroke(keys,3);s=await moorRead(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export async function captureMoor(j:MoorNative,info:TestInfo,name:string,n=0){
 if(n)await j.page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++){g.update();g.render(1);}},n);
 await j.capture(info,name);
}
export async function freshMoor(j:MoorNative,keys:string[],n=1,settle=3,stroke:Stroke=j.drive){
 await stroke([],3);await stroke(keys,n);if(settle)await stroke([],settle);return moorRead(j.page);
}
export async function moorCottonLower(j:MoorNative){
 await cottonToTurn(j);await alignCottonShaft(j,22);
 for(const f of [25,28]){await j.drive([],3);await j.drive([D,J],2);await j.drive([],38);await j.stand(COTTON,f);}
}
export async function fromCottonMoor(j:MoorNative,stroke:Stroke=j.drive){
 await alignCottonShaft(j,28);
 if(stroke===j.drive)await j.through([L],MOOR,120);
 else await untilMoor(j,[L],s=>s.room===MOOR,120,stroke);
 await stroke([],25);await j.stand(MOOR,45);
}
export async function toCottonMoor(j:MoorNative,stroke:Stroke=j.drive){
 await j.walk(56.5,.22);await j.drive([],10);await j.stand(MOOR,45);
 if(stroke===j.drive)await j.through([R],COTTON,120);
 else await untilMoor(j,[R],s=>s.room===COTTON,120,stroke);
 await stroke([],25);await j.stand(COTTON,28);
}
export async function alignCottonShaft(j:MoorNative,f:number){
 await j.walk(3.875,.12);await j.drive([],10);await j.stand(COTTON,f);
 const s=await moorRead(j.page);expect(s.x).toBeGreaterThanOrEqual(3.75);expect(s.x).toBeLessThanOrEqual(4.0);
}
export async function returnCottonTurn(j:MoorNative){
 await alignCottonShaft(j,28);
 for(const f of [25,22]){await j.drive([J],33);await j.drive([],17);await j.stand(COTTON,f);}
 await cottonDryWalk(j,6.5,22);
}

export async function cottonFareBank(j:MoorNative){
 await cottonToTurn(j);await cottonDryWalk(j,2.5,22);
}
export async function moorPaidFareArrival(j:MoorNative,stroke:Stroke=j.drive){
 if(stroke===j.drive)await j.through([L],MOOR,120);
 else await untilMoor(j,[L],s=>s.room===MOOR,120,stroke);
 await stroke([],25);await j.stand(MOOR,39);
}
export async function moorFareDown(j:MoorNative){
 await j.walk(52.5,.22);await j.stand(MOOR,39);
 for(const f of [42,45]){
  await j.drive([],3);await j.drive([D,J],2);await j.drive([],38);await j.stand(MOOR,f);
 }
}
export async function moorLaunch(j:MoorNative){
 await moorDryWalk(j,46.5,45);const held=continuousKeys(j);await held([],3);
 await untilMoor(j,[J],s=>s.f<=41.95,50,held);await untilMoor(j,[L,J],s=>s.x<=44.5,50,held);await held([],25);
 await untilMoor(j,[],s=>s.ground&&s.f===42,70,held);await moorDryWalk(j,44.5,42);
 await hopToward(j.page,j,MOOR,41.5,39);await j.drive([],8);await j.stand(MOOR,39);
}
export async function moorDryWalk(j:MoorNative,x:number,f:number){
 await j.walk(x,.22);await untilMoor(j,[],s=>s.room===MOOR&&s.ground&&s.f===f&&!s.wet,90);return j.stand(MOOR,f);
}
export async function moorDockFromLaunch(j:MoorNative){
 await moorDryWalk(j,44.5,42);await moorDryWalk(j,47.5,45);
}
export async function moorPileFromEast(j:MoorNative){
 await moorDryWalk(j,43.5,45);await untilMoor(j,[L],s=>s.x<=33.5,130);await untilMoor(j,[],s=>s.ground&&s.f===46,100);
 await hopToward(j.page,j,MOOR,31.5,44);await hopToward(j.page,j,MOOR,28.5,42);await moorDryWalk(j,27.5,42);
}
export async function moorWestFromPile(j:MoorNative){
 await untilMoor(j,[L],s=>s.x<=22.5,100);await untilMoor(j,[],s=>s.ground&&s.f===46,100);
 await j.walk(12.5,.22);await hopToward(j.page,j,MOOR,9.5,45);await j.stand(MOOR,45);
}
export async function moorPileFromWest(j:MoorNative){
 await moorDryWalk(j,9.5,45);await untilMoor(j,[R],s=>s.x>=22.5,140);await untilMoor(j,[],s=>s.ground&&s.f===46,100);
 await hopToward(j.page,j,MOOR,24.5,44);await hopToward(j.page,j,MOOR,27.5,42);
}
export async function moorEastFromPile(j:MoorNative){
 await untilMoor(j,[R],s=>s.x>=33.5,100);await untilMoor(j,[],s=>s.ground&&s.f===46,100);
 await untilMoor(j,[R],s=>s.x>=41.5,120);await hopToward(j.page,j,MOOR,46.5,45);await moorDryWalk(j,47.5,45);
}
export async function moorLookout(j:MoorNative){
 await moorDryWalk(j,6.5,45);
 for(const f of [42,39,36,33,30,27,24,21,18,15,12,11]){
  if(f===30)await moorDryWalk(j,9.5,33);
  if(f===18)await moorDryWalk(j,6.5,21);
  await hopToward(j.page,j,MOOR,f===30||f===12?9.5:6.5,f);
 }
 await moorDryWalk(j,27.5,11);await hopToward(j.page,j,MOOR,30.5,8);await moorDryWalk(j,46.5,8);
}
export async function moorReturnLookout(j:MoorNative){
 await moorDryWalk(j,28.5,11);await moorDryWalk(j,6.5,11);
 for(const f of [15,18,21,24,27,30,33,36,39,42,45]){
  if(f===18)await moorDryWalk(j,6.5,15);
  if(f===30)await moorDryWalk(j,9.5,27);
  await j.drive([],3);await j.drive([D,J],2);await j.drive([],38);await j.stand(MOOR,f);
  if(f===33)await moorDryWalk(j,6.5,33);
 }
}

export async function moorReady(j:MoorNative,stroke:Stroke=j.drive){
 await j.walk(41.5,.22);await j.drive([],8);await j.stand(MOOR,39);
 const a=await freshMoor(j,[U],1,0,stroke);expect(a.actor).toMatchObject({phase:'ready',progress:0});
 return a;
}
export async function moorBoard(j:MoorNative,stroke:Stroke=j.drive){
 await untilMoor(j,[L],s=>s.x<=39.5,95,stroke);await stroke([],7);
 await untilMoor(j,[],s=>s.actor?.phase==='drifting',90,stroke);
 expect(await moorRead(j.page)).toMatchObject({room:MOOR,f:39,...safeMoor});
}
export async function moorRideToPile(j:MoorNative,stroke:Stroke=j.drive){
 await untilMoor(j,[],s=>s.actor?.carriageX===27&&s.ground&&s.f===39,170,stroke);
 expect((await moorRead(j.page)).actor).toMatchObject({carriage:{riding:true,active:true,oneWay:true}});expect((await moorRead(j.page)).actor!.rideDistance).toBeGreaterThanOrEqual(6);
 await stroke([],2);await stroke([D,J],1);
 await untilMoor(j,[],s=>s.ground&&s.f===42,90,stroke);await j.stand(MOOR,42);expect((await moorRead(j.page)).actor?.pileWitness).toBe(true);
}
export async function moorEarlyRelease(j:MoorNative,stroke:Stroke=j.drive){
 await untilMoor(j,[],s=>s.x<=34.5&&s.ground&&s.f===39,130,stroke);
 await stroke([],2);await stroke([D,J],2);await untilMoor(j,[],s=>s.ground&&s.f===46,100,stroke);
 const water=await moorRead(j.page);expect(water).toMatchObject({room:MOOR,f:46,hp:5,ground:true,wet:true,wading:true,swimming:false,air:600,deaths:0,clip:false,actor:{pileWitness:false}});
 return water;
}
