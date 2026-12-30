/** 187: independent real old-checkpoint transit with read-only native net witnesses. */
import {expect,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {reedBoot,type ReedNative,reedInventory} from './reed-native';
import {spoorArchive,SPOOR,NET,WAVES,reachSpoorTracks} from './spoor-native';
import {yardHistory} from './waves-native';
import {D,J,L,R,U} from './well-native';
import {hopToward} from './road-native';
import {straightUp} from './measure-native';
export {SPOOR,NET,WAVES,D,J,L,R,U,spoorArchive,yardHistory,reachSpoorTracks,reedInventory};
export type NetNative=ReedNative;
type W=Window&{__game:Game;__netWrites:number};
type Solid={x:number;y:number;w:number;h:number;active:boolean;oneWay:boolean};
type Trial={phase:string;contacted:readonly number[];remaining:number;supports:readonly Solid[];progress:number;direction:0|1;nameVisible(p:Play):boolean};
export const safeNet={hp:5,ground:true,wet:false,air:600,deaths:0,clip:false};
export const oldNetFlags={...spoorArchive.flags};
export type Stroke=(keys:string[],n:number)=>Promise<unknown>;
export async function oldSpoor(page:Page,save:Partial<SaveData>={}){
 const j=await reedBoot(page,SPOOR,{...spoorArchive,visited:yardHistory,abilities:['double'],...save},{quality:0});
 await j.boot();return j;
}
export async function oldWaves(page:Page,save:Partial<SaveData>={}){
 const j=await reedBoot(page,WAVES,{...spoorArchive,visited:[...yardHistory,WAVES],abilities:['double'],...save},{quality:0});
 await j.boot();return j;
}
export async function watchNetWrites(page:Page){
 await page.addInitScript(()=>{
  const w=window as unknown as W,set=Storage.prototype.setItem;w.__netWrites=0;
  Storage.prototype.setItem=function(key:string,val:string){
   if(key==='expedition4:pamir_shadow_slot_0')w.__netWrites++;
   return set.call(this,key,val);
  };
 });
}
export const netWrites=(page:Page)=>page.evaluate(()=>(window as unknown as W).__netWrites??0);
export const netRaw=(page:Page)=>page.evaluate(()=>localStorage.getItem('expedition4:pamir_shadow_slot_0'));
export async function isolateNoDouble(page:Page,fake=true){
 // Only on an already-lawful live checkpoint to isolate the new physical gate.
 // The position/velocity, room, original stored save and visit history never change.
 await page.evaluate(fake=>{
  const p=(window as unknown as W).__game.scene as Play;
  p.save.abilities=p.save.abilities.filter(a=>a!=='double');
  if(fake)p.save.flags['ab:double']=1;
 },fake);
}
export function netRead(page:Page,render=false){
 return page.evaluate(({SPOOR,NET,WAVES,render})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
  if(render)g.render(1);
  const trial=p.ents.find(e=>'phase'in e&&'contacted'in e&&'supports'in e) as unknown as Trial|undefined;
  const repair=p.ents.find(e=>'text'in e&&'show'in e&&Math.abs(e.cx/16-35.5)<.5) as unknown as {text:string;show:number;isVisible?:(p:Play)=>boolean}|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
   [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2),
      overlapsX:h.x<e.x+e.w&&h.x+h.body.w>e.x,allowed:'isOpen'in e?(e as unknown as {isOpen(p:Play):boolean}).isOpen(p):null}]:[]);
  const col=(x:number,t:number,b:number)=>Array.from({length:b-t+1},(_,i)=>p.map.get(x,t+i));
  const row=(l:number,r:number,y:number)=>Array.from({length:r-l+1},(_,i)=>p.map.get(l+i,y));
  return {room:p.def.id,x:h.cx/16,y:h.cy/16,f:h.bottom/16,hp:p.hp,ground:h.onGround,wet:h.inWater,air:h.air,
   deaths:p.save.deaths,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),vx:h.body.vx,vy:h.body.vy,
   double:h.doubleAvail,state:h.state,facing:h.facing,abilities:[...p.save.abilities],flags:{...p.save.flags},
   coins:p.save.coins,collected:[...p.save.collected],bosses:[...p.save.bosses],heartShards:p.save.heartShards,light:p.light,lighting:p.lighting,
   saveId:p.save.saveId,visits:[...p.save.visited],shape:p.def.footprint?.join('/'),gates,
   spoorWest:p.def.id===SPOOR?col(0,6,10):null,wavesRoof:p.def.id===WAVES?row(13,16,0):null,
   netEast:p.def.id===NET?col(119,23,27):null,netSouth:p.def.id===NET?row(43,46,50):null,netCotton:p.def.id===NET?col(0,40,44):null,
   trial:trial?{phase:trial.phase,contacted:[...trial.contacted],remaining:trial.remaining,progress:trial.progress,direction:trial.direction,nameVisible:trial.nameVisible(p),
    supports:trial.supports.map(s=>({x:s.x/16,y:s.y/16,w:s.w/16,h:s.h/16,active:s.active,oneWay:s.oneWay,
      riding:s.active&&h.onGround&&Math.abs(h.bottom-s.y)<.001&&h.cx>s.x&&h.cx<s.x+s.w}))}:null,
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
   toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,stops:(p.def.ents??[]).filter(e=>e.type==='save').length,
   cottonMark:p.ents.some(e=>'to'in e&&e.to==='t_cotton'),repair:repair?{text:repair.text,show:repair.show,visible:repair.isVisible?.(p)??true}:null};
 },{SPOOR,NET,WAVES,render});
}
export type NetState=Awaited<ReturnType<typeof netRead>>;
export async function untilNet(j:NetNative,keys:string[],predicate:(s:NetState)=>boolean,limit:number,stroke:Stroke=j.drive){
 let s=await netRead(j.page);
 if(stroke===j.drive){
  for(const key of keys)await j.page.keyboard.down(key);
  try{for(let t=0;t<limit&&!predicate(s);t+=3){await j.drive([],3);s=await netRead(j.page);}}
  finally{for(const key of keys)await j.page.keyboard.up(key);}
 }else for(let t=0;t<limit&&!predicate(s);t+=3){await stroke(keys,3);s=await netRead(j.page);}
 expect(predicate(s),JSON.stringify(s)).toBe(true);return s;
}
export async function captureNet(j:NetNative,info:TestInfo,name:string,n=0){
 if(n)await j.page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++){g.update();g.render(1);}},n);
 await j.capture(info,name);
}
export async function freshNet(j:NetNative,keys:string[],n=1,settle=3,stroke:Stroke=j.drive){
 await stroke([],3);await stroke(keys,n);if(settle)await stroke([],settle);return netRead(j.page);
}
/** The old Spoor floor rises from the real existing recessed bank; never enter from direct preview. */
export async function spoolWest(j:NetNative){
 await reachSpoorTracks(j);await j.walk(3.5,.22);await j.drive([],10);await j.stand(SPOOR,11);
}
export async function fromSpoorNet(j:NetNative,stroke:Stroke=j.drive){
 await spoolWest(j);
 if(stroke===j.drive)await j.through([L],NET,120);
 else await untilNet(j,[L],s=>s.room===NET,120,stroke);
 await stroke([],25);await j.stand(NET,28);
}
export async function toSpoorNet(j:NetNative,stroke:Stroke=j.drive){
 await j.walk(116.5,.22);await j.drive([],12);await j.stand(NET,28);
 if(stroke===j.drive)await j.through([R],SPOOR,120);
 else await untilNet(j,[R],s=>s.room===SPOOR,120,stroke);
 await stroke([],25);await j.stand(SPOOR,11);
}

