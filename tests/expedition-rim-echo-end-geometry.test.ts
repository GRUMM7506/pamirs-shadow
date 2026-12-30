import {describe,it,expect} from 'vitest';
import {CELL_W,CELL_H,boundaries} from '../src/world/room';
import {makeRimEchoRoad} from '../src/world/expedition-rim-echo-road';
import {makeRimEchoEnd} from '../src/world/expedition-rim-echo-end';
import {RIM_ECHO_END_LAYOUT as L,RIM_ECHO_END_GATE,isAuthoredRimEchoEnd} from '../src/world/echo-rim-end-route';
describe('238 authored echo end geometry',()=>{
 it('links only the new bottom aperture and leaves existing Gallery and future secret faces unchanged',()=>{
  const old=makeRimEchoRoad(true),road=makeRimEchoRoad(true,true),end=makeRimEchoEnd(true),sealed=makeRimEchoEnd();
  expect(isAuthoredRimEchoEnd(end)).toBe(true);
  expect(road.x*CELL_W+L.road[0]).toBe(end.x*CELL_W+L.top[0]);
  expect(road.y*CELL_H+L.road[2]+1).toBe(end.y*CELL_H+L.top[2]);
  for(let y=0;y<road.rows.length;y++)for(let x=0;x<road.rows[y]!.length;x++)if(x<13||x>16||y<33)expect(road.rows[y]![x]).toBe(old.rows[y]![x]);
  for(let x=13;x<=16;x++){expect(road.rows[32]![x]).toBe('.');expect(road.rows[33]![x]).toBe('=');expect(old.rows[33]![x]).toBe('#');expect(end.rows[1]![x]).toBe('.');}
  expect(road.ents?.filter(e=>e.type==='gate'&&e.flag===RIM_ECHO_END_GATE)).toEqual([{type:'gate',x:13,y:33,w:4,h:1,flag:RIM_ECHO_END_GATE,style:'bars'}]);
  expect(road.ents?.filter(e=>e.flag!==RIM_ECHO_END_GATE)).toEqual(old.ents);
  expect(end.ents?.some(e=>e.type==='gate'||e.type==='boss')).toBe(false);
  for(const b of boundaries(end))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0),open=y===0&&x>=13&&x<=16;
   expect(end.rows[y]![x]).toBe(open?'.':'#');expect(sealed.rows[y]![x]).toBe('#');
  }
 });
 it('provides two roof-backed native rings, separate start/reward mounts and safe recovery floors',()=>{
  const d=makeRimEchoEnd(true);
  expect(d.ents?.filter(e=>e.type==='anchor')).toEqual(L.rings.map(([x,y])=>({type:'anchor',x,y})));
  for(const [l,r,f] of [...L.hardStage,L.catch])for(let x=l;x<=r;x++)expect(d.rows[f]![x]).toBe('#');
  for(const [x,y] of [L.start,L.control,L.foe,L.claim]){expect(d.rows[y]![x]).toBe('.');expect(d.rows[y-1]![x]).toBe('.');expect(d.rows[y+1]![x]).toBe('#');}
  for(let i=0;i<L.rings.length;i++){const [x,y]=L.rings[i]!,[rx,roof]=L.ringRoofs[i]!;expect(rx).toBe(x);expect(d.rows[roof]![x]).toBe('#');for(let t=roof+1;t<=y;t++)expect(d.rows[t]![x]).toBe('.');}
  for(const [l,r] of [L.recovery1,L.recovery2])for(const f of L.recoveryTreads)for(let x=l;x<=r;x++)expect(d.rows[f]![x]).toBe('=');
 });
});
