import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Current,Lever } from '../src/game/entities/mech';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { EXPEDITION } from '../src/world/expedition';
import { CAISSON_LATCH,CAISSON_ROOM } from '../src/world/expedition-pier-caissons';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
import { expeditionLakeGoal } from '../src/story/expedition-lake-route';
import { SPILLWAY_LATCH,SPILLWAY_ROOM } from '../src/world/expedition-pier-spillway';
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
const caissons=EXPEDITION.find(r=>r.id===CAISSON_ROOM)!;
const spillway=EXPEDITION.find(r=>r.id===SPILLWAY_ROOM)!;

function fixture(save=newSave(),room=CAISSON_ROOM,px=6.5,py=8.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE,y=()=>p.player.cy/TILE;
  const status=()=>p.def.id+' x='+x()+' y='+y()+' feet='+p.player.bottom/TILE+' air='+p.player.air+' hp='+p.hp;
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  const at=(tx:number,ty:number,n=225)=>{
    for(let i=0;i<n;i++){
      const dx=tx-x(),dy=ty-y();
      if(Math.abs(dx)<.34&&Math.abs(dy)<.23)return;
      const keys:Action[]=[];
      if(Math.abs(dx)>=.34)keys.push(dx>0?'right':'left');
      if(Math.abs(dy)>=.23)keys.push(dy>0?'down':'up');
      tick(1,...keys);
    }
    throw Error(`No movement to ${tx},${ty}: ${status()}`);
  };
  const headDry=()=>p.map.at(p.player.cx,p.player.y+2)!==T.WATER;
  const air=(n=150)=>until(()=>headDry()&&p.player.air>=575,n,'up');
  const flows=()=>p.ents.filter((e):e is Current=>e instanceof Current).map(e=>e.flow);
  return {p,tick,x,y,at,until,air,headDry,flows,recorded,status};
}
type Swimmer=ReturnType<typeof fixture>;
function enter(j:Swimmer){
  j.until(()=>j.x()>8.8,50,'right');
  j.at(9.5,11.85);
  j.at(1.8,11.85);
  j.at(1.8,8.45);
  j.until(()=>j.p.def.id===SPILLWAY_ROOM,55,'left');
}
function entranceBell(j:Swimmer){
  j.at(82,9.8);
  j.air();
}
function returnFromGallery(j:Swimmer){
  j.at(82,9.75);j.at(87,9.65);
  j.until(()=>j.p.def.id===CAISSON_ROOM,55,'right');
  j.at(1.75,8.5);
  j.at(1.75,11.85);
  j.at(9.5,11.85);
  j.air();
}

test('099 adds exactly the planned ungated wet faces, while the entire future lower face stays solid',()=>{
  expect(checkRoomShape(spillway)).toEqual([]);
  expect([spillway.x,spillway.y,spillway.footprint]).toEqual([-15,-2,['111','001']]);
  const opens=previewOpenings(spillway,caissons,3,0);
  expect(opens.map(o=>[o.verticalTravel,o.x,o.y,o.gates])).toEqual([7,8,9,10].map(y=>[false,89,y-1,[]]));
  expect(previewOpenings(caissons,spillway,-1,0).map(o=>[o.x,o.y,o.gates])).toEqual([7,8,9,10].map(y=>[-1,y-1,[]]));
  const map=parseRoom(spillway).map;
  for(const b of boundaries(spillway))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(map.get(x,y),`${x},${y}`).toBe((x===89&&y>=6&&y<=10||y===33&&x>=73&&x<=76)?T.WATER:T.SOLID);
  }
  const cm=parseRoom(caissons).map;
  for(let y=6;y<=10;y++)for(let x=0;x<=2;x++)expect(cm.get(x,y)).toBe(T.WATER);
  for(let y=10;y<=14;y++)for(let x=2;x<=7;x++)expect(cm.get(x,y)).toBe(T.WATER);
  expect(roomInfos().get(SPILLWAY_ROOM)?.doors.map(d=>d.to).sort()).toEqual([CAISSON_ROOM,'l_pier_settling_basin'].sort());
});

test('a swimmer enters from the Caisson air bell and comes back before either latch exists',()=>{
  const save=newSave();save.abilities.push('swim');
  const j=fixture(save);
  expect(j.p.player.air).toBe(600);
  enter(j);entranceBell(j);
  expect(j.p.def.id).toBe(SPILLWAY_ROOM);expect(j.p.hp).toBe(5);
  returnFromGallery(j);
  expect(save.flags[SPILLWAY_LATCH]).toBeUndefined();expect(save.flags[CAISSON_LATCH]).toBeUndefined();
  expect(j.p.hp,j.status()).toBe(5);
  expect(j.p.player.air,j.status()).toBeGreaterThanOrEqual(575);
  j.at(9.5,11.75);j.at(14.5,11.75);
  j.until(()=>j.p.def.id==='l_wreck',160,'up');
  expect(j.p.hp,j.status()).toBe(5);
});

