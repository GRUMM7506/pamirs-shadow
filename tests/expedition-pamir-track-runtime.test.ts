import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import {PamirTrackTrial} from '../src/game/entities/pamir-track-trial';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {PAMIR_TRACK_LAYOUT as L,PAMIR_TRACK_ROOM as track,PAMIR_TRACK_GATE} from '../src/world/pamir-track-route';
import {WATCH_REAR_ROOM as rear,watchRearCheckpoint} from '../src/world/expedition-watch-rear';
import {SNOW_BOWL_ROOM,snowBowlCheckpoint} from '../src/world/expedition-snow-bowl';
import {OBSERVATORY_BEACON_ROOM} from '../src/world/observatory-beacon-route';
import {OBSERVATORY as O} from '../src/world/observatory';
import {trackAllows,trackLinked,trackCrossing,trackGateProof,trackCheckpoint} from '../src/story/expedition-pamir-track-route';
import {TRACK_WORDS} from '../src/story/expedition-pamir-track';
import {getRoom} from '../src/world/world';
import {hasGlyph} from '../src/gfx/font';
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
type Save=ReturnType<typeof newSave>;

function slot(beacon=false):Save{
 const s=newSave();s.room=rear;s.saveId='c_roof';s.visited=['c_roof',rear];s.difficulty='normal';
 s.abilities=beacon?['hook','double']:['wall','swim','double','hook'];
 s.bosses=beacon?['leopard']:['dark','leopard'];s.coins=77;s.collected=['old'];
 s.flags=beacon?{[O.shutter]:1}:{'sogd_public:open':1,'design:lift':1,'design:west':1,'design:net':1};
 return s;
}
function run(s=slot(),lang:'ru'|'tg'|'en'='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});p.enter();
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
      if(i>0&&p.player.onGround&&feet()===f&&close()){tick(8);return;}
      const keys:Action[]=close()?[]:[x()<target?'right':'left'];
      if(doubleAt?i<doubleAt-1||(i>=doubleAt&&i<doubleAt+19):i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([feet(),Math.round(x())],status()).toEqual([f,Math.round(target)]);
  };
  return {p,s,writes,x,feet,status,tick,until,stand,walk,down,up,climb};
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

function actor(j:Run):PamirTrackTrial{
 const a=j.p.ents.find(e=>e instanceof PamirTrackTrial);
 if(!(a instanceof PamirTrackTrial))throw Error('missing actor '+j.status());
 return a;
}
function live(){
 return {rear:getRoom(rear),track:getRoom(track),bowl:getRoom(SNOW_BOWL_ROOM),beacon:getRoom(OBSERVATORY_BEACON_ROOM)};
}
function rearApproach(j:Run){
 j.stand(rear,11);j.walk(20.5);j.until(()=>j.p.player.onGround&&j.feet()===16,100);fine(j,20.5,16);
 j.walk(42.5);fine(j,43.5,16);j.climb(46.5,13);fine(j,60.5,13);fine(j,65.5,16);fine(j,81.5,16);
 j.climb(84.5,13);fine(j,95.5,13);j.climb(98.5,11);fine(j,108.5,11);
 for(const f of L.backShaft.treads.slice(1))j.down(rear,f);
}
function rearReturn(j:Run){
 fine(j,108.5,28);
 for(const f of L.backShaft.treads.slice(0,-1).reverse())j.climb(108.5,f);
 fine(j,96.5,13);fine(j,82.5,16);fine(j,63.5,16);j.climb(61.5,13);
 fine(j,45.5,13);fine(j,42.5,16);j.walk(24.5);fine(j,24.5,16);
 j.climb(22.5,13);j.climb(17.5,11);j.walk(5.5);j.stand(rear,11);
}
function downTrack(j:Run){
 j.stand(track,11);fine(j,13.5,11);j.tick(30);
 for(const f of L.shaft.treads.slice(1))j.down(track,f);
 fine(j,17.5,43);
}
function start(j:Run){
 const a=actor(j);j.up();expect(a.phase).toBe('ready');
 j.until(()=>a.phase==='outbound',80,'right');
}
function alignSledRight(j:Run){
 const a=actor(j);
 j.until(()=>j.p.player.cx-a.sledX>=46,50,'right');j.tick(1);
}
function leap(j:Run){
 const a=actor(j),t=j.p.roomTime;
 j.tick(1,'right','jump');
 const witness=a.released;
 j.tick(27,'right','jump');
 console.log('jump after',j.p.roomTime-t,'released',witness,'current',a.phase,'distance',a.rideDistance,j.status(),'sled',a.sledX/TILE,'dir',a.direction);
 return witness;
}
function recover(j:Run){
 const a=actor(j),t=j.p.roomTime;
 j.until(()=>j.p.player.onGround&&j.feet()===48,100,'left');
 j.until(()=>j.x()<=25.8,220,'left');j.tick(8);console.log('floor net aligned',j.p.roomTime-t,j.status());
 j.climb(21.5,46);console.log('first recovery',j.p.roomTime-t,j.status());j.climb(17.5,43);console.log('second recovery',j.p.roomTime-t,j.status());
 j.until(()=>a.phase==='idle',90);
 console.log('actual recovery ticks',j.p.roomTime-t,j.status());
 return j.p.roomTime-t;
}
test('exact strict new pair and both lawful historical anchors without fake proof',()=>{
 const n=live(),r=n.rear!,t=n.track!,s=slot();
 expect(snowBowlCheckpoint(s)).toBe(SNOW_BOWL_ROOM);expect(watchRearCheckpoint(s)).toBe(rear);
 expect(trackLinked(r,t)).toBe(true);expect(trackCrossing(r,t,'r',120,25)).toBe(true);
 expect(trackCrossing(t,r,'l',-1,8)).toBe(true);expect(trackCrossing(t,r,'l',-1,11)).toBe(false);
 const invalid={...t,ents:t.ents?.filter(e=>e.type!=='gate')};expect(trackLinked(r,invalid)).toBe(false);
 s.visited.push(track);expect(trackCheckpoint(s,n)).toBe(track);
 s.abilities=['wall','swim','double'];s.flags['ab:hook']=1;
 expect(trackGateProof(r,PAMIR_TRACK_GATE,s,[119,23],r,t)).toBe(false);
 expect(trackCheckpoint(s,n)).toBe(rear);
 s.abilities.push('hook');s.bosses=['dark'];
 for(const bad of ['1',false,0,-1,NaN,Infinity]){
  s.flags['boss:leopard']=bad as number;expect(trackAllows(s)).toBe(false);
  expect(trackGateProof(t,PAMIR_TRACK_GATE,s,[0,6],r,t)).toBe(false);
 }
 s.flags['boss:leopard']=true as unknown as number;expect(trackAllows(s)).toBe(true);
 expect(trackCheckpoint(s,n)).toBe(track);
 const b=slot(true);b.visited.push(track);expect(snowBowlCheckpoint(b)).not.toBe(SNOW_BOWL_ROOM);
 expect(trackCheckpoint(b,n)).toBe(track);expect(trackCheckpoint({...b,visited:[track]},n)).toBe(rear);
 for(const w of Object.values(TRACK_WORDS))for(const line of Object.values(w))for(const ch of line)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
},85000);
test('actual lawful old Rear approach, Hook-only early and late misses then successful real sled release, folding deck and ordinary return',()=>{
 const s=slot(),j=run(s);expect(j.p.def.id).toBe(rear);s.abilities=['hook'];rearApproach(j);j.until(()=>j.p.def.id===track,100,'right');j.stand(track,11);
 downTrack(j);const a=actor(j);
 start(j);j.until(()=>j.p.player.cx-a.sledX>=23,50,'right');j.until(()=>j.x()>=24.5,60);console.log('early launch',a.phase,a.sledX/TILE,j.status());expect(a.windowOpen).toBe(false);
 const early=j.p.roomTime;expect(leap(j)).toBe(false);expect(a.deckOpen).toBe(false);recover(j);expect(j.p.roomTime-early).toBeLessThan(240);
 start(j);alignSledRight(j);j.until(()=>a.phase==='returning'&&a.sled.dx<0,90);j.tick(2);
 console.log('late launch',a.phase,a.sledX/TILE,j.status());const late=j.p.roomTime;expect(leap(j)).toBe(false);expect(a.deckOpen).toBe(false);
 recover(j);expect(j.p.roomTime-late).toBeLessThan(240);
 start(j);alignSledRight(j);j.until(()=>j.x()>=31.5,90);j.tick(3,'right');expect(a.windowOpen).toBe(true);console.log('correct launch',a.phase,a.sledX/TILE,j.status());expect(leap(j)).toBe(true);j.until(()=>a.deckOpen,80,'right');j.stand(track,40);
 expect(a.deck.active).toBe(true);j.walk(54.5);fine(j,54.5,40);const toast=vi.spyOn(j.p,'toastMsg');j.up();expect(toast).toHaveBeenCalledWith(TRACK_WORDS.en.done,expect.anything());
 expect([j.p.hp,j.s.coins]).toEqual([5,77]);
 const count=j.writes.length;j.up();expect(j.writes.length).toBe(count);
 // Real deck and far marker allow safe reverse from the net.
 j.until(()=>j.x()<=43.5,200,'left');j.tick(10);
 j.until(()=>j.x()<=37.5,100,'left');j.until(()=>j.p.player.onGround&&j.feet()===48,100);
 j.until(()=>j.x()<=25.5,200,'left');j.tick(8);fine(j,25.5,48);j.climb(21.5,46);j.climb(17.5,43);
 fine(j,13.5,43);for(const f of L.shaft.treads.slice(0,-1).reverse())j.climb(13.5,f);
 j.until(()=>j.p.def.id===rear,150,'left');j.stand(rear,28);rearReturn(j);expect(j.p.hp).toBe(5);
 const entered=deserialize(serialize(s));entered.abilities=['wall','swim','double','hook'];entered.room=track;
 expect(trackCheckpoint(entered,live())).toBe(track);const ret=run(entered);ret.stand(track,11);
 expect(actor(ret).deckOpen).toBe(false);expect(ret.x()).toBe(5.5);

},85000);

test('genuine new side gates close without each owned proof, defer only actual occupied body, and reopen to allow a reciprocal move',()=>{
 const s=slot(),j=run(s),p=j.p;expect(p.def.id).toBe(rear);
 s.abilities=['hook'];rearApproach(j);
 const g=gate(j,119,23);
 s.bosses=['dark'];s.flags['boss:leopard']='1' as unknown as number;j.tick(3);
 expect(g.solid.active).toBe(true);j.tick(130,'right');j.stand(rear,28);
 s.bosses.push('leopard');j.tick(34);expect(g.solid.active).toBe(false);
 j.until(()=>p.player.x+p.player.body.w>119*TILE&&p.player.cx<120*TILE,100,'right');
 s.abilities=[];s.flags['ab:hook']=1;j.tick(1);
 expect(g.solid.active).toBe(false);expect(p.def.id).toBe(rear);
 j.until(()=>p.player.x+p.player.body.w<=119*TILE,100,'left');j.tick(3);
 expect(g.solid.active).toBe(true);
 s.abilities=['hook'];j.tick(34);expect(g.solid.active).toBe(false);
 j.until(()=>p.def.id===track,100,'right');j.stand(track,11);
 const rev=gate(j,0,6);j.walk(5.5);fine(j,5.5,11);s.abilities=[];j.tick(4);expect(rev.solid.active).toBe(true);
 j.tick(100,'left');j.stand(track,11);
 s.abilities=['hook'];j.tick(34);expect(rev.solid.active).toBe(false);
 j.until(()=>p.def.id===rear,100,'left');j.stand(rear,28);
},85000);

test('old Observatory-only archive keeps actual lower p_back anchor; new lawful visited Track imports restore dry f11 and reject malformed address',()=>{
 const s=slot(true),old=run(s);old.stand(rear,113);expect(old.x()).toBe(34.5);
 expect(watchRearCheckpoint(s)).toBe(rear);
 const visited=deserialize(serialize(s));visited.room=track;visited.visited.push(track);
 const ret=run(visited);ret.stand(track,11);expect(ret.x()).toBe(5.5);
 expect(actor(ret).phase).toBe('idle');expect(actor(ret).deckOpen).toBe(false);
 const forged=deserialize(serialize(s));forged.room=track;forged.visited.push(track);
 forged.bosses=[];forged.flags['boss:leopard']='1' as unknown as number;
 const denied=run(forged);expect(denied.p.def.id).not.toBe(track);
 const absent=deserialize(serialize(s));absent.room=track;
 expect(trackCheckpoint(absent,live())).toBe(rear);
 const noVisit=run(absent);noVisit.stand(rear,113);expect(noVisit.x()).toBe(34.5);
},85000);
