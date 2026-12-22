import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {gateOpen} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave} from '../src/game/save';
import type {AdjacentCells} from '../src/gfx/adjacent-cells';
import {FORK_SOCKET} from '../src/gfx/expedition-tugai-fork';
import {paintScenery} from '../src/gfx/scenery';
import * as tiles from '../src/gfx/tiles';
import {makeSurveyLookout,SURVEY_LOOKOUT_ROOM} from '../src/world/expedition-survey-lookout';
import {SURVEY as Q} from '../src/world/tugai-survey';
import {SURVEY_FORK_ROOM} from '../src/world/tugai-survey-fork-route';
import {getRoom,putRoom} from '../src/world/world';
import {run,TestHost} from './helpers';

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

function frame(bridge=1,reeds=1,rush=false){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'en'}} as unknown as Game;
  const save=newSave();save.flags[Q.quest]=1;save.flags[Q.bridge]=1;save.flags[Q.reeds]=1;
  const p=new Play(game,save,-1);
  if(rush)p.rush={i:0,time:0,done:false,arenas:[],cfg:{foe:'',diff:'',hp:5,amulets:[]},official:false};
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>{},hintOnce:()=>{}});
  const b=p.player.body;
  p.loadRoom(SURVEY_FORK_ROOM,{x:14.5*TILE-b.w/2,y:2*TILE-b.h-3});
  run(p.player,new TestHost(p.map),12,()=>0);
  expect(p.player.bottom).toBe(2*TILE);
  expect(p.map.get(13,2)).toBe(T.ONEWAY);
  expect(p.player.onGround).toBe(true);
  save.flags[Q.bridge]=bridge;save.flags[Q.reeds]=reeds;
  const receiver=(p as unknown as {adjacent?:AdjacentCells}).adjacent;
  const art:{x:number;y:number;w:number;h:number;color:string}[]=[],drawImage=vi.fn();
  let frames=0,offsetX=0,offsetY=0;
  const c={fillStyle:'',drawImage,save(){},restore(){},
    translate(x:number,y:number){offsetX=x;offsetY=y;},
    fillRect(x:number,y:number,w:number,h:number){art.push({x,y,w,h,color:this.fillStyle});}};
  const canvas=c as unknown as CanvasRenderingContext2D;
  const original=tiles.bakeRoom;
  const bake=vi.spyOn(tiles,'bakeRoom').mockImplementation((...args)=>{
    frames++;
    if(args[4])paintScenery(canvas,args[4],[]);
    return original(...args);
  });
  try{
    receiver?.update(false,save.visited,f=>gateOpen(p,f),0,-4*TILE,31*TILE,18*TILE,p.player.cx,p.player.cy);
    receiver?.draw(canvas,0,-4*TILE);
  }finally{bake.mockRestore();}
  return {frames,drawImage,art,offsetX,offsetY};
}

test('native Fork preview carries exactly the missing Lookout f66 bracket at the real seam even though the player is on Fork f2',()=>{
  const look=getRoom(SURVEY_LOOKOUT_ROOM)!;
  expect(look.rows[66]?.slice(43,47)).toBe('====');
  expect(look.rows[67]?.[42]).toBe('#');
  expect(look.rows[67]?.slice(43,47)).toBe('....');
  const j=frame();
  expect(j.frames).toBe(1);expect(j.drawImage).toHaveBeenCalledTimes(1);
  expect(j.art.filter(r=>r.color===FORK_SOCKET)).toEqual([{x:43.5*TILE-5,y:66*TILE+2,w:10,h:3,color:FORK_SOCKET}]);
  expect(j.art).toContainEqual({x:Math.round(42.97*TILE)-3,y:Math.round(67.34*TILE)-3,w:6,h:4,color:'#6a604c'});
  expect(j.offsetY).toBeLessThan(0);
  expect(j.art.every(r=>r.y<(68*TILE))).toBe(true);
});

test('the aperture stays dark without either proof; no special apron appears in a sealed variant, Classic, Atlas or Rush',()=>{
  const look=getRoom(SURVEY_LOOKOUT_ROOM)!;
  try{
    for(const [bridge,reeds] of [[0,1],[1,0],[1,-1]] as const){
      const j=frame(bridge,reeds);expect(j.frames).toBe(0);expect(j.art).toEqual([]);
    }
    const rush=frame(1,1,true);expect(rush.art).toEqual([]);
    mode.atlas=true;expect(frame().art).toEqual([]);mode.atlas=false;
    mode.expedition=false;expect(frame().art).toEqual([]);mode.expedition=true;
    putRoom(makeSurveyLookout(true,true,false));expect(frame().art).toEqual([]);
  }finally{mode.atlas=false;mode.expedition=true;putRoom(look);}
});