test('opposing deep currents resist one direction and accelerate the correct route',()=>{
  const save=newSave();save.abilities.push('swim');
  const upper=fixture(save,SPILLWAY_ROOM,62,9.8,false);
  const lower=fixture(save,SPILLWAY_ROOM,62,13.6,false);
  const depth=(j:Swimmer,n:number,dir:Action,ty:number)=>{
    for(let f=0;f<n;f++){
      if(j.y()<ty-.18)j.tick(1,dir,'down');
      else if(j.y()>ty+.18)j.tick(1,dir,'up');
      else j.tick(1,dir);
    }
  };
  depth(upper,40,'right',9.8);depth(lower,40,'left',13.6);
  expect(Math.abs(upper.x()-62),upper.status()).toBeLessThan(.8);
  expect(Math.abs(lower.x()-62),lower.status()).toBeLessThan(.8);
  depth(upper,50,'left',9.8);depth(lower,50,'right',13.6);
  expect(upper.x(),upper.status()).toBeLessThan(55);
  expect(lower.x(),lower.status()).toBeGreaterThan(69);
  expect(upper.flows()).toEqual([-3,3]);
  expect(lower.flows()).toEqual([-3,3]);
});

test('a raw save flag is not Swim; imported addresses preserve flags and recover to safe dry starts',()=>{
  const save=newSave();save.flags['ab:swim']=1;
  const bad=fixture(save,SPILLWAY_ROOM,24,7.4,false);
  const lever=bad.p.ents.find(e=>e instanceof Lever)!;
  expect(lever.onHit(bad.p,1,1,'melee')).toBe(false);
  expect(save.flags[SPILLWAY_LATCH]).toBeUndefined();expect(bad.recorded).toHaveLength(0);
  save.room=save.saveId=SPILLWAY_ROOM;save.flags[CAISSON_LATCH]=1;save.flags[SPILLWAY_LATCH]=1;save.coins=30;
  const recovered=fixture(save,SPILLWAY_ROOM);
  expect([recovered.p.def.id,save.saveId,save.coins]).toEqual(['l_cave','l_cave',30]);
  expect(save.flags).toMatchObject({[SPILLWAY_LATCH]:1,[CAISSON_LATCH]:1});
  save.abilities.push('swim');
  const after=fixture(save,SPILLWAY_ROOM);
  after.tick(5);
  expect(after.p.player.inWater).toBe(false);expect(after.flows()).toEqual([0,3]);
  expect(expeditionLakeGoal(save,SPILLWAY_ROOM,true,true)).toMatchObject({room:CAISSON_ROOM});
  expect(expeditionLakeGoal(save,CAISSON_ROOM,true,true)).toMatchObject({room:'l_wreck'});
});

test('native input reaches the wheel, saves the brake, leaves both return faces open, and uses the unaffected lower jet',()=>{
  const save=newSave();save.abilities.push('swim');
  const j=fixture(save);
  enter(j);entranceBell(j);
  j.at(82,9.75);j.at(54.7,9.75);j.air();
  j.until(()=>j.y()>=9.65,68,'down');j.at(22.5,9.75);j.air();
  j.until(()=>j.y()<=7.75,100,'up');
  j.tick(14,'right','jump');
  j.until(()=>j.x()>=26.55,58,'right');
  j.tick(12);
  j.tick(1,'left');j.tick(1,'attack');j.tick(12);
  expect(save.flags[SPILLWAY_LATCH],j.status()).toBe(1);
  expect(save.flags[CAISSON_LATCH]).toBeUndefined();expect(j.flows()).toEqual([0,3]);
  const persisted=deserialize(j.recorded.at(-1)!)!;
  expect(persisted.flags[SPILLWAY_LATCH]).toBe(1);
  j.until(()=>j.x()<23.9,48,'left');
  j.at(23.1,9.85);j.at(26.3,13.65);j.at(82,13.65,355);
  j.air();returnFromGallery(j);
  expect(j.p.hp,j.status()).toBe(5);
  enter(j);entranceBell(j);
  expect(j.flows()).toEqual([0,3]);
  expect(j.p.save.flags[SPILLWAY_LATCH]).toBe(1);
});

test('solid shoulders alongside the new settling collar remain stone after the latches',()=>{
  const save=newSave();save.abilities.push('swim','dash');save.flags[CAISSON_LATCH]=save.flags[SPILLWAY_LATCH]=1;
  const j=fixture(save,SPILLWAY_ROOM,80.5,18.55,false);
  j.tick(150,'down');j.tick(1,'down','dash');j.tick(26,'down');
  expect(j.p.def.id,j.status()).toBe(SPILLWAY_ROOM);
  expect(j.p.player.bottom/TILE,j.status()).toBeGreaterThan(18.5);
  expect(j.p.hp,j.status()).toBe(5);
});

test('native horizontal Dash crosses the same open collar with neither latch',()=>{
  const save=newSave();save.abilities.push('swim','dash');
  const out=fixture(save,CAISSON_ROOM,2.1,8.5,false);
  out.tick(1,'left','dash');
  expect(out.p.player.state,out.status()).toBe('dash');
  out.until(()=>out.p.def.id===SPILLWAY_ROOM,12,'left');
  const back=fixture(save,SPILLWAY_ROOM,87.55,9.6,false);
  back.tick(1,'right','dash');
  expect(back.p.player.state,back.status()).toBe('dash');
  back.until(()=>back.p.def.id===CAISSON_ROOM,12,'right');
  expect([out.p.hp,back.p.hp]).toEqual([5,5]);
  expect(save.flags[CAISSON_LATCH]).toBeUndefined();
  expect(save.flags[SPILLWAY_LATCH]).toBeUndefined();
});
