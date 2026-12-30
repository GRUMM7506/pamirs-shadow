import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {PostCradle} from '../src/game/entities/expedition';
import {Player} from '../src/game/player';
import type {Play} from '../src/game/play';
import {spawnEntity} from '../src/game/spawn';
import {makeOpticsShaft} from '../src/world/expedition-optics-shaft';
import {LENS_LAYOUT as L} from '../src/world/lens-route';
import {parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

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
  {label:'service',layout:L.cabin,midFloor:55},
])('$label Optics Shaft cradle physically carries every rider column across both stops',({layout,midFloor})=>{
  const def=makeOpticsShaft(true,true);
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

test('every exact exterior frame board drops to its first static dry support without clipping',()=>{
  const {map}=parseRoom(makeOpticsShaft(true,true));
  for(const [l,r,floor] of L.frame.boards){
    for(let x=l;x<=r;x++){
      const matching=L.frame.boards.find(([left,right,f])=>f>floor&&x>=left&&x<=right);
      const next=matching?.[2]??L.frame.catch;
      const p=new Player(), h=new TestHost(map,[]);
      p.place((x+.5)*TILE-p.body.w/2,floor*TILE-p.body.h);
      const tick=(input:number)=>{
        h.input.feed(input);p.update(h);
        expect(map.solidRect(p.x,p.y,p.body.w,p.body.h)).toBe(false);
      };
      for(let i=0;i<4;i++)tick(0);
      expect([p.onGround,p.bottom/TILE]).toEqual([true,floor]);
      tick(mask('down','jump'));
      for(let i=0;i<460&&!(p.onGround&&p.bottom===next*TILE);i++)tick(0);
      expect([p.cx/TILE,p.onGround,p.bottom/TILE,p.inWater],`x${x}/f${floor}`).toEqual([x+.5,true,next,false]);
      expect(h.events.filter(e=>['hazard','drown','deep'].includes(e))).toEqual([]);
    }
  }
});
