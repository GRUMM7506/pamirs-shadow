import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeHorn} from '../src/world/expedition-horn';
import {makeCloudPasture} from '../src/world/expedition-cloud-pasture';
import {makeLakeThreads} from '../src/world/expedition-lake-threads';
import {HORN_LAYOUT as H,HORN_ROOM,HORN_CLOUD_GATE,HORN_THREADS_GATE,isAuthoredHorn} from '../src/world/horn-route';
import {boundaries,parseRoom,type RoomDef} from '../src/world/room';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:()=>undefined}));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,seal?:Collider,wall=false,gust=1){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,wall?['wall']:[]);
  if(seal)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
  openSeams(def,map);h.blow=(def.wind??0)*gust;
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

const horn=makeHorn(true,true),cloud=makeCloudPasture(true,true),threads=makeLakeThreads(true,true,true);
test('171 two mounted independent reciprocal gates, honest future stone, supported call and lamb positions',()=>{
  expect([horn.id,isAuthoredHorn(horn)]).toEqual([HORN_ROOM,true]);
  for(const b of boundaries(horn))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(horn.rows[y]![x],x+','+y).toBe(x===0&&y>=6&&y<=10||x>=43&&x<=46&&y===84?'.':'#');
  }
  for(const [r,x,y,w,h,flag] of [[horn,0,6,1,5,HORN_CLOUD_GATE],[cloud,149,6,1,5,HORN_CLOUD_GATE],
    [horn,43,84,4,1,HORN_THREADS_GATE],[threads,103,0,4,1,HORN_THREADS_GATE]] as const)
    expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[w,h,flag]]);
  for(const [r,old] of [[cloud,makeCloudPasture(true)],[threads,makeLakeThreads(true,true)]] as const)
    for(let y=0;y<r.rows.length;y++)for(let x=0;x<r.rows[y]!.length;x++)if(r.rows[y]![x]!==old.rows[y]![x])
      expect(r===cloud?x>=144&&y>=6&&y<=10:x>=103&&x<=106&&y<=11,[r.id,x,y].join(',')).toBe(true);
  const {map,ents}=parseRoom(horn);
  for(const [x,y] of [H.start,H.threadsStart,H.upperCall,H.lowerCall,H.lamb])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents.filter(e=>e.type==='hornCall').map(e=>[e.x,e.y,e.part])).toEqual([[81,37,'upper'],[53,44,'lower']]);
});
test('ordinary vertical descent and return connects both Horn thresholds before any horn call or extra ability',()=>{
  const p=fixture(horn,8.5,11);
  p.walk(74.5);p.stand(11);
  for(const f of H.upperSpine.treads.slice(1))p.drop(f);
  p.drop(45);p.walk(53.5);p.stand(45);p.walk(70.5);p.stand(45);
  p.walk(44.5);for(const f of H.lowerSpine.treads.slice(1))p.drop(f);
  p.walk(50.5);p.stand(81);p.walk(44.5);p.tick(1,'down','jump');p.tick(35);expect(p.player.y/TILE).toBeGreaterThan(85);
  const back=fixture(horn,44.5,81);
  for(const f of [...H.lowerSpine.treads].reverse().slice(1))back.jump(44.5,f);
  back.walk(74.5);for(const f of [...H.upperSpine.treads].reverse())back.jump(74.5,f);
  back.walk(8.5);back.tick(100,'left');expect(back.cx()).toBeLessThan(0);
});
test('upper call is on actual supported shelf above separated lower lamb arena and no call is needed for departure',()=>{
  const p=fixture(horn,74.5,38);
  p.walk(81.5);p.stand(38);p.walk(74.5);p.drop(41);p.drop(43);p.drop(45);
  p.walk(62.5);p.stand(45);p.walk(70.5);p.stand(45);
  p.walk(74.5);p.jump(74.5,43);p.jump(74.5,41);p.jump(74.5,38);p.walk(81.5);p.stand(38);
});
test('no-kit Threads dry loft can reach new top roof and return, with old loft below and no swim',()=>{
  const p=fixture(threads,100.5,11);
  p.jump(104.5,9);for(const f of [6,3])p.jump(104.5,f);
  p.tick(24,'jump');expect(p.feet()).toBeLessThan(0);
  const back=fixture(threads,104.5,3);
  for(const f of [6,9,11,13])back.drop(f);
  back.jump(101.5,11);back.stand(11);
  const closed=fixture(threads,104.5,3,{x:103,y:0,w:4,h:1});
  closed.tick(60,'jump');closed.stand(3);closed.drop(6);
  const locked=fixture(horn,44.5,81,{x:43,y:84,w:4,h:1});locked.drop(84);locked.jump(44.5,81);
});
test('Cloud lookout extends the dry east gate under the original strong wind',()=>{
  const p=fixture(cloud,115.5,11,undefined,true,1);
  p.tick(400,'right');expect(p.cx()).toBeGreaterThan(150);
  const back=fixture(cloud,148.5,11,undefined,true,1);back.walk(115.5);back.stand(11);
  const locked=fixture(cloud,145.5,11,{x:149,y:6,w:1,h:5},true,1);locked.tick(100,'right');locked.stand(11);expect(locked.cx()).toBe(148.6875);
});
