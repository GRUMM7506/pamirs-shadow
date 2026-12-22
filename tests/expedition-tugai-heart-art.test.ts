import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Albasty} from '../src/game/entities/bosses2';
import {CoinCache,Upgrade} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave} from '../src/game/save';
import type {AdjacentCells} from '../src/gfx/adjacent-cells';
import {mix} from '../src/gfx/canvas';
import {HEART_BLIND_BACK,HEART_DRY_LIP,HEART_LUNGE_TELL,HEART_OXBOW_BRACES,HEART_ROOT_PIN,HEART_ROOTS,HEART_WATER,HEART_WET_MARL}
  from '../src/gfx/expedition-tugai-heart';
import {OXBOW_BLIND_BACK,OXBOW_BOLT,OXBOW_WET_SILT} from '../src/gfx/expedition-tugai-oxbow';
import {paintScenery,type SceneGlow,type ScenePlan} from '../src/gfx/scenery';
import * as tiles from '../src/gfx/tiles';
import {HEART_BANK_NOTE} from '../src/story/expedition-tugai-heart';
import {makeTugaiHeart} from '../src/world/expedition-tugai-heart';
import {TUGAI_HEART_COINS,TUGAI_HEART_LAYOUT as H,TUGAI_HEART_ROOM,TUGAI_HEART_VESSEL} from '../src/world/tugai-heart-route';
import {TUGAI_OXBOW_COINS,TUGAI_OXBOW_ROOM,TUGAI_OXBOW_VESSEL} from '../src/world/tugai-oxbow-route';
import {putRoom} from '../src/world/world';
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

function load(room:string=TUGAI_HEART_ROOM,x=9.5,f=11,rush=false){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'en'},
    fadeTo:(_frames:number,fn:()=>void)=>fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,newSave(),-1),b=p.player.body;
  if(rush)p.rush={i:0,time:0,done:false,arenas:[],cfg:{foe:'',diff:'',hp:5,amulets:[]},official:false};
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>{},hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,{x:x*TILE-b.w/2,y:f*TILE-b.h});
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),p.def.id+' x='+p.player.cx/TILE+' f='+p.player.bottom/TILE).toBe(true);
  };
  return {p,tick,until};
}
function frame(plan?:ScenePlan|null){
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[],glows:SceneGlow[]=[];
  const c={fillStyle:'',strokeStyle:'',globalAlpha:1,globalCompositeOperation:'source-over',
    drawImage:vi.fn(),save(){},restore(){},translate(){},
    beginPath(){},moveTo(){},lineTo(){},stroke(){},closePath(){},fill(){},
    fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});}};
  const canvas=c as unknown as CanvasRenderingContext2D;
  if(plan)paintScenery(canvas,plan,glows);
  return {canvas,drawImage:c.drawImage,rects,glows};
}
function active(p:Play){return frame((p as unknown as {scenery:ScenePlan|null}).scenery);}
function preview(p:Play,camX:number,camY:number,x:number,y:number){
  const a=frame(),receiver=(p as unknown as {adjacent?:AdjacentCells}).adjacent,old=tiles.bakeRoom;
  const call=vi.spyOn(tiles,'bakeRoom').mockImplementation((...args)=>{
    if(args[4])paintScenery(a.canvas,args[4],a.glows);
    return old(...args);
  });
  try{
    receiver?.update(false,p.save.visited,()=>false,camX,camY,32*TILE,18*TILE,x*TILE,y*TILE);
    receiver?.draw(a.canvas,camX,camY);return a;
  }finally{call.mockRestore();}
}
function mounts(p:Play,a:ReturnType<typeof frame>,sockets:readonly (readonly [number,number,number,number])[]){
  for(const [x,f,s,b] of sockets){
    expect(p.map.get(x,f),`board ${x}/${f}`).toBe(T.ONEWAY);
    expect(p.map.get(s,b),`rock ${s}/${b}`).toBe(T.SOLID);
    expect(a.rects).toContainEqual({x:(x+.5)*TILE-6,y:f*TILE+1,w:12,h:3,color:HEART_ROOT_PIN});
  }
}

test('actual Heart plan differentiates safe stone, submerged marl and all grounded traversal roots',()=>{
  const {p}=load(),a=active(p);
  expect(p.def.ents?.find(e=>e.type==='sign')).toMatchObject(HEART_BANK_NOTE);
  expect((p as unknown as {liquids:{light:string}}).liquids.light).toBe(mix(HEART_WATER,'#ffffff',.65));
  mounts(p,a,HEART_ROOTS);
  expect(a.rects.some(r=>r.color===HEART_DRY_LIP&&r.x<4*TILE&&r.y===11*TILE-2)).toBe(true);
  const wet=a.rects.filter(r=>r.color===HEART_WET_MARL);
  expect(wet).toHaveLength(H.pool[2]-H.pool[0]+1);
  for(const r of wet){
    const x=Math.floor(r.x/TILE),y=Math.floor(r.y/TILE);
    expect(p.map.get(x,y)).toBe(T.WATER);
    expect(p.map.get(x,y+1)).toBe(T.SOLID);
    expect(r.x+r.w).toBeLessThan((x+1)*TILE);
  }
  expect(a.glows).toEqual([]);
  const [l,t,r,b]=H.blind;
  const cache=a.rects.filter(v=>v.x<(r+1)*TILE&&v.x+v.w>l*TILE&&v.y<(b+1)*TILE&&v.y+v.h>t*TILE);
  expect(cache).toContainEqual({x:l*TILE,y:t*TILE,w:(r-l+1)*TILE,h:(b-t+1)*TILE,color:HEART_BLIND_BACK});
  expect(cache.every(v=>[HEART_BLIND_BACK,'#2e2a22','#29281f'].includes(v.color))).toBe(true);
});

