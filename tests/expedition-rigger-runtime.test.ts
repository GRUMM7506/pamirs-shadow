import './helpers/quiet-passages';
import { expect,test,vi } from 'vitest';
import { sound } from '../src/audio/sound';
import { MOVE,TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { RiggerKnot,RiggerFloatPost } from '../src/game/entities/rigger';
import { UpperPierCrane } from '../src/game/entities/upper-pier-crane';
import { deserialize,newSave,serialize } from '../src/game/save';
import { RIGGER_FLOAT,riggerFloatPlaced,riggerFloatReady } from '../src/story/expedition-rigger';
import { riggerLinked } from '../src/story/expedition-rigger-checkpoint';
import { UPPER_PIER_NET,UPPER_PIER_ROOM } from '../src/world/expedition-upper-pier';
import { RIGGER_LAYOUT,RIGGER_ROOM } from '../src/world/rigger-route';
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

const crown=UPPER_PIER_ROOM,rigger=RIGGER_ROOM;
function fixture(save=newSave(),room=crown,x0=2.5,f0=28) {
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'en'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),records:{where:string,state:string}[]=[];
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>records.push({where:p.def.id,state:serialize(save)}),hintOnce:()=>{}});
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
    until(()=>right?x()>=target:x()<=target,680,right?'right':'left');tick(10);
  };
  const drop=(floor:number)=>{
    tick(2);tick(1,'down','jump');until(()=>feet()===floor&&p.player.onGround,100);
  };
  const jump=(target:number,floor:number)=>{
    tick(2);
    for(let i=0;i<80;i++){
      const keys:Action[]=Math.abs(x()-target)<0.20?[]:[x()<target?'right':'left'];
      if(i<24)keys.push('jump');
      tick(1,...keys);
      if(feet()===floor&&p.player.onGround&&Math.abs(x()-target)<0.21){tick(5);return;}
    }
    expect([feet(),Math.round(x())],status()).toEqual([floor,Math.round(target)]);
  };
  const knot=()=>{
    const actors=p.ents.filter(e=>e instanceof RiggerKnot);
    expect(actors).toHaveLength(1);return actors[0]!;
  };
  const post=()=>{
    const actors=p.ents.filter(e=>e instanceof RiggerFloatPost);
    expect(actors).toHaveLength(1);return actors[0]!;
  };
  return {p,save,at,tick,until,walk,drop,jump,knot,post,x,feet,status,
    writes:()=>records.filter(({state})=>riggerFloatReady(deserialize(state).flags))
      .map(({where,state})=>[where,deserialize(state).flags[RIGGER_FLOAT]])};
}
type Rig=ReturnType<typeof fixture>;
function enter(j:Rig){
  j.walk(74.5);
  expect([j.feet(),j.p.hp],j.status()).toEqual([33,5]);
  j.tick(1,'down','jump');j.until(()=>j.p.def.id===rigger,75);j.tick(9);
  expect([j.feet(),j.p.hp],j.status()).toEqual([2,5]);
}
function workBay(j:Rig){
  for(const f of [...RIGGER_LAYOUT.treads.slice(1),RIGGER_LAYOUT.landing[2]])j.drop(f);
  j.walk(22.25);
  expect([j.feet(),j.p.hp],j.status()).toEqual([19,5]);
}
function back(j:Rig,inBay=true){
  if(inBay){
    j.walk(18.85);j.jump(15.5,17);j.walk(14.5);
    for(const f of [...RIGGER_LAYOUT.treads].reverse())j.jump(14.5,f);
  }
  j.until(()=>j.p.def.id===crown,65,'jump');j.tick(60);
  expect([j.feet(),j.p.hp,j.save.deaths],j.status()).toEqual([33,5,0]);
}
function paintedFloat(j:Rig){
  const fills:string[]=[],ctx={
    fillStyle:'',
    fillRect(this:{fillStyle:string}){fills.push(this.fillStyle);},
  } as unknown as CanvasRenderingContext2D;
  j.post().render(ctx,j.p,0,0);
  return fills.includes('#ecc4a0');
}

