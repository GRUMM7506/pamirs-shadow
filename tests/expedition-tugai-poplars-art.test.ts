import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Hopper} from '../src/game/entities/enemies';
import {CoinCache} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave} from '../src/game/save';
import type {AdjacentCells} from '../src/gfx/adjacent-cells';
import {mix} from '../src/gfx/canvas';
import {DEN_BARK,DEN_CHURN_SILT,DEN_FIGHT_ROOTS,DEN_ROOT_RIM,GROVE_DEN_ROOTS} from '../src/gfx/expedition-tugai-den';
import {POPLARS_DEN_CROWN_ROOTS,POPLARS_POCKET_BACK,POPLARS_ROOTS,POPLARS_TREES,POPLAR_MUD_COLOR} from '../src/gfx/expedition-tugai-poplars';
import {paintScenery,type SceneGlow,type ScenePlan} from '../src/gfx/scenery';
import * as tiles from '../src/gfx/tiles';
import {makeTugaiDen} from '../src/world/expedition-tugai-den';
import {makeTugaiPoplars} from '../src/world/expedition-tugai-poplars';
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

function load(room='t_poplars',rush=false,x=75*TILE,y=40){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'en'}} as unknown as Game;
  const p=new Play(game,newSave(),-1);
  if(rush)p.rush={i:0,time:0,done:false,arenas:[],cfg:{foe:'',diff:'',hp:5,amulets:[]},official:false};
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>{},hintOnce:()=>{}});
  p.loadRoom(room,{x,y});
  const art=(p as unknown as {scenery:ScenePlan}).scenery;
  const liquid=(p as unknown as {liquids:{light:string;foam:string}}).liquids;
  return {p,art,liquid};
}
function paint(plan?:ScenePlan){
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[],glows:SceneGlow[]=[];
  let balance=0;
  const c={fillStyle:'',strokeStyle:'',lineWidth:1,beginPath(){},moveTo(){},lineTo(){},stroke(){},closePath(){},fill(){},translate(){},drawImage:vi.fn(),
    save(){balance++;},restore(){balance--;},fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});}};
  const canvas=c as unknown as CanvasRenderingContext2D;
  if(plan)paintScenery(canvas,plan,glows);
  return {canvas,drawImage:c.drawImage,rects,glows,balance:()=>balance};
}

