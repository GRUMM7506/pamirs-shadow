import {expect,test} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player} from '../src/game/player';
import type {Action} from '../src/engine/input';
import {cliff} from '../src/world/expedition-cliff';
import {parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

const room=cliff[0]!;

test('the six underside cells leave standing head clearance, but the existing upper rock floor and recovery tread remain intact',()=>{
 const map=parseRoom(room).map;
 for(let x=34;x<=39;x++){
  expect([room.rows[66]![x],room.rows[67]![x],room.rows[68]![x],room.rows[69]![x]]).toEqual(['#','.','.','=']);
  expect(map.solidRect((x+.5)*TILE-MOVE.hitboxW/2,69*TILE-MOVE.hitboxH,MOVE.hitboxW,MOVE.hitboxH)).toBe(false);
 }
 for(let x=31;x<=33;x++)expect(room.rows[67]![x]).toBe('#');
 for(let x=36;x<=41;x++)expect([room.rows[45]![x],room.rows[48]![x]]).toEqual(['=','=']);
 for(let x=42;x<=51;x++)for(let y=45;y<=48;y++)expect(room.rows[y]![x]).toBe('#');
});

test('real Dash/Pogo player climbs both formerly broken recovery joins with normal jumps',()=>{
 const map=parseRoom(room).map,p=new Player(),h=new TestHost(map,['dash','pogo']);
 const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
 const tick=(keys:Action[]=[])=>{h.input.feed(mask(...keys));p.update(h);expect(map.solidRect(p.x,p.y,p.body.w,p.body.h)).toBe(false);};
 const settle=()=>{for(let i=0;i<5;i++)tick();};
 const jump=(x:number,f:number)=>{
  settle();
  for(let i=0;i<90;i++){
   if(i>4&&p.onGround&&feet()===f&&Math.abs(cx()-x)<.4){settle();return;}
   const keys:Action[]=Math.abs(cx()-x)>.25?[cx()<x?'right':'left']:[];
   if(i<24)keys.push('jump');
   tick(keys);
  }
  throw Error(JSON.stringify({x:cx(),feet:feet(),want:[x,f],ground:p.onGround,vx:p.body.vx,vy:p.body.vy,events:h.events}));
 };
 p.place(38.375*TILE-p.body.w/2,75*TILE-p.body.h);settle();
 jump(43.2,72);
 jump(38.8,69);
 expect(feet()).toBe(69);expect(p.onGround).toBe(true);
 // Continue along the old alternating shelves rather than teleporting.
 const walk=(x:number)=>{for(let i=0;i<70&&Math.abs(cx()-x)>.15;i++)tick([cx()<x?'right':'left']);};
 walk(39.8);
 // Jump from the unobstructed right edge with the existing run-up.
 for(let i=0;i<22;i++)tick(['right','jump']);for(let i=0;i<25;i++)tick();
 expect(feet()).toBe(66);expect(p.onGround).toBe(true);
 walk(41.0);jump(39.0,63);
 for(const [upper,right,left] of [[60,44,39],[54,44,39]] as const){walk(40.4);jump(right,upper);walk(43.2);jump(left,upper-3);}
 jump(39,48);jump(39,45);
 expect(feet()).toBe(45);expect(p.onGround).toBe(true);
 expect(h.events).not.toContain('hazard');
});
