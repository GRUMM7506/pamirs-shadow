import './helpers/quiet-passages';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { Crystal } from '../src/game/entities/items';
import { Gate } from '../src/game/entities/mech';
import { BAT_HALL } from '../src/world/expedition-bat-hall';
import { TRAIL_MARKS_ROOM } from '../src/world/expedition-trail-marks';
import { TRAIL_FAULT_ROOM,trailFault } from '../src/world/expedition-trail-fault';
import { TRAIL_MIRROR_LAYOUT,TRAIL_MIRROR_ROOM,trailMirror } from '../src/world/expedition-trail-mirror';
import { MIRROR_EMITTER,MIRROR_RECEIVERS,TRAIL_MIRROR } from '../src/world/trail-mirror-ray';
import { FANN_TRAIL as F } from '../src/world/fann-trail';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { EXPEDITION } from '../src/world/expedition';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});
function fixture(save=newSave(),room=TRAIL_MIRROR_ROOM,px=6.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE,y=()=>p.player.cy/TILE;
  let minAir=600,wetFrames=0;
  const damage:Array<[number,number,number]>=[], hurt=p.damage.bind(p);
  vi.spyOn(p,'damage').mockImplementation((n,from,forced)=>{
    damage.push([x(),p.player.bottom/TILE,from/TILE]);
    hurt(n,from,forced);
  });
  const status=()=>p.def.id+' x='+x()+' feet='+p.player.bottom/TILE+' hp='+p.hp+' damage='+JSON.stringify(damage);
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();minAir=Math.min(minAir,p.player.air);if(p.player.inWater)wetFrames++;
    }
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  return {p,tick,x,y,until,recorded,status,minAir:()=>minAir,wetFrames:()=>wetFrames};
}
type Walker=ReturnType<typeof fixture>;

const foot=(j:Walker)=>j.p.player.bottom/TILE;

function walk(j:Walker,target:number,n=400){
  const dir=j.x()<target?'right':'left';
  j.until(()=>dir==='right'?j.x()>=target:j.x()<=target,n,dir);
}
function align(j:Walker,x:number){
  walk(j,x);j.tick(10);
}

function jump(j:Walker,to:number,floor:number,double=false){
  j.tick(2);
  const close=()=>Math.abs(j.x()-to)<.2;
  let used=false;
  for(let i=0;i<55;i++){
    if(i>0&&j.p.player.onGround&&foot(j)===floor&&close()){j.tick(5);return;}
    const steer=close()?[]:j.x()<to?['right' as const]:['left' as const];
    const keys:Action[]=[...steer];
    if(i<24&&(!double||i!==19)){keys.push('jump');}
    if(double&&i===20)used=true;
    if(double&&used&&i>=24&&i<37)keys.push('jump');
    j.tick(1,...keys);
  }
  expect([foot(j),Math.round(j.x())],j.status()).toEqual([floor,Math.round(to)]);
}


function drop(j:Walker,floor:number) {
  j.tick(2);
  j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===floor,50);
}



