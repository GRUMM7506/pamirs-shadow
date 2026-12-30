import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {LakeHornEcho} from '../src/game/entities/lake-horn-echo';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {lakeHornAllows,lakeHornCheckpoint,lakeHornCheckpointFallback,lakeHornCrossing,lakeHornGateProof,lakeHornLinked,lakeHornPair,lakeHornWheelResume,LAKE_HORN_WHEEL_ENTERED} from '../src/story/expedition-lake-horn-route';
import {LAKE_ECHO as E,LAKE_ECHO_WORDS} from '../src/story/expedition-lake-horn';
import {UPPER_PIER_ROOM,UPPER_PIER_NET} from '../src/world/expedition-upper-pier';
import {LAKE_HORN_ROOM,LAKE_HORN_GATE,LAKE_HORN_LAYOUT as L} from '../src/world/lake-horn-route';
import {BIRD_ROOM} from '../src/world/bird-route';
import {BEACH_OVERLOOK_ROOM,beachOverlookCheckpoint} from '../src/world/expedition-beach-overlook';
import {CLOUD_WHEEL_ROOM,CLOUD_WHEEL_LAYOUT,cloudWheelCheckpoint} from '../src/world/expedition-cloud-wheel';
import {LAKE_THREADS_ROOM} from '../src/world/expedition-lake-threads';
import {WATER_GAUGE_WEST} from '../src/world/expedition-water-gauge';
import {FANN_SALT_LIFT_BRAKE} from '../src/world/fann-salt-lift';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {FLUME_DRIVE_FLAG} from '../src/world/flume-route';
import {getRoom} from '../src/world/world';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {fitToast} from '../src/ui/toastfit';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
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

