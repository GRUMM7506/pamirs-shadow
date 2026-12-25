/** Card 200: independent genuine old shadow bridge checkpoint and actual wind-carriage observations. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import type {PamirTrackLee} from '../../src/game/entities/pamir-track-lee';
import type {MovingPlatform} from '../../src/game/entities/mech';
import {sixFine,sixHop} from './pamir-track-six-native';
import {eightToControl,eightControlToEast,trackEightRead,untilEight,shadowRetry} from './pamir-track-eight-native';
import {bootRigger} from './rigger-native';
import {oldBosses,historic,oldHistory,oldFlags,isolateTrackKit,dryTrackWalk,hopToward,dropTrack,riseTrack,continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK9,ROPE,RIM,BEACON,BACK,D,R,L,J,U,A,C,oldTrackEight} from './pamir-track-eight-native';
export {TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK9,ROPE,RIM,BEACON,BACK,D,R,L,J,U,A,C,T};
export const TRACK10='p_track_10';
type W=Window&{__game:Game};
type Rect=readonly[number,number,number,number];
export async function oldTrackNine(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:TRACK9,saveId:TRACK9,abilities:historic,bosses:oldBosses,visited:[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK9],flags:oldFlags,...extra});
 await j.boot();return j;
}
export async function lawfulTrackEight(page:Page,trialKit=false){
 const j=await oldTrackEight(page);if(!trialKit)await isolateTrackKit(page,true);return j;
}
export function trackNineRead(page:Page,rects:readonly Rect[]=[],render=false){
 return page.evaluate(({rects,render,RIM})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
  if(render)g.render(1);
  const aim=h.aimAnchor(p);
  const a=p.ents.find(e=>'windSample'in e&&'protectedDistance'in e) as PamirTrackLee|undefined;
  const b=p.ents.find(e=>'solid'in e&&'dxT'in e&&'period'in e&&e.period===560) as MovingPlatform|undefined;
  type WindObservation={x:number,y:number,carriageX:number,time:number,axis:number,samples:number,queries:number,changed:boolean,returnedMismatch:boolean};
  const observed=p as Play&{__qaWindObserver?:boolean;__qaWindObservation?:WindObservation};
  if(a&&b&&!observed.__qaWindObserver){
   const original=p.wind,sample=a.sampleWind;observed.__qaWindObserver=true;
   a.sampleWind=function(play,boots){
    const old=observed.__qaWindObservation;
    observed.__qaWindObservation={x:play.player.cx,y:play.player.cy,carriageX:b.solid.x,time:play.time,axis:play.input.axisX(),
     samples:old?.time===play.time?old.samples+1:1,queries:0,changed:false,returnedMismatch:false};
    return sample.call(this,play,boots);
   };
   p.wind=function(){
    const before=JSON.stringify(a.windSample),result=original.call(this),o=observed.__qaWindObservation;
    if(o&&o.time===this.time){
     o.queries++;
     if(before!==JSON.stringify(a.windSample))o.changed=true;
     if(result!==a.windSample?.effective)o.returnedMismatch=true;
    }
    return result;
   };
  }
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
   [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2),
     overlaps:h.x<e.x+e.w&&h.x+h.body.w>e.x&&h.y<e.y+e.h&&h.bottom>e.y,
     allowed:'isOpen'in e?(e as unknown as {isOpen(p:Play):boolean}).isOpen(p):null}]:[]);
  return {room:p.def.id,roomTime:p.roomTime,time:p.time,x:h.cx/16,y:h.cy/16,f:h.bottom/16,hp:p.hp,ground:h.onGround,wet:h.inWater,air:h.air,
   deaths:p.save.deaths,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),vx:h.body.vx,vy:h.body.vy,state:h.state,wallDir:h.wallDir,
   target:h.hookTarget?[h.hookTarget.x/16,h.hookTarget.y/16]:null,aim:aim?[aim.x/16,aim.y/16]:null,hookT:h.hookT,
   abilities:[...p.save.abilities],flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],bosses:[...p.save.bosses],
   heartShards:p.save.heartShards,light:p.light,lighting:p.lighting,saveId:p.save.saveId,visits:[...p.save.visited],shape:p.def.footprint?.join('/'),gates,
   tiles:rects.map(([x,y,w,h])=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)))),
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
   toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,stops:(p.def.ents??[]).filter(e=>e.type==='save').length,
   observedWind:observed.__qaWindObservation??null,
   actor:a?{phase:a.phase,windSample:a.windSample,protectedDistance:a.protectedDistance,protectedTicks:a.protectedTicks,brakeWitness:a.brakeWitness,earned:a.earned}:null,
   carriage:b?{t:b.t,phase:b.t%560,x:b.solid.x,y:b.solid.y,w:b.solid.w,dx:b.solid.dx,active:b.solid.active,oneWay:b.solid.oneWay,carried:h.platformDx}:null,
   anchors:p.anchors().map(a=>[a.x/16,a.y/16,a.active]),futureMarkers:p.ents.filter(e=>'to'in e&&(e.to===RIM)).length};
 },{rects,render,RIM});
}
export type TrackNineState=Awaited<ReturnType<typeof trackNineRead>>;
export async function untilNine(j:TrackNative,keys:string[],want:(s:TrackNineState)=>boolean,limit:number,stroke:Stroke=j.drive,step=3){
 let s=await trackNineRead(j.page);
 if(stroke===j.drive){
  for(const k of keys)await j.page.keyboard.down(k);
  try{for(let t=0;t<limit&&!want(s);t+=step){await j.drive([],step);s=await trackNineRead(j.page);}}
  finally{for(const k of keys)await j.page.keyboard.up(k);}
 }else for(let t=0;t<limit&&!want(s);t+=step){await stroke(keys,step);s=await trackNineRead(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export const nineInventory=(s:TrackNineState)=>({abilities:s.abilities,coins:s.coins,collected:s.collected,bosses:s.bosses,heartShards:s.heartShards,light:s.light,flags:s.flags});



export async function eightToNineMouth(j:TrackNative){
 await eightToControl(j);const h=continuousTrackKeys(j);
 await dryTrackWalk(j,TRACK8,76.5,30);await dropTrack(j,TRACK8,32);
 await sixFine(j,63.5,32,h);await sixHop(j,63.5,29,h);
 await untilEight(j,[],q=>!!q.bridge&&q.bridge.x>=69*16&&q.bridge.dx>0,250,h,1);await sixHop(j,63.5,27,h);
 await h([],2);await untilEight(j,[J],q=>q.f<=24.95,45,h,1);await untilEight(j,[L,J],q=>q.x<=59.5,60,h,1);await h([],2);
 await untilEight(j,[],q=>q.ground&&q.f===25,100,h,1);expect((await trackEightRead(j.page)).actor).toMatchObject({earned:false,boardWitness:false});
 await dryTrackWalk(j,TRACK8,59.5,25);await dryTrackWalk(j,TRACK8,55.5,28);await dryTrackWalk(j,TRACK8,42.5,28);await hopToward(j.page,j,TRACK8,40.5,25);
 await dryTrackWalk(j,TRACK8,31.5,25);await dryTrackWalk(j,TRACK8,28.5,28);await dryTrackWalk(j,TRACK8,15.5,28);
 for(const f of [26,23,20,17,14,11])await riseTrack(j,TRACK8,f);
 await dryTrackWalk(j,TRACK8,7.5,11);
}
export async function eightMouthReturn(j:TrackNative){
 await dryTrackWalk(j,TRACK8,15.5,11);for(const f of [14,17,20,23,26,28])await dropTrack(j,TRACK8,f);
 await dryTrackWalk(j,TRACK8,28.5,28);await hopToward(j.page,j,TRACK8,31.5,25);await dryTrackWalk(j,TRACK8,40.5,25);
 await dryTrackWalk(j,TRACK8,43.5,28);await dryTrackWalk(j,TRACK8,55.5,28);await hopToward(j.page,j,TRACK8,58.5,25);
 await dryTrackWalk(j,TRACK8,59.5,25);await shadowRetry(j,continuousTrackKeys(j));await eightControlToEast(j);
}
export async function eightToNine(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await untilNine(j,[L],s=>s.room===TRACK9,160,stroke,1);await stroke([],40);await j.stand(TRACK9,45);
}
export async function nineToEight(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await untilNine(j,[R],s=>s.room===TRACK8,160,stroke,1);await stroke([],40);await j.stand(TRACK8,11);
}

export const nineInitial={phase:'idle',protectedDistance:0,protectedTicks:0,brakeWitness:false,earned:false};
export async function nineToControl(j:TrackNative){
 await dryTrackWalk(j,TRACK9,26.5,45);await dryTrackWalk(j,TRACK9,20.5,45);await hopToward(j.page,j,TRACK9,16.5,44);await dryTrackWalk(j,TRACK9,15.5,44);
 for(const f of [41,38,35,32,29,26,23,20,17,14,11])await riseTrack(j,TRACK9,f);
 await dryTrackWalk(j,TRACK9,27.5,11);await dropTrack(j,TRACK9,13);await dropTrack(j,TRACK9,16);
 await dryTrackWalk(j,TRACK9,44.5,16);await hopToward(j.page,j,TRACK9,47.5,15);await dryTrackWalk(j,TRACK9,51.5,16);
 await dryTrackWalk(j,TRACK9,86.5,16);await riseTrack(j,TRACK9,13);await riseTrack(j,TRACK9,11);
 const h=continuousTrackKeys(j);await untilNine(j,[L],s=>s.x<=79.2,450,h,1);
 await untilNine(j,[R],s=>s.vx>=0,90,h,1);await h([],2);await j.stand(TRACK9,11);
}
export async function nineControlToEast(j:TrackNative){
 const h=continuousTrackKeys(j);
 await untilNine(j,[R],s=>s.x>=86,300,h,1);await h([],2);await dryTrackWalk(j,TRACK9,87.5,11);
 await dropTrack(j,TRACK9,13);await dropTrack(j,TRACK9,16);await dryTrackWalk(j,TRACK9,51.5,16);await hopToward(j.page,j,TRACK9,48.5,15);
 await dryTrackWalk(j,TRACK9,44.5,16);await dryTrackWalk(j,TRACK9,27.5,16);await riseTrack(j,TRACK9,13);await riseTrack(j,TRACK9,11);
 await dryTrackWalk(j,TRACK9,15.5,11);for(const f of [14,17,20,23,26,29,32,35,38,41,44])await dropTrack(j,TRACK9,f);
 await dryTrackWalk(j,TRACK9,26.5,45);
}
export function exactWind(s:TrackNineState,previous:TrackNineState){
 const sample=s.actor?.windSample;
 expect(sample).not.toBeNull();expect(previous.carriage).not.toBeNull();
 expect(sample!.carriageX).toBe(previous.carriage!.x);expect(s.observedWind).toMatchObject({x:sample!.x,y:sample!.y,carriageX:sample!.carriageX,time:s.time,axis:sample!.axis,samples:1,changed:false,returnedMismatch:false});expect(s.observedWind!.queries).toBeGreaterThanOrEqual(1);expect(sample!.time).toBe(s.time);
 const inside=sample!.x>=sample!.carriageX+3.25*16&&sample!.x<sample!.carriageX+7.25*16&&sample!.x>=50*16&&sample!.x<85*16&&sample!.y>=6*16&&sample!.y<11.5*16;
 expect(sample!.leeFactor).toBeCloseTo(inside ? .08/.78 : 1,4);expect(sample!.effective).toBeCloseTo(sample!.exposed*sample!.leeFactor*sample!.boots,6);
 return sample!;
}
/** Hold actual ice position with honest horizontal inputs while waiting for the native moving screen. */
export async function waitWind(j:TrackNative,stroke:Stroke,phase:0|60|90=0,x=76.5){
 for(let t=0;t<1800;t++){
  const s=await trackNineRead(j.page),sample=s.actor!.windSample,ex=s.carriage!;
  const error=x*16-s.x*16,goal=Math.max(-2.3,Math.min(2.3,error*.09-(sample?.effective??0)*2.2));
  if(ex.phase>=phase&&ex.phase<=phase+20&&Math.abs(error)<4){
   if(Math.abs(s.vx)<.45)return s;
   if(phase!==0){
    // The exposed current requires negative own velocity just to stay put.
    // Brief real counter-input gets within the actor's stopped-mount radius.
    let q=s;
    for(let n=0;n<25&&Math.abs(q.vx)>.55;n++){await stroke(q.vx<0?[R]:[L],1);q=await trackNineRead(j.page);}
    if(Math.abs(q.x*16-x*16)<=16&&Math.abs(q.vx)<=.65)return q;
   }
  }
  await stroke(s.vx<goal-.055?[R]:s.vx>goal+.055?[L]:[],1);
 }
 throw Error('Cannot physically wait for desired carriage phase '+JSON.stringify(await trackNineRead(j.page)));
}
export async function armWind(j:TrackNative,stroke:Stroke,phase:0|60|90=0){
 await stroke([],1);const launch=await waitWind(j,stroke,phase);await stroke([U],1);await stroke([],1);
 const armed=await trackNineRead(j.page);expect(armed.actor).toMatchObject({phase:'armed',earned:false,protectedDistance:0});return launch;
}
export async function windBrake(j:TrackNative,stroke:Stroke,witness?:(n:string)=>Promise<unknown>){
 const edge=await untilNine(j,[L],s=>s.x<56,650,stroke,1);
 if(witness)await witness('actual-before-braking');
 expect(edge).toMatchObject({room:TRACK9,f:11,ground:true,hp:5});expect(edge.vx).toBeLessThan(-.6);
 const reversed=await untilNine(j,[R],s=>s.vx>=0,90,stroke,1);
 if(witness)await witness('actual-counter-input-brake');
 for(let i=0;i<20;i++){await stroke([],1);const s=await trackNineRead(j.page);if(s.actor?.earned)break;}
 const s=await trackNineRead(j.page);console.log('Actual carriage brake',JSON.stringify({x:s.x,phase:s.actor?.phase,protected:s.actor?.protectedDistance,ticks:s.actor?.protectedTicks,brake:s.actor?.brakeWitness,vx:s.vx,turn:reversed.x}));
 return s;
}
export async function windRetry(j:TrackNative,stroke:Stroke){
 const begin=await trackNineRead(j.page);
 if(begin.f===15){
  await stroke([R],20);await untilNine(j,[R],s=>s.x>=47.25,90,stroke,1);await stroke([R,J],1);
  await untilNine(j,[R,J],s=>s.x>=47.85,50,stroke,1);await untilNine(j,[L,J],s=>s.vx<=0,60,stroke,1);
  await untilNine(j,[J],s=>s.ground&&s.f===13,100,stroke,1);await stroke([],1);
  await untilNine(j,[J],s=>s.f<=10.95,45,stroke,1);await untilNine(j,[R,J],s=>s.x>=51.5,55,stroke,1);await stroke([],2);
  await untilNine(j,[],s=>s.ground&&s.f===11,100,stroke,1);
 }
 await untilNine(j,[R],s=>s.x>=73,250,stroke,1);await untilNine(j,[L],s=>s.vx<=0,70,stroke,1);await stroke([],3);
 const end=await trackNineRead(j.page);expect(end).toMatchObject({f:11,ground:true,hp:5});
 if(begin.f===15)expect(end.roomTime-begin.roomTime).toBeLessThan(270);console.log('Actual wind retry ticks',begin.f,end.roomTime-begin.roomTime);
}
