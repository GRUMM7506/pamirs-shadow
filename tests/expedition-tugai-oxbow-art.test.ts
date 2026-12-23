import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {CoinCache,Upgrade} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave} from '../src/game/save';
import type {AdjacentCells} from '../src/gfx/adjacent-cells';
import {mix} from '../src/gfx/canvas';
import {DEN_ROOT_RIM} from '../src/gfx/expedition-tugai-den';
import {GROVE_OXBOW_ROOTS,OXBOW_AIR_ROOT,OXBOW_BEND_ROOTS,OXBOW_BLIND_BACK,OXBOW_BOLT,
  OXBOW_DRY_CLAY,OXBOW_ROOF_ROOTS,OXBOW_WATER,OXBOW_WET_SILT} from '../src/gfx/expedition-tugai-oxbow';
import {drawWillowPoolRipples, willowArchitecture} from '../src/gfx/expedition-willow';
import {POPLARS_POCKET_BACK} from '../src/gfx/expedition-tugai-poplars';
import {paintScenery,type SceneGlow,type ScenePlan} from '../src/gfx/scenery';
import * as tiles from '../src/gfx/tiles';
import {OXBOW_BANK_NOTE} from '../src/story/expedition-tugai-oxbow';
import {makeWillow} from '../src/world/expedition-willow';
import {WILLOW_LAYOUT as W} from '../src/world/willow-route';
import {makeTugaiOxbow} from '../src/world/expedition-tugai-oxbow';
import {TUGAI_OXBOW_COINS,TUGAI_OXBOW_LAYOUT as O,TUGAI_OXBOW_ROOM,TUGAI_OXBOW_VESSEL} from '../src/world/tugai-oxbow-route';
import {TUGAI_POPLARS_ROOM} from '../src/world/tugai-poplar-route';
import {putRoom} from '../src/world/world';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly w:number,readonly h:number){this.data=new Uint8ClampedArray(w*h*4);}
  };
});

function load(room:string=TUGAI_OXBOW_ROOM,x=19.5,f=26,rush=false){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'en'}} as unknown as Game;
  const p=new Play(game,newSave(),-1),b=p.player.body;
  if(rush)p.rush={i:0,time:0,done:false,arenas:[],cfg:{foe:'',diff:'',hp:5,amulets:[]},official:false};
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>{},hintOnce:()=>{}});
  p.loadRoom(room,{x:x*TILE-b.w/2,y:f*TILE-b.h});
  return p;
}
function frame(plan?:ScenePlan|null){
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[],glows:SceneGlow[]=[];
  const c={fillStyle:'',strokeStyle:'',drawImage:vi.fn(),save(){},restore(){},translate(){},
    beginPath(){},moveTo(){},lineTo(){},stroke(){},closePath(){},fill(){},rect(){},clip(){},
    fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});}};
  const canvas=c as unknown as CanvasRenderingContext2D;
  if(plan)paintScenery(canvas,plan,glows);
  return {canvas,drawImage:c.drawImage,rects,glows};
}
function active(p:Play){return frame((p as unknown as {scenery:ScenePlan|null}).scenery);}
function preview(p:Play,camY:number,x:number,y:number){
  const a=frame(),receiver=(p as unknown as {adjacent?:AdjacentCells}).adjacent,old=tiles.bakeRoom;
  const bake=vi.spyOn(tiles,'bakeRoom').mockImplementation((...args)=>{
    if(args[4])paintScenery(a.canvas,args[4],a.glows);
    return old(...args);
  });
  try{
    receiver?.update(false,p.save.visited,()=>false,0,camY,65*TILE,18*TILE,x*TILE,y*TILE);
    receiver?.draw(a.canvas,0,camY);
    return a;
  }finally{bake.mockRestore();}
}
function anchors(p:Play,a:ReturnType<typeof frame>,sites:readonly (readonly [number,number,number,number])[]){
  for(const [x,f,s,b] of sites){
    expect(p.map.get(x,f),`tread ${x}/${f}`).toBe(T.ONEWAY);
    expect(p.map.get(s,b),`socket ${s}/${b}`).toBe(T.SOLID);
    expect(a.rects).toContainEqual({x:(x+.5)*TILE-5,y:f*TILE+2,w:10,h:3,color:OXBOW_BOLT});
  }
}

