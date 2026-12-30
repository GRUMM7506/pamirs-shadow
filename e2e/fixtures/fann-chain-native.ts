/** Card 184: legal legacy Bucket Continue, true inlet and native counterweight witnesses. */
import {expect,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {oldBellows,bucket,bellows,siphon,drain,original,oldBosses,oldFlags,dry,L,R,U,D,J,type SumpNative,type Stroke} from './fann-sump-native';
import {hopToward} from './road-native';
export {bucket,bellows,siphon,drain,original,oldBosses,oldFlags,dry,L,R,U,D,J,hopToward};
export type {SumpNative,Stroke};
export const chain='k_chain',lift='k_lift',C='KeyC';
export const kit=['swim','double','dash'] as const;
const oldVisits=['l_cave','r_sogd_names',drain,siphon,bellows,bucket];
type W=Window&{__game:Game};
export async function oldBucket(page:Page,overrides:Partial<SaveData>={}){
 return oldBellows(page,{room:bucket,saveId:bucket,visited:oldVisits,abilities:[...kit],...overrides});
}
type Actor={phase:string;progress:number;weightX:number;weightY:number;nameVisible?:(p:Play)=>boolean};
export function chainRead(page:Page,render=false){
 return page.evaluate(({chain,bucket,render})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
  if(render)g.render(1);
  const actor=p.ents.find(e=>'phase'in e&&'weightX'in e&&'weightY'in e) as unknown as Actor|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
    [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2)}]:[]);
  const buckets=p.ents.flatMap(e=>'period'in e&&'t'in e?[{x:e.x/16,y:e.y/16,t:Number(e.t),period:Number(e.period)}]:[]);
  const col=(x:number,y:number,h:number)=>Array.from({length:h},(_,i)=>p.map.get(x,y+i));
  const row=(x:number,y:number,w:number)=>Array.from({length:w},(_,i)=>p.map.get(x+i,y));
  return {room:p.def.id,x:z.cx/16,y:z.cy/16,f:z.bottom/16,ground:z.onGround,wet:z.inWater,swimming:z.swimming,
   air:z.air,hp:p.hp,deaths:p.save.deaths,clip:p.map.solidRect(z.x,z.y,z.body.w,z.body.h),vx:z.body.vx,vy:z.body.vy,state:z.state,dash:z.dashAvail,
   flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],heartShards:p.save.heartShards,
   abilities:[...p.save.abilities],bosses:[...p.save.bosses],amulets:[...p.save.amulets],light:p.light,lighting:p.lighting,
   saveId:p.save.saveId,visits:[...p.save.visited],stops:p.ents.filter(e=>'saveId'in e&&'sitting'in e).length,
   toast:p.toast?.raw??p.toast?.text??null,actor:actor?{phase:actor.phase,progress:actor.progress,x:actor.weightX/16,y:actor.weightY/16,nameVisible:actor.nameVisible?.(p)??null}:null,
   gates,buckets,shape:p.def.footprint?.join('/')??null,seam:p.def.id===chain?col(59,6,5):p.def.id===bucket?col(60,108,5):null,
   future:p.def.id===chain?col(59,57,5):null,upper:p.def.id===bucket?row(13,0,4):null,
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null};
 },{chain,bucket,render});
}
export type ChainState=Awaited<ReturnType<typeof chainRead>>;
export async function capture(j:SumpNative,info:TestInfo,label:string,n=0){
 await j.page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++){g.update();g.render(1);}},n);
 await j.capture(info,label);
}
export async function until(j:SumpNative,keys:string[],predicate:(s:ChainState)=>boolean,limit=180,stroke:Stroke=j.drive){
 let s=await chainRead(j.page);
 if(stroke===j.drive){
  for(const key of keys)await j.page.keyboard.down(key);
  try{for(let i=0;i<limit&&!predicate(s);i+=3){await j.drive([],3);s=await chainRead(j.page);}}
  finally{for(const key of keys)await j.page.keyboard.up(key);}
 }else for(let i=0;i<limit&&!predicate(s);i+=3){await stroke(keys,3);s=await chainRead(j.page);}
 expect(predicate(s),JSON.stringify(s)).toBe(true);return s;
}
/** Synthetic isolation, only after legitimate old title Continue. No position/state or storage edits. */
export async function isolateNone(page:Page){
 await page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;p.save.abilities=[];
  p.save.bosses=p.save.bosses.filter(x=>x!=='dark');delete p.save.flags['boss:dark'];
 });
}
/** Real keyboard edge then held input. */
export async function fresh(j:SumpNative,keys:string[],n=1,after=3){
 await j.drive([],3);await j.drive(keys,n);if(after)await j.drive([],after);return chainRead(j.page);
}
/** The original moving bucket and f114 catch both remain. Cross actual
 * terrain at any phase; if the hard shoulder blocks a walk, jump. */
