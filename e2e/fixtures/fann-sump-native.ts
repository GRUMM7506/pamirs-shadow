/** Card 181: actual old Continue, read-only witnesses and native water controls. */
import {expect,type Page,type TestInfo} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {wellBoot,L,R,D,U,J} from './well-native';
import {hopToward} from './road-native';

export {L,R,D,U,J};
export const bellows='k_bellows',sump='k_sump',siphon='k_siphon',bucket='k_bucket',drain='k_fann_drain';
export const slot='expedition4:pamir_shadow_slot_0';
export const original={coins:72,collected:['vessel:k_root:39,8','coins:k_root:31,14'],heartShards:1};
export const kit=['swim','double'] as const;
export const oldFlags={'sogd_public:open':1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,fann_echo_addressed:1};
export const oldBosses=['nahang','bronze','dark'];
export const dry={ground:true,wet:false,air:600,hp:5,deaths:0,clip:false};
type W=Window&{__game:Game};
export async function oldBellows(page:Page,overrides:Partial<SaveData>={}){
 const runner=await wellBoot(page,{room:bellows,saveId:bellows,...original,abilities:[...kit],
  visited:['l_cave','r_sogd_names',drain,siphon,bellows],bosses:oldBosses,...overrides,
  flags:{...oldFlags,...overrides.flags}},'ru',false,{flashes:false,quality:0});
 await runner.boot();return {...runner,page};
}
export type SumpNative=Awaited<ReturnType<typeof oldBellows>>;
export function sumpRead(page:Page,render=false){
 return page.evaluate(({T,render})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
  if(render)g.render(1);
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
    [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2)}]:[]);
  const chain=p.ents.find(e=>'show'in e&&'text'in e&&'isVisible'in e&&e.x===72*16+1&&e.y===40*16) as undefined|{show:number;text:string;isVisible:(p:Play)=>boolean};
  const pump=p.ents.find(e=>'part'in e&&e.part==='tank'&&'fillProgress'in e) as undefined|{status:(t:number)=>string;fillProgress:(t:number)=>number};
  const row=(x:number,y:number,w:number)=>Array.from({length:w},(_,i)=>p.map.get(x+i,y));
  const col=(x:number,y:number,h:number)=>Array.from({length:h},(_,i)=>p.map.get(x,y+i));
  return {room:p.def.id,x:z.cx/16,y:z.cy/16,f:z.bottom/16,ground:z.onGround,wet:z.inWater,swimming:z.swimming,
   air:z.air,hp:p.hp,deaths:p.save.deaths,clip:p.map.solidRect(z.x,z.y,z.body.w,z.body.h),
   headWet:p.map.at(z.cx,z.y+2)===T.WATER,surface:p.map.at(z.cx,z.y+4)!==T.WATER,current:p.current(z.cx,z.cy),vx:z.body.vx,vy:z.body.vy,
   flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],heartShards:p.save.heartShards,
   abilities:[...p.save.abilities],bosses:[...p.save.bosses],amulets:[...p.save.amulets],light:p.light,lighting:p.lighting,
   saveId:p.save.saveId,visits:[...p.save.visited],stops:p.ents.filter(e=>'saveId'in e&&'sitting'in e).length,
   toast:p.toast?.raw??p.toast?.text??null,pump:pump?{mode:pump.status(p.roomTime),fill:pump.fillProgress(p.roomTime)}:null,
   chain:chain?{show:chain.show,text:chain.text,visible:chain.isVisible(p)}:null,
   gates,shape:p.def.footprint?.join('/')??null,
   bellowsEdge:p.def.id==='k_bellows'?row(73,50,4):null,
   sumpRoof:p.def.id==='k_sump'?row(13,0,4):null,
   future:p.def.id==='k_sump'?[col(0,6,5),col(119,40,5)]:null,
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null};
 },{T,render});
}
export type SumpState=Awaited<ReturnType<typeof sumpRead>>;
export type Stroke=(keys:string[],n:number)=>Promise<unknown>;
export async function swimTo(j:SumpNative,room:string,x:number,y:number,stroke:Stroke=j.drive,trace:SumpState[]=[]){
 for(let i=0;i<160;i++){
  const s=await sumpRead(j.page),dx=x-s.x,dy=y-s.y;trace.push(s);
  expect(s,JSON.stringify(s)).toMatchObject({room,hp:5,deaths:0,clip:false});
  const keys:string[]=[];
  if(Math.abs(dx)>.33)keys.push(dx<0?L:R);
  if(Math.abs(dy)>.25)keys.push(dy<0?U:D);
  if(!keys.length)return s;
  const d=Math.abs(dx)+Math.abs(dy);
  await stroke(keys,d>5?13:d>1.35?7:3);
 }
 throw Error('Unreachable native wet point '+x+'/'+y+': '+JSON.stringify(await sumpRead(j.page)));
}
export async function until(j:SumpNative,keys:string[],predicate:(s:SumpState)=>boolean, limit=180,stroke:Stroke=j.drive){
 let s=await sumpRead(j.page);
 if(stroke===j.drive){
  for(const key of keys)await j.page.keyboard.down(key);
  try{for(let n=0;n<limit&&!predicate(s);n+=3){await j.drive([],3);s=await sumpRead(j.page);}}
  finally{for(const key of keys)await j.page.keyboard.up(key);}
 }else{for(let n=0;n<limit&&!predicate(s);n+=3){await stroke(keys,3);s=await sumpRead(j.page);}}
 expect(predicate(s),JSON.stringify(s)).toBe(true);return s;
}
export async function capture(j:SumpNative,info:TestInfo,label:string){await j.capture(info,label);}
export const raw=(page:Page)=>page.evaluate(slot=>localStorage.getItem(slot),slot);

