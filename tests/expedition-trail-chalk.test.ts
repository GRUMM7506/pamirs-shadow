import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T,Tilemap} from '../src/engine/tilemap';
import {setHeroSkin} from '../src/gfx/hero';
import {FannTrail} from '../src/game/entities/fann-trail';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {spawnExtra} from '../src/game/spawnextra';
import {spawnEntity} from '../src/game/spawn';
import {CHALK_COPY,trailMarksJournal} from '../src/story/expedition-trail-marks';
import {promptLabel} from '../src/ui/labels';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {MARKS_CHALK as C} from '../src/world/marks-chalk';
import type {RoomDef} from '../src/world/room';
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

const marks:RoomDef={id:'k_trail_marks',zone:'caves',x:-24,y:13,w:3,h:2,footprint:['111','100'],rows:[]};
const spec={type:'fannTrail',part:'chalk',x:C.x,y:C.y};
const refill={type:'crystal',x:16,y:26};
function fixture(save=newSave(),lang:Lang='en',room=marks){
  const input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom('k_bats','save');
  p.def=room;
  p.map=new Tilemap(90,34);
  for(let x=1;x<28;x++)p.map.set(x,27,T.SOLID);
  const prop=spawnExtra(spec,p) as FannTrail, crystal=spawnEntity(refill,p)!;
  p.ents=[prop,crystal];
  const player=p.player;
  const place=(x:number,feet=27)=>{
    Object.assign(player.body,{x:x*TILE-player.body.w/2,y:feet*TILE-player.body.h,vx:0,vy:0,rx:0,ry:0});
    player.facing=1;
  };
  const ticks=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  place(12.35);ticks(3);
  return {p,input,save,recorded,prop,crystal,place,ticks};
}
function eligible(){
  const s=newSave();s.abilities.push('light');s.flags[F.quest]=1;return s;
}
const frost=(j:ReturnType<typeof fixture>)=>{
  // Very thin closed plate intersects the real diagonal at x=12.
  const bar={x:12*TILE,y:25*TILE,w:1,h:2*TILE,active:true,oneWay:false,dx:0,dy:0};
  j.p.map.solids.push(bar);return bar;
};
const painted=(j:ReturnType<typeof fixture>)=>{
  const strokes:string[]=[];
  const surface={
    fillStyle:'',globalAlpha:1,save:vi.fn(),restore:vi.fn(),
    fillRect(){strokes.push(surface.fillStyle as string);},
    beginPath:vi.fn(),moveTo:vi.fn(),lineTo:vi.fn(),stroke:vi.fn(),
  } as unknown as CanvasRenderingContext2D;
  j.prop.render(surface,j.p,40,70);
  return strokes;
};

test('20 true consecutive ticks; dark, walking away, pause/input gap and repeated updates do not shorten it',()=>{
  const j=fixture(eligible());
  j.ticks(19,'light');
  expect(j.save.flags[F.chalk]).toBeUndefined();
  j.prop.update(j.p);j.prop.update(j.p); // same Input frame is not time
  expect(j.save.flags[F.chalk]).toBeUndefined();
  j.ticks(1);j.ticks(19,'light');
  expect(j.save.flags[F.chalk]).toBeUndefined();
  j.place(15);j.ticks(1,'light');j.place(12.35);j.ticks(18,'light');
  expect(j.save.flags[F.chalk]).toBeUndefined();
  j.input.feed(0); // an input frame elapsed while the world was paused
  j.ticks(19,'light');
  expect(j.save.flags[F.chalk]).toBeUndefined();
  j.ticks(1,'light');
  expect(j.save.flags).toMatchObject({[F.quest]:1,[F.chalk]:1});
  expect([j.save.flags[F.rim],j.save.flags[F.aligned],j.save.flags[F.rope]]).toEqual([undefined,undefined,undefined]);
  expect(j.recorded.map(deserialize).map(saved=>saved.flags)).toEqual([{[F.quest]:1,[F.chalk]:1}]);
  j.ticks(50,'light');
  expect(j.recorded).toHaveLength(1);
});

