import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Hopper} from '../src/game/entities/enemies';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave} from '../src/game/save';
import {mix} from '../src/gfx/canvas';
import {POPLARS_POCKET_BACK,POPLARS_ROOTS,POPLARS_TREES,POPLAR_MUD_COLOR} from '../src/gfx/expedition-tugai-poplars';
import {paintScenery,type SceneGlow,type ScenePlan} from '../src/gfx/scenery';
import {TUGAI_POPLARS_LAYOUT as L,TUGAI_POPLAR_PURSES} from '../src/world/tugai-poplar-route';
import {getRoom,putRoom} from '../src/world/world';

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

function load(room='t_poplars',rush=false){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'en'}} as unknown as Game;
  const p=new Play(game,newSave(),-1);
  if(rush)p.rush={i:0,time:0,done:false,arenas:[],cfg:{foe:'',diff:'',hp:5,amulets:[]},official:false};
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>{},hintOnce:()=>{}});
  p.loadRoom(room,{x:75*TILE,y:40});
  const art=(p as unknown as {scenery:ScenePlan}).scenery;
  const liquid=(p as unknown as {liquids:{light:string;foam:string}}).liquids;
  return {p,art,liquid};
}
function paint(plan:ScenePlan){
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[],glows:SceneGlow[]=[];
  let balance=0;
  const c={fillStyle:'',strokeStyle:'',lineWidth:1,beginPath(){},moveTo(){},lineTo(){},stroke(){},closePath(){},fill(){},
    save(){balance++;},restore(){balance--;},fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});}};
  paintScenery(c as unknown as CanvasRenderingContext2D,plan,glows);
  return {rects,glows,balance:()=>balance};
}

test('real Poplar load mounts every selected board to true rock and only backs the fake pocket without a trail or light',()=>{
  const j=load(),a=paint(j.art);expect(j.p.def.id).toBe('t_poplars');
  expect(a.balance()).toBe(0);expect(a.glows).toEqual([]);
  for(const [x,f,rock,y] of POPLARS_ROOTS){
    expect(j.p.map.get(x,f)).toBe(T.ONEWAY);
    expect(j.p.map.get(rock,y)).toBe(T.SOLID);
    const loc=(x+.5)*TILE-6,py=f*TILE+3;
    expect(a.rects.some(r=>r.x===loc&&r.y===py&&r.color==='#867454')).toBe(true);
  }
  for(const [x,f] of POPLARS_TREES){
    expect(j.p.map.get(x,f)).toBe(T.SOLID);
    expect(a.rects.some(r=>r.color==='#453b32'&&Math.abs(r.x-(x+.5)*TILE)<8&&r.y+r.h>=f*TILE-3)).toBe(true);
  }
  expect(a.rects.some(r=>r.color==='#8c7350')).toBe(true);
  expect(a.rects.some(r=>r.color==='#655848')).toBe(true);
  expect(j.p.save.collected).toEqual([]);
  const [l,t,r,b]=L.blind;
  expect(TUGAI_POPLAR_PURSES.every(p=>p.x>=l&&p.x<=r&&p.y>=t&&p.y<=b)).toBe(true);
  for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)expect(j.p.map.get(x,y)).toBe(T.FAKE);
  const back=a.rects.filter(p=>p.color===POPLARS_POCKET_BACK);
  expect(back).toEqual([{x:l*TILE,y:t*TILE,w:(r-l+1)*TILE,h:(b-t+1)*TILE,color:POPLARS_POCKET_BACK}]);
  const west=a.rects.filter(p=>p.x<=26*TILE);
  expect(west.every(p=>p.x>=l*TILE&&p.x+p.w<=(r+1)*TILE&&p.y>=t*TILE&&p.y+p.h<=(b+1)*TILE)).toBe(true);
  expect(west.every(p=>[POPLARS_POCKET_BACK,'#413429','#372c22','#3f3324'].includes(p.color))).toBe(true);
  expect(j.p.ents.filter(e=>e instanceof Hopper)).toHaveLength(1);
});

test('the selected native liquid is shallow silt only in live Poplars, with wet cells and dry recovery unaltered',()=>{
  const r=getRoom('t_poplars')!;
  const j=load(),[l,h,y]=L.mud;
  const rgb=(color:string)=>mix(color,'#ffffff',.65);
  expect(j.liquid.light).toBe(rgb(POPLAR_MUD_COLOR));expect(j.liquid.light).not.toBe(rgb(j.p.zone.water));
  for(let x=l;x<=h;x++){
    expect(j.p.map.get(x,y-1)).toBe(T.EMPTY);
    expect(j.p.map.get(x,y)).toBe(T.WATER);
    expect(j.p.map.get(x,y+1)).toBe(T.SOLID);
  }
  expect(j.p.map.get(54,30)).toBe(T.SOLID);expect(j.p.map.get(55,28)).toBe(T.SOLID);
  const dull=paint(j.art).rects.filter(p=>p.color==='#7c6954'||p.color==='#6e614e');
  expect(dull).toHaveLength(3*(h-l+1));
  expect(dull.every(r=>r.x>=l*TILE&&r.x+r.w<=(h+1)*TILE&&Math.abs(r.y-y*TILE)<=4)).toBe(true);
  const fallback=()=>{
    for(const k of [load('t_poplars',true),load('t_reeds')]){
      expect(k.liquid.light).toBe(rgb(k.p.zone.water));
      expect(k.art?.architecture).not.toBe(j.art.architecture);
    }
  };
  try{
    fallback();
    mode.atlas=true;expect(load().liquid.light).toBe(rgb(j.p.zone.water));mode.atlas=false;
    putRoom({...r,x:r.x+200});expect(load().liquid.light).toBe(rgb(j.p.zone.water));
    mode.expedition=false;expect(load().liquid.light).toBe(rgb(j.p.zone.water));
  }finally{mode.atlas=false;mode.expedition=true;putRoom(r);}
});

test('an unbacked archive or nonfake recess never receives the authored pocket paint',()=>{
  const original=getRoom('t_poplars')!,[l,t]=L.blind;
  try{
    putRoom({...original,rows:original.rows.map((row,y)=>y===t?row.slice(0,l)+'.'+row.slice(l+1):row)});
    expect(paint(load().art).rects.some(p=>p.color===POPLARS_POCKET_BACK)).toBe(false);
  }finally{putRoom(original);}
});