export async function netRightUp(j:NetNative){
 await j.walk(106.5,.22);await j.stand(NET,28);
 for(const f of [25,22,19,16,13,10])await straightUp(j,NET,f);
}
async function dryDrop(j:NetNative,f:number,room=NET,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([D,J],2);await stroke([],38);await j.stand(room,f);
}
export async function netRightDown(j:NetNative){
 await j.walk(106.5,.22);await j.stand(NET,10);
 for(const f of [13,16,19,22,25,28])await dryDrop(j,f);
}
export async function netLeftDown(j:NetNative){
 await j.walk(44.5,.22);await j.stand(NET,10);
 for(const f of [13,16,19,22,25,28,31,34,37,40,43,47])await dryDrop(j,f);
}
export async function netLeftUp(j:NetNative){
 await j.walk(44.5,.22);await j.stand(NET,47);
 await hopToward(j.page,j,NET,47.5,46);await hopToward(j.page,j,NET,44.5,43);
 for(const f of [40,37,34,31,28,25,22,19,16,13,10])await straightUp(j,NET,f);
}
export async function netToWaves(j:NetNative,stroke:Stroke=j.drive){
 await j.walk(44.5,.22);await j.stand(NET,47);
 if(stroke===j.drive)await j.through([D,J],WAVES,120);
 else await untilNet(j,[D,J],s=>s.room===WAVES,120,stroke);
 await stroke([],25);await j.stand(WAVES,3);
}
export async function wavesRoofDown(j:NetNative){
 await j.walk(17.5,.22);await untilNet(j,[],s=>s.ground&&s.f===5,60);await j.stand(WAVES,5);
 await j.walk(20.5,.22);await untilNet(j,[],s=>s.ground&&s.f===8,60);await j.stand(WAVES,8);
 await j.walk(23.5,.22);await untilNet(j,[],s=>s.ground&&s.f===11,60);await j.stand(WAVES,11);
 await j.walk(29.5,.22);await j.stand(WAVES,11);
}
export async function wavesRoofUp(j:NetNative){
 await j.walk(22.5,.22);await j.stand(WAVES,11);
 await hopToward(j.page,j,WAVES,20.5,8);
 await hopToward(j.page,j,WAVES,17.5,5);
 await hopToward(j.page,j,WAVES,14.5,3);
}
export async function wavesToNet(j:NetNative,stroke:Stroke=j.drive){
 await j.walk(14.5,.22);await j.stand(WAVES,3);
 if(stroke===j.drive)await j.through([J],NET,120);
 else await untilNet(j,[J],s=>s.room===NET,120,stroke);
 await stroke([],35);await j.stand(NET,47);
}
export async function startKnots(j:NetNative,side:'right'|'left',stroke:Stroke=j.drive){
 await j.walk(side==='right'?85.5:55.5,.22);await j.drive([],8);await j.stand(NET,10);
 const begun=await freshNet(j,[U],1,0,stroke);
 expect(begun.trial).toMatchObject({phase:'drying',contacted:[],direction:side==='right'?0:1,progress:0});
 expect(begun.trial?.supports.every(s=>!s.active&&s.oneWay)).toBe(true);
 return begun;
}
/** Controller follows read-only live body position; no synthetic movement/teleport. */
export async function knotJump(j:NetNative,target:number,f:number,stroke:Stroke=j.drive,limit=95){
 await stroke([],2);
 for(let t=0;t<limit;t++){
  const s=await netRead(j.page),dx=target-s.x;
  if(t>0&&s.ground&&s.f===f&&Math.abs(dx)<.21){await stroke([],8);return netRead(j.page);}
  expect(s.room).toBe(NET);expect(s.hp).toBe(5);expect(s.deaths).toBe(0);
  const keys:string[]=Math.abs(dx)<.21?[]:[dx<0?L:R];
  if(t<24)keys.push(J);
  await stroke(keys,1);
 }
 const s=await netRead(j.page);expect(s,JSON.stringify({target,f,s})).toMatchObject({room:NET,ground:true,f});expect(Math.abs(s.x-target)).toBeLessThan(.5);
 return s;
}
export async function knotWalk(j:NetNative,target:number,stroke:Stroke=j.drive,limit=150){
 for(let t=0;t<limit;t++){
  const s=await netRead(j.page),dx=target-s.x;
  if(Math.abs(dx)<.15&&s.ground){await stroke([],4);return netRead(j.page);}
  await stroke(Math.abs(dx)<.15?[]:[dx<0?L:R],1);
 }
 const s=await netRead(j.page);expect(Math.abs(s.x-target)).toBeLessThan(.4);return s;
}

