import { expect,test,vi } from 'vitest';
import { MOVE,TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { Gate } from '../src/game/entities/mech';
import { deserialize,newSave,serialize } from '../src/game/save';
import { sound } from '../src/audio/sound';
import { SillEchoes } from '../src/game/entities/sill-echoes';
import { Workshop } from '../src/game/entities/sharif';
import { CoinCache } from '../src/game/entities/items';
import { WATERMARK_FLAG,WATERMARK_PURSE } from '../src/story/expedition-watermark';
import { sillPairLinked } from '../src/story/expedition-sill-pairs';
import { SHARIF_ARCH_ROOM } from '../src/world/sharif-arch-route';
import { SILL_ARCH_GATE,SILL_GALLERY_GATE,SILL_LAYOUT,SILL_ROOM } from '../src/world/sill-route';
import { FANN_GALLERY_ROOM } from '../src/world/fann-gallery';
import { getRoom } from '../src/world/world';
import type { Ability } from '../src/game/player';
import { FANN_TRAIL as F } from '../src/world/fann-trail';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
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

const arch=SHARIF_ARCH_ROOM,sill=SILL_ROOM,gallery=FANN_GALLERY_ROOM;
const bodyAt=(x:number,floor:number)=>({x:x*TILE-MOVE.hitboxW/2,y:floor*TILE-MOVE.hitboxH});
function play(kit:Ability[]=[],room=arch,position:ReturnType<typeof bodyAt>|'save'=bodyAt(145.5,28),save=newSave()){
  const input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang:'en'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  save.flags[SOGD_PUBLIC]=1;save.flags[F.quest]=1;save.flags[F.chalk]=1;save.flags[F.rim]=1;save.abilities=kit;
  const p=new Play(game,save,-1),vault:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>vault.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,position);
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const status=()=>[p.def.id,x(),feet(),p.hp,p.player.state,p.player.onGround].join(' / ');
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}
  };
  const until=(done:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!done();i++)tick(1,...keys);
    expect(done(),status()).toBe(true);
  };
  const walk=(target:number)=>{
    const right=x()<target;
    until(()=>Math.abs(x()-target)<0.22||(right?x()>=target:x()<=target),430,right?'right':'left');
    tick(8);
  };
  const gate=(flag:string)=>{
    const ent=p.ents.find(e=>e instanceof Gate&&e.flag===flag);
    expect(ent).toBeInstanceOf(Gate);
    return ent as Gate;
  };
  const station=()=>{
    const actors=p.ents.filter(e=>e instanceof SillEchoes);
    expect(actors).toHaveLength(1);
    expect(p.ents.some(e=>e instanceof Workshop)).toBe(false);
    return actors[0]!;
  };
  const drop=(floor:number)=>{
    tick(2);tick(1,'down','jump');
    until(()=>p.player.onGround&&feet()===floor,100);
  };
  return {p,save,tick,until,x,feet,walk,gate,station,drop,status,
    saves:(flag:string)=>vault.filter(s=>deserialize(s).flags[flag]===1).length};
}
type Rig=ReturnType<typeof play>;

function enterPanels(j:Rig){
  j.until(()=>j.p.def.id===sill,80,'right');j.tick(10);
  expect([j.feet(),j.p.hp]).toEqual([11,5]);
  j.walk(6.5);
  for(const f of [...SILL_LAYOUT.treads.slice(1),SILL_LAYOUT.floor])j.drop(f);
}
function knock(j:Rig,tile:number){
  j.walk(tile+0.5);j.tick(1,'up');j.tick(1);
}

