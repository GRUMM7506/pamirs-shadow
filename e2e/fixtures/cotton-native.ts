/** 188: genuine old route fixtures and read-only actual bale witnesses. */
import {expect,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {reedBoot,type ReedNative} from './reed-native';
import {NET,SPOOR,WAVES,L,R,U,D,J,oldSpoor,oldWaves,spoorArchive,yardHistory,netRead,safeNet,netRaw,netWrites,watchNetWrites,
 isolateNoDouble,fromSpoorNet,netRightUp,netLeftDown,netRepairVisit,netRepairReturn,netLeftUp,netToWaves,wavesRoofDown,wavesRoofUp,wavesToNet,
 startKnots,crossKnots,continuousKeys,reedInventory,type Stroke} from './high-net-native';
import {hopToward} from './road-native';
import {straightUp} from './measure-native';
export {NET,SPOOR,WAVES,L,R,U,D,J,oldSpoor,oldWaves,spoorArchive,yardHistory,netRead,safeNet,netRaw,netWrites,watchNetWrites,
 isolateNoDouble,fromSpoorNet,netRightUp,netLeftDown,netRepairVisit,netRepairReturn,netLeftUp,netToWaves,wavesRoofDown,wavesRoofUp,wavesToNet,
 startKnots,crossKnots,continuousKeys,reedInventory,hopToward,type Stroke};
export const COTTON='t_cotton',MOOR='t_moor',PASS='t_cotton_pass';
export type CottonNative=ReedNative;
type W=Window&{__game:Game};
export const safeCotton={hp:5,ground:true,wet:false,air:600,deaths:0,clip:false};
export async function oldNet(page:Page,save:Partial<SaveData>={}){
 const j=await reedBoot(page,NET,{...spoorArchive,visited:[...yardHistory,NET],abilities:['double'],...save},{quality:0});
 await j.boot();await j.stand(NET,28);return j;
}
export async function oldCotton(page:Page,save:Partial<SaveData>={}){
 const j=await reedBoot(page,COTTON,{...spoorArchive,visited:[...yardHistory,NET,COTTON],abilities:['double'],...save},{quality:0});
 await j.boot();return j;
}
type Trial={phase:string;baleX:number;baleY:number;angle:number;progress:number;localRetry:boolean;earned:boolean;catchable(p:Play):boolean;nameVisible(p:Play):boolean};
export function cottonRead(page:Page,render=false){
 return page.evaluate(({NET,COTTON,MOOR,PASS,render})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
  if(render)g.render(1);
  const a=p.ents.find(e=>'phase'in e&&'baleX'in e&&'baleY'in e) as unknown as Trial|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
   [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2),
     overlapsX:h.x<e.x+e.w&&h.x+h.body.w>e.x,allowed:'isOpen'in e?(e as unknown as {isOpen(p:Play):boolean}).isOpen(p):null}]:[]);
  const col=(x:number,t:number,b:number)=>Array.from({length:b-t+1},(_,i)=>p.map.get(x,t+i));
  return {room:p.def.id,x:h.cx/16,y:h.cy/16,f:h.bottom/16,hp:p.hp,ground:h.onGround,wet:h.inWater,wading:h.wading,swimming:h.swimming,air:h.air,
   deaths:p.save.deaths,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),vx:h.body.vx,vy:h.body.vy,double:h.doubleAvail,state:h.state,facing:h.facing,
   abilities:[...p.save.abilities],flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],bosses:[...p.save.bosses],
   heartShards:p.save.heartShards,light:p.light,lighting:p.lighting,saveId:p.save.saveId,visits:[...p.save.visited],shape:p.def.footprint?.join('/'),gates,
   receipt:p.save.flags[PASS]??0,actor:a?{phase:a.phase,baleX:a.baleX/16,baleY:a.baleY/16,angle:a.angle,progress:a.progress,localRetry:a.localRetry,earned:a.earned,catchable:a.catchable(p),nameVisible:a.nameVisible(p)}:null,
   netWest:p.def.id===NET?col(0,40,44):null,cottonEast:p.def.id===COTTON?col(59,6,10):null,
   moorLower:p.def.id===COTTON?col(0,23,27):null,moorUpper:p.def.id===COTTON?col(0,19,21):null,
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
   moorMarker:p.ents.some(e=>'to'in e&&e.to===MOOR),toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,
   stops:(p.def.ents??[]).filter(e=>e.type==='save').length};
 },{NET,COTTON,MOOR,PASS,render});
}
export type CottonState=Awaited<ReturnType<typeof cottonRead>>;
export async function untilCotton(j:CottonNative,keys:string[],want:(s:CottonState)=>boolean,limit:number,stroke:Stroke=j.drive){
 let s=await cottonRead(j.page);
 if(stroke===j.drive){
  for(const k of keys)await j.page.keyboard.down(k);
  try{for(let t=0;t<limit&&!want(s);t+=3){await j.drive([],3);s=await cottonRead(j.page);}}
  finally{for(const k of keys)await j.page.keyboard.up(k);}
 }else for(let t=0;t<limit&&!want(s);t+=3){await stroke(keys,3);s=await cottonRead(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export async function captureCotton(j:CottonNative,info:TestInfo,name:string,n=0){
 if(n)await j.page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++){g.update();g.render(1);}},n);
 await j.capture(info,name);
}
export async function freshCotton(j:CottonNative,keys:string[],n=1,settle=3,stroke:Stroke=j.drive){
 await stroke([],3);await stroke(keys,n);if(settle)await stroke([],settle);return cottonRead(j.page);
}

