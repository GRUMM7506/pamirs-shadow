import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T,Tilemap} from '../src/engine/tilemap';
import {FannTrail} from '../src/game/entities/fann-trail';
import {Gate} from '../src/game/entities/mech';
import {Npc,pickTalk} from '../src/game/entities/npcs';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {spawnExtra} from '../src/game/spawnextra';
import {ropeMarksLinked,TRAIL_ROPE_COPY,trailRopeJournal} from '../src/story/expedition-trail-rope';
import {DialogModal} from '../src/ui/dialog';
import {promptLabel} from '../src/ui/labels';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import type {RoomDef} from '../src/world/room';
import {TRAIL_ROPE as A} from '../src/world/trail-rope-fixture';
import {getRoom,putRoom} from '../src/world/world';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.mock('../src/ui/labels',async original=>({
  ...await original<typeof import('../src/ui/labels')>(),promptLabel:vi.fn(),
}));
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

const shape:RoomDef={id:'k_trail_rope',zone:'caves',x:-25,y:14,w:2,h:3,footprint:['10','11','10'],rows:[]};
const spec={type:'fannTrail',part:'rope',...A};
const marksGate={type:'gate',x:13,y:33,w:4,h:1,flag:F.rope};
const ropeGate={...marksGate,x:43,y:17};
function eligible(){
  const s=newSave();
  Object.assign(s.flags,{[F.quest]:1,[F.chalk]:1,[F.rim]:1,[F.aligned]:1});
  return s;
}
function base(save=eligible(),lang:Lang='en',room='k_trail_mirror'){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,'save');
  const pl=p.player;
  const place=(x:number,feet:number)=>{
    Object.assign(pl.body,{x:x*TILE-pl.body.w/2,y:feet*TILE-pl.body.h,vx:0,vy:0,rx:0,ry:0});
    pl.facing=1;
  };
  const ticks=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  const press=()=>{ticks(2);ticks(1,'up');};
  const toast=vi.spyOn(p,'toastMsg');
  return {p,input,save,recorded,place,ticks,press,toast};
}
function fixture(save=eligible(),lang:Lang='en',room=shape){
  const j=base(save,lang);
  j.p.def=room;j.p.map=new Tilemap(60,51);
  for(let x=33;x<48;x++)j.p.map.set(x,25,T.SOLID);
  const prop=spawnExtra(spec,j.p) as FannTrail;
  const gate=new Gate(j.p,43,17,1,F.rope,'bars',4);
  j.p.ents=[prop,gate];
  j.place(40.4,25);j.ticks(4);
  return {...j,prop,gate};
}
function fakeRegisteredPair({paired=true,both=true,extra=false}={}){
  const marks=getRoom('k_trail_marks')!;
  const rope=getRoom(shape.id);
  const matrix=Array.from({length:51},()=> '#'.repeat(60));
  matrix[17]='#'.repeat(43)+'....'+'#'.repeat(13);
  const rows=marks.rows.map((row,i)=>i===33?row.slice(0,13)+(paired?'....':'####')+row.slice(17):row);
  putRoom({...marks,rows,ents:[...marks.ents?.filter(e=>!(e.x===13&&e.y===33&&e.type==='gate'))??[],
    ...(both?[{...marksGate,flag:extra?'all:k_trail_rope,other':F.rope}]:[])]});
  putRoom({...shape,rows:matrix,ents:[ropeGate]});
  return ()=>{
    putRoom(marks);
    if(rope)putRoom(rope);
    else putRoom({...shape,rows:Array.from({length:51},()=> '#'.repeat(60))});
  };
}

test.each(['ru','tg','en'] as const)('%s: only a body by the real fitting can tie; no light, payout or extra item',lang=>{
  const copy=TRAIL_ROPE_COPY[lang],j=fixture(eligible(),lang);
  expect(j.p.player.onGround).toBe(true);
  const bar={x:40*TILE,y:23*TILE,w:.9,h:2*TILE,active:true,oneWay:false,dx:0,dy:0};
  j.save.flags[F.aligned]=-1;
  j.press();expect(j.toast).toHaveBeenLastCalledWith(copy.waiting,expect.any(String));
  expect(j.recorded).toEqual([]);
  j.save.flags[F.aligned]=1;
  j.ticks(45,'up'); // a held input never becomes a fresh press after proof changes
  expect(j.save.flags[F.rope]).toBeUndefined();
  j.p.map.solids.push(bar);j.press();
  const label=vi.mocked(promptLabel),c={
    fillStyle:'',fillRect:vi.fn(),save:vi.fn(),restore:vi.fn(),globalAlpha:1,
  } as unknown as CanvasRenderingContext2D;
  label.mockClear();j.prop.render(c,j.p,70,90);
  expect(label).not.toHaveBeenCalled();expect(j.recorded).toEqual([]);
  bar.active=false;
  j.place(40.4,23.4);j.press();expect(j.recorded).toEqual([]);
  j.place(43.2,25);j.ticks(3);j.press();expect(j.recorded).toEqual([]);
  j.place(40.4,25);j.ticks(3);
  j.p.map.set(40,24,T.WATER);j.ticks(3);
  j.press();expect(j.recorded).toEqual([]);
  j.p.map.set(40,24,T.EMPTY);j.place(40.4,25);j.ticks(3);
  j.input.setDevice('touch');j.save.routeGuidance='explore';j.prop.render(c,j.p,70,90);
  expect(label).toHaveBeenLastCalledWith(j.p,78,66,copy.touchTie,null);
  expect(j.gate.solid.active).toBe(true);
  j.p.light=0;j.ticks(6,'attack','light');j.press();
  expect(j.recorded.map(deserialize).map(s=>s.flags)).toEqual([{...eligible().flags,[F.rope]:1}]);
  expect(j.save.coins).toBe(0);
  expect(j.save.abilities).toEqual([]);
  expect(j.save.collected).toEqual([]);
  expect(j.save.flags[F.quest]).toBe(1);
  j.ticks(25);expect(j.gate.solid.active).toBe(false);
  j.press();expect(j.recorded).toHaveLength(1);
  const imported=fixture(deserialize(j.recorded[0]!),lang);
  expect(imported.gate.solid.active).toBe(false);
  imported.press();expect(imported.recorded).toEqual([]);
});

