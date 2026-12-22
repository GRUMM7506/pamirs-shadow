import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {SavePoint,Sign} from '../src/game/entities/items';
import {Workshop} from '../src/game/entities/sharif';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {resonanceLiftCheckpointReady,resonanceLiftLinked} from '../src/story/expedition-resonance-checkpoint';
import {RESONANCE_LIFT_BOTTOM_NOTE,RESONANCE_LIFT_TOP_NOTE} from '../src/story/expedition-resonance-lift';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {previewOpenings} from '../src/world/preview-passages';
import {makeResonanceLift} from '../src/world/expedition-resonance-lift';
import {RESONANCE_LIFT_LAYOUT as R} from '../src/world/resonance-lift-route';
import {SHARIF} from '../src/world/rooms/sharif';
import {getRoom,putRoom} from '../src/world/world';
import {mask} from './helpers';

const world=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>world);
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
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

function run(s=newSave(),room='k_trail_mirror',entry:'save'|'start'|[number,number]=[3.5,11],lang:'ru'|'tg'|'en'='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false},setScene:vi.fn(),fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),saved:ReturnType<typeof newSave>[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>saved.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,typeof entry==='string'?entry:{x:entry[0]*TILE-p.player.body.w/2,y:entry[1]*TILE-p.player.body.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const feet=()=>p.player.bottom/TILE;
  const cross=(to:string,dir:Action)=>{
    for(let i=0;i<100&&p.def.id!==to;i++)tick(1,dir);
    expect(p.def.id,JSON.stringify([p.player.cx/TILE,feet(),p.player.state])).toBe(to);tick(8);
  };
  return {p,saved,tick,feet,cross};
}
const withTrail=()=>({[F.quest]:1,[F.chalk]:1,[F.rim]:1});

test('the ordinary west stretch and return require no ability or Echo flags; no fake secret or travel stop',()=>{
  const s=newSave(),j=run(s),mirror=j.p.def,lift=getRoom('k_resonance_01')!;
  expect(resonanceLiftLinked(lift,mirror)).toBe(true);
  expect(mirror.ents?.filter(e=>['fannTrail','crystal','gate'].includes(e.type)).map(e=>[e.type,e.x,e.y,e.flag])).toEqual([
    ['gate',73,1,F.rim],['gate',89,6,F.aligned],['fannTrail',47,10,undefined],['crystal',65,26,undefined],
  ]);
  expect(roomInfos().get(lift.id)!.doors.map(d=>[d.side,d.to])).toEqual([['r',mirror.id],['r','k_sharif_arch']]);
  expect(previewOpenings(mirror,lift,-1,0).every(p=>p.gates.length===0)).toBe(true);
  expect(previewOpenings(mirror,lift,-1,0)).toHaveLength(4);
  expect(previewOpenings(lift,mirror,3,1)).toHaveLength(4);
  expect(roomInfos().get(lift.id)!.hidden).toEqual([]);
  expect(travelStops([lift.id]).some(r=>r.id===lift.id)).toBe(false);
  j.cross(lift.id,'left');expect([j.feet(),j.p.hp,j.p.player.inWater]).toEqual([28,5,false]);
  expect(j.p.ents.some(e=>e instanceof Workshop||e instanceof SavePoint)).toBe(false);
  const [x,top,bottom]=R.arch,sealed=makeResonanceLift(true,false);
  for(let y=top;y<=bottom;y++){
    expect(sealed.rows[y]?.[x]).toBe('#');
    expect(lift.rows[y]?.[x]).toBe('.');
  }
  j.cross(mirror.id,'right');expect([j.feet(),j.p.hp,j.p.player.inWater]).toEqual([11,5,false]);
  expect([s.abilities,s.flags,s.collected,s.coins]).toEqual([[],{},[],0]);
},25000);

