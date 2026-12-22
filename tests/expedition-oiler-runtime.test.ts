import { expect,test,vi } from 'vitest';
import { sound } from '../src/audio/sound';
import { MOVE,TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { FannOiler,FannOilerBell } from '../src/game/entities/fann-oiler';
import { FannSaltCage } from '../src/game/entities/fann-salt-lift';
import { deserialize,newSave,serialize } from '../src/game/save';
import { OILER_REPAIR,oilerRepaired } from '../src/story/expedition-oiler';
import { oilerLinked } from '../src/story/expedition-oiler-checkpoint';
import { FANN_SALT_LIFT_BRAKE,FANN_SALT_LIFT_ROOM } from '../src/world/fann-salt-lift';
import { OILER_LAYOUT,OILER_ROOM } from '../src/world/oiler-route';
import { getRoom } from '../src/world/world';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

function fixture(save=newSave(),room=FANN_SALT_LIFT_ROOM,x0=44.5,f0=49) {
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'en'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),written:string[]=[];
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>written.push(serialize(save)),hintOnce:()=>{}});
  const at=(id:string,x:number,floor:number)=>p.loadRoom(id,{x:x*TILE-MOVE.hitboxW/2,y:floor*TILE-MOVE.hitboxH});
  at(room,x0,f0);
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const status=()=>[p.def.id,x(),feet(),p.hp,p.player.state,p.player.onGround].join(' / ');
  const tick=(frames:number,...keys:Action[])=>{
    for(let i=0;i<frames;i++){input.feed(mask(...keys));p.update();}
  };
  const until=(done:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!done();i++)tick(1,...keys);
    expect(done(),status()).toBe(true);
  };
  const walk=(target:number)=>{
    const right=x()<target;
    until(()=>right?x()>=target:x()<=target,360,right?'right':'left');tick(10);
  };
  const drop=(floor:number)=>{
    tick(2);tick(1,'down','jump');until(()=>feet()===floor&&p.player.onGround,100);
  };
  const jump=(target:number,floor:number)=>{
    tick(2);
    for(let i=0;i<80;i++){
      const right=x()<target;
      const keys:Action[]=Math.abs(x()-target)<0.20?[]:[right?'right':'left'];
      if(i<24)keys.push('jump');
      tick(1,...keys);
      if(feet()===floor&&p.player.onGround&&Math.abs(x()-target)<0.21){tick(5);return;}
    }
    expect([feet(),Math.round(x())],status()).toEqual([floor,Math.round(target)]);
  };
  const bearing=()=>{
    const actors=p.ents.filter(e=>e instanceof FannOiler);
    expect(actors).toHaveLength(1);return actors[0]!;
  };
  const bucket=()=>{
    const actors=p.ents.filter(e=>e instanceof FannOilerBell);
    expect(actors).toHaveLength(1);return actors[0]!;
  };
  return {p,save,at,tick,until,walk,drop,jump,bearing,bucket,x,feet,status,
    writes:()=>written.filter(s=>oilerRepaired(deserialize(s).flags)).length};
}
type Rig=ReturnType<typeof fixture>;
function enter(j:Rig){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id===OILER_ROOM,80);j.tick(20);
  expect([j.feet(),j.p.hp],j.status()).toEqual([2,5]);
}
function walkToBench(j:Rig){
  for(const f of OILER_LAYOUT.treads.slice(1))j.drop(f);
  j.walk(22.5);
  expect([j.feet(),j.p.hp],j.status()).toEqual([16,5]);
}
function back(j:Rig){
  j.walk(18.9);j.jump(14.5,OILER_LAYOUT.arrivalFloor);
  for(const f of [...OILER_LAYOUT.treads].reverse())j.jump(14.5,f);
  j.until(()=>j.p.def.id===FANN_SALT_LIFT_ROOM,65,'jump');j.tick(8);
  expect([j.p.hp,j.save.deaths],j.status()).toEqual([5,0]);
}

