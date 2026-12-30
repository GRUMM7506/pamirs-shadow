import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { MovingPlatform } from '../src/game/entities/mech';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import { fannScale,SCALE_LAYOUT as S } from '../src/world/expedition-fann-scale';
import { parseRoom } from '../src/world/room';
import { TestHost } from './helpers';

vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

test('all five native shafts carry the actual Player through a complete ascent and descent',()=>{
  for(const [x,y,dy,cycle] of S.platforms){
    for(const offset of x===69 ? [2.5,4.35] : [2.5]){
      const {map}=parseRoom(fannScale), p=new Player(),host=new TestHost(map,[]);
      const play={map,player:p,time:0} as Play;
      const lift=new MovingPlatform(play,x,y,5,0,dy,cycle);
      p.place((x+offset)*TILE-p.body.w/2,lift.y-p.body.h);
      for(let i=1;i<=cycle;i++){
        play.time=i;host.input.feed(0);p.update(host);lift.t=i;lift.update(play);
        expect(p.bottom,`shaft x${x} at frame ${i}`).toBe(lift.y);
        if(i===cycle/2)expect(p.bottom/TILE).toBe(y+dy);
      }
      expect(p.bottom/TILE).toBe(y);
      expect(host.events.some(e=>e==='hazard'||e==='drown')).toBe(false);
    }
  }
});
