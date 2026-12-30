import {describe,it,expect} from 'vitest';
import {CELL_W,CELL_H,boundaries} from '../src/world/room';
import {makeUnderCut} from '../src/world/expedition-under-cut';
import {makeRimEchoRoad} from '../src/world/expedition-rim-echo-road';
import {RIM_ECHO_ROAD_LAYOUT as L,RIM_ECHO_ROAD_GATE,isAuthoredRimEchoRoad} from '../src/world/echo-rim-road-route';
describe('237 authored echo road geometry',()=>{
 it('owns the exact cells and reciprocal apertures without reopening earlier or future boundaries',()=>{
  const old=makeUnderCut(true,true,true),cut=makeUnderCut(true,true,true,true),road=makeRimEchoRoad(true),sealed=makeRimEchoRoad();
  expect(isAuthoredRimEchoRoad(road)).toBe(true);
  expect(cut.x*CELL_W+L.cut[0]).toBe(road.x*CELL_W+L.top[0]);
  expect(cut.y*CELL_H+L.cut[2]+1).toBe(road.y*CELL_H+L.top[2]);
  for(let y=0;y<cut.rows.length;y++)for(let x=0;x<cut.rows[y]!.length;x++)if(x<73||x>76||y<11||y>16)expect(cut.rows[y]![x]).toBe(old.rows[y]![x]);
  for(let x=73;x<=76;x++){
   expect(cut.rows[11]![x]).toBe('=');expect(cut.rows[14]![x]).toBe('=');expect(cut.rows[15]![x]).toBe('.');expect(cut.rows[16]![x]).toBe('.');
   expect(old.rows[16]![x]).toBe('#');
  }
  expect(cut.ents?.filter(e=>e.type==='gate'&&e.flag===RIM_ECHO_ROAD_GATE)).toEqual([{type:'gate',x:73,y:16,w:4,h:1,flag:RIM_ECHO_ROAD_GATE,style:'bars'}]);
  expect(cut.ents?.filter(e=>e.flag!==RIM_ECHO_ROAD_GATE)).toEqual(old.ents);
  expect(road.ents?.some(e=>e.type==='gate')).toBe(false);
  for(const b of boundaries(road))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0),open=y===0&&x>=13&&x<=16;
   expect(road.rows[y]![x]).toBe(open?'.':'#');expect(sealed.rows[y]![x]).toBe('#');
  }
  for(let x=13;x<=16;x++)expect(road.rows[1]![x]).toBe('.');
 });
 it('mounts the supported real frame, a closer empty decorative frame, dry takeoff, landing and retry decks',()=>{
  const d=makeRimEchoRoad(true);
  expect(d.ents?.filter(e=>e.type==='anchor')).toEqual([{type:'anchor',x:L.ring[0],y:L.ring[1]}]);
  for(const [l,r,f] of [L.launch,L.target,L.catch])for(let x=l;x<=r;x++)expect(d.rows[f]![x]).toBe('#');
  for(const [x,y] of [L.start,L.control,L.read]){expect(d.rows[y]![x]).toBe('.');expect(d.rows[y-1]![x]).toBe('.');expect(d.rows[y+1]![x]).toBe('#');}
  for(const [l,t,r,b] of [L.trueFrame,L.falseFrame])for(let x=l;x<=r;x++){
   expect(d.rows[t-1]![x]).toBe('#');for(let y=t;y<=b;y++)expect(d.rows[y]![x]).toBe('.');
  }
  expect(d.rows[L.ringRoof[1]]![L.ringRoof[0]]).toBe('#');
  for(let y=L.ringRoof[1]+1;y<=L.ring[1];y++)expect(d.rows[y]![L.ring[0]]).toBe('.');
  for(const [l,r,fs] of [[L.service[0],L.service[1],L.serviceTreads],[L.farService[0],L.farService[1],L.farTreads]] as const)for(const f of fs)for(let x=l;x<=r;x++)expect(d.rows[f]![x]).toBe('=');
 });
});