test('real Lift→Oiler: wrong side, genuine release, interrupt once, oil grounded without kit or fuel and hear the actual return',()=>{
  const j=fixture(),sfx=vi.spyOn(sound,'sfx').mockImplementation(()=>{});
  try{
    expect(oilerLinked(getRoom(FANN_SALT_LIFT_ROOM),getRoom(OILER_ROOM))).toBe(true);
    expect(j.bucket().pulse).toBe(0);
    enter(j);walkToBench(j);
    j.p.light=0;
    expect(j.save.abilities).toEqual([]);
    const a=j.bearing();
    j.walk(28.5);
    expect(a.stance(j.p)).toBe(1);
    j.tick(30);
    expect([a.unwound,j.save.flags[OILER_REPAIR]]).toEqual([false,undefined]);
    j.tick(1,'up');j.tick(1);
    expect(j.p.toast?.text).toBe('The cloth went taut. The screw did not move.');
    expect([a.unwound,a.oilTicks,j.writes()]).toEqual([false,0,0]);
    j.walk(26.4);
    expect(a.stance(j.p)).toBe(-1);
    j.tick(28,'up');
    expect(j.p.toast?.text).toBe('The cloth came free of the screw.');
    expect([a.unwound,a.oilTicks,j.save.flags[OILER_REPAIR]]).toEqual([true,0,undefined]);
    j.tick(1);j.tick(1,'up');
    expect(a.oilTicks).toBe(18);
    j.tick(22,'left');
    expect([a.unwound,a.oilTicks,j.writes()]).toEqual([true,0,0]);
    j.walk(26.4);
    j.tick(1,'up');j.tick(17);
    expect([a.oilTicks,j.writes()]).toEqual([1,0]);
    j.tick(1);
    expect([a.oilTicks,j.save.flags[OILER_REPAIR],j.writes(),j.save.coins]).toEqual([0,1,1,0]);
    j.tick(24,'up');j.tick(1);j.tick(24,'up');
    expect(j.writes()).toBe(1);
    sfx.mockClear();
    back(j);
    expect(j.bucket().pulse).toBeGreaterThan(0);
    expect(j.p.toast?.text).toBe('A bucket rang.');
    expect(sfx.mock.calls.filter(([name,pitch,volume])=>name==='clink'&&pitch===0.68&&volume===0.48)).toHaveLength(1);
    expect(j.p.ents.filter(e=>e instanceof FannSaltCage)).toHaveLength(1);
    expect([j.save.flags[FANN_SALT_LIFT_BRAKE],j.save.coins,j.save.abilities,j.writes()]).toEqual([undefined,0,[],1]);
  }finally{sfx.mockRestore();}
});

test('temporary unwrapping does not survive a reload; walking, jumping and a non-repaired return give no receipt or bucket cue',()=>{
  const j=fixture();
  enter(j);walkToBench(j);
  j.walk(26.4);
  j.tick(1,'up','jump');j.tick(42);
  expect(j.bearing().unwound).toBe(false);
  j.tick(1,'up');j.tick(1);
  expect(j.bearing().unwound).toBe(true);
  expect(j.writes()).toBe(0);
  j.at(OILER_ROOM,19.5,16);
  expect([j.bearing().unwound,j.bearing().oilTicks,j.save.flags[OILER_REPAIR]]).toEqual([false,0,undefined]);
  back(j);
  expect([j.bucket().pulse,j.writes(),j.save.coins]).toEqual([0,0,0]);
});

test('legacy true repair persists literally, no automatic bucket on room load and raw bad addresses never mint the repair',()=>{
  const s=deserialize(JSON.stringify({...newSave(),flags:{[OILER_REPAIR]:true,[FANN_SALT_LIFT_BRAKE]:2}}));
  const old=fixture(s);
  expect(old.bucket().pulse).toBe(0);
  enter(old);walkToBench(old);old.walk(26.4);
  old.tick(1,'up');old.tick(1);old.tick(1,'up');old.tick(23);
  expect([s.flags[OILER_REPAIR],s.flags[FANN_SALT_LIFT_BRAKE],s.coins,old.writes()]).toEqual([true,2,0,0]);
  expect(old.bearing().oilTicks).toBe(0);
  back(old);
  expect(old.bucket().pulse).toBeGreaterThan(0);
  old.at(FANN_SALT_LIFT_ROOM,44.5,49);
  expect(old.bucket().pulse).toBe(0);
  const fresh=fixture();
  fresh.p.loadRoom(OILER_ROOM,'save');
  expect(fresh.p.def.id).not.toBe(OILER_ROOM);
  expect([fresh.save.flags[OILER_REPAIR],fresh.save.flags[FANN_SALT_LIFT_BRAKE],fresh.save.coins]).toEqual([undefined,undefined,0]);
  for(const spoof of [0,-1,'1',null,Infinity])expect(oilerRepaired({[OILER_REPAIR]:spoof})).toBe(false);
});

test('runtime uses the exact installed dry fixture and never creates an unused lower arm',()=>{
  const j=fixture();
  enter(j);walkToBench(j);
  const [x,y]=OILER_LAYOUT.bench;
  expect(j.p.map.get(x,y+1)).toBe(T.SOLID);
  for(let i=x-2;i<=x+2;i++)expect(j.p.map.get(i,y+1)).toBe(T.SOLID);
  expect(j.p.map.get(x,y)).toBe(T.EMPTY);
  expect(j.p.map.get(x,32)).toBe(T.SOLID);
  expect(j.p.def.ents?.filter(e=>e.type==='coins'||e.type==='gate')).toEqual([]);
});
