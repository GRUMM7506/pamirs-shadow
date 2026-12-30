import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Lamb,Sheep} from '../src/game/entities/flock';
import {Sign} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {LAMB_IDS} from '../src/game/lore';
import {newSave} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import type {AdjacentCells} from '../src/gfx/adjacent-cells';
import {ASHT_TRAIL_BRACES,TRAIL_BLIND_BACK,TRAIL_REST,TRAIL_SEEDHEAD,TRAIL_SOCKET,TRAIL_WATTLE,TRAIL_WOOL}
  from '../src/gfx/expedition-asht-trail';
import {paintScenery,type SceneGlow,type ScenePlan} from '../src/gfx/scenery';
import {ASHT_TRAIL_FIELD_NOTE,ashtTrailLambNote} from '../src/story/expedition-asht-trail';
import {roomInfos} from '../src/ui/worldmap';
import {ASHT_TRAIL_LAMB,ASHT_TRAIL_LAYOUT as A,ASHT_TRAIL_ROOM,ASHT_TRAIL_SECRET} from '../src/world/asht-trail-route';
import {makeAshtTrail} from '../src/world/expedition-asht-trail';
import {previewOpenings} from '../src/world/preview-passages';
import {getRoom,putRoom} from '../src/world/world';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,
    apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly w:number,readonly h:number){this.data=new Uint8ClampedArray(w*h*4);}
  };
});

function load(room:string=ASHT_TRAIL_ROOM,x=168.5,f=28,lang:Lang='en',rush=false){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang},
    fadeTo:(_frames:number,fn:()=>void)=>fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,newSave(),-1),b=p.player.body;
  if(rush)p.rush={i:0,time:0,done:false,arenas:[],cfg:{foe:'',diff:'',hp:5,amulets:[]},official:false};
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>{},hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,{x:x*TILE-b.w/2,y:f*TILE-b.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  return {p,tick};
}
function frame(plan?:ScenePlan|null){
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[],glows:SceneGlow[]=[];
  const c={fillStyle:'',drawImage:vi.fn(),save(){},restore(){},
    fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});}};
  const canvas=c as unknown as CanvasRenderingContext2D;
  if(plan)paintScenery(canvas,plan,glows);
  return {canvas,drawImage:c.drawImage,rects,glows};
}
function active(p:Play){return frame((p as unknown as {scenery:ScenePlan|null}).scenery);}

test('the actual dry Asht painter ties each visible board to stone and makes the sheltered rest and flock fold distinct',()=>{
  const {p}=load(),a=active(p);
  expect(p.def.zone).toBe('asht');expect(a.glows).toEqual([]);
  expect(p.map.data.includes(T.WATER)).toBe(false);
  for(const [x,f,r,b] of ASHT_TRAIL_BRACES){
    expect(p.map.get(x,f),`real board ${x}/${f}`).toBe(T.ONEWAY);
    expect(p.map.get(r,b),`real socket ${r}/${b}`).toBe(T.SOLID);
    expect(a.rects).toContainEqual({x:(x+.5)*TILE-6,y:f*TILE+2,w:12,h:3,color:TRAIL_SOCKET});
  }
  const wool=(x0:number,x1:number,f:number)=>a.rects.filter(r=>
    r.color===TRAIL_WOOL&&r.x>=x0*TILE&&r.x<x1*TILE&&r.y>=f*TILE-26&&r.y<f*TILE);
  expect(wool(164,168,28)).toHaveLength(4);expect(wool(126,130,43)).toHaveLength(4);
  expect(a.rects.some(r=>r.color===TRAIL_REST&&Math.abs(r.x-171.5*TILE)<26&&r.y<28*TILE)).toBe(true);
  expect(a.rects.some(r=>r.color===TRAIL_SEEDHEAD)).toBe(true);
  expect(p.ents.filter(e=>e instanceof Sheep)).toHaveLength(2);
  const lamb=p.ents.find((e):e is Lamb=>e instanceof Lamb)!;
  expect(lamb.id).toBe('trail');expect(lamb.y+lamb.h).toBe((A.lamb[1]+1)*TILE);
  expect(p.save.flags[ASHT_TRAIL_LAMB]).toBeUndefined();
  const [l,t,r,b]=A.veil;
  const masked=a.rects.filter(v=>v.x<(r+1)*TILE&&v.x+v.w>l*TILE&&v.y<(b+1)*TILE&&v.y+v.h>t*TILE);
  expect(masked).toContainEqual({x:l*TILE,y:t*TILE,w:(r-l+1)*TILE,h:(b-t+1)*TILE,color:TRAIL_BLIND_BACK});
  expect(masked.every(v=>[TRAIL_BLIND_BACK,'#3b2d21','#372a20'].includes(v.color))).toBe(true);
});