test('real signed previews show only the mated dry aprons and do not expose either room cache',()=>{
  const oxbow=load(TUGAI_OXBOW_ROOM,116.5,28).p,heart=load().p;
  const both=active(oxbow);
  mounts(oxbow,both,HEART_OXBOW_BRACES);
  expect(both.rects.some(r=>r.color===OXBOW_BOLT)).toBe(true);
  expect(both.rects.some(r=>r.color===OXBOW_BLIND_BACK)).toBe(true);
  const out=preview(heart,-4*TILE,0,.7,9.5),into=preview(oxbow,94*TILE,18*TILE,119.2,26.5);
  for(const scene of [out,into]){
    expect(scene.drawImage).toHaveBeenCalledTimes(1);
    expect(scene.rects.some(r=>r.color===HEART_DRY_LIP)).toBe(true);
    expect(scene.rects.some(r=>[OXBOW_BLIND_BACK,HEART_BLIND_BACK,HEART_WET_MARL,OXBOW_WET_SILT].includes(r.color))).toBe(false);
    expect(scene.glows).toEqual([]);
  }
  for(const [p,coin,vessel] of [[heart,TUGAI_HEART_COINS,TUGAI_HEART_VESSEL],[oxbow,TUGAI_OXBOW_COINS,TUGAI_OXBOW_VESSEL]] as const){
    const outside=frame(),add=vi.spyOn(p.lightLayer,'add');
    const c=p.ents.find((e):e is CoinCache=>e instanceof CoinCache&&e.key===coin);
    const v=p.ents.find((e):e is Upgrade=>e instanceof Upgrade&&e.key===vessel);
    expect(c).toBeDefined();expect(v).toBeDefined();
    for(const reward of [c!,v!]){reward.render(outside.canvas,p,reward.x,reward.y);reward.lights(p);}
    expect(outside.drawImage).not.toHaveBeenCalled();expect(outside.rects).toEqual([]);expect(add).not.toHaveBeenCalled();
  }
  try{
    putRoom(makeTugaiHeart(false));
    const sealed=load(TUGAI_OXBOW_ROOM,116.5,28).p;
    expect(preview(sealed,94*TILE,18*TILE,119.2,26.5).drawImage).not.toHaveBeenCalled();
    expect(active(sealed).rects.some(r=>r.color===HEART_ROOT_PIN)).toBe(false);
  }finally{putRoom(heart.def);}
});

test('native wind-up alone paints the committed airborne lunge cue; no scratch on the dry bank or during the strike',()=>{
  const j=load(TUGAI_OXBOW_ROOM,116.5,28);
  j.until(()=>j.p.def.id===TUGAI_HEART_ROOM,100,'right');j.tick(8);
  const boss=j.p.ents.find((e):e is Albasty=>e instanceof Albasty)!;
  const cues=()=>{
    const a=frame();boss.renderFx(a.canvas,j.p,0,0);return a.rects.filter(r=>r.color===HEART_LUNGE_TELL);
  };
  expect(boss.awake).toBe(false);expect(cues()).toEqual([]);
  j.until(()=>boss.awake,520,'right');j.tick(2);
  expect(boss.introT).toBeGreaterThan(0);expect(cues()).toEqual([]);
  j.until(()=>boss.state===1&&boss.stateT>=16&&boss.windup>0,380);
  const warning=cues();expect(warning.length).toBeGreaterThan(0);
  for(const r of warning){
    expect(r.y).toBeLessThan(H.lane[2]*TILE);
    expect(j.p.map.at(r.x,r.y)).toBe(T.EMPTY);
  }
  expect(boss.touchDamage).toBe(0);
  j.until(()=>boss.state===1&&boss.stateT>=34,36);
  expect(boss.touchDamage).toBe(1);expect(cues()).toEqual([]);
  const noArt=(p:Play)=>expect(active(p).rects.some(r=>[HEART_BLIND_BACK,HEART_ROOT_PIN,HEART_WET_MARL].includes(r.color))).toBe(false);
  try{
    noArt(load(TUGAI_HEART_ROOM,9.5,11,true).p);
    mode.atlas=true;noArt(load().p);mode.atlas=false;
    mode.expedition=false;noArt(load().p);
  }finally{mode.atlas=false;mode.expedition=true;}
});
