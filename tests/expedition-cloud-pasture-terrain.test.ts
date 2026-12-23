import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player,WIND_PEAK,WIND_LULL,WIND_ANCHOR} from '../src/game/player';
import {makeShears} from '../src/world/expedition-shears';
import {makeCloudPasture} from '../src/world/expedition-cloud-pasture';
import {CLOUD_PASTURE_LAYOUT as C,CLOUD_PASTURE_ROOM,CLOUD_PASTURE_GATE,isAuthoredCloudPasture} from '../src/world/cloud-pasture-route';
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

const cloud=makeCloudPasture(true),shears=makeShears(true,true);
test('170 exact real mouth, stone future faces and actual wind footing',()=>{
  expect([cloud.id,isAuthoredCloudPasture(cloud),cloud.wind]).toEqual([CLOUD_PASTURE_ROOM,true,-.34]);
  for(const b of boundaries(cloud))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(cloud.rows[y]![x],x+','+y).toBe(x===0&&y>=23&&y<=27?'.':'#');
  }
  for(const [r,x,y] of [[cloud,0,23],[shears,119,6]] as const)
    expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[1,5,CLOUD_PASTURE_GATE]]);
  const old=makeShears(true);
  for(let y=0;y<shears.rows.length;y++)for(let x=0;x<120;x++)if(old.rows[y]![x]!==shears.rows[y]![x])
    expect(x>=117&&x<=119&&y>=6&&y<=10).toBe(true);
  const {map,ents}=parseRoom(cloud);
  for(const [x,y] of [C.start,C.lookout])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents.find(e=>e.type==='cloudLookout')).toEqual({type:'cloudLookout',x:115,y:10});
});
for(const gust of [WIND_PEAK,WIND_LULL,WIND_LULL*WIND_ANCHOR]){
  test('actual ordinary forward and reverse exposed gap, lookout and dry catch at wind '+gust,()=>{
    const p=fixture(cloud,8.5,28,undefined,true,gust);
    p.walk(33.5);p.stand(28);
    for(let i=0;i<30&&p.cx()<34.8;i++)p.tick(1,'right');
    p.tick(3,'right','jump');for(let i=0;i<80&&!p.player.onGround;i++)p.tick(1,'right','jump');p.tick(5);
    if(gust===WIND_PEAK){p.stand(31);p.jump(39.5,28);}else p.stand(28);p.walk(50.5);p.stand(28);
    p.walk(51.5);p.jump(53.5,26);p.walk(95.5);p.stand(28);
    p.walk(97.5);
    for(const f of [...C.lookoutSpine.treads].reverse())p.jump(97.5,f);
    p.walk(115.5);p.stand(11);
    p.walk(97.5);for(const f of [...C.lookoutSpine.treads.slice(1),28]){
      p.tick(2);p.tick(1,'down','jump');
      for(let i=0;i<60;i++){if(i>2&&p.player.onGround&&p.feet()===f)break;p.tick(1,...(p.cx()<97.3?['right'] as const:p.cx()>97.7?['left'] as const:[]));}
      p.stand(f);
    }
    p.walk(78.5);p.jump(74.5,26);p.walk(49.5);p.stand(28);
    p.walk(39.5);p.jump(33.5,28);p.walk(8.5);p.stand(28);
    p.tick(100,'left');expect(p.cx()).toBeLessThan(0);
    const late=fixture(cloud,33.5,28,undefined,true,gust);
    late.walk(36);late.tick(40);late.stand(33);
    late.walk(33.5);late.jump(33.5,31);late.jump(33.5,28);
    const early=fixture(cloud,30.5,28,undefined,true,gust);
    early.tick(2,'right','jump');early.tick(60);early.stand(28);
    const closed=fixture(cloud,4.5,28,{x:0,y:23,w:1,h:5},true,gust);
    closed.tick(80,'left');closed.stand(28);expect(closed.cx()).toBe(1.3125);
  });
}

test('existing Shears station path walks to the dry east mouth and back before any local rhythm',()=>{
  const p=fixture(shears,43.5,11,undefined,true);
  p.walk(115.5);p.stand(11);p.tick(80,'right');p.stand(11);expect(p.cx()).toBeGreaterThan(120);
  const back=fixture(shears,118.5,11,undefined,true);back.walk(43.5);back.stand(11);
  const denied=fixture(shears,115.5,11,{x:119,y:6,w:1,h:5},true);
  denied.tick(100,'right');denied.stand(11);expect(denied.cx()).toBe(118.6875);
  denied.walk(43.5);denied.stand(11);
});
