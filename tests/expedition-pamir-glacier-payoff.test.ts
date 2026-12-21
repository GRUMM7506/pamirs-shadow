import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Upgrade} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {spawnEntity} from '../src/game/spawn';
import {drawSprite} from '../src/gfx/atlas';
import {expeditionPamirGlacierArchitecture,GLACIER_STONE_BRACES} from '../src/gfx/expedition-pamir-glacier';
import {wrapText} from '../src/gfx/font';
import {paintScenery,type SceneGlow} from '../src/gfx/scenery';
import {PAMIR_GLACIER_SIGNS} from '../src/story/expedition-pamir-glacier';
import {pamirGlacier} from '../src/world/expedition-pamir-glacier';
import {GLACIER_HEART,glacierHeartRevealed} from '../src/world/expedition-glacier-heart';
import {parseRoom,type RoomDef} from '../src/world/room';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.mock('../src/gfx/atlas',async original=>({
  ...await original<typeof import('../src/gfx/atlas')>(), drawSprite:vi.fn(),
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

const descriptor={type:'heart',...GLACIER_HEART};
function walker(s=newSave(),lang:Lang='en'){
  const input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,s,-1),saves:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>saves.push(serialize(s)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom('c_roof','save');
  // Exact authored physical shelf; surrounding combat and reciprocal routes are
  // separate suites. Keep native player, input, item, rendering and saves.
  p.def=pamirGlacier;
  p.map=parseRoom(pamirGlacier).map;
  const heart=spawnEntity(descriptor,p);
  p.ents=heart?[heart]:[];
  const hero=(x:number,floor:number)=>{
    const b=p.player.body;
    p.player.place(x*TILE-b.w/2,floor*TILE-b.h);
  };
  const ticks=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}
  };
  const status=()=>`x=${p.player.cx/TILE},f=${p.player.bottom/TILE}, hp=${p.hp}`;
  const stand=(f:number)=>expect([p.player.bottom/TILE,p.player.onGround,p.player.inWater],status()).toEqual([f,true,false]);
  const walk=(to:number)=>{
    for(let j=0;j<40;j++){
      const d=to-p.player.cx/TILE;
      if(Math.abs(d)<=.24)return;
      ticks(Math.max(1,Math.min(40,Math.floor((Math.abs(d)-.24)*6))),d>0?'right':'left');ticks(7);
    }
    throw Error(status());
  };
  return {p,s,heart,saves,hero,ticks,stand,walk,status,toast:vi.spyOn(p,'toastMsg')};
}

test('canonical shard remains dormant above shelf and across real collision, then deliberate native descent and touch award once',()=>{
  const j=walker();
  expect(j.heart).toBeInstanceOf(Upgrade);
  const heart=j.heart!;
  j.hero(36.5,11);j.ticks(4);j.stand(11);
  const light=vi.spyOn(j.p.lightLayer,'add');
  const draw=vi.mocked(drawSprite);draw.mockClear();
  const c={fillRect:vi.fn()} as unknown as CanvasRenderingContext2D;
  heart.lights(j.p);heart.render(c,j.p,64,80);heart.onTouch(j.p);
  expect(light).not.toHaveBeenCalled();
  expect(draw).not.toHaveBeenCalled();
  expect(j.s.collected).toEqual([]);
  expect(j.s.heartShards).toBe(0);
  // Move to the side of the true shelf before dropping; no synthetic item contact.
  j.walk(35.25);j.ticks(21,'down');j.ticks(20);j.stand(15);
  expect(glacierHeartRevealed(j.p.player,j.p.map)).toBe(true);
  expect(j.s.collected).toEqual([]);
  const shutter={x:35.9*TILE,y:12*TILE,w:1,h:3*TILE,active:true,oneWay:false,dx:0,dy:0};
  j.p.map.solids.push(shutter);
  heart.lights(j.p);heart.render(c,j.p,64,80);
  expect(light).not.toHaveBeenCalled();
  expect(draw).not.toHaveBeenCalled();
  shutter.active=false;
  heart.lights(j.p);heart.render(c,j.p,64,80);
  expect(light).toHaveBeenCalledTimes(1);
  expect(draw).toHaveBeenCalledTimes(1);
  expect(draw).toHaveBeenCalledWith(c,'heart_shard',69,expect.any(Number));
  j.walk(36.5);
  expect(j.s.collected).toEqual([GLACIER_HEART.key]);
  expect(j.s.heartShards).toBe(1);
  expect(j.s.coins).toBe(0);
  expect(j.saves).toHaveLength(1);
  expect(j.toast).toHaveBeenLastCalledWith('Heart shard (1/2).','#ff7aa0');
  heart.onTouch(j.p);
  const restored=walker(deserialize(j.saves[0]!));
  expect(restored.heart).toBeNull();
  expect(restored.s.heartShards).toBe(1);
  expect(j.saves).toHaveLength(1);
});

test('the optional shard platform has an ordinary two-jump return using the small recovery tread',()=>{
  const j=walker();
  expect(j.s.abilities).toEqual([]);
  j.hero(36.5,11);j.ticks(4);j.stand(11);
  j.ticks(2,'down','jump');j.ticks(32);j.stand(15);
  j.walk(33.5);j.stand(15);
  j.ticks(33,'jump');j.ticks(10);j.stand(13);
  j.ticks(33,'jump');j.ticks(10);j.stand(11);
  expect(j.p.hp).toBe(5);
  expect(j.s.collected).toEqual([GLACIER_HEART.key]);
});

test('valid legacy collected key does not respawn even if shard counter differed; copies cannot mint a historical reward',()=>{
  const s=newSave();s.collected=[GLACIER_HEART.key];s.heartShards=0;
  const old=walker(deserialize(serialize(s)));
  expect(old.heart).toBeNull();
  expect(old.s.heartShards).toBe(0);
  const fresh=walker();
  expect(spawnEntity({...descriptor,x:35},fresh.p)).toBeNull();
  fresh.p.def={...pamirGlacier,id:'p_ice'};
  expect(spawnEntity(descriptor,fresh.p)).toBeNull();
  try{
    mode.expedition=false;
    fresh.p.def={...pamirGlacier,x:6,y:2,h:1,footprint:undefined};
    expect(spawnEntity({type:'heart',x:36,y:8},fresh.p)).toMatchObject({key:GLACIER_HEART.key});
  }finally{mode.expedition=true;}
});

test('actual signs stand on support without advertising future routes; the north rock bears two readable non-glowing notches',()=>{
  const {map,ents}=parseRoom(pamirGlacier);
  for(const copy of Object.values(PAMIR_GLACIER_SIGNS)){
    const sign=ents.find(e=>e.type==='sign'&&e.text===copy.text)!;
    expect(sign).toMatchObject(copy);
    expect(map.get(sign.x,sign.y)).toBe(T.EMPTY);
    expect(map.get(sign.x,sign.y+1)).toBe(T.SOLID);
    for(const text of [copy.text,copy.textTg,copy.textEn]){
      expect(wrapText(text,170).length).toBeLessThanOrEqual(4);
      expect(text).not.toMatch(/Лагерь|Ветреный уступ|Camp|Wind Ledge|Бошишгоҳ|[’]/i);
    }
  }
  expect(ents.filter(e=>e.type==='heart')).toEqual([descriptor]);
  expect(ents.some(e=>['secret','whisper','hint'].includes(e.type))).toBe(false);
});

test('the authored back layer joins every real plank to granite and hugs shaft walls without adding any light',()=>{
  const architecture=expeditionPamirGlacierArchitecture(pamirGlacier);
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[],glows:SceneGlow[]=[];
  let balance=0;
  const sample={
    fillStyle:'',
    fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});},
    save(){balance++;},restore(){balance--;},
  };
  paintScenery(sample as unknown as CanvasRenderingContext2D,{architecture,zid:'pamir',seed:0,items:[]},glows);
  expect(glows).toEqual([]);
  expect(balance).toBe(0);
  const {map}=parseRoom(pamirGlacier);
  for(const [x,f,s,y] of GLACIER_STONE_BRACES){
    expect(map.get(x,f)).toBe(T.ONEWAY);
    expect(map.get(s,y)).toBe(T.SOLID);
    const wall=(s+(s<x?1:0))*TILE;
    expect(rects.some(r=>r.x===wall-3&&r.y===Math.round((y+.45)*TILE)-9&&r.color==='#4b4d5a')).toBe(true);
  }
  expect(rects.filter(r=>r.color==='#263243').length).toBeGreaterThan(350);
  expect(rects.some(r=>r.color==='#727480'&&r.y<11*TILE&&r.x<9*TILE)).toBe(true);
  expect(rects.filter(r=>r.color==='#263243').every(r=>r.x<35*TILE||r.x>52*TILE)).toBe(true);
  const classic:RoomDef={...pamirGlacier,x:6,y:2,h:1,footprint:undefined};
  expect(expeditionPamirGlacierArchitecture(classic)).toBeUndefined();
  expect(expeditionPamirGlacierArchitecture({...pamirGlacier,id:'p_ice'})).toBeUndefined();
});