test('actual Play scene reads dry high return, wet bed and sheltered air as different grounded surfaces',()=>{
  const p=load(),a=active(p);
  expect(p.def.id).toBe(TUGAI_OXBOW_ROOM);
  expect(p.def.ents?.find(e=>e.type==='sign')).toMatchObject(OXBOW_BANK_NOTE);
  anchors(p,a,[...OXBOW_ROOF_ROOTS,...OXBOW_BEND_ROOTS]);
  const liquids=(p as unknown as {liquids:{light:string}}).liquids;
  expect(liquids.light).toBe(mix(OXBOW_WATER,'#ffffff',.65));
  expect(a.glows).toEqual([]);
  expect(a.rects.some(r=>r.color===OXBOW_DRY_CLAY)).toBe(true);
  const silt=a.rects.filter(r=>r.color===OXBOW_WET_SILT);
  expect(silt.length).toBeGreaterThan(20);
  for(const r of silt){
    const x=Math.floor(r.x/TILE),y=Math.floor(r.y/TILE);
    expect(p.map.get(x,y)).toBe(T.WATER);
    expect(p.map.get(x,y+1)).toBe(T.SOLID);
    expect(r.x+r.w).toBeLessThan((x+1)*TILE);
  }
  const [l,t,r,b]=O.air;
  const refuge=a.rects.filter(p=>p.color===OXBOW_AIR_ROOT);
  expect(refuge.length).toBeGreaterThan(0);
  // A dry edge root can sink one pixel into its actual stone socket; it cannot cross into water.
  for(const root of refuge){
    expect(root.x>=l*TILE&&root.x+root.w<=(r+1)*TILE&&root.y>=t*TILE&&root.y<(b+1)*TILE).toBe(true);
    expect(root.y+root.h).toBeLessThanOrEqual((b+1)*TILE+1);
    expect(p.map.get(Math.floor(root.x/TILE),b+1)).toBe(T.SOLID);
  }
  for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
    expect(p.map.get(x,y)).toBe(T.EMPTY);
    expect(p.current((x+.5)*TILE,(y+.5)*TILE)).toBe(0);
  }
  const [hx,ht,hb]=O.heart;
  for(let y=ht;y<=hb;y++)expect(p.map.get(hx,y)).toBe(T.EMPTY); // the newly authored paired Heart entrance
  try{
    putRoom(makeTugaiOxbow(true,false));
    const sealed=load();
    for(let y=ht;y<=hb;y++)expect(sealed.map.get(hx,y)).toBe(T.SOLID);
  }finally{putRoom(p.def);}
  const [wl,wr,wy]=O.willow;
  for(let x=wl;x<=wr;x++){
    expect(p.map.get(x,wy)).toBe(T.EMPTY); // the real branch opens only on the linked runtime
    expect(p.map.get(x,W.oxbowBoard[2])).toBe(T.ONEWAY);
  }
  try{
    putRoom(makeTugaiOxbow(true,true,false));
    const standalone=load();
    for(let x=wl;x<=wr;x++)expect(standalone.map.get(x,wy)).toBe(T.SOLID);
  }finally{putRoom(p.def);}
});

test('reciprocal static previews mount only the exposed threshold treads and preserve both old Grove treatments',()=>{
  const grove=load(TUGAI_POPLARS_ROOM,44.5,49),p=load(TUGAI_OXBOW_ROOM,14.5,2);
  const both=active(grove);
  anchors(grove,both,GROVE_OXBOW_ROOTS);
  expect(both.rects.some(r=>r.color===POPLARS_POCKET_BACK)).toBe(true);
  expect(both.rects.some(r=>r.color===DEN_ROOT_RIM)).toBe(true);
  const down=preview(grove,36*TILE,44.5,49);
  const up=preview(p,-4*TILE,14.5,1.4);
  for(const [sample,x,f] of [[down,13,2],[up,43,49]] as const){
    expect(sample.drawImage).toHaveBeenCalledTimes(1);
    expect(sample.rects.filter(r=>r.color===OXBOW_BOLT)).toEqual([{x:(x+.5)*TILE-5,y:f*TILE+2,w:10,h:3,color:OXBOW_BOLT}]);
    expect(sample.glows).toEqual([]);
    expect(sample.rects.some(r=>[OXBOW_BLIND_BACK,OXBOW_WET_SILT,POPLARS_POCKET_BACK].includes(r.color))).toBe(false);
  }
  const original=p.def;
  try{
    putRoom(makeTugaiOxbow(false));
    expect(preview(load(TUGAI_POPLARS_ROOM,44.5,49),36*TILE,44.5,49).drawImage).not.toHaveBeenCalled();
    const oldShape=active(load(TUGAI_POPLARS_ROOM,44.5,49));
    expect(oldShape.rects.some(r=>r.color===OXBOW_BOLT)).toBe(false);
    expect(oldShape.rects.some(r=>r.color===POPLARS_POCKET_BACK)).toBe(true);
  }finally{putRoom(original);}
});