export async function bellowsApproach(j:SumpNative){
 await j.walk(216.5,.3);await j.drive([],32);await j.stand(bellows,32);
 await j.walk(205.6,.24);await j.hop(L,7,17,23);await j.stand(bellows,29);
 await j.hop(L,10,22,23);await j.stand(bellows,26);
 await j.walk(96,.35);await j.stand(bellows,26);
 await j.walk(95.5,.22);await j.stand(bellows,26);
}

/** Deliberately synthetic ability matrix after a successful old Continue.
 * Not an imported save or a claimed accessible root. Never changes terrain or actor state. */
export async function isolateOwnedSwim(page:Page,owned:boolean){
 await page.evaluate(owned=>{
  const p=(window as unknown as W).__game.scene as Play;
  p.save.abilities=owned?['swim']:[];
  p.save.bosses=p.save.bosses.filter(x=>x!=='dark');
  delete p.save.flags['boss:dark'];
  if(!owned)p.save.flags['ab:swim']=1; // counterfeit raw flag; ability must be owned.
 },owned);
}

export async function throughBellows(j:SumpNative,stroke:Stroke=j.drive){
 await stroke([D,J],2);
 await until(j,[D],s=>s.wet&&s.y>30,95,stroke);
 const trace:SumpState[]=[];
 await swimTo(j,bellows,95.5,37.5,stroke,trace);
 await swimTo(j,bellows,74.5,37.5,stroke,trace);
 await until(j,[D],s=>s.room===sump,165,stroke);
 await until(j,[D],s=>s.room===sump&&s.y>=4.5,90,stroke);
 const entry=await sumpRead(j.page);expect(entry).toMatchObject({room:sump,hp:5,deaths:0,clip:false});
 expect(trace.some(s=>s.swimming&&s.headWet&&s.air<590)).toBe(true);return trace;
}
export async function deepAirRefuge(j:SumpNative,stroke:Stroke=j.drive,witness?:(stage:'low'|'rising')=>Promise<unknown>){
 const trace:SumpState[]=[];
 await swimTo(j,sump,14.5,5.5,stroke,trace);
 await swimTo(j,sump,10.5,6.875,stroke,trace);
 for(let n=0;n<620&&(await sumpRead(j.page)).air>60;n+=3){const s=await sumpRead(j.page);await stroke([s.y>7.5?U:D],3);}
 const nadir=await sumpRead(j.page);expect(nadir).toMatchObject({hp:5,deaths:0,wet:true,swimming:true,headWet:true});expect(nadir.air).toBeGreaterThan(0);expect(nadir.air).toBeLessThanOrEqual(60);await witness?.('low');
 await until(j,[U],s=>!s.headWet&&s.wet&&s.air>0,130,stroke);
 const head=await sumpRead(j.page);expect(head.hp).toBe(5);expect(head.air).toBeGreaterThan(0);
 await until(j,[U],s=>s.air>=570,300,stroke);await witness?.('rising');
 await until(j,[U],s=>s.air===600,100,stroke);
 const breath=await sumpRead(j.page);expect(breath).toMatchObject({room:sump,hp:5,deaths:0,air:600,headWet:false});
 return {nadir,head,breath,trace};
}
async function climbBank(j:SumpNative,dir:string,x:number,f:number,stroke:Stroke=j.drive){
 await until(j,[U],s=>s.surface,150,stroke);
 await until(j,[dir,J],s=>dir===L?s.x<=x:s.x>=x,75,stroke);
 await until(j,[],s=>s.ground&&s.f===f&&!s.wet,105,stroke);
 await j.stand(sump,f);
}
export async function toTopBank(j:SumpNative,stroke:Stroke=j.drive){
 const trace:SumpState[]=[];
 await swimTo(j,sump,9.5,5.5,stroke,trace);
 await swimTo(j,sump,20.5,5.5,stroke,trace);
 await climbBank(j,R,24.5,4,stroke);
 await j.walk(34.5,.25);await j.drive([],12);await j.stand(sump,11);
 return trace;
}
export async function backBellows(j:SumpNative,stroke:Stroke=j.drive,drainAir=false,witness?:(stage:'low'|'rising'|'full')=>Promise<unknown>){
 const trace:SumpState[]=[];
 const start=await sumpRead(j.page);if(start.x<13.5||start.x>15.5||start.y<4.5||start.y>7)await swimTo(j,sump,14.5,5.5,stroke,trace);
 await until(j,[U],s=>s.room===bellows,130,stroke);
 await swimTo(j,bellows,74.5,48.5,stroke,trace);
 // Near the real open roof don't hold Down diagonally: maintain y above the seam.
 await swimTo(j,bellows,79.5,48.5,stroke,trace);
 if(drainAir){const low=await until(j,[D],s=>s.air<=60,620,stroke);expect(low).toMatchObject({hp:5,deaths:0,headWet:true});expect(low.air).toBeGreaterThan(0);await witness?.('low');}
 // The physical dry bell, not a bubble decoration, restores the air.
 await until(j,[U],s=>!s.headWet&&s.air>0,100,stroke);
 if(drainAir){await until(j,[U],s=>s.air>=570,300,stroke);await witness?.('rising');}
 await until(j,[U],s=>s.air===600,300,stroke);
 expect(await sumpRead(j.page)).toMatchObject({room:bellows,hp:5,deaths:0,air:600});await witness?.('full');
 await swimTo(j,bellows,79.5,49.0,stroke,trace);
 await swimTo(j,bellows,74.5,49.0,stroke,trace);
 await swimTo(j,bellows,74.5,37.5,stroke,trace);
 await swimTo(j,bellows,95.5,37.5,stroke,trace);
 await until(j,[U],s=>s.surface&&s.y<29,180,stroke);
 await stroke([U,J],24);await stroke([],60);
 const returned=await sumpRead(j.page);expect(returned).toMatchObject({room:bellows,...dry});expect([25,26]).toContain(returned.f);
 return trace;
}

