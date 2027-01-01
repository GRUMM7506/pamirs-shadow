import './helpers/quiet-passages';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { FANN_AIR_ROOM,fannAir } from '../src/world/expedition-fann-air';
import { FANN_BOLT_ROOM,fannBolt } from '../src/world/expedition-fann-bolt';
import { T } from '../src/engine/tilemap';
import { fannReturn } from '../src/world/expedition-fann-return';
import { roots as rootsRoom } from '../src/world/expedition-roots';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
import { Gate } from '../src/game/entities/mech';
import { Input,type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { deserialize,newSave,serialize } from '../src/game/save';
import { Play } from '../src/game/play';
import { FANN_DRAIN_LATCH } from '../src/world/fann-drain';
import { FANN_ECHO_FLAG } from '../src/world/fann-echo';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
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
function fixture(save=newSave(),room=FANN_AIR_ROOM,px=6.5,py=10.375,checkpoint=true){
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

function runDry(j:Walker,target:number){
  for(const [x,f] of [[22.2,11],[25.4,9],[48.35,11],[51.3,10],[71.1,11],[74.45,9]]){
    if(x>target)break;
    if(f===11)align(j,x);
    else jump(j,x,f);
  }
  align(j,target);expect(foot(j),j.status()).toBe(11);
}

const well='k_fann_return', roots='k_root';
function olderAir(echo=1,latch=0){
  const s=newSave();s.flags[SOGD_PUBLIC]=1;s.flags[FANN_ECHO_FLAG]=echo;s.flags[FANN_DRAIN_LATCH]=latch;
  if(echo<=0)s.bosses.push('dark');
  s.room=s.saveId=FANN_AIR_ROOM;
  return fixture(s);
}
function enterBolt(j:Walker){
  runDry(j,104.55);
  for(const f of [8,5,2])jump(j,104.55,f);
  j.tick(2);j.until(()=>j.p.def.id===FANN_BOLT_ROOM,45,'jump');j.tick(28);
  expect([foot(j),j.p.hp,j.wetFrames()],j.status()).toEqual([65,5,0]);
}
function climbBolt(j:Walker){
  align(j,104.45);for(const y of [62,59,56,53])jump(j,104.45,y);
  align(j,96.65);for(const y of [50,47,44,41,38])jump(j,96.65,y);
  align(j,104.45);for(const y of [35,32,29,26,23])jump(j,104.45,y);
  align(j,99.8);for(const y of [20,17,14])jump(j,99.8,y);
}
function leaveBolt(j:Walker){
  align(j,99.8);for(const y of [17,20,23])drop(j,y);
  align(j,104.45);for(const y of [26,29,32,35,38])drop(j,y);
  align(j,96.65);for(const y of [41,44,47,50,53])drop(j,y);
  align(j,104.45);for(const y of [56,59,62,65])drop(j,y);
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===FANN_AIR_ROOM,55);
  j.tick(22);
  expect([foot(j),j.p.hp,j.p.player.inWater],j.status()).toEqual([2,5,false]);
}
function strikeFromEast(j:Walker){
  align(j,56.15);
  expect([foot(j),j.p.player.facing],j.status()).toEqual([14,-1]);
  j.tick(1,'attack');j.tick(36);
}
function toLowerDoor(j:Walker){
  align(j,49.45);
  for(const y of [17,20,23,26,28])drop(j,y);
}
function climbLowerDoor(j:Walker){
  align(j,49.45);
  for(const y of [26,23,20,17,14])jump(j,49.45,y);
}
function toRootsUpper(j:Walker,canOpen:boolean){
  align(j,44.5);
  for(const y of canOpen?[11,8,5,2]:[11,8,5])jump(j,44.5,y);
}
test('actual dry Air entry has no latch barrier; dark-only history cannot mint a latch and both gates hold',()=>{
  const j=olderAir(-1,0);enterBolt(j);climbBolt(j);strikeFromEast(j);
  expect([j.p.save.flags[FANN_DRAIN_LATCH],j.p.save.abilities],j.status()).toEqual([0,[]]);
  expect(j.p.ents.filter((e):e is Gate=>e instanceof Gate&&e.flag===FANN_DRAIN_LATCH).map(e=>e.solid.active)).toEqual([true,true]);
  toRootsUpper(j,false);j.tick(2);j.tick(35,'jump');j.tick(12);
  expect([j.p.def.id,foot(j)],j.status()).toEqual([FANN_BOLT_ROOM,5]);
  for(const y of [8,11,14])drop(j,y);
  toLowerDoor(j);j.tick(390,'left');
  expect([j.p.def.id,foot(j)],j.status()).toEqual([FANN_BOLT_ROOM,28]);
  climbLowerDoor(j);leaveBolt(j);
  expect([j.p.hp,j.wetFrames(),j.p.save.flags[FANN_DRAIN_LATCH]],j.status()).toEqual([5,0,0]);
});
test('actual Echo and grounded strike open both original passages; all endpoints return',()=>{
  const j=olderAir();enterBolt(j);climbBolt(j);strikeFromEast(j);
  expect(j.p.save.flags[FANN_DRAIN_LATCH],j.status()).toBe(1);
  expect(j.recorded.filter(v=>deserialize(v).flags[FANN_DRAIN_LATCH]===1)).toHaveLength(1);
  toLowerDoor(j);j.until(()=>j.p.def.id===well,380,'left');j.tick(18);
  expect([foot(j),j.p.hp],j.status()).toEqual([28,5]);
  j.until(()=>j.p.def.id===FANN_BOLT_ROOM,85,'right');j.tick(10);climbLowerDoor(j);
  toRootsUpper(j,true);j.tick(2);j.until(()=>j.p.def.id===roots,55,'jump');j.tick(25);
  expect([foot(j),j.p.hp],j.status()).toEqual([46,5]);
  align(j,14.45);drop(j,48);j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id===FANN_BOLT_ROOM,55);j.tick(22);
  expect([foot(j),j.p.hp],j.status()).toEqual([2,5]);
  for(const y of [5,8,11,14])drop(j,y);
  leaveBolt(j);
  expect([j.p.hp,j.wetFrames(),j.p.save.abilities,j.p.save.collected],j.status()).toEqual([5,0,[],[]]);
});