function slot(){
  const s=newSave();s.room=s.saveId=LAKE_HORN_ROOM;s.coins=74;s.abilities=['swim','double'];
  s.visited=[UPPER_PIER_ROOM,LAKE_THREADS_ROOM,BIRD_ROOM,BEACH_OVERLOOK_ROOM,CLOUD_WHEEL_ROOM,LAKE_HORN_ROOM];
  s.flags={[SOGD_PUBLIC]:1,[FANN_SALT_LIFT_BRAKE]:1,[WATER_GAUGE_WEST]:1,[UPPER_PIER_NET]:1,'boss:dark':1};
  s.bosses=['dark'];s.collected=['preserved:old'];return s;
}
function run(s=slot(),lang:Lang='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},
    setScene:vi.fn(),fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(serialize(s))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const tick=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  const place=(cx:number,feet:number)=>{
    p.player.place(cx*TILE-p.player.body.w/2,feet*TILE-p.player.body.h);
    p.player.body.vx=p.player.body.vy=0;tick(3);
  };
  const at=(id:string,[x,y]:readonly[number,number])=>{
    p.loadRoom(id,{x:(x+.5)*TILE-p.player.body.w/2,y:(y+1)*TILE-p.player.body.h});tick(8);
  };
  const until=(ok:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!ok();i++)tick(1,...keys);
    expect(ok(),p.def.id+': '+p.player.cx/TILE+'/'+p.player.bottom/TILE+' wall='+p.player.wallDir).toBe(true);
  };
  const up=()=>{tick(1);tick(1,'up');tick(1);};
  return {p,at,place,tick,until,up,writes};
}
function actor(p:Play):LakeHornEcho{
  const a=p.ents.find(e=>e instanceof LakeHornEcho);
  if(!(a instanceof LakeHornEcho))throw Error('missing LakeHornEcho');
  return a;
}
function live(){
  return {horn:getRoom(LAKE_HORN_ROOM)!,neighbors:{beach:getRoom(BEACH_OVERLOOK_ROOM)!,bird:getRoom(BIRD_ROOM)!,wheel:getRoom(CLOUD_WHEEL_ROOM)!},
    crown:getRoom(UPPER_PIER_ROOM)!,threads:getRoom(LAKE_THREADS_ROOM)!};
}
test('three independently strict genuine pairs; old public gate proofs and addresses not overwritten',()=>{
  const {horn,neighbors,crown,threads}=live(),{beach,bird,wheel}=neighbors,s=slot();
  for(const [branch,n,hx,hy,nx,ny] of [['beach',beach,13,50,13,0],['bird',bird,0,23,89,6],['wheel',wheel,179,6,0,23]] as const){
    expect(lakeHornPair(horn,n)).toBe(branch);expect(lakeHornPair(n,horn)).toBe(branch);
    expect(lakeHornLinked(horn,n,branch)).toBe(true);
    expect(lakeHornGateProof(horn,LAKE_HORN_GATE,s,[hx,hy])).toBe(true);
    expect(lakeHornGateProof(n,LAKE_HORN_GATE,s,[nx,ny])).toBe(true);
    const broken={...n,ents:n.ents?.filter(e=>!(e.type==='gate'&&e.x===nx&&e.y===ny))};
    expect(lakeHornLinked(horn,broken,branch)).toBe(false);
    for(const bad of ['1',false,0,-1,NaN,Infinity]){
      s.flags[UPPER_PIER_NET]=bad as number;expect(lakeHornAllows(s)).toBe(false);
      expect(lakeHornGateProof(horn,LAKE_HORN_GATE,s,[hx,hy])).toBe(false);
    }
    s.flags[UPPER_PIER_NET]=true as unknown as number;expect(lakeHornAllows(s)).toBe(true);
  }
  expect([
    lakeHornCrossing(horn,beach,'beach','d',14,51),lakeHornCrossing(beach,horn,'beach','u',14,-1),
    lakeHornCrossing(horn,bird,'bird','l',-1,27),lakeHornCrossing(bird,horn,'bird','r',90,10),
    lakeHornCrossing(horn,wheel,'wheel','r',180,10),lakeHornCrossing(wheel,horn,'wheel','l',-1,27),
  ]).toEqual([true,true,true,true,true,true]);
  expect([
    lakeHornCrossing(horn,beach,'beach','u',14,51),lakeHornCrossing(beach,horn,'beach','u',17,-1),
    lakeHornCrossing(horn,bird,'bird','l',-1,28),lakeHornCrossing(horn,wheel,'wheel','r',180,11),
  ]).toEqual([false,false,false,false]);
  expect(lakeHornGateProof(beach,UPPER_PIER_NET,s,[0,40])).toBeUndefined();
  expect(lakeHornGateProof(wheel,UPPER_PIER_NET,s,[0,125])).toBeUndefined();
  expect(lakeHornGateProof(bird,UPPER_PIER_NET,s,[43,67])).toBeUndefined();
  expect(lakeHornCheckpoint(s,horn,neighbors,crown,threads)).toEqual(L.start);
  // Each independent known former path suffices; visit alone does not.
  for(const n of [BEACH_OVERLOOK_ROOM,BIRD_ROOM,CLOUD_WHEEL_ROOM]){
    s.visited=[n,LAKE_HORN_ROOM];expect(lakeHornCheckpoint(s,horn,neighbors,crown,threads)).toEqual(L.start);
  }
  s.visited=[LAKE_HORN_ROOM];expect(lakeHornCheckpoint(s,horn,neighbors,crown,threads)).toBeUndefined();
  s.visited=[LAKE_HORN_ROOM,BIRD_ROOM];expect(lakeHornCheckpoint(s,horn,neighbors,crown,undefined)).toBeUndefined();
  s.visited=[LAKE_HORN_ROOM,BEACH_OVERLOOK_ROOM,BIRD_ROOM,CLOUD_WHEEL_ROOM];s.flags[UPPER_PIER_NET]='1' as unknown as number;
  expect(lakeHornCheckpoint(s,horn,neighbors,crown,threads)).toBeUndefined();
  expect(beachOverlookCheckpoint(s)).toBe(BEACH_OVERLOOK_ROOM);expect(cloudWheelCheckpoint(s)).toBe(CLOUD_WHEEL_ROOM);
  expect(lakeHornCheckpointFallback(s,undefined,horn,neighbors,crown,threads)).toBe(UPPER_PIER_ROOM);
},85000);

