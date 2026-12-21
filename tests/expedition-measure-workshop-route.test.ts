import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Gate } from '../src/game/entities/mech';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { EXPEDITION } from '../src/world/expedition';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
import { validateWorld } from '../src/world/validator';
import { MEASURE_WORKSHOP_ROOM as WORKSHOP, MEASURE_WORKSHOP_STANDS } from '../src/world/expedition-measure-workshop';
import { MEASURE as M } from '../src/world/market-measure';
import { THRESHOLD } from '../src/world/panjakent-threshold';
import { SOGD_DAYLIGHT as DAYLIGHT, SOGD_RAIL, SOGD_SHUTTERS } from '../src/world/sogd-shutters';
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
const workshop=EXPEDITION.find(r=>r.id===WORKSHOP)!;
const daylight=EXPEDITION.find(r=>r.id===DAYLIGHT)!;

function fixture(save=newSave(),room=DAYLIGHT,px=7.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE;
  const status=()=>p.def.id+' x='+x()+' feet='+p.player.bottom/TILE+' hp='+p.hp;
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();
    }
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  return {p,tick,x,until,recorded,status};
}
type Walker=ReturnType<typeof fixture>;

const foot=(j:Walker)=>j.p.player.bottom/TILE;

function walk(j:Walker,target:number,n=400){
  const dir=j.x()<target?'right':'left';
  j.until(()=>dir==='right'?j.x()>=target:j.x()<=target,n,dir);
}
function roughWalk(j:Walker,target:number,n=800){
  const dir=j.x()<target?'right':'left';
  const done=()=>dir==='right'?j.x()>=target:j.x()<=target;
  let stalled=0;
  for(let i=0;i<n&&!done();i++){
    if(stalled>=5&&j.p.player.onGround){
      j.tick(17,dir,'jump');j.tick(8,dir);stalled=0;
    }else{
      const x=j.x();
      j.tick(1,dir);
      stalled=j.p.player.onGround&&Math.abs(x-j.x())<.03?stalled+1:0;
    }
  }
  expect(done(),j.status()).toBe(true);
}
function goodSave(){
  const s=newSave();
  s.abilities.push('swim');
  s.flags['boss:nahang']=1;
  s.flags[THRESHOLD.witnessed]=1;
  s.flags['temple:open']=1;
  s.flags[SOGD_RAIL]=1;
  s.flags[SOGD_SHUTTERS]=1;
  return s;
}
const gate=(j:Walker)=>j.p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===M.quest);
const use=(j:Walker)=>{j.tick(10);j.tick(1,'up');j.tick(1);};

test('104 authors one dry workshop face and preserves the independent Daylight rail and Market exits',()=>{
  expect(checkRoomShape(workshop)).toEqual([]);
  expect([workshop.x,workshop.y,workshop.footprint]).toEqual([-30,1,['11','10']]);
  for(const openings of [previewOpenings(daylight,workshop,-1,0),previewOpenings(workshop,daylight,2,0)]){
    expect(openings.length).toBeGreaterThan(0);
    expect(openings.map(o=>o.gates)).toEqual(openings.map(()=>[M.quest]));
  }
  expect(EXPEDITION.some(r=>r.id==='r_measure_pivot')).toBe(false);
  const {map,ents}=parseRoom(workshop);
  for(const b of boundaries(workshop))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(map.get(x,y),`${x},${y}`).toBe(x===59&&y>=6&&y<=10?T.EMPTY:T.SOLID);
  }
  for(const [part,x] of Object.entries(MEASURE_WORKSHOP_STANDS).filter(([key])=>key!=='y')){
    const y=MEASURE_WORKSHOP_STANDS.y;
    expect(ents).toContainEqual({type:'marketMeasure',part,x,y});
    expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  }
});

test.each([-1,0,undefined])('the physical eastern and western grilles cannot be bypassed at q=%s',q=>{
  const s=goodSave();
  if(q!==undefined)s.flags[M.quest]=q;
  const outside=fixture(s), inside=fixture(s,WORKSHOP,57.2,10.375,false);
  expect(gate(outside)?.solid.active).toBe(true);
  expect(gate(inside)?.solid.active).toBe(true);
  outside.tick(170,'left');inside.tick(70,'right');
  expect(outside.p.def.id).toBe(DAYLIGHT);
  expect(inside.p.def.id).toBe(WORKSHOP);
  expect(s.flags[M.quest]).toBe(q);
});