function closesOnRemote(checkpoint:string){
  const s=newSave();s.flags[SOGD_PUBLIC]=1;s.flags[FANN_ECHO_FLAG]=1;
  s.room=s.saveId=checkpoint;
  return fixture(s,checkpoint);
}
test('a genuine old Roots checkpoint approach stops the actual remote shaft without the latch',()=>{
  const j=closesOnRemote(roots);
  align(j,80.55);jump(j,77.6,26);align(j,23.45);
  for(const y of [31,34,37,40,43])drop(j,y);
  // The last old walking board gives a genuine high approach over the
  // unchanged beetle instead of stepping slowly into its patrol.
  align(j,21.55);jump(j,14.45,46);drop(j,48);drop(j,49);
  expect([j.p.def.id,j.p.hp,j.p.save.flags[FANN_DRAIN_LATCH]],j.status()).toEqual([roots,5,undefined]);
  expect(j.p.ents.some(e=>e instanceof Gate&&e.flag===FANN_DRAIN_LATCH&&e.solid.active)).toBe(true);
  jump(j,14.45,46);
});
test('a genuine old Well checkpoint approach stops its real remote gate without the latch',()=>{
  const j=closesOnRemote(well);
  align(j,27.3);j.tick(8,'jump');j.tick(22,'right','jump');j.tick(24);
  expect(foot(j),j.status()).toBe(9);
  align(j,57.32);j.tick(7,'jump');j.tick(20,'right','jump');j.tick(24);
  expect(foot(j),j.status()).toBe(10);
  align(j,75.55);
  for(const y of [14,17,20,23,25,28])drop(j,y);
  j.tick(140,'right');
  expect([j.p.def.id,foot(j),j.p.hp,j.p.save.flags[FANN_DRAIN_LATCH]],j.status()).toEqual([well,28,5,undefined]);
  expect(j.p.ents.some(e=>e instanceof Gate&&e.flag===FANN_DRAIN_LATCH&&e.solid.active)).toBe(true);
  expect(j.x()).toBeGreaterThan(88);
});
test('legitimate old latch-only reload has both genuine exits with no new Echo and no payout',()=>{
  const s=newSave();s.room=s.saveId=FANN_BOLT_ROOM;s.flags[SOGD_PUBLIC]=1;s.flags[FANN_DRAIN_LATCH]=7;
  s.bosses=['dark'];s.coins=133;s.collected=['legacy-bolt-route'];
  const j=fixture(s,FANN_BOLT_ROOM);
  expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual([FANN_BOLT_ROOM,65,5]);
  expect(j.p.ents.filter((e):e is Gate=>e instanceof Gate&&e.flag===FANN_DRAIN_LATCH).map(e=>e.solid.active)).toEqual([false,false]);
  climbBolt(j);strikeFromEast(j);
  expect([s.flags[FANN_DRAIN_LATCH],s.flags[FANN_ECHO_FLAG],s.coins,s.collected,j.recorded.length])
    .toEqual([7,undefined,133,['legacy-bolt-route'],0]);
  toLowerDoor(j);j.until(()=>j.p.def.id===well,385,'left');j.tick(17);
  expect([foot(j),j.p.hp],j.status()).toEqual([28,5]);
});
test('all three exact reciprocal faces exist, and neither latch nor Double displaces the future Negative wall',()=>{
  expect(checkRoomShape(fannBolt)).toEqual([]);
  expect([fannBolt.x,fannBolt.y,fannBolt.footprint]).toEqual([-17,19,['0111','1101','0001','0001']]);
  const mouths=[
    [previewOpenings(fannAir,fannBolt,3,-1),3,true,[]],
    [previewOpenings(fannBolt,fannAir,3,4),3,true,[]],
    [previewOpenings(rootsRoom,fannBolt,0,3),3,true,[FANN_DRAIN_LATCH]],
    [previewOpenings(fannBolt,rootsRoom,1,-1),3,true,[FANN_DRAIN_LATCH]],
    [previewOpenings(fannReturn,fannBolt,3,1),4,false,[FANN_DRAIN_LATCH]],
    [previewOpenings(fannBolt,fannReturn,-1,1),4,false,[FANN_DRAIN_LATCH]],
  ] as const;
  for(const [edges,width,vertical,gates] of mouths){
    expect(edges).toHaveLength(width);
    expect(edges.map(e=>[e.verticalTravel,e.gates])).toEqual(edges.map(()=>[vertical,gates]));
  }
  const {map,ents}=parseRoom(fannBolt);
  for(const b of boundaries(fannBolt))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const open=y===0&&x>=43&&x<=46||y===67&&x>=103&&x<=106||x===0&&y>=23&&y<=27;
    expect(map.get(x,y),x+','+y).toBe(open?T.EMPTY:T.SOLID);
  }
  for(let y=6;y<=10;y++)expect(parseRoom(fannAir).map.get(119,y)).toBe(T.SOLID);
  expect(ents.filter(e=>['heart','coins','secret','enemy','qitem'].includes(e.type))).toEqual([]);
});