async function bucketBank(j:SumpNative,dir:typeof L|typeof R){
 const goal=dir===L?68.5:78.5;let s=await chainRead(j.page);
 const reached=()=>dir===L?s.x<=goal:s.x>=goal;
 for(let n=0;n<180&&!reached();n++){
  const before=s.x;await j.drive([dir],3);s=await chainRead(j.page);
  expect(s).toMatchObject({room:bucket,hp:5,deaths:0,clip:false});
  if(before===s.x&&s.ground){await j.drive([dir,J],18);s=await chainRead(j.page);}
 }
 expect(reached(),JSON.stringify(s)).toBe(true);
 await j.drive([],35);await j.stand(bucket,113);
}
export async function bucketLeftBank(j:SumpNative){await bucketBank(j,L);}
export async function bucketRightBank(j:SumpNative){await bucketBank(j,R);}
async function dashThrough(j:SumpNative,dir:typeof L|typeof R,room:string){
 const triggered=await fresh(j,[dir,C],1,0);expect(triggered.state).toBe('dash');
 expect(Math.abs(triggered.vx)).toBeGreaterThan(4);
 let last=triggered;
 await j.page.keyboard.down(dir);
 try{for(let i=0;i<75;i++){
  await j.drive([],1);const next=await chainRead(j.page);
  if(next.room===room){expect(last.state).toBe('dash');expect(Math.abs(last.vx)).toBeGreaterThan(4);return;}
  last=next;
 }}finally{await j.page.keyboard.up(dir);}
 throw Error('No actual dash seam '+JSON.stringify(last));
}
export async function fromBucket(j:SumpNative,fast=false){
 await bucketLeftBank(j);
 await j.walk(63.5,.22);await j.drive([],10);await j.stand(bucket,113);
 if(fast)await dashThrough(j,L,chain);
 else await j.through([L],chain,100);
 await j.drive([],25);await j.stand(chain,11);
}
export async function toBucket(j:SumpNative,fast=false){
 await j.walk(56.5,.22);await j.drive([],10);await j.stand(chain,11);
 if(fast)await dashThrough(j,R,bucket);
 else await j.through([R],bucket,100);
 await j.drive([],25);await j.stand(bucket,113);
}
export async function dropTo(j:SumpNative,x:number,f:number,stroke:Stroke=j.drive){
 await j.walk(x,.22);await j.drive([],8);
 await stroke([D,J],2);await stroke([],40);await j.stand(chain,f);
}
async function stepDown(j:SumpNative,x:number,f:number){
 await j.walk(x,.22);await j.drive([],18);await j.stand(chain,f);
}
export async function downChain(j:SumpNative,witness?:(floor:number)=>Promise<unknown>){
 await j.stand(chain,11);
 await dropTo(j,14.5,14);
 for(const [x,f] of [[16.5,17],[14.5,20],[16.5,23],[14.5,26]] as const)await stepDown(j,x,f);
 await witness?.(26);
 await dropTo(j,10.5,29);
 for(const [x,f] of [[16.5,32],[14.5,35],[16.5,38],[14.5,41],[16.5,44]] as const)await stepDown(j,x,f);
 await witness?.(44);
 await dropTo(j,22.5,47);
 for(const [x,f] of [[16.5,50],[18.5,53],[16.5,56],[18.5,59],[16.5,62]] as const)await stepDown(j,x,f);
 await j.walk(12.5,.22);await j.drive([],10);await j.stand(chain,62);
}
export async function upChain(j:SumpNative){
 await j.walk(16.5,.22);await j.drive([],8);await j.stand(chain,62);
 for(const [x,f] of [[18.5,59],[16.5,56],[18.5,53],[16.5,50],[18.5,47],[22.5,44]] as const)
  {if(f===44){await j.walk(22.5,.22);await j.stand(chain,47);}await hopToward(j.page,j,chain,x,f);}
 await j.walk(14.5,.22);await j.stand(chain,44);
 for(const [x,f] of [[14.5,41],[16.5,38],[14.5,35],[16.5,32],[10.5,29],[10.5,26]] as const)
  {if(f===26){await j.walk(10.5,.22);await j.stand(chain,29);}await hopToward(j.page,j,chain,x,f);}
 await j.walk(14.5,.22);await j.stand(chain,26);
 for(const [x,f] of [[16.5,23],[14.5,20],[16.5,17],[14.5,14],[14.5,11]] as const)
  await hopToward(j.page,j,chain,x,f);
}
export const winch=12.5,name=41.5;