test('genuine Arch entry: listen to the three independent delays, reset wrong order and save after the third correct supported knock',()=>{
  const j=play(['double','dash']),sfx=vi.spyOn(sound,'sfx').mockImplementation(()=>{});
  try{
    enterPanels(j);
    const a=j.station();
    expect(j.gate(WATERMARK_FLAG).solid.active).toBe(true);
    j.walk(3.5);j.tick(35);
    expect(j.save.flags[WATERMARK_FLAG]).toBeUndefined();
    sfx.mockClear();
    j.tick(1,'up');
    expect(a.echoes).toHaveLength(1);
    expect(sfx.mock.calls.filter(([key])=>key==='clink')).toEqual([['clink',0.85,0.7]]);
    j.tick(27,'up');
    expect(sfx.mock.calls.filter(([key])=>key==='clink')).toHaveLength(1);
    j.tick(1,'up');
    expect(sfx.mock.calls.filter(([key])=>key==='clink').at(-1)).toEqual(['clink',0.85,0.32]);
    j.tick(1);
    knock(j,6);knock(j,9);
    expect(j.p.toast?.text).toBe('The knocks overlapped. It is quiet again.');
    expect(j.saves(WATERMARK_FLAG)).toBe(0);
    knock(j,9);knock(j,3);
    expect(j.save.flags[WATERMARK_FLAG]).toBeUndefined();
    knock(j,6);
    expect(j.p.toast?.text).toBe('The bolt answered behind the bars.');
    expect([j.save.flags[WATERMARK_FLAG],j.saves(WATERMARK_FLAG),j.save.coins,j.save.collected.includes(WATERMARK_PURSE)]).toEqual([1,1,0,false]);
    j.until(()=>!j.gate(WATERMARK_FLAG).solid.active,45);
    knock(j,6);
    expect(j.saves(WATERMARK_FLAG)).toBe(1);
    // Real follow-through: walk to the lower lip, time the second jump and
    // dash across the actual bed, then use ordinary opposite timing to leave.
    j.walk(11.15);
    expect(j.feet(),j.status()).toBe(37);
    for(let i=0;i<80;i++){
      if(i===21)j.tick(1,'right');
      else if(i===51)j.tick(1,'right','dash');
      else if(i<51)j.tick(1,'right','jump');
      else j.tick(1,'right');
      if(j.p.player.onGround&&j.feet()===32&&j.x()>21)break;
    }
    expect([j.feet(),j.p.hp],j.status()).toEqual([32,5]);
    j.until(()=>j.save.collected.includes(WATERMARK_PURSE),90,'right');
    expect([j.save.coins,j.save.collected.filter(key=>key===WATERMARK_PURSE).length]).toEqual([32,1]);
    j.walk(21.9);
    j.tick(22,'left','jump');j.tick(1,'left','dash');
    j.until(()=>j.x()<=10.75,65,'left');j.tick(30);
    expect([j.feet(),j.p.hp,j.save.deaths],j.status()).toEqual([37,5,0]);
  }finally{
    sfx.mockRestore();
  }
});

test.each<[Ability[],string]>([[['double'],'dash'],[['dash'],'double']])('missing Arch ability %s denies both real bodies regardless fake flag (%s)',(kit,missing)=>{
  const s=newSave();s.flags['ab:'+missing]=1;s.flags[WATERMARK_FLAG]=1;
  const a=play(kit,arch,bodyAt(145.5,28),s);
  expect(a.gate(SILL_ARCH_GATE).solid.active).toBe(true);
  a.tick(100,'right');expect([a.p.def.id,a.p.hp]).toEqual([arch,5]);
  const b=play(kit,sill,bodyAt(3.5,11),s);
  expect(b.gate(SILL_ARCH_GATE).solid.active).toBe(true);
  b.tick(100,'left');expect([b.p.def.id,b.p.hp]).toEqual([sill,5]);
});

test.each<[Ability[],string]>([[['double'],'light'],[['light'],'double']])('missing Gallery ability %s denies both real bodies regardless fake flag (%s)',(kit,missing)=>{
  const s=newSave();s.flags['ab:'+missing]=1;s.flags[WATERMARK_FLAG]=1;
  const a=play(kit,gallery,bodyAt(14.5,49),s);
  expect(a.gate(SILL_GALLERY_GATE).solid.active).toBe(true);
  a.tick(18,'down','jump');a.tick(40);expect([a.p.def.id,a.p.hp]).toEqual([gallery,5]);
  const b=play(kit,sill,bodyAt(14.5,5),s);
  expect(b.gate(SILL_GALLERY_GATE).solid.active).toBe(true);
  b.tick(24,'jump');b.tick(30);b.tick(24,'jump');b.tick(30);
  expect([b.p.def.id,b.p.hp]).toEqual([sill,5]);
});