test('stale imported Bolt checkpoints recover dry from the old cave gates without granting missing proof',()=>{
  const examples:Array<[Record<string,number>,string,number]>=[
    [{[SOGD_PUBLIC]:1,[FANN_ECHO_FLAG]:1},FANN_BOLT_ROOM,65],
    [{[SOGD_PUBLIC]:1,[FANN_ECHO_FLAG]:0,[FANN_DRAIN_LATCH]:7},'k_fann_ascent',28],
    [{[SOGD_PUBLIC]:0,[FANN_ECHO_FLAG]:0,[FANN_DRAIN_LATCH]:7},'l_cave',11],
  ];
  for(const [flags,room,floor] of examples){
    const s=newSave();s.room=s.saveId=FANN_BOLT_ROOM;s.flags={...flags};
    s.coins=69;s.collected=['archived-bolt-token'];s.dropped={room:'c_roof',x:98,y:71,amount:3};
    const j=fixture(s,FANN_BOLT_ROOM);j.tick(10);
    expect([j.p.def.id,foot(j),s.flags,s.coins,s.collected,s.dropped],j.status())
      .toEqual([room,floor,flags,69,['archived-bolt-token'],{room:'c_roof',x:98,y:71,amount:3}]);
    if(room!==FANN_BOLT_ROOM)expect(deserialize(j.recorded.at(-1)!).room).toBe(room);
    else{
      align(j,104.45);j.tick(2);j.tick(1,'down','jump');
      j.until(()=>j.p.def.id===FANN_AIR_ROOM,55);j.tick(22);
      expect([foot(j),j.p.hp,s.flags[FANN_DRAIN_LATCH]],j.status()).toEqual([2,5,undefined]);
    }
  }
});