export async function actualNetLowerFromSpoor(j:CottonNative){
 await fromSpoorNet(j);await netRightUp(j);
 await startKnots(j,'right');
 for(let i=0;i<30;i++){if((await netRead(j.page)).trial?.phase==='firm')break;await j.drive([],1);}
 expect((await netRead(j.page)).trial?.phase).toBe('firm');
 await crossKnots(j,'right',continuousKeys(j));
 expect((await netRead(j.page)).trial).toMatchObject({contacted:[0,1,2],progress:0});
 await netLeftDown(j);await netRepairVisit(j);
}
export async function actualNetLowerFromWaves(j:CottonNative){
 await wavesRoofUp(j);await wavesToNet(j);await netRepairVisit(j);
}
async function cottonDrop(j:CottonNative,room:string,f:number,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([D,J],2);await stroke([],38);await j.stand(room,f);
}
export async function cottonApproach(j:CottonNative){
 await j.walk(25.5,.22);await j.stand(NET,45);
 for(const f of [48,51,54,57,60])await cottonDrop(j,NET,f);
 await j.walk(5.5,.22);await j.stand(NET,60);
 for(const f of [57,54,51,48,45])await straightUp(j,NET,f);
 await j.walk(3.5,.22);await j.drive([],10);await j.stand(NET,45);
}
export async function cottonReturnToOldRepair(j:CottonNative){
 await j.walk(5.5,.22);await j.stand(NET,45);
 for(const f of [48,51,54,57,60])await cottonDrop(j,NET,f);
 await j.walk(25.5,.22);await j.stand(NET,60);
 for(const f of [57,54,51,48,45])await straightUp(j,NET,f);
 await j.walk(35.5,.22);await j.drive([],10);await j.stand(NET,45);
}
export async function fromNetCotton(j:CottonNative,stroke:Stroke=j.drive){
 // The preceding genuine approach has already reached the exact western bank.
 await j.walk(3.5,.22);await j.stand(NET,45);
 if(stroke===j.drive)await j.through([L],COTTON,120);
 else await untilCotton(j,[L],s=>s.room===COTTON,120,stroke);
 await stroke([],25);await j.stand(COTTON,11);
}
export async function toNetCotton(j:CottonNative,stroke:Stroke=j.drive){
 await j.walk(56.5,.22);await j.drive([],10);await j.stand(COTTON,11);
 if(stroke===j.drive)await j.through([R],NET,120);
 else await untilCotton(j,[R],s=>s.room===NET,120,stroke);
 await stroke([],25);await j.stand(NET,45);
}