/** Actual held key state across single-frame steering (never repress Jump for free Double). */
export function continuousKeys(j:NetNative):Stroke{
 const held=new Set<string>();
 return async(keys,n)=>{
  for(const k of [...held])if(!keys.includes(k)){await j.page.keyboard.up(k);held.delete(k);}
  for(const k of keys)if(!held.has(k)){await j.page.keyboard.down(k);held.add(k);}
  await j.drive([],n);
 };
}
export async function crossKnots(j:NetNative,side:'right'|'left',stroke:Stroke=continuousKeys(j),witness?:(i:number)=>Promise<unknown>){
 // Tests verify actual contact order from actor readback, not just arriving at the opposite bank.
 const points=side==='right'?[[78.5,8,76.5],[71.5,6,69.5],[64.5,8,62.5],[57.5,10,55.5]]:[[63.5,8,65.5],[70.5,6,72.5],[77.5,8,79.5],[83.5,10,85.5]];
 await knotWalk(j,side==='right'?82.5:58.5,stroke,150);
 for(let i=0;i<points.length;i++){
  const [x,f,align]=points[i]!;
  await knotJump(j,x!,f!,stroke);
  if(i<3){
   const s=await netRead(j.page);expect(s.trial?.contacted).toEqual(side==='right'?[0,1,2].slice(0,i+1):[2,1,0].slice(0,i+1));
   expect(s.trial?.supports[side==='right'?i:2-i]?.riding).toBe(true);await witness?.(i);
  }
  await knotWalk(j,align!,stroke,150);
 }
 await stroke([],3);
 await j.stand(NET,10);
 return netRead(j.page);
}