function faultApproach(s=newSave()){
  s.flags[SOGD_PUBLIC]=1;s.flags[F.quest]=1;s.flags[F.chalk]=1;
  return fixture(s,TRAIL_FAULT_ROOM);
}
function throughDrystair(j:Walker) {
  align(j,77.6);jump(j,74.7,26);
  align(j,32.6);
  for(const y of [31,34,37,40,43,46,49])drop(j,y);
  align(j,44.6);
  expect([foot(j),j.p.player.inWater,j.wetFrames()],j.status()).toEqual([49,false,0]);
}
function connectMirror(j:Walker) {
  j.tick(16,'down');
  j.until(()=>j.p.def.id===TRAIL_MIRROR_ROOM,70);
  j.tick(20);
  expect([foot(j),j.p.hp],j.status()).toEqual([3,5]);
}
function fromHead(j:Walker) {
  for(const y of [6,9,11])drop(j,y);
  expect(foot(j),j.status()).toBe(11);
}
function roofUp(j:Walker) {
  align(j,74.5);
  for(const y of [9,6,3])jump(j,74.5,y);
  j.tick(2);
  j.until(()=>j.p.def.id===TRAIL_FAULT_ROOM,40,'jump');
  j.tick(22);
  expect([foot(j),j.p.hp,j.p.player.inWater],j.status()).toEqual([49,5,false]);
}
function shaftUp(j:Walker) {
  align(j,32.6);
  for(const y of [46,43,40,37,34,31,28])jump(j,32.6,y);
  expect([foot(j),j.p.hp,j.wetFrames()],j.status()).toEqual([28,5,0]);
}
function backToMarks(j:Walker) {
  align(j,71.3);jump(j,73.8,26);
  j.until(()=>j.p.def.id===TRAIL_MARKS_ROOM,170,'right');
  expect([foot(j),j.p.hp,j.p.save.deaths],j.status()).toEqual([11,5,0]);
}
test('113 vertical pair, old water bed and each receiver ray stay clear alongside the exact Resonance mouth',()=>{
  const liveMirror=EXPEDITION.find(r=>r.id===TRAIL_MIRROR_ROOM)!;
  expect(checkRoomShape(trailMirror)).toEqual([]);
  expect([trailMirror.x,trailMirror.y,trailMirror.footprint]).toEqual([-28,15,['111','001']]);
  for(const edges of [previewOpenings(trailFault,trailMirror,1,3),previewOpenings(trailMirror,trailFault,2,-1)]) {
    expect(edges).toHaveLength(3);
    expect(edges.every(e=>e.verticalTravel&&e.gates.length===1&&e.gates[0]===F.rim)).toBe(true);
  }
  const fault=parseRoom(trailFault).map,{map,ents}=parseRoom(liveMirror);
  for(let x=38;x<=53;x++){
    for(let y=39;y<=44;y++)expect(fault.get(x,y),x+','+y).toBe(T.WATER);
    expect(fault.get(x,45),x+',45').toBe(T.SOLID);
  }
  for(const b of boundaries(liveMirror))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe((y===0&&x>=73&&x<=76||(x===0||x===89)&&y>=6&&y<=10)?T.EMPTY:T.SOLID);
  }
  const resonance=parseRoom(EXPEDITION.find(r=>r.id==='k_resonance_01')!).map;
  for(let y=6;y<=10;y++)expect(resonance.get(89,y+17)).toBe(T.EMPTY);
  const x=TRAIL_MIRROR.x*TILE,y=TRAIL_MIRROR.y*TILE;
  expect(map.get(TRAIL_MIRROR.x,TRAIL_MIRROR.y+1)).toBe(T.SOLID);
  for(const r of MIRROR_RECEIVERS)for(let i=0;i<=100;i++){
    const lx=x+MIRROR_EMITTER.x+(r.x-MIRROR_EMITTER.x)*i/100;
    const ly=y+MIRROR_EMITTER.y+(r.y-MIRROR_EMITTER.y)*i/100;
    expect(map.at(lx,ly),lx+','+ly).toBe(T.EMPTY);
  }
  expect(ents.filter(e=>['coins','secret','enemy','heart','vessel','current'].includes(e.type))).toEqual([]);
});
test('Mirror Continue stands on the dry bench with both body tiles free before an ordinary shaft jump',()=>{
  const s=newSave();s.room=s.saveId=TRAIL_MIRROR_ROOM;
  s.flags[F.quest]=1;s.flags[F.chalk]=1;s.flags[F.rim]=1;
  const j=fixture(s),[x,y]=TRAIL_MIRROR_LAYOUT.start;
  expect([x,y]).toEqual([69,10]);
  const marker=j.p.def.ents?.filter(e=>e.type==='start');
  expect(marker).toEqual([{type:'start',x,y}]);
  expect([j.p.map.get(x,y-1),j.p.map.get(x,y),j.p.map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  const p=j.p.player;
  j.tick(60);
  expect([j.x(),foot(j),p.onGround,p.inWater,j.p.hp,j.wetFrames()]).toEqual([69.5,11,true,false,5,0]);
  expect(j.p.map.solidRect(p.body.x,p.body.y,p.body.w,p.body.h)).toBe(false);
  align(j,74.5);jump(j,74.5,9);drop(j,11);
  align(j,69.5);expect([foot(j),p.onGround,j.p.hp]).toEqual([11,true,5]);
});

test('the dry hatch works both ways from a genuine Fault start with older positive rim and no abilities',()=>{
  const s=newSave();s.flags[F.rim]=3;
  const j=faultApproach(s);
  throughDrystair(j);connectMirror(j);fromHead(j);
  roofUp(j);shaftUp(j);backToMarks(j);
  expect([s.abilities,s.flags[F.aligned],s.coins,s.collected],j.status()).toEqual([[],undefined,0,[]]);
});
test('no rim keeps the actual dry hatch closed, leaves the old basin available and allows ordinary escape',()=>{
  const j=faultApproach();
  throughDrystair(j);
  j.tick(16,'down');j.tick(30);
  expect([j.p.def.id,foot(j),j.p.player.onGround],j.status()).toEqual([TRAIL_FAULT_ROOM,50,true]);
  expect(j.p.ents.some(e=>e instanceof Gate&&e.flag===F.rim&&e.solid.active)).toBe(true);
  jump(j,44.6,49);shaftUp(j);backToMarks(j);
});
test('empty lamp can actually refill using the ability-free service bay, all three detents are real, solved proof saved once',()=>{
  const s=newSave();s.abilities=['light'];s.flags[F.rim]=1;
  const j=faultApproach(s);j.p.light=0;
  throughDrystair(j);connectMirror(j);fromHead(j);
  align(j,73.8);
  for(const y of [14,17,20,23,26,27])drop(j,y);
  align(j,66.4);j.tick(1,'attack');j.tick(25);
  expect(j.p.ents.some(e=>e instanceof Crystal&&e.glow>0)).toBe(true);
  expect(j.p.light).toBeGreaterThan(.9);
  align(j,73.8);
  for(const y of [26,23,20,17,14,11])jump(j,73.8,y);
  align(j,48.4);
  j.tick(1,'light','up');j.tick(5);
  expect(s.flags[F.aligned]).toBeUndefined();
  j.tick(1,'up');j.tick(5);
  j.tick(1,'light','up');j.tick(5);
  expect(s.flags[F.aligned]).toBeUndefined();
  j.tick(1,'up');j.tick(5);
  j.tick(1,'light','up');j.tick(5);
  expect([s.flags[F.aligned],s.flags[F.rope],s.coins,s.collected],j.status()).toEqual([1,undefined,0,[]]);
  j.tick(1,'up');j.tick(7);
  expect(j.recorded.filter(slot=>deserialize(slot).flags[F.aligned]===1)).toHaveLength(1);
  roofUp(j);shaftUp(j);backToMarks(j);
});
test('old Mirror Continue addresses restore safely without rewriting proof, coins, items or pending drops',()=>{
  for(const [quest,chalk,rim,room,x,y] of [
    [undefined,1,1,BAT_HALL,34.5,28],[-1,1,3,BAT_HALL,34.5,28],
    [2,undefined,1,TRAIL_MARKS_ROOM,15.5,27],[2,0,1,TRAIL_MARKS_ROOM,15.5,27],
    [2,1,undefined,TRAIL_FAULT_ROOM,43.5,16],[2,1,-1,TRAIL_FAULT_ROOM,43.5,16],
    [2,1,3,TRAIL_MIRROR_ROOM,69.5,11],
  ] as const) {
    const s=newSave();s.room=s.saveId=TRAIL_MIRROR_ROOM;s.coins=37;s.abilities=['light','pogo'];s.collected=['archival-item'];
    if(quest!==undefined)s.flags[F.quest]=quest;
    if(chalk!==undefined)s.flags[F.chalk]=chalk;
    if(rim!==undefined)s.flags[F.rim]=rim;
    s.flags[F.aligned]=2;s.flags[F.rope]=7;s.dropped={room:TRAIL_MIRROR_ROOM,x:152,y:211,amount:9};
    const j=fixture(s);
    expect([s.room,s.saveId,j.p.def.id,j.x(),foot(j)],j.status()).toEqual([room,room,room,x,y]);
    expect([s.flags[F.quest],s.flags[F.chalk],s.flags[F.rim],s.flags[F.aligned],s.flags[F.rope],s.coins,s.abilities,s.collected,s.dropped])
      .toEqual([quest,chalk,rim,2,7,37,['light','pogo'],['archival-item'],{room:TRAIL_MIRROR_ROOM,x:152,y:211,amount:9}]);
  }
});
test('old positive unrelated mirror proofs and the strongest kit do not open future Resonance or a missing rim roof gate',()=>{
  const s=newSave();s.abilities=['dash','double','wall','pogo','light'];s.flags[F.quest]=2;s.flags[F.chalk]=1;
  s.flags[F.aligned]=1;s.flags[F.rope]=1;s.flags[SOGD_PUBLIC]=1;
  const j=fixture(s,TRAIL_MIRROR_ROOM,74.5,5.375,false);
  j.tick(18,'jump');j.tick(1);j.tick(22,'jump');j.tick(27);
  expect(j.p.def.id,j.status()).toBe(TRAIL_MIRROR_ROOM);
  expect(j.p.ents.some(e=>e instanceof Gate&&e.flag===F.rim&&e.solid.active)).toBe(true);
  const corridor=fixture(s,TRAIL_MIRROR_ROOM,70.8,10.375,false);
  corridor.tick(300,'left');
  expect([corridor.p.def.id,foot(corridor),corridor.p.hp],corridor.status()).toEqual([TRAIL_MIRROR_ROOM,11,5]);
  corridor.until(()=>corridor.p.def.id==='k_trail_rope',475,'right');
  corridor.tick(8);
  expect([corridor.p.def.id,foot(corridor),corridor.p.hp],corridor.status()).toEqual(['k_trail_rope',28,5]);
});