test('an accepted request uses actual dry movement, each pan separately, saves and returns east',()=>{
  const s=goodSave();s.flags[M.quest]=1;
  const j=fixture(s);
  const coins=s.coins;
  expect(j.p.def.id).toBe(DAYLIGHT);
  j.until(()=>j.p.def.id===WORKSHOP,160,'left');
  expect(foot(j),j.status()).toBe(11);
  walk(j,21.5);use(j);
  expect(foot(j),j.status()).toBe(26);
  expect([s.flags[M.left],s.flags[M.right],s.flags[M.sample]]).toEqual([undefined,1,2]);
  use(j);
  expect([s.flags[M.left],s.flags[M.right],s.flags[M.sample]]).toEqual([undefined,1,2]);
  walk(j,7.5);use(j);
  expect([s.flags[M.left],s.flags[M.right],s.flags[M.sample]]).toEqual([1,1,1]);
  use(j);
  expect([s.flags[M.pin],s.flags[M.verified],s.flags[M.quest],s.coins]).toEqual([undefined,undefined,1,coins]);
  const checkpoint=deserialize(j.recorded.at(-1)!);
  expect(checkpoint?.flags[M.sample]).toBe(1);
  // The usual west walk ends at real bedrock even after both readings.
  j.tick(80,'left');
  expect(j.p.def.id).toBe(WORKSHOP);
  expect(j.x()).toBeLessThan(4);
  roughWalk(j,57);j.until(()=>j.p.def.id===DAYLIGHT,100,'right');
  expect(foot(j),j.status()).toBe(11);
  expect([j.p.hp,s.deaths,s.abilities]).toEqual([5,0,['swim']]);
});

test('a completed quest can leave from a real old checkpoint without losing either reading',()=>{
  const s=goodSave();s.flags[M.quest]=2;s.flags[M.left]=1;s.flags[M.right]=1;
  const j=fixture(s,WORKSHOP);
  expect(j.p.def.id).toBe(WORKSHOP);
  expect(foot(j),j.status()).toBe(11);
  j.until(()=>j.p.def.id===DAYLIGHT,100,'right');
  expect([s.flags[M.quest],s.flags[M.left],s.flags[M.right]]).toEqual([2,1,1]);
});

test('an incompatible saved address recovers without creating a request or touching old data',()=>{
  const s=goodSave();s.flags[M.quest]=-1;s.flags[M.right]=1;s.coins=67;s.collected.push('qi:old');
  const j=fixture(s,WORKSHOP);
  expect(j.p.def.id).toBe(DAYLIGHT);
  expect(foot(j),j.status()).toBe(11);
  expect([s.room,s.saveId,s.flags[M.quest],s.flags[M.right],s.coins,s.collected])
    .toEqual([DAYLIGHT,DAYLIGHT,-1,1,67,['qi:old']]);
  expect(j.recorded).toHaveLength(1);
});


test('bounded world requires both real readings but not a post-repair reading before the Pivot exists', () => {
  // Close the real east exit only for this isolated validator fixture and
  // supply the canonical earlier order on the existing dry entrance deck.
  const isolated = {
    ...workshop,
    rows: workshop.rows.map((row, y) => y >= 6 && y <= 10 ? row.slice(0, 59) + '#' : row),
    ents: [...(workshop.ents ?? []).filter(e => e.type !== 'gate'),
      { type: 'marketMeasure', x: 55, y: 10, part: 'zarrina' }],
  };
  let proofs:ReadonlySet<string> = new Set();
  const report = validateWorld([isolated], {start: WORKSHOP, final: WORKSHOP,
    onReach: keys => { proofs = keys; }});
  expect(report.errors).toEqual([]);
  expect(proofs.has('flag:' + M.left)).toBe(true);
  expect(proofs.has('flag:' + M.right)).toBe(true);
  expect(proofs.has('flag:' + M.verified)).toBe(false);
});