test('real Poplar load mounts every selected board to true rock and only backs the fake pocket without a trail or light',()=>{
  const j=load(),a=paint(j.art);expect(j.p.def.id).toBe('t_poplars');
  expect(a.balance()).toBe(0);expect(a.glows).toEqual([]);
  expect(j.p.map.get(37,19)).toBe(T.EMPTY); // the newly opened crown
  const liveRoots=POPLARS_ROOTS.map(k=>POPLARS_DEN_CROWN_ROOTS.find(([x,f])=>x===k[0]&&f===k[1])??k);
  for(const [x,f,rock,y] of liveRoots){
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
  const cache=west.filter(p=>p.x>=(l*TILE));
  expect(cache.every(p=>p.x+p.w<=(r+1)*TILE&&p.y>=t*TILE&&p.y+p.h<=(b+1)*TILE)).toBe(true);
  expect(cache.every(p=>[POPLARS_POCKET_BACK,'#413429','#372c22','#3f3324'].includes(p.color))).toBe(true);
  const receiving=west.filter(p=>p.x<l*TILE);
  expect(receiving.length).toBeGreaterThan(0);
  // Only the two ties under the new f25 lip and the dry bank reeds (which rise above f23).
  expect(receiving.every(p=>p.x>=0&&p.x+p.w<=12*TILE&&p.y>=21*TILE&&p.y+p.h<=29*TILE)).toBe(true);
  expect(receiving.every(p=>[DEN_BARK,DEN_ROOT_RIM,'#403d32','#85834f','#616b49','#8c7350'].includes(p.color))).toBe(true);
  expect(j.p.ents.filter(e=>e instanceof Hopper)).toHaveLength(1);
  const hidden=j.p.ents.filter((e):e is CoinCache=>e instanceof CoinCache&&TUGAI_POPLAR_PURSES.some(k=>k.key===e.key));
  expect(hidden).toHaveLength(2);
  const add=vi.spyOn(j.p.lightLayer,'add'),outside=paint();
  for(const purse of hidden){purse.render(outside.canvas,j.p,purse.x,purse.y);purse.lights(j.p);}
  expect(add).not.toHaveBeenCalled();expect(outside.drawImage).not.toHaveBeenCalled();expect(outside.rects).toEqual([]);
  const original=j.p.def;
  try{
    putRoom(makeTugaiPoplars(true,true,false));
    const archived=load(),sealed=paint(archived.art);
    expect(archived.p.map.get(37,19)).toBe(T.SOLID);
    expect(sealed.rects.filter(p=>p.x<=26*TILE)).toEqual(cache); // identical protected pocket
    for(const [x,f] of POPLARS_DEN_CROWN_ROOTS){
      const originalBolt={x:Math.round(37.97*TILE)-3,y:Math.round(19.42*TILE)-2,w:6,h:5,color:'#706652'};
      expect(sealed.rects).toContainEqual(originalBolt);
      expect(sealed.rects.some(q=>q.x===(x+.5)*TILE-6&&q.y===f*TILE+3&&q.color==='#867454')).toBe(true);
    }
  }finally{putRoom(original);}
});

test('the two moved crown sockets and both true neighbouring previews carry their real grounded boards',()=>{
  function preview(p:Play,camX:number,camY:number,x:number,y:number){
    const a=paint(),adj=(p as unknown as {adjacent?:AdjacentCells}).adjacent,original=tiles.bakeRoom;
    const bake=vi.spyOn(tiles,'bakeRoom').mockImplementation((...args)=>{
      if(args[4])paintScenery(a.canvas,args[4],a.glows);
      return original(...args);
    });
    try{
      adj?.update(false,p.save.visited,()=>false,camX,camY,32*TILE,16*TILE,x*TILE,y*TILE);
      adj?.draw(a.canvas,camX,camY);
      return a;
    }finally{bake.mockRestore();}
  }

  const grove=load(),shared=paint(grove.art);
  for(const [x,f,rock,y] of POPLARS_DEN_CROWN_ROOTS){
    expect(grove.p.map.get(x,f)).toBe(T.ONEWAY);
    expect(grove.p.map.get(rock,y)).toBe(T.SOLID);
    expect(shared.rects).toContainEqual({x:Math.round((rock+.97)*TILE)-3,
      y:Math.round((y+(y===f?.8:.42))*TILE)-2,w:6,h:5,color:'#706652'});
  }
  for(const [x,f,rock,y] of GROVE_DEN_ROOTS){
    expect(grove.p.map.get(x,f)).toBe(T.ONEWAY);
    expect(grove.p.map.get(rock,y)).toBe(T.SOLID);
  }
  const den=load('t_den',false,85*TILE,10*TILE),arena=paint(den.art);
  for(const [x,f,rock,y] of DEN_FIGHT_ROOTS){
    expect(den.p.map.get(x,f)).toBe(T.ONEWAY);
    expect(den.p.map.get(rock,y)).toBe(T.SOLID);
    expect(arena.rects).toContainEqual({x:(x+.5)*TILE-5,y:f*TILE+1,w:11,h:3,color:DEN_ROOT_RIM});
  }
  const intoDen=preview(grove.p,-4*TILE,17*TILE,.7,26.5);
  expect(intoDen.drawImage).toHaveBeenCalledTimes(1);
  expect(intoDen.rects.some(r=>r.color===DEN_BARK)).toBe(true);
  expect(intoDen.rects.some(r=>r.color===DEN_CHURN_SILT)).toBe(false);
  const intoGrove=preview(den.p,62*TILE,0,89.2,9.5);
  expect(intoGrove.drawImage).toHaveBeenCalledTimes(1);
  expect(intoGrove.rects.filter(r=>r.w===11&&r.color===DEN_ROOT_RIM)).toHaveLength(2);
  expect(intoGrove.rects.some(r=>r.color===POPLARS_POCKET_BACK)).toBe(false);
  try{
    putRoom(makeTugaiDen(false));
    const sealed=preview(load().p,-4*TILE,17*TILE,.7,26.5);
    expect(sealed.drawImage).not.toHaveBeenCalled();
    expect(sealed.rects).toEqual([]);
  }finally{putRoom(den.p.def);}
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