test('only exact hidden skin gets matte backing; the old optional items emit no light outside, and no Oxbow art leaks modes',()=>{
  const p=load(),original=p.def,[l,t,r,b]=O.blind;
  const a=active(p);
  expect(a.rects.filter(p=>p.color===OXBOW_BLIND_BACK)).toEqual([
    {x:l*TILE,y:t*TILE,w:(r-l+1)*TILE,h:(b-t+1)*TILE,color:OXBOW_BLIND_BACK},
  ]);
  const itemCanvas=frame(),light=vi.spyOn(p.lightLayer,'add');
  const purse=p.ents.find((e):e is CoinCache=>e instanceof CoinCache&&e.key===TUGAI_OXBOW_COINS);
  const vessel=p.ents.find((e):e is Upgrade=>e instanceof Upgrade&&e.key===TUGAI_OXBOW_VESSEL);
  expect(purse).toBeDefined();expect(vessel).toBeDefined();
  for(const item of [purse!,vessel!]){item.render(itemCanvas.canvas,p,item.x,item.y);item.lights(p);}
  expect(itemCanvas.drawImage).not.toHaveBeenCalled();expect(itemCanvas.rects).toEqual([]);
  expect(light).not.toHaveBeenCalled();
  const noArt=(scene:ReturnType<typeof frame>)=>expect(scene.rects.some(r=>[OXBOW_BLIND_BACK,OXBOW_BOLT,OXBOW_WET_SILT].includes(r.color))).toBe(false);
  try{
    noArt(active(load(TUGAI_OXBOW_ROOM,19.5,26,true)));
    mode.atlas=true;noArt(active(load()));mode.atlas=false;
    mode.expedition=false;noArt(active(load()));mode.expedition=true;
    putRoom({...original,rows:original.rows.map((row,y)=>y===t?row.slice(0,l)+'.'+row.slice(l+1):row)});
    expect(active(load()).rects.some(p=>p.color===OXBOW_BLIND_BACK)).toBe(false);
  }finally{mode.expedition=true;mode.atlas=false;putRoom(original);}
});

test('Willow art marks only actual supported wood and wet cells, not its sealed future face or old Oxbow cache',()=>{
  const willow=makeWillow(true,true),oxbow=makeTugaiOxbow(true,true,true);
  const planted=frame(),oldArchive=vi.fn();
  willowArchitecture(willow,willow,undefined,oxbow,oldArchive)?.(planted.canvas,planted.glows);
  expect(oldArchive).not.toHaveBeenCalled();
  expect(planted.rects.some(r=>r.color==='#66634a'&&r.y>23*TILE)).toBe(true); // trunk reaches its dry root
  expect(planted.glows).toEqual([]);
  for(let y=23;y<=27;y++)expect(willow.rows[y]?.[0]).toBe('#');
  const dry=frame();
  const dryRows=willow.rows.map((r,y)=>y===W.shallows[1]?r.replaceAll('~','.'):r);
  drawWillowPoolRipples(dry.canvas,{...willow,rows:dryRows},0,0,12);
  expect(dry.rects).toEqual([]);
  const wet=frame();
  drawWillowPoolRipples(wet.canvas,willow,0,0,12);
  expect(wet.rects.length).toBeGreaterThan(0);
  expect(wet.rects.every(r=>willow.rows[Math.floor(r.y/TILE)]?.[Math.floor(r.x/TILE)]==='~')).toBe(true);

  const apron=frame(),base=vi.fn();
  willowArchitecture(oxbow,willow,undefined,oxbow,base)?.(apron.canvas,apron.glows);
  expect(base).toHaveBeenCalledOnce();
  expect(apron.rects.some(r=>r.color==='#827252'&&r.y>46*TILE)).toBe(true);
  expect(apron.rects.every(r=>r.x+r.w<109*TILE)).toBe(true);
  expect(apron.glows).toEqual([]);
  const sealed=frame(),closedOxbow=makeTugaiOxbow(true,true,false);
  willowArchitecture(closedOxbow,willow,undefined,closedOxbow,base)?.(sealed.canvas,sealed.glows);
  expect(sealed.rects).toEqual([]);
});
