import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {nativeAttackBox,nativeStartMelee} from '../src/game/native-melee';
import {Player} from '../src/game/player';
import {hall,hasMasonsRest,HALL_MASONS_PURSE,MASONS_LID,strikesMasonsLid} from '../src/world/expedition-hall';
import {parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

test('dead slab is closed, rest stays veiled, no extra map door or cartography marker',()=>{
  expect(hasMasonsRest(hall)).toBe(true);
  expect(hall.rows[16]!.slice(150,179)).toBe('#'.repeat(29));
  expect(hall.rows[11]!.slice(150,179)).toBe('#'.repeat(29));
  expect(hall.rows[30]![167]).toBe('?');
  expect(hall.ents!.filter(e=>e.type==='secret').map(e=>e.key)).toEqual(['secret:r_hall1:behind-pilaster']);
  expect(hall.ents!.filter(e=>e.key===HALL_MASONS_PURSE)).toEqual([{type:'coins',key:HALL_MASONS_PURSE,purse:true,x:167,y:30,amount:24}]);
  expect(hasMasonsRest({...hall,rows:hall.rows.map((s,y)=>y===23?s.replace('%%%','###'):s)})).toBe(false);
});

test('hammer the slab from the existing eastern stair; hop the actual column footing; leave without gear',()=>{
  const {map}=parseRoom(hall),p=new Player(),host=new TestHost(map,[]);
  // One initial placement, on an EXISTING flight before the branch. Entire
  // rest of replay uses Player/Input on the real authored tile geometry.
  p.place(139*TILE-p.body.w/2,20*TILE-p.body.h);
  const x=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let f=0;f<n;f++){
      host.input.feed(mask(...keys));p.update(host);
      expect(map.solidRect(p.x,p.y,p.body.w,p.body.h),`inside stone ${x()}/${feet()}`).toBe(false);
    }
  };
  const land=(row:number)=>expect([p.onGround,feet()],`x${x()}`).toEqual([true,row]);
  const aim=(tx:number,limit:number,jump=false)=>{
    tick(2);
    for(let i=0;i<limit;i++){
      const keys:Parameters<typeof mask>=[];
      if(Math.abs(x()-tx)>.18)keys.push(x()<tx?'right':'left');
      if(jump&&i<20)keys.push('jump');
      tick(1,...keys);
    }
    tick(6);
  };
  tick(5);land(20);
  tick(1,'down','jump');tick(28);land(23);
  aim(152.15,120);land(23);expect(x()).toBeGreaterThan(151.5);
  tick(18,'down');land(23); // ordinary traversing/looking down is not a solution
  const side=nativeStartMelee(p,host.input,0);
  expect(strikesMasonsLid(side.dir,p.onGround,p.bottom,23*TILE)).toBe(false);
  tick(2);tick(1,'jump');tick(1,'down');
  const blow=nativeStartMelee(p,host.input,0),box=nativeAttackBox(p,blow);
  expect(strikesMasonsLid(blow.dir,p.onGround,p.bottom,23*TILE)).toBe(true);
  expect(map.touches(box.x,box.y,box.w,box.h,T.BREAK)).toBe(true);
  // World combat owns flood fill and persistence; this geometry-only replay
  // removes exactly the adjacent authored group (runtime covered separately).
  for(let tx=MASONS_LID.left;tx<=MASONS_LID.right;tx++)map.set(tx,23,T.EMPTY);
  tick(32);land(25);
  tick(1,'down','jump');tick(26);land(28);
  tick(1,'down','jump');tick(26);land(31);
  aim(154.5,30);land(31);
  aim(159.5,72,true);land(31);
  aim(167.2,74);land(31);expect(x()).toBeGreaterThan(166.8);
  aim(158.1,76);land(31);aim(153.6,72,true);
  aim(151.8,90,true);land(28);
  aim(152.2,58,true);land(25);
  // Come up through the punched lid; step left onto the intact top.
  tick(2);tick(12,'jump');aim(149,58);land(23);
  aim(139.3,95);land(23);
  expect(host.abilities).toEqual([]);
});