test('empty or insufficient real fuel must refill from a same-face native crystal; no scheme remains no bypass',()=>{
  const s=eligible(),j=fixture(s);
  j.p.light=0;
  j.ticks(30,'light');
  expect(s.flags[F.chalk]).toBeUndefined();
  j.p.light=.035;j.ticks(30,'light');
  expect(s.flags[F.chalk]).toBeUndefined();
  j.place(15.4);j.ticks(3);j.ticks(3,'attack');j.ticks(20);
  expect(j.p.light).toBeGreaterThan(0.9);
  j.place(12.35);j.ticks(3);
  s.flags[F.quest]=-1;
  j.ticks(30,'light');
  expect(s.flags[F.chalk]).toBeUndefined();
  s.flags[F.quest]=2; // a genuine archived completed scheme is still owned
  j.ticks(20,'light');
  expect(s.flags[F.chalk]).toBe(1);
});

test('actual equipped Star permits passive exposure, without granting Light or fabricating the scheme',()=>{
  try{
    setHeroSkin('star');
    const s=newSave(),j=fixture(s);
    j.p.light=0;
    j.ticks(25);
    expect(j.p.lighting).toBe(true);
    expect(j.input.down('light')).toBe(false);
    expect(s.flags[F.chalk]).toBeUndefined();
    s.flags[F.quest]=1;
    j.ticks(19);
    expect(s.flags[F.chalk]).toBeUndefined();
    j.ticks(1);
    expect(s.flags[F.chalk]).toBe(1);
    expect(s.abilities).toEqual([]);
  }finally{setHeroSkin('courier');}
});

test.each(['ru','tg','en'] as const)('%s: old proof waits for a real sight line, no action prompt through rock or Explore',lang=>{
  const j=fixture(eligible(),lang);
  const label=vi.mocked(promptLabel);
  const bar=frost(j);label.mockClear();
  painted(j);
  expect(label).not.toHaveBeenCalled();
  j.ticks(24,'light');
  expect(j.save.flags[F.chalk]).toBeUndefined();
  expect(painted(j)).not.toContain('#c6d2bd');
  bar.active=false;
  j.p.map.set(C.x,C.y-1,T.SOLID); // rock covers the real mark, not merely the foreground
  j.ticks(23,'light');label.mockClear();
  expect(j.save.flags[F.chalk]).toBeUndefined();
  expect(painted(j)).not.toContain('#c6d2bd');
  expect(label).not.toHaveBeenCalled();
  j.p.map.set(C.x,C.y-1,T.EMPTY);
  j.ticks(1);j.save.routeGuidance='explore';label.mockClear();painted(j);
  expect(label).not.toHaveBeenCalled();
  j.save.routeGuidance='hints';painted(j);
  expect(label).toHaveBeenLastCalledWith(j.p,48,30,CHALK_COPY[lang].pale,null);
  const saved=deserialize(serialize(j.save));saved.flags[F.chalk]=1;
  const old=fixture(saved,lang);
  const cover=frost(old);label.mockClear();
  expect(painted(old)).not.toContain('#c6d2bd');
  expect(label).not.toHaveBeenCalled();
  cover.active=false;
  expect(painted(old)).toContain('#c6d2bd');
  old.ticks(25,'light');
  expect(old.recorded).toEqual([]);
});

test('authored coordinates reject stray objects; Classic and other rooms keep the old range and draw cues',()=>{
  const j=fixture(eligible());
  expect(spawnExtra({...spec,x:C.x+1},j.p)).toBeNull();
  expect(spawnExtra({...spec,part:'rope'},j.p)).toBeNull();
  for(const scope of ['other','classic']){
    mode.expedition=scope!=='classic';
    try{
      const old=fixture(eligible(),'ru',scope==='other'?{...marks,id:'another_room'}:marks);
      frost(old);
      old.ticks(20,'light');
      expect(old.save.flags[F.chalk]).toBe(1); // legacy behavior is intentionally untouched
    }finally{mode.expedition=true;}
  }
});

test('localized journal never promises future Fault; Explore only states room/known outcome',()=>{
  const previous=getRoom(marks.id);
  // This is the sealed-111 scenario even after a live later chapter opens the west seam.
  putRoom({...marks,rows:Array.from({length:34},()=> '#'.repeat(90))});
  try{
    const s=eligible();
    for(const lang of ['ru','tg','en'] as const){
      s.routeGuidance='explore';
      s.flags[F.chalk]=0;
      expect(trailMarksJournal(s,lang)).toBe(CHALK_COPY[lang].room);
      s.flags[F.chalk]=1;
      expect(trailMarksJournal(s,lang)).toBe(CHALK_COPY[lang].known);
      s.routeGuidance='help';s.flags[F.rope]=1;
      expect(trailMarksJournal(s,lang)).toBe(CHALK_COPY[lang].logged);
    }
  }finally{if(previous)putRoom(previous);}
});
