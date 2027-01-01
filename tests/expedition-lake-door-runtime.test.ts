import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Input,type Action} from '../src/engine/input';
import {LakeDoorHook,LakeDoorTrial} from '../src/game/entities/lake-door-trial';
import {Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {lakeDoorAllows,lakeDoorCheckpoint,lakeDoorCrossing,lakeDoorGateProof,lakeDoorHookAllowed,lakeDoorHookMounted,lakeDoorLinked,lakeDoorPair,lakeDoorRoomOpened,LAKE_DOOR_ROOM_PROOF,LAKE_DOOR_WEST_PROOF} from '../src/story/expedition-lake-door-route';
import {LAKE_DOOR_WORDS,LAKE_DOOR_OPEN_TICKS} from '../src/story/expedition-lake-door';
import {LAKE_DOOR_ROOM,LAKE_DOOR_LAYOUT as L,LAKE_DOOR_GATE} from '../src/world/lake-door';
import {HOME} from '../src/world/flooded-home';
import {STAIRS_ROOM} from '../src/world/expedition-home-stairs';
import {KITCHEN_ROOM,KITCHEN_GUIDE_ROOM} from '../src/world/expedition-home-kitchen';
import {WATERLINE_ROCK_ROOM} from '../src/world/expedition-waterline-rock';
import {getRoom} from '../src/world/world';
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
function slot():Save{
  const s=newSave();s.room=STAIRS_ROOM;s.saveId='l_cave';s.visited=['l_cave',KITCHEN_GUIDE_ROOM,KITCHEN_ROOM,STAIRS_ROOM];s.abilities=['swim'];s.bosses=[];s.flags={[HOME.quest]:1,[HOME.kitchen]:1};s.difficulty='normal';s.coins=71;s.collected=['older-item'];return s;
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
const stairs=STAIRS_ROOM,door=LAKE_DOOR_ROOM,rock=WATERLINE_ROCK_ROOM;
function actor(j:Run):LakeDoorTrial{
  const a=j.p.ents.find(e=>e instanceof LakeDoorTrial);
  if(!(a instanceof LakeDoorTrial))throw Error('missing door trial');
  return a;
}
function hook(j:Run):LakeDoorHook{
  const a=j.p.ents.find(e=>e instanceof LakeDoorHook);
  if(!(a instanceof LakeDoorHook))throw Error('missing Home hook');
  return a;
}
function gate(j:Run,x:number,y:number):Gate{
  const a=j.p.ents.find(e=>e instanceof Gate&&e.x===x*TILE&&e.y===y*TILE);
  if(!(a instanceof Gate))throw Error('missing gate '+x+','+y);
  return a;
}
function hookApproach(j:Run){
  j.stand(stairs,8);j.until(()=>j.x()<=49.5,100,'left');
  j.until(()=>j.p.player.cy/TILE>=9.6,100,'down');
  j.until(()=>j.x()<=21.5,350,'left');j.until(()=>j.p.player.cy/TILE<=6.8,120,'up');
  j.until(()=>j.x()<=19.5,100,'left','up');j.until(()=>j.p.player.onGround&&j.feet()===8&&!j.p.player.inWater,100);
  j.walk(12.5);j.stand(stairs,11);expect(j.p.player.air).toBe(600);
}
function fromStairs(j:Run){
  j.until(()=>j.p.def.id===door,180,'left');j.tick(12);j.stand(door,28);
}
function intoStairs(j:Run){
  j.until(()=>j.p.def.id===stairs,400,'right');j.tick(10);j.stand(stairs,11);
}
function fine(j:Run,target:number,f:number){
  for(let i=0;i<150;i++){
    if(Math.abs(j.x()-target)<.125&&j.p.player.onGround&&j.feet()===f){j.tick(4);return;}
    j.tick(1,...(Math.abs(j.x()-target)<.125?[]:[j.x()<target?'right' as const:'left' as const]));
  }
  throw Error('fine '+target+'/'+f+' '+j.status());
}
function riseDoor(j:Run){
  j.climb(22.5,25);j.climb(18.5,24);
  for(const f of [21,18,15,12,9,6,3])j.climb(14.5,f);
}
function descendDoor(j:Run){
  fine(j,14.5,3);for(const f of [6,9,12,15,18,21,24,28])j.down(door,f);
}
function riseRock(j:Run){
  for(const f of L.rockShaft.treads.slice(0,-1).reverse()){
    if(f===63)fine(j,108.5,66);if(f===78)fine(j,108.5,81);
    if(f===60)fine(j,108.5,63);
    if(f===45)fine(j,104.5,48);
    if(f===42)fine(j,104.5,45);
    j.climb(f===81||f===63||f===60?108.5:104.5,f);
  }
  j.climb(104.5,27);j.stand(rock,27);
}
function descendRock(j:Run){
  fine(j,104.5,27);j.stand(rock,27);
  for(const f of L.rockShaft.treads.filter(f=>f!==81)){
    if(f===63)fine(j,108.5,60);if(f===82)fine(j,104.5,78);if(f===66)fine(j,108.5,63);
    j.down(rock,f);if(f===66)fine(j,106.5,66);
  }
}
function rockSlot(){
  const s=slot();s.room=rock;s.visited=['l_cave','r_sogd_names',rock];s.abilities=['swim','double'];s.bosses=['dark'];
  s.flags={'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,[LAKE_DOOR_WEST_PROOF]:1,[LAKE_DOOR_ROOM_PROOF]:1};return s;
}
function rockApproach(j:Run){
  j.stand(rock,30);j.walk(22.5);j.stand(rock,30);j.climb(27.5,29);j.climb(33.5,27);
  j.until(()=>j.x()>=50.5,160,'right');j.until(()=>j.p.player.cy/TILE>=30.5,120,'down');
  j.until(()=>j.x()>=62,160,'right','down');j.until(()=>j.p.player.cy/TILE<=27.3,100,'up');
  j.until(()=>j.x()>=66,100,'right','jump');j.until(()=>j.p.player.onGround&&!j.p.player.inWater&&j.feet()===27,100);
  j.walk(97.5);j.stand(rock,27);fine(j,104.5,27);j.stand(rock,27);
}
test('real old Stairs Swim path and independent dry hook, optional bedroom and reciprocal Rock hatch',()=>{
  const j=run();hookApproach(j);
  expect(lakeDoorRoomOpened(j.s)).toBe(false);
  expect(gate(j,0,6).isOpen(j.p)).toBe(false);
  const initial={...j.s.flags};j.s.flags[HOME.quest]=0;j.up();expect(j.p.toast?.text).toBe(LAKE_DOOR_WORDS.en.hookNeed);
  expect(j.writes).toHaveLength(0);j.s.flags[HOME.quest]=initial[HOME.quest]!;
  j.up();expect(hook(j).opened(j.p)).toBe(true);expect(j.writes).toHaveLength(1);
  expect(j.writes[0]?.flags).toEqual({...initial,[LAKE_DOOR_ROOM_PROOF]:1});
  j.up();j.tick(30,'up');expect(j.writes).toHaveLength(1);expect(gate(j,0,6).isOpen(j.p)).toBe(false);
  j.s.flags[LAKE_DOOR_WEST_PROOF]=1;j.tick(45);fromStairs(j);
  const a=actor(j);j.walk(26.5);j.stand(door,28);j.up();expect(a.phase).toBe('idle');
  j.walk(12.5);j.stand(door,28);
  j.until(()=>j.x()<=9.5,70,'left');j.until(()=>j.p.player.cy/TILE>=29.5,70,'down');
  expect(j.p.player.inWater).toBe(true);j.up();expect(a.phase).toBe('idle');
  j.until(()=>j.p.map.at(j.p.player.cx,j.p.player.y+4)!==T.WATER,90,'up');
  j.until(()=>j.x()>=12.5,100,'right','jump');j.until(()=>j.p.player.onGround&&j.feet()===28&&!j.p.player.inWater,100);
  fine(j,12.5,28);j.up();expect(a.phase).toBe('inspected');
  j.walk(26.5);j.stand(door,28);j.up();expect(a.phase).toBe('opening');j.until(()=>a.phase==='opened',LAKE_DOOR_OPEN_TICKS+4);
  j.walk(30.5);j.climb(34.5,25);j.climb(38.5,24);j.walk(46.5);j.stand(door,24);
  expect(a.nameVisible(j.p)).toBe(true);j.up();expect(j.p.toast?.text).toBe(LAKE_DOOR_WORDS.en.memory);
  expect(j.writes).toHaveLength(1);expect(j.s.coins).toBe(71);j.walk(34.5);j.stand(door,25);j.walk(26.5);j.stand(door,28);
  riseDoor(j);j.until(()=>j.p.def.id===rock,110,'jump');
  j.until(()=>j.p.player.onGround&&j.feet()===82,100);riseRock(j);
  expect(j.feet()).toBe(27);
  descendRock(j);j.until(()=>j.p.def.id===door,130,'down','jump');j.tick(10);j.stand(door,3);
  descendDoor(j);expect(actor(j).phase).toBe('idle');expect(actor(j).solid.active).toBe(true);
  intoStairs(j);expect(j.writes).toHaveLength(1);expect(j.s.coins).toBe(71);
},120000);
test('both strict gates, real archive root and malformed fallback retain old saves',()=>{
  const a=getRoom(door)!,r=getRoom(rock)!,h=getRoom(stairs)!,prior=getRoom('l_cave')!;
  expect(lakeDoorLinked(a,r,'rock')).toBe(true);expect(lakeDoorLinked(a,h,'stairs')).toBe(true);
  expect(lakeDoorPair(r,a)).toBe('rock');expect(lakeDoorPair(a,h)).toBe('stairs');
  expect(lakeDoorCrossing(r,a,'rock','d',104,84)).toBe(true);
  expect(lakeDoorCrossing(r,a,'rock','d',102,84)).toBe(false);
  expect(lakeDoorHookMounted(h)).toBe(true);
  const s=slot();s.room=door;s.visited.push(door);
  for(const bad of [0,-1,NaN,Infinity,'1',false,undefined]){
    const v=bad as number;s.flags[LAKE_DOOR_ROOM_PROOF]=v;s.flags[LAKE_DOOR_WEST_PROOF]=1;
    expect(lakeDoorAllows(s)).toBe(false);expect(lakeDoorCheckpoint(s,a,r,h,prior)).toBe('l_cave');
    expect(lakeDoorGateProof(h,LAKE_DOOR_GATE,s,[0,6],{door:a})).toBe(false);
    s.flags[LAKE_DOOR_ROOM_PROOF]=1;s.flags[LAKE_DOOR_WEST_PROOF]=v;
    expect(lakeDoorAllows(s)).toBe(false);expect(lakeDoorGateProof(r,LAKE_DOOR_GATE,s,[103,84],{door:a})).toBe(false);
  }
  s.flags[LAKE_DOOR_WEST_PROOF]=true as unknown as number;s.flags[LAKE_DOOR_ROOM_PROOF]=2;
  expect(lakeDoorHookAllowed(s)).toBe(true);expect(lakeDoorCheckpoint(s,a,r,h,prior)).toBe(door);
  const j=run(s);j.stand(door,28);expect(j.s.flags[LAKE_DOOR_ROOM_PROOF]).toBe(2);expect(j.writes).toHaveLength(0);
  const old=rockSlot();expect(lakeDoorCheckpoint({...old,visited:[...old.visited,door]},a,r,h,prior)).toBe(door);
  const forged=slot();forged.room=door;forged.visited=['l_cave',door];forged.flags[LAKE_DOOR_ROOM_PROOF]=1;forged.flags[LAKE_DOOR_WEST_PROOF]=1;
  const f=run(forged);expect(f.p.def.id).toBe('l_cave');expect(f.s.room).toBe('l_cave');
});
test('actual old Rock basin and two independently cold lower gate attempts, then genuine ordinary-movement live retreat',()=>{
  const s=rockSlot(),j=run(s);rockApproach(j);
  j.s.flags[LAKE_DOOR_ROOM_PROOF]=0;descendRock(j);gate(j,103,84);expect(gate(j,103,84).isOpen(j.p)).toBe(false);
  j.down(rock,84);j.climb(104.5,82);j.s.flags[LAKE_DOOR_ROOM_PROOF]=1;j.s.flags[LAKE_DOOR_WEST_PROOF]=0;j.tick(25);
  expect(gate(j,103,84).isOpen(j.p)).toBe(false);j.down(rock,84);j.climb(104.5,82);
  j.s.flags[LAKE_DOOR_WEST_PROOF]=1;j.tick(45);
  j.until(()=>j.p.def.id===door,130,'down','jump');j.tick(10);j.stand(door,3);
  descendDoor(j);intoStairs(j);expect(j.s.coins).toBe(71);expect(j.writes).toHaveLength(0);
},120000);

test('real warm Rock→Door hatch closes under aligned safe feet, waits on actual crossing, reopens both ways',()=>{
  const j=run(rockSlot()),q=j.p.player;
  rockApproach(j);descendRock(j);
  const bottom=gate(j,103,84);
  expect(bottom.solid.active).toBe(false);
  // Warm but the hero is vertically clear above it. Bad proof must close
  // even though the four-tile hatch and hero share X.
  j.s.flags[LAKE_DOOR_ROOM_PROOF]='1' as unknown as number;j.tick(2);
  expect(bottom.isOpen(j.p)).toBe(false);expect(bottom.solid.active).toBe(true);
  j.down(rock,84);j.climb(104.5,82);
  j.s.flags[LAKE_DOOR_ROOM_PROOF]=1;j.tick(40);expect(bottom.solid.active).toBe(false);
  // Enter with genuine live Down+Jump. First actual body overlap must
  // defer closure; no forced body coordinates.
  j.until(()=>q.bottom>bottom.y&&q.y<bottom.y+bottom.h,50,'down','jump');
  expect(j.p.def.id).toBe(rock);
  j.s.flags[LAKE_DOOR_ROOM_PROOF]='1' as unknown as number;
  bottom.update(j.p);expect(bottom.solid.active).toBe(false);
  j.s.flags[LAKE_DOOR_ROOM_PROOF]=1;
  j.until(()=>j.p.def.id===door,100,'down','jump');j.tick(12);j.stand(door,3);
  const roof=gate(j,13,0),pl=j.p.player;
  expect(roof.solid.active).toBe(false);
  j.s.flags[LAKE_DOOR_ROOM_PROOF]='1' as unknown as number;j.tick(2);
  expect(roof.isOpen(j.p)).toBe(false);expect(roof.solid.active).toBe(true);
  j.tick(35,'jump');j.stand(door,3);
  j.s.flags[LAKE_DOOR_ROOM_PROOF]=1;j.tick(40);expect(roof.solid.active).toBe(false);
  j.until(()=>pl.y<roof.y+roof.h&&pl.bottom>roof.y,40,'jump');
  expect(j.p.def.id).toBe(door);
  j.s.flags[LAKE_DOOR_ROOM_PROOF]='1' as unknown as number;
  roof.update(j.p);expect(roof.solid.active).toBe(false);
  // Release Jump without authorizing the crossing; genuine Player falls
  // clear into the catch and the physical panel closes automatically.
  j.tick(65);j.stand(door,3);expect(roof.solid.active).toBe(true);
  j.s.flags[LAKE_DOOR_ROOM_PROOF]=1;j.tick(40);
  j.until(()=>j.p.def.id===rock,100,'jump');j.stand(rock,82);
  expect(j.p.hp).toBe(5);expect(j.writes).toHaveLength(0);
},120000);