test('from the live Pier neither a trail preview nor a map secret marker nor a visual landmark advertises the false face',()=>{
  const {p}=load('l_pier',31.75,11),a=active(p),trail=getRoom(ASHT_TRAIL_ROOM)!;
  const [x,t,b]=A.pier;
  for(let y=t;y<=b;y++)expect(p.map.get(x,y)).toBe(T.FAKE);
  expect(previewOpenings(p.def,trail,0,0)).toEqual([]);
  expect(previewOpenings(trail,p.def,6,1)).toEqual([]);
  const adj=(p as unknown as {adjacent?:AdjacentCells}).adjacent;
  const peek=frame();
  adj?.update(false,p.save.visited,()=>true,22*TILE,0,28*TILE,15*TILE,31.75*TILE,10*TILE);
  adj?.draw(peek.canvas,22*TILE,0);
  expect(peek.drawImage).not.toHaveBeenCalled();
  expect(a.rects.some(r=>[TRAIL_WOOL,TRAIL_WATTLE,TRAIL_BLIND_BACK,TRAIL_SOCKET].includes(r.color))).toBe(false);
  expect(p.save.visited).not.toContain(ASHT_TRAIL_ROOM);
  expect(p.save.collected).not.toContain(ASHT_TRAIL_SECRET);
  expect(roomInfos().get(ASHT_TRAIL_ROOM)?.hintedSecrets).toEqual([]);
  try{
    putRoom(makeAshtTrail(false));
    expect(active(load().p).rects.some(r=>r.color===TRAIL_BLIND_BACK)).toBe(false);
  }finally{putRoom(trail);}
});

test.each([['ru','text'],['tg','textTg'],['en','textEn']] as const)('the native %s note has no arrow and genuine lamb rescue has localized feedback without advancing Umed', (lang,key)=>{
  const j=load(ASHT_TRAIL_ROOM,168.5,28,lang);
  const sign=j.p.ents.find((e):e is Sign=>e instanceof Sign)!;
  expect(sign.text).toBe(ASHT_TRAIL_FIELD_NOTE[key]);expect(sign.dir).toBeNull();
  j.tick(5);
  expect(sign.show).toBeGreaterThan(0);
  const k=load(ASHT_TRAIL_ROOM,119.5,43,lang);
  k.tick(5);
  expect(k.p.save.flags[ASHT_TRAIL_LAMB]).toBeUndefined();
  for(let time=0;time<40&&!k.p.save.flags[ASHT_TRAIL_LAMB];time++)k.tick(1,'left');
  expect(k.p.save.flags[ASHT_TRAIL_LAMB]).toBe(1);
  expect(k.p.toast?.text).toBe(ashtTrailLambNote(lang,1,LAMB_IDS.length));
  expect(k.p.save.flags['q:asht_water']).toBeUndefined();
  if(lang==='en'){
    const has=(j:ReturnType<typeof load>)=>active(j.p).rects.some(r=>r.color===TRAIL_SOCKET);
    try{
      expect(has(load(ASHT_TRAIL_ROOM,168.5,28,lang,true))).toBe(false);
      mode.atlas=true;expect(has(load())).toBe(false);mode.atlas=false;
      mode.expedition=false;expect(has(load())).toBe(false);
    }finally{mode.atlas=false;mode.expedition=true;}
  }
});