export async function toDeepPool(j:SumpNative){
 await j.walk(106.5,.24);await j.stand(sump,11);
 for(const f of [14,17,20,23,26,29,32,35,38,41]){
  await j.drive([D,J],2);await j.drive([],30);await j.stand(sump,f);
 }
 await j.walk(103.5,.3);await j.stand(sump,41);
}
export async function behindStopper(j:SumpNative,stroke:Stroke=j.drive,witness?:(stage:'current'|'miss'|'quiet')=>Promise<unknown>){
 const trace:SumpState[]=[];
 await until(j,[L],s=>s.x<=98.5,100,stroke);
 // A high approach meets the physical stopper while the inlet pushes back.
 const rich=await swimTo(j,sump,95.5,42.5,stroke,trace);expect(rich.current).toBeCloseTo(1.8);await witness?.('current');
 await stroke([],12);const settled=await sumpRead(j.page);expect(settled.current).toBeCloseTo(1.8);
 await stroke([],10);expect((await sumpRead(j.page)).x).toBeGreaterThan(settled.x+.1);
 // Stay above the stopper's heel for a real miss; horizontal collision blocks the high path.
 for(let i=0;i<160;i+=4){const s=await sumpRead(j.page);if(s.x<91.55)break;await stroke([L,...(s.y>42.8?[U]:s.y<42.2?[D]:[])],4);}
 const high=await sumpRead(j.page);expect(high.x).toBeGreaterThan(91);expect(high.x).toBeLessThan(92);expect(high).toMatchObject({room:sump,hp:5,deaths:0,headWet:true});await witness?.('miss');
 await swimTo(j,sump,98.5,42.5,stroke,trace);await until(j,[U],s=>s.air===600,240,stroke);
 await swimTo(j,sump,98.5,46.5,stroke,trace);
 const quiet=await swimTo(j,sump,89.5,46.5,stroke,trace);expect(quiet.current).toBe(0);await witness?.('quiet');
 await swimTo(j,sump,78.5,46.5,stroke,trace);
 expect(trace.filter(s=>s.x>87&&s.x<91).every(s=>s.swimming&&s.headWet&&s.y>45)).toBe(true);
 await climbBank(j,L,72.5,41,stroke);
 await j.walk(72.5,.25);await j.stand(sump,41);
 return trace;
}
export async function returnStopper(j:SumpNative){
 const trace:SumpState[]=[];
 await until(j,[R],s=>s.x>=79.5,100);
 await until(j,[D],s=>s.y>=46.5,100);
 await swimTo(j,sump,100.5,46.5,j.drive,trace);
 await until(j,[U],s=>s.surface,150);await until(j,[R,J],s=>s.x>=104.5,75);
 await until(j,[],s=>s.ground&&[38,41].includes(s.f)&&!s.wet,105);await j.walk(104.5,.25);
 return trace;
}
export async function riseToTop(j:SumpNative){
 await j.walk(106.5,.24);
 const start=(await sumpRead(j.page)).f;
 for(const f of [38,35,32,29,26,23,20,17,14,11].filter(f=>f<start)){
  await j.drive([J],39);await j.drive([],11);await j.stand(sump,f);
 }
}
export async function toEntryWater(j:SumpNative){
 await j.walk(34.5,.24);await j.stand(sump,11);
 for(const [x,f] of [[31.5,10],[28.5,7],[24.5,4]])await hopToward(j.page,j,sump,x!,f!);
 await until(j,[L],s=>s.x<=20.5,100);
 await until(j,[D],s=>s.y>=5.5,100);
 await swimTo(j,sump,14.5,5.5);
}