test('genuine directional exceptional Wheel receipt only, strict archive restore; legal old Wheel keeps lower address',()=>{
  const {horn,neighbors}=live();
  for(const oldLegal of [false,true]){
    const s=slot();if(!oldLegal){s.abilities=[];s.bosses=[];delete s.flags['boss:dark'];}
    const r=run(s),p=r.p;
    r.at(LAKE_HORN_ROOM,[176,10]);r.until(()=>p.def.id===CLOUD_WHEEL_ROOM,120,'right');r.tick(10);
    expect([p.hp,p.player.inWater,p.player.bottom/TILE,s.flags[FLUME_DRIVE_FLAG]]).toEqual([5,false,28,undefined]);
    expect(s.flags[LAKE_HORN_WHEEL_ENTERED]).toBe(oldLegal?undefined:1);
    p.loadRoom(CLOUD_WHEEL_ROOM,'save');r.tick(4);
    const target=oldLegal?CLOUD_WHEEL_LAYOUT.start:L.wheelResume;
    expect([p.def.id,p.player.cx/TILE,p.player.bottom/TILE]).toEqual([CLOUD_WHEEL_ROOM,target[0]+.5,target[1]+1]);
    if(!oldLegal){
      expect(lakeHornWheelResume(s,horn,neighbors.wheel)).toEqual(L.wheelResume);
      const restored=deserialize(serialize(s));
      expect(lakeHornWheelResume(restored,horn,neighbors.wheel)).toEqual(L.wheelResume);
      for(const bad of [true,'1',2,0,-1,NaN]){
        s.flags[LAKE_HORN_WHEEL_ENTERED]=bad as number;expect(lakeHornWheelResume(s,horn,neighbors.wheel)).toBeUndefined();
      }
      p.loadRoom(CLOUD_WHEEL_ROOM,'save');expect(p.def.id).not.toBe(CLOUD_WHEEL_ROOM);
    }
    expect(s.flags[FLUME_DRIVE_FLAG]).toBeUndefined();
  }
},85000);

test('real local vane pause and both reflective legs; late launch and blocked ray cannot complete or write progress',()=>{
  const s=slot(),r=run(s,'tg'),p=r.p;r.at(LAKE_HORN_ROOM,L.horn);
  const a=actor(p),said=vi.spyOn(p,'toastMsg'),w=LAKE_ECHO_WORDS.tg;
  const flags={...s.flags},coin=s.coins,collected=[...s.collected],hp=p.hp;
  r.up();expect(a.phase).toBe('idle');expect(said).toHaveBeenCalledWith(w.spinning,expect.anything());
  r.until(()=>a.cycle===E.move+E.pause-12,220);
  r.up();expect(a.phase).toBe('outward');r.tick(15);
  expect([a.phase,a.reflected]).toEqual(['idle',false]);expect(said).toHaveBeenCalledWith(w.miss,expect.anything());
  r.until(()=>a.cycle===E.move,220);
  const wall={x:156*TILE,y:9*TILE,w:2,h:20,active:true,oneWay:false,dx:0,dy:0};
  p.map.solids.push(wall);r.up();expect(a.phase).toBe('idle');expect(said).toHaveBeenCalledWith(w.blocked,expect.anything());
  wall.active=false;
  r.up();expect(a.phase).toBe('outward');
  const cycle=a.cycle,travel=a.travelled,modal=p.modal;
  Object.assign(p,{modal:{}});a.update(p);expect([a.cycle,a.travelled]).toEqual([cycle,travel]);Object.assign(p,{modal});
  r.until(()=>a.phase==='returning',35);expect(a.reflected).toBe(true);
  r.until(()=>a.phase==='complete',35);expect(a.reflected).toBe(true);
  expect(said).toHaveBeenCalledWith(w.done,expect.anything());
  expect([s.flags,s.coins,s.collected,p.hp,r.writes.length]).toEqual([flags,coin,collected,hp,0]);
  r.at(BIRD_ROOM,[84,10]);r.at(LAKE_HORN_ROOM,L.horn);expect(actor(p).phase).toBe('idle');
  expect(s.flags[FLUME_DRIVE_FLAG]).toBeUndefined();
},85000);

test('native localized Echo words preserve Tajik and other glyphs within HUD lanes',()=>{
  for(const words of Object.values(LAKE_ECHO_WORDS))for(const word of Object.values(words)){
    for(const ch of word)expect(ch===' '||hasGlyph(ch),ch).toBe(true);
    for(const [l,r] of [[80,360],[280,360]] as const){
      const fit=fitToast(word,l,r);expect(fit.lines.join(' ')).toBe(word);
      for(const line of fit.lines)expect(textWidth(line)).toBeLessThanOrEqual(300);
    }
  }
});