test('reciprocal gate description matches live paired mouth; one-side rock or extra condition is not promised',()=>{
  const restore=fakeRegisteredPair();
  try{
    const j=fixture();
    expect(ropeMarksLinked()).toBe(true);
    j.press();
    expect(j.toast).toHaveBeenLastCalledWith(TRAIL_ROPE_COPY.en.opening,expect.any(String));
    j.save.routeGuidance='hints';
    expect(trailRopeJournal(j.save,'en')).toBe(TRAIL_ROPE_COPY.en.marks);
    j.save.flags['boss:dark']=1;
    expect(trailRopeJournal(j.save,'en')).toBe(TRAIL_ROPE_COPY.en.somon);
    j.save.routeGuidance='explore';
    expect(trailRopeJournal(j.save,'en')).toBe(TRAIL_ROPE_COPY.en.fixed);
  }finally{restore();}
  for(const options of [{paired:false},{extra:true}]){
    const reset=fakeRegisteredPair(options);
    try{
      const j=fixture();
      expect(ropeMarksLinked()).toBe(false);
      j.press();
      expect(j.toast).toHaveBeenLastCalledWith(TRAIL_ROPE_COPY.en.fixed,expect.any(String));
      expect(trailRopeJournal(j.save,'en')).toBe(TRAIL_ROPE_COPY.en.fixed);
    }finally{reset();}
  }
});

async function open(j:ReturnType<typeof base>){
  j.press();
  await vi.waitFor(()=>expect(j.p.modal).toBeInstanceOf(DialogModal));
  return j.p.modal as DialogModal;
}
function advance(j:ReturnType<typeof base>){
  j.ticks(11);j.ticks(1,'confirm');j.ticks(1);j.ticks(1,'confirm');j.ticks(1);
}
function finish(j:ReturnType<typeof base>,m:DialogModal){
  for(let i=0;i<12&&!m.done;i++)advance(j);
  expect(m.done).toBe(true);
}

test('real tie plus actual Bats Vadim: unfinished pay remains retryable, genuine and archived returns pay only once',async()=>{
  const station=fixture();
  station.press();
  const proof=deserialize(station.recorded[0]!);
  const traveler=base(proof,'en','k_bats');
  traveler.place(31.4,28);traveler.ticks(3);
  expect(traveler.p.ents.filter(e=>e instanceof Npc&&e.id==='spelunker')).toHaveLength(1);
  const reply=await open(traveler);expect(reply.script[0]?.text).toContain('The rope holds');
  advance(traveler);advance(traveler);
  expect(proof.coins).toBe(0);expect(proof.flags[F.quest]).toBe(1);
  const continued=deserialize(serialize(proof));
  continued.flags['talk:q_fann_trail_done']=1; // imported opening did not finish
  const retry=base(continued,'en','k_bats');
  retry.place(31.4,28);retry.ticks(3);
  const last=await open(retry);finish(retry,last);
  expect(continued.coins).toBe(65);expect(continued.flags[F.quest]).toBe(2);
  expect(retry.recorded.map(deserialize).at(-1)?.coins).toBe(65);
  expect(pickTalk(retry.p,'spelunker').key).not.toBe('talk:q_fann_trail_done');
  const archive=base(deserialize(serialize(continued)),'en','k_bats');
  archive.place(31.4,28);archive.ticks(3);
  const again=await open(archive);finish(archive,again);
  expect(archive.save.coins).toBe(65);
});

test('imported rope after Dark preserves actual Somon song priority and only pays on the later final thank-you',async()=>{
  const s=eligible();s.flags[F.rope]=1;s.flags['talk:v3']=1;s.bosses.push('dark');
  const j=base(s,'en','c_teahouse');
  j.place(22.4,13);j.ticks(3);
  expect(j.p.ents.filter(e=>e instanceof Npc&&e.id==='spelunker')).toHaveLength(1);
  const before=await open(j);finish(j,before);
  expect(s.flags['song:dark']).toBe(1);
  expect(s.coins).toBe(0);expect(s.flags[F.quest]).toBe(1);
  const after=await open(j);finish(j,after);
  expect(s.coins).toBe(65);expect(s.flags[F.quest]).toBe(2);
  const cave=base(s,'en','k_bats');
  expect(cave.p.ents.filter(e=>e instanceof Npc&&e.id==='spelunker')).toHaveLength(0);
});

test('Classic original rope remains standard; no coincidental authored clone or separate other-room switch',()=>{
  const j=fixture();
  expect(spawnExtra({...spec,x:A.x+1},j.p)).toBeNull();
  expect(spawnExtra({...spec,part:'mirror'},j.p)).toBeNull();
  mode.expedition=false;
  try{
    const old=fixture(eligible(),'en');
    old.press();
    expect(old.save.flags[F.rope]).toBe(1);
    expect(old.toast).toHaveBeenLastCalledWith(expect.stringContaining('Верхняя решётка открыта'),expect.any(String));
  }finally{mode.expedition=true;}
});
