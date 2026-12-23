import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {PostCradle} from '../src/game/entities/expedition';
import {Player} from '../src/game/player';
import type {Play} from '../src/game/play';
import {spawnEntity} from '../src/game/spawn';
import {makeReedBundles} from '../src/world/expedition-reed-bundles';
import {SPLIT_LAYOUT as L} from '../src/world/split-route';
import {parseRoom} from '../src/world/room';
import {TestHost} from './helpers';

// Spawn imports shared painters. Body/cage simulation needs no canvas.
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

test.each([
  {label:'upper',layout:L.reedUpper,midFloor:40},
  {label:'lower',layout:L.reedLower,midFloor:72},
])('$label Split return cradle physically carries every rider column across both stops',({layout,midFloor})=>{
  const def=makeReedBundles(true,true);
  const {x,y,w,dy,period}=layout;
  for(let col=x;col<x+w;col++){
    const {map,ents}=parseRoom(def);
    const actor=ents.find(e=>e.type==='platform'&&e.x===x)!;
    const player=new Player(),movement=new TestHost(map,[]);
    const play={map,def,player,time:0} as unknown as Play;
    const cage=spawnEntity(actor,play);
    expect(cage).toBeInstanceOf(PostCradle);
    player.place((col+.5)*TILE-player.body.w/2,y*TILE-player.body.h);
    let crossedMidFloor=false,reachedHigh=false,reachedLowAgain=false;
    // Match Play's real order: player integration, then entity integration.
    // No movement keys, no waypoint repositioning, and no runtime changes to the rails.
    for(let t=1;t<=period+4;t++){
      play.time=t;movement.input.feed(0);player.update(movement);
      cage!.t++;cage!.update(play);
      const p=player.body;
      if(player.bottom!==cage!.y||map.solidRect(p.x,p.y,p.w,p.h))
        throw new Error(`Cradle lost its rider at x=${col}, t=${t}, feet=${player.bottom/TILE}, cage=${cage!.y/TILE}`);
      if(Math.floor((player.bottom-1)/TILE)===midFloor)crossedMidFloor=true;
      if(cage!.y===(y+dy)*TILE)reachedHigh=true;
      if(reachedHigh&&cage!.y===y*TILE)reachedLowAgain=true;
    }
    expect([crossedMidFloor,reachedHigh,reachedLowAgain],`x=${col}`).toEqual([true,true,true]);
    expect(movement.events.some(e=>['hazard','drown','deep'].includes(e))).toBe(false);
  }
});