export const cottonUpperRoute=[[36.5,13],[28.5,15],[20.5,17],[12.5,19],[6.5,22]] as const;
export const cottonLowerRoute=[[11.5,25],[16.5,28],[21.5,31],[25.5,34],[28.5,37],[32.5,39],[39.5,40],[46.5,43]] as const;
export async function cottonDryWalk(j:CottonNative,x:number,f:number){
 await j.walk(x,.22);await untilCotton(j,[],s=>s.room===COTTON&&s.ground&&s.f===f,80);return j.stand(COTTON,f);
}
export async function cottonToTurn(j:CottonNative){
 await j.stand(COTTON,11);
 for(const [x,f] of cottonUpperRoute)await cottonDryWalk(j,x,f);
}
export async function cottonTurnToCatch(j:CottonNative){
 await j.stand(COTTON,22);
 for(const [x,f] of cottonLowerRoute)await cottonDryWalk(j,x,f);
}
export async function cottonToCatch(j:CottonNative){
 await cottonToTurn(j);await cottonTurnToCatch(j);
}
export async function cottonReturnToTurn(j:CottonNative){
 await j.stand(COTTON,43);
 for(const [x,f,y,to] of [[43.5,43,41.5,40],[36.5,40,34.5,39],[30.5,39,28.5,37],[27.5,37,25.5,34],
  [24.5,34,22.5,31],[19.5,31,17.5,28],[14.5,28,12.5,25],[9.5,25,7.5,22]] as const){
  await cottonDryWalk(j,x,f);await hopToward(j.page,j,COTTON,y,to);
 }
}
export async function cottonReturnTop(j:CottonNative){
 await cottonReturnToTurn(j);return cottonTurnReturnTop(j);
}
export async function cottonTurnReturnTop(j:CottonNative){
 await cottonDryWalk(j,7.5,22);
 const held=continuousKeys(j);
 await held([],3);await untilCotton(j,[J],s=>s.f<=18.95,50,held);
 await untilCotton(j,[R,J],s=>s.x>=9.5,45,held);await held([],20);
 await untilCotton(j,[],s=>s.ground&&s.f===19,60,held);await j.stand(COTTON,19);
 for(const [x,f,y,to] of [[14.5,19,15.5,17],[22.5,17,23.5,15],[30.5,15,31.5,13],[38.5,13,39.5,11]] as const){
  await cottonDryWalk(j,x,f);await hopToward(j.page,j,COTTON,y,to);
 }
 await j.walk(49.5,.22);await j.stand(COTTON,11);
}

/** Actual continuous race, not a succession of scripted arrival teleports. */
export async function cottonRaceToCatch(j:CottonNative,stroke:Stroke=j.drive){
 await untilCotton(j,[L],s=>s.x<=6.5,450,stroke);
 await untilCotton(j,[],s=>s.ground&&s.f===22,80,stroke);
 await untilCotton(j,[R],s=>s.x>=46.5,450,stroke);
 await stroke([],10);await untilCotton(j,[],s=>s.ground&&s.f===43&&Math.abs(s.vx)<.72,60,stroke);
 expect(await cottonRead(j.page)).toMatchObject({room:COTTON,f:43,...safeCotton});
}
export async function cottonShelfFromCatch(j:CottonNative){
 await cottonDryWalk(j,43.5,43);await hopToward(j.page,j,COTTON,41.5,40);await cottonDryWalk(j,39.5,40);
}
export async function cottonRetryRace(j:CottonNative,stroke:Stroke=j.drive){
 await untilCotton(j,[R],s=>s.x>=45.8,135,stroke);
 await untilCotton(j,[],s=>s.ground&&s.f===43&&Math.abs(s.vx)<.72,60,stroke);
 expect(await cottonRead(j.page)).toMatchObject({room:COTTON,f:43,...safeCotton});
}
export async function cottonLocalLaunch(j:CottonNative,stroke:Stroke=j.drive){
 await j.walk(39.5,.22);await j.drive([],8);await j.stand(COTTON,40);
 const s=await freshCotton(j,[U],1,0,stroke);expect(s.actor).toMatchObject({phase:'rolling',localRetry:true,earned:false});
 return s;
}
export async function cottonShallowVisit(j:CottonNative,stroke:Stroke=j.drive){
 await cottonDryWalk(j,50.5,44);await untilCotton(j,[R],s=>s.x>=53.5,130,stroke);await stroke([],18);
 const s=await cottonRead(j.page);expect(s).toMatchObject({room:COTTON,f:46,hp:5,ground:true,wet:true,wading:true,swimming:false,air:600,deaths:0,clip:false});return s;
}

export async function cottonShallowReturn(j:CottonNative){
 await hopToward(j.page,j,COTTON,50.5,44);await hopToward(j.page,j,COTTON,48.5,43);
 await cottonDryWalk(j,46.5,43);
}