/** Read only the existing rendered HUD pixels, at their actual device-safe scale. */
export function airHudPixels(page:Page){
 return page.evaluate(()=>{
  const win=window as unknown as W&{__view():{w:number;h:number;il:number;it:number;rot:boolean}};
  const g=win.__game,view=win.__view(),p=g.scene as Play;
  g.render(1);
  const c=document.getElementById('game') as HTMLCanvasElement;
  const scale=c.width/view.w;
  // The phone HUD enlarges the whole status plate, including the oxygen
  // row. At native 1x it intentionally keeps a fractional logical scale.
  // Read that real safe-frame rectangle; the actual pixel color assertions
  // below still independently detect a missing, wrong, or stale gauge.
  const mobile=matchMedia('(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 600px)').matches;
  const desired=g.settings.uiScale*(mobile?1.35:1);
  const ui=mobile&&scale<2?desired:desired===1?1:Math.max(1,Math.round(desired*scale))/scale;
  const left=Math.floor((view.il+6*ui)*scale),top=Math.floor((view.it+40*ui)*scale);
  const width=Math.ceil((view.il+68*ui)*scale)-left,height=Math.ceil((view.it+45*ui)*scale)-top;
  const pixels=c.getContext('2d')!.getImageData(left,top,width,height).data;
  // At fractional 1.35x many edge pixels are blends, not the authored
  // RGB. Count only actual pure-color pixels at the expected glyph shape,
  // and normalize against the independent raster mask at this same scale.
  // At 1x that mask contains exactly 19 colored full/12 empty pixels; the
  // historical thresholds remain in those logical units, not device pixels.
  // Neither shape nor color evidence is inferred from the player's air.
  const mask=document.createElement('canvas');mask.width=width;mask.height=height;
  const ctx=mask.getContext('2d')!;
  const measure=(index:number,empty:boolean,colors:readonly (readonly[number,number,number])[])=>{
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,width,height);
   ctx.setTransform(scale,0,0,scale,-left,-top);ctx.translate(view.il,view.it);ctx.scale(ui,ui);
   const x=7+index*6,y=40;
   ctx.fillStyle='#ffffff';ctx.fillRect(x+1,y,3,5);ctx.fillRect(x,y+1,5,3);
   ctx.fillStyle='#000000';ctx.fillRect(x+1,y+1,empty?3:2,empty?3:1);
   const reference=ctx.getImageData(0,0,width,height).data;
   let total=0;const matched=colors.map(()=>0);
   for(let i=0;i<reference.length;i+=4){
    if(reference[i]!==255||reference[i+3]!==255)continue;
    total++;
    colors.forEach(([r,g,b],j)=>{if(Math.abs(pixels[i]!-r)<=5&&Math.abs(pixels[i+1]!-g)<=5&&Math.abs(pixels[i+2]!-b)<=5)matched[j]++;});
   }
   if(!total)throw new Error('No pure-color oxygen glyph pixels at current HUD scale');
   return matched.map(n=>n/total*(empty?12:19));
  };
  const glyphs=Array.from({length:10},(_,i)=>{
   const [red,cyan]=measure(i,false,[[255,72,103],[88,228,252]]);
   const [empty]=measure(i,true,[[57,81,106]]);
   return {red,cyan,empty};
  });
  const sum=(key:'red'|'cyan'|'empty')=>glyphs.reduce((n,m)=>n+(m[key]??0),0);
  const slots=glyphs.map(g=>g.red!>19*.7?'red':g.cyan!>19*.7?'cyan':g.empty!>12*.7?'empty':'none');
  return {room:p.def.id,air:p.player.air,wet:p.player.inWater,swimming:p.player.swimming,
   red:sum('red'),cyan:sum('cyan'),empty:sum('empty'),glyphs,slots,view,scale,ui,sample:{left,top,width,height}};
 });
}