export async function hammockCatch(j:NetNative,side:'right'|'left',stroke:Stroke=j.drive){
 const x=side==='right'?75.5:65.5;
 await untilNet(j,[side==='right'?L:R],s=>side==='right'?s.x<=x:s.x>=x,130,stroke);
 await stroke([],40);await j.stand(NET,16);
 const s=await netRead(j.page);expect(s).toMatchObject({room:NET,f:16,...safeNet,trial:{phase:'idle',contacted:[],progress:0}});
 expect(s.trial?.supports.every(q=>!q.active)).toBe(true);return s;
}
export async function hammockRecover(j:NetNative,side:'right'|'left',stroke?:Stroke){
 const a=side==='right'?79.5:61.5,b=side==='right'?83.5:57.5;
 if(stroke){await knotJump(j,a,13,stroke);await knotJump(j,b,10,stroke);await stroke([],5);}
 else{await hopToward(j.page,j,NET,a,13);await hopToward(j.page,j,NET,b,10);}
 return j.stand(NET,10);
}
export async function netRepairVisit(j:NetNative){
 await j.walk(44.5,.22);await j.stand(NET,47);
 await hopToward(j.page,j,NET,47.5,46);await hopToward(j.page,j,NET,44.5,43);
 await j.walk(40.5,.22);await j.drive([],16);await j.stand(NET,45);
 await j.walk(35.5,.22);await j.drive([],35);await j.stand(NET,45);
}
export async function netRepairReturn(j:NetNative){
 await j.walk(40.5,.22);await hopToward(j.page,j,NET,44.5,43);
 await dryDrop(j,47);
}
