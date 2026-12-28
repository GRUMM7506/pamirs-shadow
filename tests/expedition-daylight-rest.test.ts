import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {daylightArchitecture} from '../src/gfx/expedition-daylight';
import type {SceneGlow} from '../src/gfx/scenery';
import {DAYLIGHT,DAYLIGHT_REST as R,daylight,hasDaylightRest,makeDaylight} from '../src/world/expedition-daylight';
import {boundaries,parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

const old=makeDaylight(false);
const pocket=(x:number,y:number)=>R.cuts.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);

test('59 inner stone tiles, no changed outer edge, old stairs, gates, crystal or quest entities',()=>{
  expect(hasDaylightRest(daylight)).toBe(true);expect(hasDaylightRest(old)).toBe(false);
  expect([daylight.x,daylight.y,daylight.w,daylight.h,daylight.footprint]).toEqual([old.x,old.y,old.w,old.h,old.footprint]);
  expect(daylight.ents!.slice(0,-1)).toEqual(old.ents);
  const note=daylight.ents!.at(-1)!;
  expect([note.type,note.x,note.y,note.wall]).toEqual(['sign',...R.note,true]);
  for(const lang of ['text','textTg','textEn'])expect(typeof note[lang]).toBe('string');
  let n=0;
  for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++){
    const before=old.rows[y]![x],after=daylight.rows[y]![x];
    if(before!==after){expect([pocket(x,y),before,after]).toEqual([true,'#','.']);n++;}
    else expect(pocket(x,y)).toBe(false);
  }
  expect(n).toBe(59);
  for(const b of boundaries(daylight))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(daylight.rows[y]![x]).toBe(old.rows[y]![x]);
  }
  expect(daylight.rows[51]!.slice(17,27)).toBe('#'.repeat(10));
  for(const y of [57,58,66,67])expect(daylight.rows[y]!.slice(17,30)).toBe('#'.repeat(13));
  const {map}=parseRoom(daylight),prior=parseRoom(old).map;
  // Some service-board endpoints have always been covered by blocks.
  // Preserve their actual pre-pilot collision data rather than assume
  // every declared tread remains one-way after build's block pass.
  for(const [l,r,y] of DAYLIGHT.service)for(let x=l;x<=r;x++)expect(map.raw(x,y)).toBe(prior.raw(x,y));
  for(const y of [45,48,51,54])expect(map.raw(37,y)).toBe(T.ONEWAY);
});

function traveller(room:typeof daylight,x0:number,f0:number){
  const {map}=parseRoom(room),p=new Player(),h=new TestHost(map,[]);
  p.place(x0*TILE-p.body.w/2,f0*TILE-p.body.h);
  const x=()=>p.cx/TILE,feet=()=>p.bottom/TILE,status=()=>[p.x,p.y,p.body.vx,p.body.vy,p.onGround,p.air];
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);
      expect(map.solidRect(p.x,p.y,p.body.w,p.body.h),`embedded ${x()}/${feet()}`).toBe(false);
      expect(p.inWater).toBe(false);
    }
  };
  const stand=(f:number)=>expect([p.onGround,feet()]).toEqual([true,f]);
  const aim=(tx:number,limit=180)=>{
    tick(2);
    for(let i=0;i<limit;i++){
      if(Math.abs(x()-tx)<.18)tick(1);
      else tick(1,x()<tx?'right':'left');
    }
    tick(5);
  };
  tick(4);
  return {p,h,x,feet,status,tick,stand,aim};
}

test('before and after, identical real old service descent and ascent with the original stairs, no ability use',()=>{
  const a=traveller(old,37.5,45),b=traveller(daylight,37.5,45);
  const tick=(count:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<count;i++){a.tick(1,...keys);b.tick(1,...keys);expect(b.status()).toEqual(a.status());}
  };
  for(const f of [48,51,54,57]){
    tick(2);tick(1,'down','jump');tick(30);a.stand(f);b.stand(f);
  }
  for(const f of [54,51,48,45]){
    tick(2);tick(24,'jump');tick(35);a.stand(f);b.stand(f);
  }
  expect(a.h.events).toEqual(b.h.events);
});

test('enter and return physically from the service stair at f54, with no jump required in either direction to the resting nook',()=>{
  const p=traveller(daylight,37.5,54);
  p.stand(54);p.tick(1,'down','jump');p.tick(30);p.stand(57);
  p.aim(21.5);p.stand(57);expect(Math.abs(p.x()-21.5)).toBeLessThan(.3);
  p.aim(18.5);p.stand(57);p.aim(37.5);p.stand(57);
  expect(p.h.events).not.toContain('jump');
  p.tick(2);p.tick(24,'jump');p.tick(35);p.stand(54);
  expect(p.h.events).not.toContain('djump');expect(p.h.events).not.toContain('hazard');expect(p.p.air).toBe(600);
});

test('native older stone artwork unchanged; extra bounded bedding/table/chipped bowls emit no light',()=>{
  type Mark={x:number;y:number;w:number;h:number;ink:string};
  function draw(r:typeof daylight){
    const marks:Mark[]=[],lights:SceneGlow[]=[];
    const c={fillStyle:'',fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
    daylightArchitecture(r)?.(c as unknown as CanvasRenderingContext2D,lights);return {marks,lights};
  }
  const a=draw(old),b=draw(daylight);
  expect(b.lights).toEqual(a.lights);expect(b.marks.slice(0,a.marks.length)).toEqual(a.marks);
  const extra=b.marks.slice(a.marks.length);expect(extra.length).toBeGreaterThan(30);
  for(const m of extra)for(let y=Math.floor(m.y/TILE);y<=Math.floor((m.y+m.h-1)/TILE);y++)
    for(let x=Math.floor(m.x/TILE);x<=Math.floor((m.x+m.w-1)/TILE);x++)
      expect(pocket(x,y),`unexpected art in ${x}/${y}`).toBe(true);
  expect(extra.some(m=>m.y+m.h===R.floor*TILE&&m.h===15)).toBe(true);
  expect(extra.some(m=>m.ink==='#c49b61')).toBe(true);
});