test('old true visit restores on real dry lift cover only while the return and inherited canonical route exist',()=>{
  const s=newSave();s.room=s.saveId='k_resonance_01';s.visited=['k_resonance_01'];s.flags={...withTrail(),fj_watermark:3,fj_sharif_fixed:1};
  const arch=run(deserialize(serialize(s)),s.room,'save');arch.tick(15);
  expect([arch.p.def.id,arch.p.player.cx/TILE,arch.feet(),arch.p.hp,arch.p.player.onGround]).toEqual([s.room,78.5,28,5,true]);
  expect(arch.p.save.flags).toEqual(s.flags);expect(arch.p.save.flags[F.aligned]).toBeUndefined();
  expect(arch.p.ents.some(e=>e instanceof Workshop||e instanceof SavePoint)).toBe(false);
  const lift=getRoom(s.room)!,mirror=getRoom('k_trail_mirror')!,rows=[...lift.rows],start=R.start;
  rows[start[1]+1]=rows[start[1]+1]!.slice(0,start[0])+'.'+rows[start[1]+1]!.slice(start[0]+1);
  expect(resonanceLiftCheckpointReady(s,{...lift,rows},mirror)).toBe(false);
  const west=[...mirror.rows];west[8]='#'+west[8]!.slice(1);
  expect(resonanceLiftCheckpointReady(s,lift,{...mirror,rows:west})).toBe(false);
  expect(resonanceLiftCheckpointReady(s,lift,mirror)).toBe(true);
},25000);

test('bare, malformed and partial imports recover by the existing Mirror route without assigning progress',()=>{
  const cases=[
    [[],withTrail(),'k_trail_mirror'],
    [['k_resonance_01'],{[F.quest]:1,[F.chalk]:1},'k_trail_fault'],
    [['k_resonance_01'],{[F.quest]:1,[F.chalk]:-1,[F.rim]:1},'k_trail_marks'],
    [[],{[F.chalk]:1,[F.rim]:1},'k_bats'],
  ] as const;
  for(const [visited,flags,expected] of cases){
    const s=newSave();s.room=s.saveId='k_resonance_01';s.visited=[...visited];
    s.flags={...flags,'pass:k_resonance_01|k_trail_mirror@x-28,263':1,fj_watermark:1};
    const j=run(deserialize(serialize(s)),s.room,'save');j.tick(12);
    expect([j.p.def.id,j.p.save.room,j.p.save.saveId,j.p.player.onGround,j.p.hp]).toEqual([expected,expected,expected,true,5]);
    expect(j.p.save.flags).toEqual(s.flags);
    expect(j.p.save.visited.includes('k_resonance_01')).toBe(visited.length>0);
    expect(j.saved.at(-1)?.room).toBe(expected);
  }
},25000);

test.each(['ru','tg','en'] as const)('the authored %s scratches render actual contrast and a dry return without secret marker',lang=>{
  const s=newSave(),j=run(s,'k_resonance_01','start',lang);
  const localized=(notes:typeof RESONANCE_LIFT_TOP_NOTE|typeof RESONANCE_LIFT_BOTTOM_NOTE)=>
    lang==='ru'?notes.text:lang==='tg'?notes.textTg:notes.textEn;
  const signs=j.p.ents.filter((e):e is Sign=>e instanceof Sign);
  expect(signs.map(a=>[a.text,a.wall,a.dir])).toEqual([
    [localized(RESONANCE_LIFT_TOP_NOTE),true,null],[localized(RESONANCE_LIFT_BOTTOM_NOTE),true,null],
  ]);
  for(const sign of signs){
    expect(sign.lines.length).toBeLessThanOrEqual(3);
    expect(sign.lines.every(l=>textWidth(l)<=170)).toBe(true);
    expect([...sign.text].filter(c=>!hasGlyph(c))).toEqual([]);
  }
});

test('exact Classic version still spawns its original Workshop actor and both original signs',()=>{
  const original=SHARIF.find(r=>r.id==='k_resonance_01')!,authored=getRoom(original.id)!;
  try{
    world.expedition=false;putRoom(original);
    const j=run(newSave(),original.id,'start');
    expect(j.p.ents.filter(e=>e instanceof Workshop)).toHaveLength(1);
    expect(j.p.ents.filter((e):e is Sign=>e instanceof Sign).map(e=>e.text)).toEqual(original.ents?.filter(e=>e.type==='sign').map(e=>e.text));
  }finally{
    world.expedition=true;putRoom(authored);
  }
});
