import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate,ExitMark,gateOpen} from '../src/game/entities/mech';
import {PamirTrackTrial} from '../src/game/entities/pamir-track-trial';
import {AdjacentCells} from '../src/gfx/adjacent-cells';
import {PamirTrackSnow} from '../src/game/entities/pamir-track-snow';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize,writeSlot,loadSlot,ngPlusSave} from '../src/game/save';
import {PAMIR_TRACK10_ROOM as track,PAMIR_TRACK10_LAYOUT as L} from '../src/world/pamir-track10-route';
import {PAMIR_TRACK09_ROOM as nine,PAMIR_TRACK09_LAYOUT as N} from '../src/world/pamir-track09-route';
import {PAMIR_TRACK08_ROOM as eight} from '../src/world/pamir-track08-route';
import {PAMIR_TRACK07_ROOM as seven} from '../src/world/pamir-track07-route';
import {PAMIR_TRACK06_ROOM as six} from '../src/world/pamir-track06-route';
import {PAMIR_TRACK05_ROOM as five} from '../src/world/pamir-track05-route';
import {PAMIR_TRACK04_ROOM as four} from '../src/world/pamir-track04-route';
import {PAMIR_TRACK03_ROOM as three} from '../src/world/pamir-track03-route';
import {PAMIR_TRACK02_ROOM as two} from '../src/world/pamir-track02-route';
import {PAMIR_TRACK_ROOM as one} from '../src/world/pamir-track-route';
import {WATCH_REAR_ROOM as rear} from '../src/world/expedition-watch-rear';
import {SNOW_BOWL_ROOM} from '../src/world/expedition-snow-bowl';
import {OBSERVATORY_BEACON_ROOM} from '../src/world/observatory-beacon-route';
import {OBSERVATORY as O} from '../src/world/observatory';
import {TRACK_SNOW_KEY,trackSnowReleased} from '../src/story/expedition-pamir-track-ten-route';
import {PAMIR_ROPE_ROOM as rope,PAMIR_ROPE_GATE,PAMIR_ROPE_LAYOUT as R} from '../src/world/pamir-rope-route';
import {ropeTrailAllows,ropeTrailPair,ropeTrailLinked,ropeTrailCrossing,ropeTrailGateProof,ropeTrailCheckpoint} from '../src/story/expedition-pamir-rope-route';
import {getRoom} from '../src/world/world';
import {buildHeroSprites} from '../src/gfx/hero';
import {mask} from './helpers';
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});
buildHeroSprites();
const bytes=new Map<string,string>();
vi.stubGlobal('localStorage',{getItem:(k:string)=>bytes.get(k)??null,setItem:(k:string,v:string)=>bytes.set(k,v),removeItem:(k:string)=>bytes.delete(k)});
type Save=ReturnType<typeof newSave>;


