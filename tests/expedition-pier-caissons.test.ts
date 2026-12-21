import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Current,Lever } from '../src/game/entities/mech';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { EXPEDITION } from '../src/world/expedition';
import { CAISSON_CACHE,CAISSON_LATCH,CAISSON_ROOM,CAISSON_SECRET } from '../src/world/expedition-pier-caissons';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
import { expeditionLakeGoal } from '../src/story/expedition-lake-route';
import { roomInfos } from '../src/ui/worldmap';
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
const pier=EXPEDITION.find(r=>r.id===CAISSON_ROOM)!;
const wreck=EXPEDITION.find(r=>r.id==='l_wreck')!;

function fixture(save=newSave(),room='l_wreck',px=44.5,py=39.5,checkpoint=false){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE,y=()=>p.player.cy/TILE;
  const hits:Array<[string,number,number,number,number]>=[];
  const hurt=p.damage.bind(p);
  vi.spyOn(p,'damage').mockImplementation((n,from,force)=>{
    hits.push([p.def.id,p.player.cx/TILE,p.player.cy/TILE,from/TILE,p.roomTime]);hurt(n,from,force);
  });
  const status=()=>p.def.id+' x='+x()+' y='+y()+' feet='+p.player.bottom/TILE+' air='+p.player.air+' hp='+p.hp+' hits='+JSON.stringify(hits);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  return {p,tick,x,y,until,status,recorded};
}
type Swimmer=ReturnType<typeof fixture>;
function enter(j:Swimmer){
  j.until(()=>j.p.def.id===CAISSON_ROOM,160,'down');
}
function entryBell(j:Swimmer){
  j.until(()=>j.y()>10.45,100,'down');
  j.until(()=>j.x()<10.3,65,'left');
  j.until(()=>!j.p.player.inWater&&j.y()<8.35,46,'up');
}
function returnToWreck(j:Swimmer){
  j.until(()=>j.y()>10.55,62,'down');
  j.until(()=>j.x()>14.05,52,'right');
  j.until(()=>j.p.def.id==='l_wreck',150,'up');
}
function headDry(j:Swimmer){
  return j.p.map.at(j.p.player.cx,j.p.player.y+2)!==T.WATER;
}
function wreckBell(j:Swimmer){
  j.until(()=>j.y()<44.3,100,'up');
  swimTo(j,41.85,43.75,80);
  swimTo(j,41.85,25.8,255);
  j.until(()=>headDry(j)&&j.y()<24.05,138,'up');
}

test('098 builds the full reciprocal wet collar, with only the real plan aperture and all other faces stone',()=>{
  expect(checkRoomShape(pier)).toEqual([]);
  expect(roomInfos().get(CAISSON_ROOM)?.hintedSecrets).toEqual([]);
  expect([pier.x,pier.y,pier.footprint]).toEqual([-12,-2,['111','101','100']]);
  const opens=previewOpenings(pier,wreck,0,-1);
  expect(opens.map(o=>[o.verticalTravel,o.x,o.y,o.gates])).toEqual([[true,13,-1,[]],[true,14,-1,[]],[true,15,-1,[]]]);
  expect(previewOpenings(wreck,pier,1,3).map(o=>[o.x,o.y,o.gates])).toEqual([[43,50,[]],[44,50,[]],[45,50,[]]]);
  const map=parseRoom(pier).map;
  for(const b of boundaries(pier)) for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(map.get(x,y),`${x},${y}`).toBe(y===0&&x>=13&&x<=16?T.WATER:T.SOLID);
  }
  const bottom=parseRoom(wreck).map;
  for(let y=42;y<=50;y++)for(let x=43;x<=46;x++)expect(bottom.get(x,y)).toBe(T.WATER);
  for(let y=46;y<=49;y++)for(let x=52;x<=56;x++)expect(bottom.get(x,y)).toBe(T.SOLID);
});

