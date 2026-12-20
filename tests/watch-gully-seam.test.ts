import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Play } from '../src/game/play';
import { Player } from '../src/game/player';
import { gateOpen } from '../src/game/entities/mech';
import { iceGullyCheckpoint, makeIceGully } from '../src/world/expedition-ice-gully';
import { makeWatchBoard, watchBoardCheckpoint } from '../src/world/expedition-watch-board';
import { TURN_REAR_FLAG } from '../src/world/expedition-turn-platform';
import { WATCH_ROUTE as W } from '../src/world/pamir-watch-route';
import { previewOpenings } from '../src/world/preview-passages';
import { parseRoom, type RoomDef } from '../src/world/room';
import { WATCH_GULLY_ENTER, WATCH_GULLY_RETURN, watchGullyPasses, watchGullyRule } from '../src/world/watch-gully-seam';
import { mask, run, TestHost } from './helpers';

const mock=vi.hoisted(()=>({at:vi.fn()}));
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/world/world',async original=>({...await original<Record<string,unknown>>(),roomAtCell:mock.at}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,key)=>key===Symbol.toPrimitive?()=>0:key==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

const closed=makeWatchBoard(true,false),board=makeWatchBoard(true,true);
const gully=makeIceGully(true,false);
const flags=(values:Record<string,number>)=>(key:string)=>(values[key]??0)>0;

test('exact paired apertures advertise one directed rule each; the unbuilt and Classic edges advertise none',()=>{
  const fromBoard=previewOpenings(board,gully,-1,1),fromGully=previewOpenings(gully,board,4,0);
  expect(fromBoard.map(o=>o.gates)).toEqual(Array.from({length:4},()=>[WATCH_GULLY_ENTER]));
  expect(fromGully.map(o=>o.gates)).toEqual(Array.from({length:4},()=>[WATCH_GULLY_RETURN]));
  expect(previewOpenings(closed,gully,-1,1)).toEqual([]);
  expect(previewOpenings(board,makeIceGully(false,false),-1,1)).toEqual([]);
  expect(watchGullyRule({...board,footprint:undefined},gully,'l',25)).toBeNull();
  expect(watchGullyRule({...board,ents:[]},{...gully,ents:[]},'l',25)).toBeNull();
  expect(watchGullyRule(board,gully,'r',25)).toBeNull();
  expect(watchGullyRule(board,gully,'l',22)).toBeNull();
  expect(watchGullyRule(board,{...gully,y:gully.y+1},'l',25)).toBeNull();
});

test('the same saved proof opens preview and native seam without treating "ready" or negative flags as clear',()=>{
  for(const [values,enter,ret] of [
    [{},false,false],
    [{[TURN_REAR_FLAG]:1},true,false],
    [{[W.clear]:1},true,true],
    [{[W.clear]:1,[TURN_REAR_FLAG]:1},true,true],
    [{[W.clear]:-1,[W.ready]:1,[W.call]:1},false,false],
    [{[TURN_REAR_FLAG]:1,[W.clear]:-1},true,false],
  ] as const){
    expect(watchGullyPasses(WATCH_GULLY_ENTER,flags(values))).toBe(enter);
    expect(watchGullyPasses(WATCH_GULLY_RETURN,flags(values))).toBe(ret);
    const play={save:{flags:values}} as Play;
    expect(gateOpen(play,WATCH_GULLY_ENTER)).toBe(enter);
    expect(gateOpen(play,WATCH_GULLY_RETURN)).toBe(ret);
  }
});

function nativeCross(from:RoomDef,to:RoomDef,values:Record<string,number>,west:boolean){
  mock.at.mockImplementation((wx:number,wy:number)=>
    wx===to.x+(west?to.w-1:0)&&wy===(west?gully.y:board.y+1)?to:undefined);
  const player=new Player(),map=parseRoom(from).map,host=new TestHost(map,[]);
  const loadRoom=vi.fn((id:string,entry:{x:number;y:number})=>{
    expect(id).toBe(to.id);
    const target=parseRoom(to).map;
    expect(target.solidRect(entry.x,entry.y,player.body.w,player.body.h)).toBe(false);
    player.place(entry.x,entry.y);
  });
  const scene={def:from,player,map,save:{flags:values},lockedDoors:false,loadRoom};
  const start=west?1.5:118.5,floor=west?28:11;
  player.place(start*TILE-player.body.w/2,floor*TILE-player.body.h);
  for(let i=0;i<45;i++){
    const oldX=player.cx,oldY=player.cy;
    run(player,host,1,()=>mask(west?'left':'right'));
    // Exercise the actual Play boundary handler after a real Player input
    // frame. Only scene loading is isolated; its computed arrival is checked.
    Reflect.get(Play.prototype,'checkExit').call(scene,oldX,oldY);
    if(loadRoom.mock.calls.length)break;
  }
  return {player,loadRoom,scene};
}

test('live Player motion enters on the rear proof alone but cannot leave Gully east before the pin',()=>{
  expect(nativeCross(board,gully,{},true).loadRoom).not.toHaveBeenCalled();
  expect(nativeCross(board,gully,{[TURN_REAR_FLAG]:1},true).loadRoom).toHaveBeenCalledTimes(1);
  const denied=nativeCross(gully,board,{[TURN_REAR_FLAG]:1},false);
  expect(denied.loadRoom).not.toHaveBeenCalled();
  expect(denied.player.cx).toBeLessThan(gully.w*30*TILE);
  expect(denied.player.bottom).toBe(11*TILE);
  expect(nativeCross(gully,board,{[W.clear]:1},false).loadRoom).toHaveBeenCalledTimes(1);
  expect(nativeCross(board,gully,{[W.clear]:1},true).loadRoom).toHaveBeenCalledTimes(1);
});


test('an imported Board or Gully without Pogo and clear cannot loop back into the locked return',()=>{
  const old={flags:{'sogd_public:open':1,fann_echo_addressed:1,[TURN_REAR_FLAG]:1,
    'design:lift':1,'design:west':1,'design:net':1},bosses:['dark'],abilities:['wall','swim','double']};
  expect(watchBoardCheckpoint(old)).toBe('v_foot');
  expect(iceGullyCheckpoint(old)).toBe('v_foot');
  expect(iceGullyCheckpoint({...old,flags:{...old.flags,[W.clear]:1}})).toBe('p_watch_gully');
  expect(iceGullyCheckpoint({...old,abilities:[...old.abilities,'pogo']})).toBe('p_watch_gully');
});