function slot(beacon=false):Save{
 const s=newSave();s.room=nine;s.saveId='c_roof';s.visited=['c_roof',rear,one,two,three,four,five,six,seven,eight,nine];s.difficulty='normal';
 s.abilities=beacon?['hook','double','pogo']:['wall','swim','double','hook','pogo'];
 s.bosses=beacon?['leopard']:['dark','leopard'];s.coins=77;s.collected=['old'];
 s.flags=beacon?{[O.shutter]:1}:{'sogd_public:open':1,'design:lift':1,'design:west':1,'design:net':1};
 return s;
}
function run(s=slot(),lang:'ru'|'tg'|'en'='en',slotId=-1,preview=false){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,slotId,preview),writes:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{}});
  const save=p.autosave.bind(p);vi.spyOn(p,'autosave').mockImplementation(()=>{writes.push(deserialize(serialize(s)));save();});
  p.enter();
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const status=()=>JSON.stringify([p.def.id,x(),feet(),p.player.onGround,p.player.state,p.hp,p.player.inWater,p.player.swimming,p.player.air,p.player.cy/TILE,p.save.room,p.save.saveId]);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const until=(ok:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!ok();i++)tick(1,...keys);
    expect(ok(),status()).toBe(true);
  };
  const stand=(room:string,f:number)=>{
    until(()=>p.player.onGround&&feet()===f,90);
    expect([p.def.id,p.hp,p.player.inWater,p.map.solidRect(p.player.x,p.player.y,p.player.body.w,p.player.body.h)],status())
      .toEqual([room,5,false,false]);
  };
  const walk=(target:number,tol=.2)=>{
    const start=p.def.id;
    for(let i=0;i<55;i++){
      const d=target-x();if(Math.abs(d)<=tol&&Math.abs(p.player.body.vx)<.72)return;
      if(Math.abs(d)<=tol){tick(8);continue;}
      const prev=status();tick(Math.max(1,Math.min(70,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(9);
      if(p.def.id!==start)throw Error('walk room changed '+target+' '+prev+' => '+status()+' deaths='+p.save.deaths);
    }
    throw Error('walk '+target+' '+status());
  };
  const down=(room:string,f:number)=>{tick(2,'down','jump');tick(25);stand(room,f);};
  const up=()=>{tick(1);tick(1,'up');tick(1);};
  const climb=(target:number,f:number,doubleAt=0)=>{
    tick(2);const close=()=>Math.abs(x()-target)<.21;
    for(let i=0;i<95;i++){
      if(i>0&&p.player.onGround&&feet()===f&&close()){tick(5);return;}
      const keys:Action[]=close()?[]:[x()<target?'right':'left'];
      if(doubleAt?i<doubleAt-1||(i>=doubleAt&&i<doubleAt+19):i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([feet(),Math.round(x())],status()).toEqual([f,Math.round(target)]);
  };
  return {p,s,input,writes,x,feet,status,tick,until,stand,walk,down,up,climb};
}
type Run=ReturnType<typeof run>;
function gate(j:Run,x:number,y:number):Gate{
  const e=j.p.ents.find(a=>a instanceof Gate&&a.x===x*TILE&&a.y===y*TILE);
  if(!(e instanceof Gate))throw Error('missing gate '+x+'/'+y+' '+j.status());
  return e;
}
function fine(j:Run,target:number,f:number){
  for(let i=0;i<350;i++){
    if(Math.abs(j.x()-target)<.125&&j.p.player.onGround&&j.feet()===f){j.tick(4);return;}
    j.tick(1,...(Math.abs(j.x()-target)<.125?[]:[j.x()<target?'right' as const:'left' as const]));
  }
  throw Error('fine '+target+'/'+f+' '+j.status());
}







function trail(j:Run):PamirTrackSnow{
 const a=j.p.ents.find(e=>e instanceof PamirTrackSnow);if(!(a instanceof PamirTrackSnow))throw Error('missing snow actor '+j.status());return a;
}
function sled(j:Run):PamirTrackTrial{
 const a=j.p.ents.find(e=>e instanceof PamirTrackTrial);if(!(a instanceof PamirTrackTrial))throw Error('missing old sled actor '+j.status());return a;
}
function grounded(j:Run,f:number){return j.p.player.onGround&&j.p.player.body.vy>=0&&j.feet()===f;}
function priorMouth(j:Run){
 j.stand(nine,45);fine(j,20.5,45);j.climb(16.5,44);for(const f of N.shaft.treads.slice(0,-1).reverse())j.climb(15.5,f);
 fine(j,16.5,11);j.climb(16.5,9);j.climb(16.5,6);j.climb(14.5,3);
}
function enterSnow(j:Run){
 j.tick(1);j.until(()=>j.p.def.id===track,70,'jump');j.tick(10);j.stand(track,49);fine(j,47.5,49);
 fine(j,32.5,49);j.climb(32.5,47);j.climb(32.5,44);fine(j,35.5,45);
}
function snowProof(j:Run){
 const a=trail(j),q=j.p.player,count=j.writes.length;j.up();expect(a.phase).toBe('armed');
 j.until(()=>j.x()>=38.5,100,'right');j.tick(1,'right','jump');j.tick(11,'right','jump');
 j.until(()=>q.cx+12>L.facet[0]*TILE&&q.bottom>=L.facet[2]*TILE-20&&q.bottom<=L.facet[2]*TILE-6&&q.body.vy>0,70,'right');j.tick(1,'right','down','attack');expect(a.phase).toBe('bounce');
 j.until(()=>grounded(j,42),100,'right');expect(a.completedBands).toBe(1);fine(j,48.5,42);
 j.tick(1,'right','dash');expect(a.phase).toBe('first');j.until(()=>a.firstReleased,60,'right');j.until(()=>q.body.vy>0&&q.aimAnchor(j.p)?.x===(L.second[0]+.5)*TILE,65,'right');
 j.tick(1,'right','dash');expect(a.phase).toBe('second');j.until(()=>a.secondReleased,60,'right');j.until(()=>grounded(j,43),100,'right');expect(a.completedBands).toBe(2);fine(j,67.5,43);
 j.until(()=>j.x()>=70.5,90,'right');j.tick(1,'right','jump');j.tick(20,'right','jump');j.tick(1,'right');j.tick(1,'right','jump');j.until(()=>grounded(j,37),130,'right','jump');expect(a.phase).toBe('ready');fine(j,82.5,37);
 expect(trackSnowReleased(j.s)).toBe(false);expect(loadSlot(0)?.flags[TRACK_SNOW_KEY]).toBeUndefined();j.up();expect(a.released).toBe(true);expect(a.completedBands).toBe(3);expect(trackSnowReleased(j.s)).toBe(true);expect(j.writes.length).toBe(count+1);
}
function snowRoof(j:Run,fromFar=false){
 if(fromFar){j.until(()=>j.x()>=86.4,100,'right');j.until(()=>grounded(j,49),90);j.until(()=>j.x()<=33,450,'left');}
 fine(j,32.5,49);for(const f of [47,44,41,38,35,32,29,26,23,20,17,14,11])j.climb(32.5,f);
 fine(j,16.5,11);j.climb(16.5,8);j.climb(16.5,6);j.climb(14.5,3);
}
function upTo(j:Run,room:string,f:number){j.tick(1);j.until(()=>j.p.def.id===room,70,'jump');j.tick(10);j.stand(room,f);}
function downTo(j:Run,room:string,f:number){j.tick(1);j.until(()=>j.p.def.id===room,90,'down','jump');j.tick(10);j.stand(room,f);}
function ropeRoof(j:Run){fine(j,14.5,48);for(const f of R.shaft.treads.slice(0,-1).reverse())j.climb(14.5,f);}
function ropeBottom(j:Run){fine(j,14.5,3);for(const f of R.shaft.treads.slice(1))j.down(rope,f);}
function sledControl(j:Run){fine(j,14.5,49);j.climb(14.5,46);j.climb(14.5,43);j.climb(14.5,41);fine(j,17.5,43);}
function sledBottom(j:Run){fine(j,14.5,43);j.down(one,46);j.down(one,49);}
function adjacent(j:Run){return (j.p as unknown as {adjacent:AdjacentCells}).adjacent;}
function visible(j:Run){return adjacent(j).margin(false,j.s.visited,flag=>gateOpen(j.p,flag),j.p.player.cx,j.p.player.cy).y;}
function exit(j:Run,room:string){const a=j.p.ents.find(e=>e instanceof ExitMark&&e.to===room);if(!(a instanceof ExitMark))throw Error('exit absent '+j.status());return a;}
function routeSlot(room=track,receipt:unknown=1,beacon=true){
 const s=slot(beacon);s.room=room;s.visited.push(track);if(room===rope)s.visited.push(rope);if(receipt!==undefined)s.flags[TRACK_SNOW_KEY]=receipt as number;return s;
}
function neighbors(){return {rear:getRoom(rear),track:getRoom(one),bowl:getRoom(SNOW_BOWL_ROOM),beacon:getRoom(OBSERVATORY_BEACON_ROOM)};}
function archive(s:Save){return ropeTrailCheckpoint(s,neighbors(),getRoom(two),getRoom(three),getRoom(four),getRoom(five),getRoom(six),getRoom(seven),getRoom(eight),getRoom(nine),getRoom(track),getRoom(rope));}

test('all four exact faces, strict receipt and independent old lawful roots',()=>{
 const a=getRoom(track)!,r=getRoom(rope)!,b=getRoom(one)!;
 expect(ropeTrailPair(a,r)).toBe('snow');expect(ropeTrailPair(r,b)).toBe('sled');expect(ropeTrailLinked(r,a,'snow')).toBe(true);expect(ropeTrailLinked(r,b,'sled')).toBe(true);
 for(const [from,to,branch,dir,y] of [[a,r,'snow','u',-1],[r,a,'snow','d',51],[r,b,'sled','u',-1],[b,r,'sled','d',51]] as const){
  expect(ropeTrailCrossing(from,to,branch,dir,14,y)).toBe(true);expect(ropeTrailCrossing(from,to,branch,dir,12,y)).toBe(false);
 }
 expect(ropeTrailLinked(r,{...b,rows:b.rows.map((s,i)=>i===49?s.slice(0,13)+'.'+s.slice(14):s)},'sled')).toBe(false);
 expect(ropeTrailLinked({...r,rows:r.rows.map((s,i)=>i===1?s.slice(0,13)+'#'+s.slice(14):s)},b,'sled')).toBe(false);
 for(const malformed of [undefined,0,2,-1,true,false,'1',Infinity,NaN,null]){
  const s=routeSlot(rope,malformed);if(malformed===undefined)s.flags=Object.fromEntries(Object.entries(s.flags).filter(([key])=>key!==TRACK_SNOW_KEY));
  expect(ropeTrailAllows(s)).toBe(false);for(const [room,at] of [[a,[13,0]],[r,[13,50]],[r,[13,0]],[b,[13,50]]] as const)expect(ropeTrailGateProof(room,s,at,r,a,b)).toBe(false);
  expect(ropeTrailGateProof(r,s,undefined,r,a,b)).toBe(false);expect(archive(s)).toBe(track);
 }
 for(const beacon of [false,true]){
  const s=routeSlot(rope,1,beacon);expect(archive(s)).toBe(rope);s.visited=s.visited.filter(x=>x!==track);expect(archive(s)).toBe(nine);
 }
 const s=routeSlot(rope);expect(ropeTrailGateProof(r,s,undefined,r,a,b)).toBe(true);expect(ropeTrailGateProof(r,s,[14,0],r,a,b)).toBe(false);s.abilities=[];s.flags['ab:hook']=1;expect(ropeTrailAllows(s)).toBe(false);s.abilities=['hook'];s.bosses=[];s.flags['boss:leopard']='1' as unknown as number;expect(ropeTrailAllows(s)).toBe(false);expect(ropeTrailAllows(ngPlusSave(routeSlot(rope)))).toBe(false);
});
test('actual old09→snow sequence durable receipt then shortcut in all directions without old sled award',()=>{
 const s=slot(true);writeSlot(0,s);const j=run(s,'en',0);priorMouth(j);enterSnow(j);snowProof(j);expect(loadSlot(0)?.flags[TRACK_SNOW_KEY]).toBe(1);
 const saveId=s.saveId,coins=s.coins,collected=[...s.collected],light=j.p.light;const before=s.flags[TRACK_SNOW_KEY];
 snowRoof(j,true);expect(visible(j)).toBeLessThan(0);upTo(j,rope,48);fine(j,20.5,48);ropeRoof(j);upTo(j,one,49);sledControl(j);
 const original=sled(j);expect([original.deckOpen,original.released,original.rideDistance,original.phase]).toEqual([false,false,0,'idle']);
 sledBottom(j);downTo(j,rope,3);ropeBottom(j);downTo(j,track,3);
 expect([s.flags[TRACK_SNOW_KEY],s.saveId,s.coins,s.collected,j.p.light]).toEqual([before,saveId,coins,collected,light]);expect(trail(j).released).toBe(false);
 console.log('actual shortcut all four',j.status());
},85000);

test('actual cold 201 roof, all malformed live receipts, dynamic preview and anti-pinch',()=>{
 const s=routeSlot(track,0),j=run(s);snowRoof(j);const g=gate(j,13,0),mark=exit(j,rope);
 for(const value of [0,2,-1,true,'1',Infinity,NaN] as const){
  s.flags[TRACK_SNOW_KEY]=value as number;j.tick(4);expect(g.solid.active).toBe(true);expect(g.isOpen(j.p)).toBe(false);expect(gateOpen(j.p,PAMIR_ROPE_GATE)).toBe(false);expect(visible(j)).toBe(0);expect(mark.exitShown).toBe(false);
 }
 j.tick(40,'jump');j.stand(track,3);expect(j.p.def.id).toBe(track);
 s.flags[TRACK_SNOW_KEY]=1;j.tick(90);expect(g.solid.active).toBe(false);expect(visible(j)).toBeLessThan(0);expect(mark.exitShown).toBe(true);
 j.until(()=>j.p.player.y<TILE&&j.p.player.bottom>0,35,'jump');s.flags[TRACK_SNOW_KEY]='1' as unknown as number;j.tick(1,'jump');expect(g.solid.active).toBe(false);expect(visible(j)).toBe(0);expect(mark.exitShown).toBe(false);expect(j.p.def.id).toBe(track);
 j.stand(track,3);j.tick(4);expect(g.solid.active).toBe(true);s.flags[TRACK_SNOW_KEY]=1;j.tick(45);upTo(j,rope,48);
},85000);
test('actual cold Rope bottom and roof, then old01 bottom; exact receipt and independent ability proof',()=>{
 const s=routeSlot(track),j=run(s);snowRoof(j);upTo(j,rope,48);fine(j,14.5,48);
 let g=gate(j,13,50);s.flags[TRACK_SNOW_KEY]=2;j.tick(4);expect(g.solid.active).toBe(true);expect(visible(j)).toBe(0);j.tick(30,'down','jump');j.stand(rope,50);expect(j.p.def.id).toBe(rope);
 s.flags[TRACK_SNOW_KEY]=1;j.tick(40);if(j.p.def.id!==track)downTo(j,track,3);else j.stand(track,3);upTo(j,rope,48);ropeRoof(j);
 g=gate(j,13,0);s.abilities=[];s.flags['ab:hook']=1;j.tick(4);expect(g.solid.active).toBe(true);expect(visible(j)).toBe(0);j.tick(40,'jump');j.stand(rope,3);
 s.abilities=['hook'];s.bosses=[];s.flags['boss:leopard']='1' as unknown as number;j.tick(4);expect(g.solid.active).toBe(true);expect(gateOpen(j.p,PAMIR_ROPE_GATE)).toBe(false);
 s.bosses=['leopard'];j.tick(45);expect(g.solid.active).toBe(false);expect(visible(j)).toBeLessThan(0);upTo(j,one,49);fine(j,14.5,49);
 g=gate(j,13,50);s.flags[TRACK_SNOW_KEY]=-1;j.tick(4);expect(g.solid.active).toBe(true);expect(visible(j)).toBe(0);j.tick(30,'down','jump');j.stand(one,50);expect(j.p.def.id).toBe(one);expect(sled(j).deckOpen).toBe(false);
 s.flags[TRACK_SNOW_KEY]=1;j.tick(45);if(j.p.def.id!==rope)downTo(j,rope,3);else j.stand(rope,3);expect(j.p.hp).toBe(5);
},85000);
test('ordinary Continue accepts actual durable rooted archive only, safe fallback and old address untouched',()=>{
 const s=routeSlot(rope);writeSlot(1,s);const j=run(loadSlot(1)!,'en',1);j.stand(rope,48);expect(j.x()).toBe(20.5);expect(j.s.saveId).toBe('c_roof');expect(loadSlot(1)?.flags[TRACK_SNOW_KEY]).toBe(1);
 for(const invalid of ['receipt','visited','hook','leopard'] as const){
  const bad=routeSlot(rope);if(invalid==='receipt')bad.flags[TRACK_SNOW_KEY]=2;else if(invalid==='visited')bad.visited=bad.visited.filter(x=>x!==track);else if(invalid==='hook')bad.abilities=[];else bad.bosses=[];
  writeSlot(2,bad);const fallback=run(loadSlot(2)!,'en',2);expect(fallback.p.def.id).not.toBe(rope);expect(fallback.s.coins).toBe(bad.coins);expect(fallback.s.collected).toEqual(bad.collected);expect(loadSlot(2)?.room).toBe(fallback.p.def.id);expect(loadSlot(2)?.saveId).toBe(fallback.s.saveId);
 }
 const old=routeSlot(one,0);const a=run(old);a.stand(one,11);expect(a.x()).toBe(5.5);expect(sled(a).deckOpen).toBe(false);
});
