import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave} from '../src/game/save';
import {CAMP_MIRE_KNEES} from '../src/gfx/expedition-tugai-swamp';
import {paintScenery,type SceneGlow,type ScenePlan} from '../src/gfx/scenery';
import {makeTugaiCamp} from '../src/world/expedition-tugai-camp';
import {makeTugaiSwamp} from '../src/world/expedition-tugai-swamp';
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

function frame(rush=false){
  const game={input:new Input(),settings:{shake:false,vibrate:false,lang:'en'}} as unknown as Game;
  const p=new Play(game,newSave(),-1);
  if(rush)p.rush={i:0,time:0,done:false,arenas:[],cfg:{foe:'',diff:'',hp:5,amulets:[]},official:false};
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>{},hintOnce:()=>{}});
  p.loadRoom('t_camp',{x:44.5*TILE-p.player.body.w/2,y:49*TILE-p.player.body.h});
  const scene=(p as unknown as {scenery:ScenePlan}).scenery;
  const rects:{x:number;y:number;w:number;h:number;color:string}[]=[],glows:SceneGlow[]=[];
  let balance=0;
  const c={fillStyle:'',drawImage(){},save(){balance++;},restore(){balance--;},
    fillRect(x:number,y:number,w:number,h:number){rects.push({x,y,w,h,color:this.fillStyle});}};
  paintScenery(c as unknown as CanvasRenderingContext2D,scene,glows);
  return {p,scene,glows,rects,bolts:rects.filter(r=>r.color==='#a4916f'),balance};
}

test('actual native Camp plan bolts the isolated Mire stairs to stone without touching the open shaft or old decorations',()=>{
  const camp=getRoom('t_camp')!,mire=getRoom('t_swamp')!;
  try{
    const j=frame();
    expect(j.p.def).toBe(camp);expect(j.balance).toBe(0);
    expect(j.bolts).toHaveLength(4);
    for(const [x,f,rock,y] of CAMP_MIRE_KNEES){
      expect(j.p.map.get(x,f)).toBe(T.ONEWAY);
      expect(j.p.map.get(rock,y)).toBe(T.SOLID);
      expect(j.bolts.some(r=>r.x===(x+.5)*TILE-2&&r.y===f*TILE+3)).toBe(true);
    }
    // The separate Whisper hatch now has real near-side braces. Keep the
    // old Mire painter confined to its distant shaft, and the new paint
    // confined to the actual west collar, not the old camp/NPCs.
    const newCollar=j.rects.filter(r=>r.y<43*TILE);
    expect(newCollar.length).toBeGreaterThan(0);
    expect(newCollar.every(r=>r.x>=12*TILE&&r.x+r.w<=18*TILE&&r.y>=10*TILE&&r.y+r.h<=18*TILE)).toBe(true);
    expect(j.rects.filter(r=>!newCollar.includes(r)).every(r=>r.y>=43*TILE)).toBe(true);
    for(let x=43;x<=46;x++)expect(j.p.map.get(x,50)).toBe(T.EMPTY);
    expect(j.rects.some(r=>r.x+r.w>43*TILE&&r.x<47*TILE&&r.y+r.h>50*TILE)).toBe(false);
    putRoom(makeTugaiSwamp(false,true));
    const unpaired=frame();expect(unpaired.bolts).toEqual([]);
    expect(JSON.stringify(unpaired.scene.items)).toBe(JSON.stringify(j.scene.items));
    expect(unpaired.glows).toEqual(j.glows);
    putRoom(mire);putRoom(makeTugaiCamp(true,true,false));expect(frame().bolts).toEqual([]);
    putRoom(camp);
    expect(frame(true).bolts).toEqual([]);
    mode.atlas=true;expect(frame().bolts).toEqual([]);
    mode.atlas=false;mode.expedition=false;expect(frame().bolts).toEqual([]);
  }finally{mode.atlas=false;mode.expedition=true;putRoom(camp);putRoom(mire);}
});