test('both authenticated reciprocal mouths actually cross without advancing the gauge',()=>{
  const a=play(['double','dash']);
  a.until(()=>a.p.def.id===sill,80,'right');a.tick(12);
  a.until(()=>a.p.def.id===arch,100,'left');a.tick(12);
  expect([a.feet(),a.p.hp,a.save.flags[WATERMARK_FLAG],a.save.coins]).toEqual([28,5,undefined,0]);
  const b=play(['double','light'],gallery,bodyAt(14.5,49));
  b.p.light=0; // The threshold requires the owned upgrade, not a lit frame.
  b.tick(1,'down','jump');b.until(()=>b.p.def.id===sill,90);b.tick(20);
  expect([b.feet(),b.p.hp],b.status()).toEqual([2,5]);
  b.until(()=>b.p.def.id===gallery,60,'jump');b.tick(20);
  expect([b.p.hp,b.save.flags[WATERMARK_FLAG],b.save.coins]).toEqual([5,undefined,0]);
  expect(sillPairLinked(getRoom(sill),getRoom(arch),'arch')).toBe(true);
  expect(sillPairLinked(getRoom(sill),getRoom(gallery),'gallery')).toBe(true);
});

test('a historical positive gauge and purse stay independent across old load; no early chest emission when outside',()=>{
  const old=deserialize(JSON.stringify({...newSave(),flags:{[WATERMARK_FLAG]:true},room:sill,saveId:sill}));
  const j=play(['double','dash'],sill,'save',old);
  expect([j.p.def.id,j.feet(),j.gate(WATERMARK_FLAG).solid.active]).toEqual([sill,11,false]);
  const purse=j.p.ents.find(e=>e instanceof CoinCache&&e.key===WATERMARK_PURSE) as CoinCache;
  expect(purse).toBeInstanceOf(CoinCache);
  const light=vi.spyOn(j.p.lightLayer,'add');
  purse.lights(j.p);
  expect(light).not.toHaveBeenCalled();
  const drawImage=vi.fn();
  purse.render({drawImage} as unknown as CanvasRenderingContext2D,j.p,0,0);
  expect(drawImage).not.toHaveBeenCalled();
  expect(purse.onHit(j.p)).toBe(false);
  purse.onTouch(j.p);
  expect([old.flags[WATERMARK_FLAG],old.coins]).toEqual([true,0]);
  const previous=deserialize(serialize({...old,collected:[WATERMARK_PURSE],coins:32}));
  const k=play(['double','dash'],sill,'save',previous);
  expect(k.p.ents.some(e=>e instanceof CoinCache&&e.key===WATERMARK_PURSE)).toBe(false);
  expect(previous.coins).toBe(32);
});

test('walking into the real dry vault from its outer ledge pays legacy +32 exactly once and a closed gate cannot be hit through',()=>{
  // Isolate the last gate on its actual pre-vault ledge. The independent
  // movement acceptance approaches this very ledge from across the spikes.
  const s=newSave(),j=play(['double','dash'],sill,bodyAt(22.5,32),s);
  j.tick(44,'right','attack');
  expect([j.p.def.id,j.feet(),j.p.hp,s.coins,s.collected.includes(WATERMARK_PURSE)],j.status()).toEqual([sill,32,5,0,false]);
  expect(j.x()).toBeLessThan(24);
  const historic=newSave();historic.flags[WATERMARK_FLAG]=4;
  const k=play(['double','dash'],sill,bodyAt(22.5,32),historic);
  k.until(()=>historic.collected.includes(WATERMARK_PURSE),80,'right');k.tick(8);
  expect([k.feet(),k.p.hp,historic.flags[WATERMARK_FLAG],historic.coins],k.status()).toEqual([32,5,4,32]);
  expect(historic.collected.filter(key=>key===WATERMARK_PURSE)).toHaveLength(1);
  const restored=play(['double','dash'],sill,bodyAt(22.5,32),deserialize(serialize(historic)));
  restored.tick(85,'right');
  expect([restored.p.hp,restored.save.coins,restored.save.collected.filter(key=>key===WATERMARK_PURSE).length]).toEqual([5,32,1]);
});
