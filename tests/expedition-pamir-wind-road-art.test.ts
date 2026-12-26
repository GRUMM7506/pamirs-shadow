import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimWindRoadArchitecture} from '../src/gfx/expedition-pamir-wind-road';
import {pamirTrackContinuousArchitecture} from '../src/gfx/expedition-pamir-continuous';
import {makePamirTrack06} from '../src/world/expedition-pamir-track06';
import {makePamirTrack07} from '../src/world/expedition-pamir-track07';
import {makeRimWindRoad} from '../src/world/expedition-rim-wind-road';
import {RIM_WIND_ROAD_LAYOUT as L} from '../src/world/wind-rim-road-route';
import {windRoadLinked} from '../src/story/expedition-wind-road-route';
import {windRoadStreamerFrame,windRoadBrakeFrame} from '../src/gfx/pamir-wind-road';
import type {SceneGlow} from '../src/gfx/scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;type Mark={col:string,x:number,y:number,w:number,h:number};
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as C,lights);return{marks,lights};}
it('wind-only cloth geometry: genuine calm hangs, signed gusts extend opposite; no independent timer or emission',()=>{
 const x=200,y=100,max=.6,frame=(wind:number)=>cap(c=>windRoadStreamerFrame(c,x,y,wind,max));
 const calm=frame(0),east=frame(max),west=frame(-max);expect(calm).toEqual(frame(0));expect(east).toEqual(frame(max));expect(west).toEqual(frame(-max));
 expect(east).not.toEqual(west);expect(calm).not.toEqual(east);
 expect(calm.marks.every(m=>m.x>=x-6&&m.x+m.w<=x+7)).toBe(true);expect(calm.marks.some(m=>m.y>y+20)).toBe(true);
 expect(east.marks.some(m=>m.x>x+32)).toBe(true);expect(west.marks.some(m=>m.x<x-32)).toBe(true);
 expect(east.marks.every(m=>m.x>=x-4)).toBe(true);expect(west.marks.every(m=>m.x+m.w<=x+4)).toBe(true);
 for(const s of [calm,east,west]){expect(s.lights).toEqual([]);expect(s.marks.some(m=>m.col==='#dce8e7'&&m.x===x-1&&m.y===y-2)).toBe(true);}
 expect(cap(c=>windRoadStreamerFrame(c,x,y,.5,0)).marks).toEqual([]);
 const actualReady=cap(c=>windRoadStreamerFrame(c,x,y,max,max,true));expect(actualReady.marks.slice(0,east.marks.length)).toEqual(east.marks);expect(actualReady.lights).toEqual([]);
 expect(actualReady.marks.slice(east.marks.length).some(m=>m.col==='#dce8e7'&&m.x===x+9&&m.y===y+13)).toBe(true);
 expect(east.marks.every(m=>!(m.col==='#dce8e7'&&m.x===x+9&&m.y===y+13))).toBe(true);
});
it('local genuine paired brake trace only after earned, no fake third ring or collectible glow',()=>{
 const x=300,v=220;expect(cap(c=>windRoadBrakeFrame(c,x,v,false)).marks).toEqual([]);
 const s=cap(c=>windRoadBrakeFrame(c,x,v,true));expect(s.lights).toEqual([]);expect(s.marks.length).toBeGreaterThan(8);
 expect(s.marks.every(m=>m.x>=x-12&&m.x+m.w<=x+13&&m.y>=v-30&&m.y+m.h<=v-14)).toBe(true);
});
const p=(n:number)=>Math.round(n*TILE),prior=makePamirTrack07(true,true,true),old=makePamirTrack07(true,true),six=makePamirTrack06(true,true),road=makeRimWindRoad(true);
it('only actually reciprocal Track07 collar extends unchanged old architecture prefix, future end and secret roof still stone',()=>{
 const base=pamirTrackContinuousArchitecture(prior,six,prior),before=cap(base),oldShot=cap(pamirTrackContinuousArchitecture(old,six,old));
 expect(windRoadLinked(road,prior)).toBe(true);expect(before).toEqual(oldShot);
 expect(rimWindRoadArchitecture(old,road,prior,base)).toBe(base);expect(rimWindRoadArchitecture(prior,makeRimWindRoad(false),prior,base)).toBe(base);
 const after=cap(rimWindRoadArchitecture(prior,road,prior,base));expect(after.marks.slice(0,before.marks.length)).toEqual(before.marks);expect(after.lights).toEqual(before.lights);
 expect(after.marks.slice(before.marks.length).every(m=>m.x>=p(88)&&m.x+m.w<=p(90)&&m.y>=p(11)-4)).toBe(true);
 expect(road.rows[L.cache[2]]?.slice(L.cache[0],L.cache[1]+1)).toBe('####');
 expect(road.rows.slice(L.end[1],L.end[2]+1).every(s=>s[L.end[0]]==='#')).toBe(true);
});
it('exact two native anchor entities each receive only grounded roof lashing, distinct weathered textile cuffs',()=>{
 const s=cap(rimWindRoadArchitecture(road,road,prior));expect(s.lights).toEqual([]);
 const anchors=(road.ents??[]).filter(e=>e.type==='anchor');expect(anchors.map(e=>[e.x,e.y])).toEqual([L.first,L.second]);
 for(const [point,roof,upper] of [[L.first,L.firstRoof,false],[L.second,L.secondRoof,true]] as const){
  const [tx,ty]=point,[rx,ry]=roof,x=p(tx+.5),top=p(ry+1),end=p(ty+.5)-4;
  expect(rx).toBe(tx);expect(road.rows[ry]?.[tx]).toBe('#');expect(road.rows.slice(ry+1,ty+1).every(r=>r[tx]==='.')).toBe(true);
  expect(s.marks.some(m=>m.col==='#52616f'&&m.x===x-8&&m.y===top-1)).toBe(true);
  expect(s.marks.some(m=>m.col===(upper?'#547788':'#9d6864')&&m.x===x-4&&m.y===end-10)).toBe(true);
  expect(s.marks.every(m=>!['#3fe0d0','#7af0e8','#bff8ff'].includes(m.col))).toBe(true);
 }
});
it('actual sheltered staff mounts and authored ledge/catch supports are rooted, no fake plane at ring gap',()=>{
 const marks=cap(rimWindRoadArchitecture(road,road,prior)).marks;
 for(const [tx,ty] of [L.control,L.stop]){const x=p(tx+.5),v=p(ty+1),y=v-32;expect(road.rows[ty+1]?.[tx]).toBe('#');expect(marks.some(m=>m.col==='#30303f'&&m.x===x-4&&m.y===y&&m.y+m.h===v)).toBe(true);expect(marks.some(m=>m.col==='#30303f'&&m.x===x-3&&m.y===y+7&&m.h===11)).toBe(true);}
 const bed=p(L.catch[2]);
 for(const [a,b,f] of [L.middle,L.ledge])for(const tx of [a,b]){const x=p(tx+.5);expect(road.rows[f]?.[tx]).toBe('#');expect(road.rows[L.catch[2]]?.[tx]).toBe('#');expect(marks.some(m=>m.col==='#30303f'&&m.x===x-4&&m.y===p(f+1)&&m.y+m.h===bed)).toBe(true);}
 for(const [a,b,f] of L.retryLocal){expect(road.rows[f]?.slice(a,b+1)).toBe('='.repeat(b-a+1));for(const [tx,d] of [[a,-1],[b,1]] as const){const x=p(tx+.5)+d*2;expect(marks.some(m=>m.col==='#30303f'&&m.x===x-4&&m.y===p(f)+4&&m.y+m.h===bed)).toBe(true);}}
});
it('distant snowy vista and small warm window only inside actual visible upper shelf, no fake physical exit',()=>{
 const s=cap(rimWindRoadArchitecture(road,road,prior)),[a,b,f]=L.upperVista;
 const views=s.marks.filter(m=>['#405465','#566b7c','#879aa5','#394b5b','#d4a97a'].includes(m.col));
 expect(views.length).toBeGreaterThan(100);expect(views.every(m=>m.x>=p(a)&&m.x+m.w<=p(b+1)&&m.y<p(f)&&road.rows[Math.floor(m.y/TILE)]?.[Math.floor(m.x/TILE)]==='.')).toBe(true);
 expect(views.filter(m=>m.col==='#d4a97a')).toHaveLength(6);expect(views.filter(m=>m.col==='#d4a97a').every(m=>m.x>=p(53)&&m.x<p(54))).toBe(true);
 expect(s.lights).toEqual([]);
});