test('real Down and Up cross before the latch, reach air on both sides, and do not collect the secret',()=>{
  const save=newSave();save.abilities.push('swim');
  const j=fixture(save);
  enter(j);entryBell(j);
  expect(j.p.player.air,j.status()).toBeGreaterThan(370);
  j.tick(63,'up');
  expect(j.p.player.air,j.status()).toBe(600);
  returnToWreck(j);wreckBell(j);
  expect(j.p.player.air,j.status()).toBeGreaterThan(140);
  j.until(()=>j.p.player.air>=575,190,'up');
  expect(j.p.hp).toBe(5);
  expect(save.flags[CAISSON_LATCH]).toBeUndefined();
  expect(save.collected).not.toContain(CAISSON_CACHE);
});

test('latch acquires only with the actual Swim gift, preserves the lower current and survives reload',()=>{
  const save=newSave();
  save.flags['ab:swim']=1;
  const fake=fixture(save,CAISSON_ROOM,21.5,34.5);
  const lever=fake.p.ents.find(e=>e instanceof Lever)!;
  expect(lever.onHit(fake.p,1,1,'melee')).toBe(false);
  expect(save.flags[CAISSON_LATCH]).toBeUndefined();
  expect(fake.recorded).toHaveLength(0);

  save.abilities.push('swim');
  const wet=fixture(save,CAISSON_ROOM,21.5,34.5);
  wet.tick(3);
  const flows=()=>wet.p.ents.filter((e):e is Current=>e instanceof Current).map(e=>e.flow);
  expect(flows()).toEqual([.95,-1.15]);
  const actual=wet.p.ents.find(e=>e instanceof Lever)!;
  expect(actual.onHit(wet.p,1,1,'melee')).toBe(true);
  wet.tick(2);
  expect(flows()).toEqual([0,-1.15]);
  expect(actual.onHit(wet.p,1,1,'melee')).toBe(false);
  expect(wet.recorded).toHaveLength(1);
  const persisted=deserialize(wet.recorded[0]!)!;
  expect(persisted.flags[CAISSON_LATCH]).toBe(1);
  const next=fixture(persisted,CAISSON_ROOM,6.5,8.5,true);
  next.tick(5);
  expect(next.p.ents.filter((e):e is Current=>e instanceof Current).map(e=>e.flow)).toEqual([0,-1.15]);
  expect(next.p.player.inWater).toBe(false);
});

test('old impossible checkpoint recovers without consuming any saved item, signal, or purse',()=>{
  const save=newSave();
  save.room=save.saveId=CAISSON_ROOM;save.coins=47;save.flags[CAISSON_LATCH]=1;
  save.collected.push(CAISSON_CACHE);save.flags.l_boat_log=1;
  const j=fixture(save,CAISSON_ROOM,6.5,8.5,true);
  expect([j.p.def.id,save.room,save.saveId,j.p.player.inWater]).toEqual(['l_cave','l_cave','l_cave',false]);
  expect(save.coins).toBe(47);
  expect(save.flags).toMatchObject({[CAISSON_LATCH]:1,l_boat_log:1});
  expect(save.collected).toContain(CAISSON_CACHE);
  expect(expeditionLakeGoal(save,CAISSON_ROOM,true,true)).toMatchObject({room:'l_wreck'});
  save.bosses.push('nahang');
  expect(expeditionLakeGoal(save,'l_wreck',true,true)).toMatchObject({room:'l_tunnel'});
  expect(expeditionLakeGoal(save,'l_tunnel',true,true)).toMatchObject({room:'r_stair'});
});

test('real controls reach the dry latch shelf, stop one current and return by the same bell',()=>{
  const save=newSave();save.abilities.push('swim');
  const j=fixture(save);
  enter(j);entryBell(j);j.tick(60,'up');
  j.until(()=>j.y()>10.6,85,'down');
  j.until(()=>j.x()>13.4,65,'right');
  j.until(()=>j.y()>30.45,242,'down');
  j.until(()=>j.x()>16.5,54,'right');
  j.until(()=>j.y()>37.25,81,'down');
  j.until(()=>j.x()>19.35,49,'right');
  j.until(()=>j.y()<34.25&&!j.p.player.inWater,66,'up');
  expect(j.p.player.air,j.status()).toBeGreaterThan(160);
  j.until(()=>j.x()>21.15,42,'right');
  j.tick(1,'attack');j.tick(11);
  expect(save.flags[CAISSON_LATCH],j.status()).toBe(1);
  expect(j.p.ents.filter((e):e is Current=>e instanceof Current).map(e=>e.flow)).toEqual([0,-1.15]);
  j.tick(44,'up');
  j.until(()=>j.y()>36.7,62,'down');
  j.until(()=>j.x()<16.65,66,'left');
  j.until(()=>j.y()<34.9,62,'up');
  j.until(()=>j.x()<14.9,56,'left');
  j.until(()=>j.y()<12.55,266,'up');
  j.until(()=>j.x()<10.25,65,'left');
  j.until(()=>!j.p.player.inWater&&j.y()<8.4,52,'up');
  expect(j.p.player.air,j.status()).toBeGreaterThan(120);
  j.tick(86,'up');returnToWreck(j);wreckBell(j);
  expect(j.p.hp,j.status()).toBe(5);
  expect(save.collected).not.toContain(CAISSON_CACHE);
});

