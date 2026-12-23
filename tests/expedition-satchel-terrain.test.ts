import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeSatchel} from '../src/world/expedition-satchel';
import {makeSaltStep} from '../src/world/expedition-salt-step';
import {SATCHEL_LAYOUT as S,SATCHEL_ROOM,SATCHEL_GATE,isAuthoredSatchel} from '../src/world/satchel-route';
import {boundaries,parseRoom,type RoomDef} from '../src/world/room';
import {crossing,openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';

vi.mock('../src/world/world',()=>({
  roomAtCell:(x:number,y:number)=>y!==-16?undefined:
    x===-33?makeSatchel(true):x===-32?makeSaltStep(true,true,true):undefined,
}));

type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,seal?:Collider,wall=false){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,wall?['wall']:[]);
  if(seal)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
  openSeams(def,map);
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE, feet=()=>p.bottom/TILE;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);
      expect(p.inWater,`wet x${cx()}/f${feet()}`).toBe(false);
      if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw new Error(`embedded x${cx()}/f${feet()}`);
    }
  };
  const walk=(to:number)=>{
    const dir=cx()<to?'right':'left';
    for(let i=0;i<650&&(dir==='right'?cx()<to:cx()>to);i++)tick(1,dir);
    tick(10);
  };
  const stand=(f:number)=>expect([p.onGround,feet()],`x${cx()}/f${feet()}`).toEqual([true,f]);
  const jump=(target:number,f:number)=>{
    tick(2);
    for(let i=0;i<68;i++){
      if(i>0&&p.onGround&&feet()===f&&Math.abs(cx()-target)<.26){tick(5);return;}
      const keys:Parameters<typeof mask>=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];
      if(i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([feet(),Math.round(cx())]).toEqual([f,Math.round(target)]);
  };
  tick(4);
  const drop=(f:number)=>{
    tick(2);tick(1,'down','jump');tick(28);stand(f);
  };
  return {player:p,h,map,cx,feet,tick,walk,stand,jump,drop};
}

const satchel=makeSatchel(true),step=makeSaltStep(true,true,true);
type Walk=ReturnType<typeof fixture>;
function leave(p:Walk,def:RoomDef,dir:'left'|'right',limit=120){
  for(let i=0;i<limit;i++){
    const x=p.player.cx,y=p.player.cy;
    p.tick(1,dir);
    const edge=crossing(def,x,y,p.player.cx,p.player.cy);
    if(edge)return edge;
  }
  throw new Error('No true internal crossing at '+p.cx()+'/'+p.feet());
}

test('168 exact two halves mount the same guard on real dry floors and all future Satchel boundaries stay solid',()=>{
  expect(isAuthoredSatchel(satchel)).toBe(true);
  expect([satchel.id,satchel.x,satchel.y,satchel.footprint,satchel.secret]).toEqual([SATCHEL_ROOM,-37,-20,['011111','010000','110000','010000','011110'],true]);
  const closed=makeSatchel(),oldStep=makeSaltStep(true,true);
  for(const b of boundaries(satchel))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(satchel.rows[y]![x],x+','+y).toBe(x===149&&y>=74&&y<=78?'.':'#');
    expect(closed.rows[y]![x]).toBe('#');
  }
  for(let y=6;y<=10;y++)expect([step.rows[y]![30],oldStep.rows[y]![30],satchel.rows[y+68]![149]]).toEqual(['.','#','.']);
  const {map,ents}=parseRoom(satchel);
  expect(map.get(149,79)).toBe(T.SOLID);
  expect(parseRoom(step).map.get(30,11)).toBe(T.SOLID);
  for(const [x,y] of [S.start,S.bag])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents.filter(e=>e.type!=='gate')).toEqual([
    {type:'start',x:S.start[0],y:S.start[1]},
    {type:'shepherdSatchel',x:S.bag[0],y:S.bag[1]},
  ]);
  for(const [r,x,y] of [[satchel,149,74],[step,30,6]] as const)
    expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[1,5,SATCHEL_GATE]]);
  for(const [l,r,f] of [S.toe,S.retry,S.strap])
    for(let x=l;x<=r;x++)expect(map.get(x,f)).toBe(T.ONEWAY);
  for(let x=S.catch[0];x<=S.catch[1];x++)expect(map.get(x,S.catch[2])).toBe(T.SOLID);
});

test('the existing Salt Step powder, rough vein, dry lower switchback and two old mouths are unchanged',()=>{
  const old=makeSaltStep(true,true);
  expect(step.ents?.filter(e=>!(e.type==='gate'&&e.x===30))).toEqual(old.ents);
  for(let y=0;y<step.rows.length;y++)for(let x=0;x<step.rows[y]!.length;x++){
    if(step.rows[y]![x]===old.rows[y]![x])continue;
    expect(x>=43&&x<=46&&y>=11&&y<=43||x>=30&&x<=46&&y>=6&&y<=10,[x,y].join(',')).toBe(true);
    expect(step.footprint![Math.floor(y/17)]![Math.floor(x/30)]).toBe('1');
  }
});

test('from the old Salt Step f45 bank, actual jumps reach the interior western mouth and return survives the dry spine',()=>{
  const p=fixture(step,47.5,45,undefined,true);
  p.walk(44.45);p.stand(45);
  for(const n of [43,40,37,34,31,28,25,22,19,16,13])p.jump(44.5,n);
  p.jump(44.5,11);p.walk(41.5);p.stand(11);
  expect(leave(p,step,'left')).toEqual({side:'l',cx:-33,cy:-16});
  const b=fixture(step,31.5,11,undefined,true);
  b.walk(44.45);
  for(const n of [13,16,19,22,25,28,31,34,37,40,43,45])b.drop(n);
  b.walk(48.45);b.stand(45);
  const locked=fixture(step,32.5,11,{x:30,y:6,w:1,h:5});
  locked.tick(100,'left');locked.stand(11);expect(locked.cx()).toBe(31.3125);
  locked.walk(44.45);locked.drop(13);
});

test('dry Satchel shelf reaches the external strap and bag one hop at a time using only ordinary jumps',()=>{
  const p=fixture(satchel,147.5,79),begin=p.cx();
  p.walk(142.5);p.stand(79);expect(p.cx()).toBeLessThan(begin);
  p.jump(139.5,76);
  p.walk(136.65);p.stand(76);
  p.jump(132.5,73);
  p.walk(127.5);p.stand(73);
  p.walk(132.45);p.stand(73);
  p.jump(138.5,76);
  p.walk(145.45);p.stand(79);
  expect(leave(p,satchel,'right')).toEqual({side:'r',cx:-32,cy:-16});
});

test('poor launches never require a second ability or strand below the external strap',()=>{
  const early=fixture(satchel,146.5,79);
  early.tick(8,'left','jump');early.tick(80);early.stand(79);
  early.walk(142.45);early.jump(139.5,76);
  const late=fixture(satchel,138.5,76);
  late.walk(134.65);late.tick(25);late.stand(82);
  late.walk(137.45);late.jump(137.5,79);late.jump(137.5,76);
  late.walk(136.65);late.jump(132.5,73);
  late.walk(127.5);late.stand(73);
  const closed=fixture(satchel,145.5,79,{x:149,y:74,w:1,h:5});
  closed.tick(100,'right');closed.stand(79);expect(closed.cx()).toBe(148.6875);
  closed.walk(142.45);closed.jump(139.5,76);
});