test('real Crown→bay: separate supported knot and continuous pull, no charge or kit, durable float on genuine return only',()=>{
  const j=fixture(),sfx=vi.spyOn(sound,'sfx').mockImplementation(()=>{});
  try{
    expect(riggerLinked(getRoom(crown),getRoom(rigger))).toBe(true);
    expect(paintedFloat(j)).toBe(false);
    enter(j);workBay(j);j.p.light=0;
    const a=j.knot();
    j.tick(20);
    expect([a.seated,j.save.flags[RIGGER_FLOAT],j.writes()]).toEqual([false,undefined,[]]);
    j.tick(28,'up');
    expect([a.seated,a.pullPx,j.save.flags[RIGGER_FLOAT]]).toEqual([true,0,undefined]);
    expect(j.p.toast?.text).toBe('The loop fits the handle.');
    j.tick(6,'right');j.tick(10);
    expect([a.pullPx,j.save.flags[RIGGER_FLOAT]]).toEqual([0,undefined]);
    j.walk(22.25);
    j.tick(5,'left');
    expect(a.pullPx).toBeGreaterThan(0);
    expect(a.pullPx).toBeLessThan(12);
    j.tick(14);
    expect([a.pullPx,j.save.flags[RIGGER_FLOAT]]).toEqual([0,undefined]);
    j.walk(22.25);
    j.until(()=>j.save.flags[RIGGER_FLOAT]===1,24,'left');j.tick(10);
    expect(j.p.toast?.text).toBe('The knot holds the float.');
    expect(j.writes()).toEqual([[rigger,1]]);
    expect([j.save.flags[UPPER_PIER_NET],j.save.coins,j.save.abilities,j.save.collected]).toEqual([undefined,0,[],[]]);
    sfx.mockClear();
    back(j);
    expect(j.p.toast?.text).toBe('The spare float is on the post.');
    expect(j.save.flags[RIGGER_FLOAT]).toBe(2);
    expect(j.writes()).toEqual([[rigger,1],[crown,2]]);
    expect(paintedFloat(j)).toBe(true);
    expect(j.p.ents.filter(e=>e instanceof UpperPierCrane)).toHaveLength(2);
    expect(sfx.mock.calls.filter(([event,pitch,volume])=>event==='clink'&&pitch===0.82&&volume===0.32)).toHaveLength(1);
    expect([j.save.flags[UPPER_PIER_NET],j.save.coins,j.save.abilities,j.save.collected]).toEqual([undefined,0,[],[]]);
  }finally{sfx.mockRestore();}
});

test('an airborne press, untested loose knot and genuine untreated return cannot complete or install anything',()=>{
  const j=fixture();
  enter(j);workBay(j);
  j.tick(1,'up','jump');j.tick(47);
  expect(j.knot().seated).toBe(false);
  j.tick(1,'up');j.tick(1);
  expect(j.knot().seated).toBe(true);
  j.at(rigger,19.5,19);
  expect([j.knot().seated,j.save.flags[RIGGER_FLOAT]]).toEqual([false,undefined]);
  back(j);
  expect([j.writes(),paintedFloat(j),j.save.flags[UPPER_PIER_NET],j.save.coins]).toEqual([[],false,undefined,0]);
});

test('ready-only legacy boolean never puts a float on a load or preview; a real d485 installs once and later reloads render it',()=>{
  const old=deserialize(JSON.stringify({...newSave(),flags:{[RIGGER_FLOAT]:true,[UPPER_PIER_NET]:4}}));
  const j=fixture(old);
  expect(paintedFloat(j)).toBe(false);
  expect(old.flags[RIGGER_FLOAT]).toBe(true);
  enter(j);back(j,false);
  expect(paintedFloat(j)).toBe(true);
  expect(j.writes()).toEqual([[crown,2]]);
  j.at(crown,74.5,33);
  expect(paintedFloat(j)).toBe(true);
  enter(j);back(j,false);
  expect(j.writes()).toEqual([[crown,2]]);
  expect([old.flags[RIGGER_FLOAT],old.flags[UPPER_PIER_NET],old.coins,old.collected]).toEqual([2,4,0,[]]);
});

test('bare Rigger address has no right to mint optional stage or old progression',()=>{
  const invalid=fixture();
  invalid.p.loadRoom(rigger,'save');
  expect(invalid.p.def.id).not.toBe(rigger);
  expect([invalid.save.flags[RIGGER_FLOAT],invalid.save.flags[UPPER_PIER_NET],invalid.save.coins]).toEqual([undefined,undefined,0]);
  for(const value of [0,-1,'1',1.5,null,Infinity]){
    expect(riggerFloatReady({[RIGGER_FLOAT]:value})).toBe(false);
    expect(riggerFloatPlaced({[RIGGER_FLOAT]:value})).toBe(false);
  }
});