function swimTo(j:Swimmer,tx:number,ty:number,n=240){
  const tolerance=.43;
  for(let i=0;i<n;i++){
    const dx=tx-j.x(),dy=ty-j.y();
    if(Math.abs(dx)<tolerance&&Math.abs(dy)<tolerance)return;
    const keys:Action[]=[];
    if(Math.abs(dx)>=tolerance)keys.push(dx>0?'right':'left');
    if(Math.abs(dy)>=tolerance)keys.push(dy>0?'down':'up');
    j.tick(1,...keys);
  }
  throw Error(`Could not swim to ${tx},${ty} at ${j.status()}`);
}

test('a swimmer reaches the dated pier without finding the reward, then deliberately tests the blank beam and returns',()=>{
  const save=newSave();save.abilities.push('swim');
  const j=fixture(save);
  enter(j);entryBell(j);j.tick(60,'up');
  const at=(x:number,y:number,n?:number)=>swimTo(j,x,y,n);
  const air=()=>{j.until(()=>j.p.player.air>=575&&headDry(j),185,'up');};
  at(9.6,11.55);at(36.7,11.55,300);air();
  at(36.7,11.5);at(59.6,11.5);air();
  at(59.6,11.6);at(75,11.6);at(75,19.55);at(71.3,19.55);at(71.3,28.15);
  at(78.45,28.15);air();
  j.tick(16,'right','jump');
  j.until(()=>j.x()>81.15,60,'right');
  j.tick(18);
  expect(save.collected,j.status()).not.toContain(CAISSON_CACHE);
  expect(j.p.player.bottom/TILE,j.status()).toBe(26);
  j.until(()=>save.collected.includes(CAISSON_CACHE),75,'right');
  expect(save.coins).toBe(40);
  expect(save.collected).toContain(CAISSON_SECRET);
  expect(j.p.player.inWater,j.status()).toBe(false);
  j.until(()=>j.x()<78.9,100,'left');
  at(78.45,28.1);at(71.3,28.1);at(71.3,19.55);at(75,19.55);at(75,11.6);
  at(59.6,11.6);air();
  at(59.6,11.6);at(56.2,11.6);at(56.2,15.27);at(36.5,15.27);air();
  at(36.7,11.6);at(9.65,11.6,370);air();
  returnToWreck(j);wreckBell(j);
  expect(j.p.hp,j.status()).toBe(5);
  const reloaded=fixture(deserialize(j.recorded.at(-1)!)!,CAISSON_ROOM,85.5,25.375);
  reloaded.tick(6);
  expect(reloaded.p.save.coins).toBe(40);
  expect(reloaded.p.ents).not.toContainEqual(expect.objectContaining({key:CAISSON_CACHE}));
});

test('from the original Wreck bell there is time to find the new air without sprint or damage',()=>{
  const save=newSave();save.abilities.push('swim');
  const j=fixture(save,'l_wreck',42.2,22.8);
  j.until(()=>j.y()>27.25,100,'down');
  j.until(()=>j.x()>44.15,50,'right');
  j.until(()=>j.p.def.id===CAISSON_ROOM,245,'down');
  entryBell(j);
  expect(j.p.player.air,j.status()).toBeGreaterThan(175);
  expect(j.p.hp,j.status()).toBe(5);
});
