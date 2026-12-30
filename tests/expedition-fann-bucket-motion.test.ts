import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { MovingPlatform } from '../src/game/entities/mech';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import { fannBucket,BUCKET_LAYOUT as B } from '../src/world/expedition-fann-bucket';
import { parseRoom } from '../src/world/room';
import { mask,TestHost } from './helpers';

vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

test('the native pulleys carry the real Player up and down, above correctly placed transfer beams',()=>{
  for(const [x,y,w,dy,period] of B.buckets){
    const map=parseRoom(fannBucket).map;
    const player=new Player(),host=new TestHost(map,[]);
    const play={map,player,time:0} as Play;
    const platform=new MovingPlatform(play,x,y,w,0,dy,period);
    player.place((x+w/2)*TILE-player.body.w/2,platform.y-player.body.h);
    for(let i=1;i<=period;i++){
      play.time=i;host.input.feed(mask());player.update(host);
      platform.t=i;platform.update(play);
      expect(player.bottom,`bucket x${x} frame ${i}`).toBe(platform.y);
      if(i===period/2)expect(player.bottom/TILE).toBe(y+dy);
    }
    expect(player.bottom/TILE).toBe(y);
    expect(host.events.some(e=>e==='hazard'||e==='drown')).toBe(false);
  }
});
