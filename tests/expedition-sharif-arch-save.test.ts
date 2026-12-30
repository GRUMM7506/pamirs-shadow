import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {SavePoint,Sign} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {CAMP_REST_WORDS} from '../src/story/expedition-pamir-camp';
import {SHARIF_ARCH_NOTE} from '../src/story/expedition-sharif-arch';
import {sharifArchCheckpointReady,sharifArchLinked,sharifArchTravelReady} from '../src/story/expedition-sharif-checkpoint';
import {ChaykhanaMenu} from '../src/ui/chaykhana';
import {TravelView} from '../src/ui/travel';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {makeSharifArch} from '../src/world/expedition-sharif-arch';
import {SHARIF_SHOP_LAYOUT} from '../src/world/sharif-shop-route';
import {SILL_ARCH_GATE,SILL_LAYOUT,SILL_ROOM} from '../src/world/sill-route';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {previewOpenings} from '../src/world/preview-passages';
import {SHARIF} from '../src/world/rooms/sharif';
import {SHARIF_ARCH_LAYOUT as A} from '../src/world/sharif-arch-route';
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

const archId='k_sharif_arch',liftId='k_resonance_01',mirrorId='k_trail_mirror';
const withTrail=()=>({[F.quest]:1,[F.chalk]:1,[F.rim]:1});

function run(s=newSave(),room=liftId,entry:'save'|'start'|[number,number]=[86.5,62],lang:'ru'|'tg'|'en'='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false},setScene:vi.fn(),fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),saved:ReturnType<typeof newSave>[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>saved.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,typeof entry==='string'?entry:{x:entry[0]*TILE-p.player.body.w/2,y:entry[1]*TILE-p.player.body.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const until=(check:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!check();i++)tick(1,...keys);
    expect(check(),JSON.stringify([p.def.id,x(),feet(),p.player.state,p.save.room,p.save.saveId])).toBe(true);
  };
  const cross=(to:string,dir:Action)=>{until(()=>p.def.id===to,300,dir);tick(8);};
  return {p,saved,tick,x,feet,cross,until};
}

test('native arrival unlocks the real tea destination, Up stores the actual safe seat, Continue and death use it',async()=>{
  const j=run(),p=j.p,s=p.save,arch=getRoom(archId)!,lift=p.def;
  expect(sharifArchLinked(arch,lift)).toBe(true);
  expect(travelStops(s.visited).map(r=>r.id)).not.toContain(archId);
  p.travel(archId);expect(p.def.id).toBe(liftId);
  expect(previewOpenings(lift,arch,3,3)).toHaveLength(4);
  expect(previewOpenings(lift,arch,3,3).every(a=>a.gates.length===0)).toBe(true);
  j.cross(archId,'right');
  expect([j.feet(),p.hp,p.player.onGround,p.player.inWater]).toEqual([11,5,true,false]);
  expect(travelStops(s.visited).map(r=>r.id)).toContain(archId);
  expect(s.saveId).not.toBe(archId);
  expect(p.ents.filter((e):e is SavePoint=>e instanceof SavePoint).map(e=>[e.cx/TILE,(e.y+e.h)/TILE,e.saveId])).toEqual([[31.5,15,archId]]);
  j.until(()=>j.x()>=31.25,220,'right');j.tick(8);
  p.hp=1;p.light=0;j.tick(1,'up');
  await vi.waitFor(()=>expect(p.modal).toBeInstanceOf(ChaykhanaMenu));
  expect([j.x(),j.feet(),p.player.state,p.hp,p.light,p.toast?.text]).toEqual([
    30.875,15,'sit',5,s.lightMax,CAMP_REST_WORDS.en.saved,
  ]);
  expect(j.saved.at(-1)).toMatchObject({room:archId,saveId:archId,visited:[liftId,archId]});
  const resumed=run(deserialize(serialize(j.saved.at(-1)!)),archId,'save','tg');resumed.tick(24);
  expect([resumed.x(),resumed.feet(),resumed.p.player.onGround,resumed.p.hp]).toEqual([31.5,15,true,5]);
  expect(resumed.p.save.flags.fj_sharif_fixed).toBeUndefined();
  expect(resumed.p.save.flags.fj_sharif_open).toBeUndefined();
  // No enemies in the current extension: exercise the real death timer separately, not an invented room hazard.
  resumed.p.damage(99,resumed.p.player.cx,true);
  expect(resumed.p.deathT).toBeGreaterThan(0);
  resumed.until(()=>resumed.p.deathT===0,150);
  resumed.tick(16);
  expect([resumed.p.def.id,resumed.x(),resumed.feet(),resumed.p.hp,resumed.p.save.deaths]).toEqual([archId,31.5,15,5,1]);
},25000);

test('known Arch can be chosen through real Travel without prior local rest',()=>{
  const s=newSave();s.visited=[archId];s.flags.fj_watermark=2;
  const j=run(s),p=j.p;
  const menu=new TravelView(p,()=>{});menu.sel=travelStops(s.visited).findIndex(r=>r.id===archId);
  expect(menu.sel).toBeGreaterThanOrEqual(0);
  p.modal=menu;j.tick(13);j.tick(1,'confirm');j.tick(6);
  expect([p.def.id,j.x(),j.feet(),s.room,s.saveId,s.flags]).toEqual([archId,31.5,15,archId,archId,{fj_watermark:2}]);
},25000);

test('an address or old boot receipts alone do not admit the checkpoint; existing trail recovery remains in force',()=>{
  const cases=[
    [[liftId],withTrail(),liftId],
    [[],withTrail(),mirrorId],
    [[],{[F.quest]:1,[F.chalk]:1},'k_trail_fault'],
    [[archId],{[F.quest]:1},'k_trail_marks'],
    [[],{},'k_bats'],
  ] as const;
  for(const [visited,flags,fallback] of cases){
    const s=newSave();s.room=archId;s.saveId='old:unproved';s.visited=[...visited];s.coins=42;
    s.flags={...flags,fj_sharif_fixed:1,fj_sharif_tested:1,fj_sharif_open:1,fj_watermark:1};
    s.collected=['legacy-boot-item'];
    const j=run(deserialize(serialize(s)),archId,'save');j.tick(12);
    expect([j.p.def.id,j.p.save.room,j.p.save.saveId,j.p.player.onGround,j.p.hp]).toEqual([fallback,fallback,fallback,true,5]);
    expect([j.p.save.coins,j.p.save.flags,j.p.save.collected]).toEqual([42,s.flags,s.collected]);
    expect(j.saved.at(-1)?.room).toBe(fallback);
  }
  const archived=newSave();archived.room=archId;archived.visited=[archId];archived.flags=withTrail();
  const j=run(archived,archId,'save');j.tick(12);
  expect([j.p.def.id,j.x(),j.feet()]).toEqual([archId,31.5,15]);
// Six full room loads; allow slow verification hosts without changing any check.
},75000);

test('the live Sill has only the intended Arch face and the tea checkpoint still requires solid footing',()=>{
  const s=newSave();s.room=s.saveId=archId;s.visited=[archId];s.abilities=['dash','double','light','wall','swim','hook','pogo'];
  s.flags={fj_sharif_open:1,fj_sharif_fixed:1,fj_sharif_tested:1,fj_watermark:1};
  const j=run(s,archId,'save'),arch=j.p.def,lift=getRoom(liftId)!;
  expect(roomInfos().get(archId)!.doors.map(a=>a.to)).toEqual([liftId,'k_sharif_shop','k_sharif_shop',SILL_ROOM]);
  expect(roomInfos().get(archId)!.hintedSecrets).toEqual([]);
  expect(getRoom(SILL_ROOM)).toBeDefined();
  const sealed=makeSharifArch(true,false);
  for(const [x,top,bottom] of [SHARIF_SHOP_LAYOUT.west.arch,SHARIF_SHOP_LAYOUT.east.arch]){
    for(let y=top;y<=bottom;y++)expect(sealed.rows[y]?.[x]).toBe('#');
  }
  const [x,top,bottom]=SILL_LAYOUT.arch.arch;
  for(let y=top;y<=bottom;y++){
    expect(sealed.rows[y]?.[x]).toBe('#');
    expect(arch.rows[y]?.[x]).toBe('.');
  }
  expect(arch.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===top).map(e=>e.flag)).toEqual([SILL_ARCH_GATE]);
  const [sx,sy]=A.save,rows=[...arch.rows],line=rows[sy+1]!;
  rows[sy+1]=line.slice(0,sx-1)+'.'+line.slice(sx);
  expect(sharifArchTravelReady(s.visited,arch,lift)).toBe(true);
  expect(sharifArchTravelReady(s.visited,{...arch,rows},lift)).toBe(false);
  expect(sharifArchCheckpointReady(s,{...arch,rows},lift)).toBe(false);
},25000);

test.each(['ru','tg','en'] as const)('the %s tea note uses the local language, supported glyphs and no directional cue',lang=>{
  const j=run(newSave(),archId,'start',lang);
  const sign=j.p.ents.find((e):e is Sign=>e instanceof Sign)!;
  expect([sign.text,sign.wall,sign.dir]).toEqual([lang==='ru'?SHARIF_ARCH_NOTE.text:lang==='tg'?SHARIF_ARCH_NOTE.textTg:SHARIF_ARCH_NOTE.textEn,true,null]);
  expect([...sign.text].filter(ch=>!hasGlyph(ch))).toEqual([]);
  expect(sign.lines.length).toBeLessThanOrEqual(3);
  expect(sign.lines.every(l=>textWidth(l)<=170)).toBe(true);
});

test('Classic keeps the original save position and Russian tea copy',async()=>{
  const original=SHARIF.find(r=>r.id===archId)!,authored=getRoom(archId)!;
  try{
    world.expedition=false;putRoom(original);
    const j=run(newSave(),archId,'save','en');j.tick(8);j.tick(1,'up');
    await vi.waitFor(()=>expect(j.p.modal).toBeInstanceOf(ChaykhanaMenu));
    expect([j.feet(),j.p.toast?.text]).toEqual([32,'Чай налит. Игра сохранена.']);
  }finally{
    world.expedition=true;putRoom(authored);
  }
},25000);
