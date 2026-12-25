import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {pamirTrackArchitecture} from '../src/gfx/expedition-pamir-track';
import {trackSledFrame,trackDeckFrame,trackWinchFrame,type TrackSledPhase} from '../src/gfx/pamir-track-sled';
import {makePamirTrack} from '../src/world/expedition-pamir-track';
import {makeWatchRear} from '../src/world/expedition-watch-rear';
import {PAMIR_TRACK_LAYOUT as L} from '../src/world/pamir-track-route';
import {trackLinked} from '../src/story/expedition-pamir-track-route';
import type {SceneGlow} from '../src/gfx/scenery';
import type {RoomDef} from '../src/world/room';
type Painter=ReturnType<typeof pamirTrackArchitecture>;
type Mark={x:number;y:number;w:number;h:number;ink:string};
const glow:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Painter>=(c,g)=>{c.fillRect(8,10,3,4);g.push(glow);};
function draw(p:Painter){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);return {marks,lights};
}
const p=(x:number)=>Math.round(x*TILE);
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
function setup(){
  const track=makePamirTrack(true),rear=makeWatchRear(true,true,true,true);
  expect(trackLinked(rear,track)).toBe(true);
  return {track,rear,shot:()=>draw(pamirTrackArchitecture(track,rear,track,base))};
}
test('Actual sled follows its native moving collision contact, without duplicate deck or static fake position',()=>{
  const [l,h,f]=L.sled.start,a=p(l),b=p(L.sled.end[0]),v=p(f),w=p(h-l+1);
  const m=(x:number,phase:TrackSledPhase,d:1|-1=1,q=0)=>draw(c=>trackSledFrame(c,x,v,w,phase,d,q)).marks;
  for(const phase of ['idle','outbound','window','returning','ready','open','miss'] as const){
    expect(m(a,phase).some(k=>k.x===a&&k.y===v&&k.w===w&&k.h===7)).toBe(true);
    expect(m(a,phase).every(k=>k.x>=a-9&&k.x+k.w<=a+w+9&&k.y>=v-14&&k.y+k.h<=v+23)).toBe(true);
  }
  expect(m(a,'outbound',1,.4)).toEqual(m(b,'outbound',1,.4).map(k=>({...k,x:k.x+a-b})));
  expect(m(a,'outbound',1,.4)).not.toEqual(m(a,'window',1,.4));
  expect(m(a,'returning',-1,.4)).not.toEqual(m(a,'outbound',1,.4));
  expect(m(a,'idle')).not.toEqual(m(a,'outbound'));
  const {shot}=setup();expect(shot().marks.some(k=>k.y===v&&k.w===w&&k.h===7)).toBe(false);
});
test('The real hinged deck has horizontal contact only after native open, closed stack and hinge within genuine gap',()=>{
  const [l,h,f]=L.deck,a=p(l),b=p(h+1),v=p(f),w=b-a;
  const closed=draw(c=>trackDeckFrame(c,a,v,w,false)).marks,opened=draw(c=>trackDeckFrame(c,a,v,w,true)).marks;
  expect(closed.some(k=>k.x===a&&k.y===v&&k.w===w)).toBe(false);
  expect(closed.every(k=>k.x>=b-10&&k.x+k.w<=b+4&&k.y>=v-3&&k.y+k.h<=v+39)).toBe(true);
  expect(opened.some(k=>k.x===a&&k.y===v&&k.w===w&&k.h===8)).toBe(true);
  expect(opened.every(k=>k.x>=a&&k.x+k.w<=b+4&&k.y>=v-3&&k.y+k.h<=v+10)).toBe(true);
  const {track,shot}=setup();expect(track.rows[f]?.slice(l,h+1)).toBe('.'.repeat(h-l+1));
  expect(shot().marks.some(k=>k.x===a&&k.y===v&&k.w===w&&k.h===8)).toBe(false);
});
test('Entire actual mesh catch and narrow rail use grounded bed, mutation removes invalid fixture',()=>{
  const {track,shot}=setup(),[l,h,f]=L.net,v=p(f),a=p(l),b=p(h+1),m=shot().marks;
  expect(track.rows[f]?.slice(l,h+1)).toBe('='.repeat(h-l+1));
  expect(track.rows[L.catch[2]]?.slice(l,h+1)).toBe('#'.repeat(h-l+1));
  const mesh=(k:Mark)=>k.y===v+4&&k.ink==='#a39689';
  expect(m.filter(mesh).length).toBeGreaterThan(b-a-5);
  expect(m.filter(mesh).every(k=>k.x>=a&&k.x+k.w<=b)).toBe(true);
  edit(track,l+4,f,'.');expect(shot().marks.filter(mesh).length).toBeLessThan(10);edit(track,l+4,f,'=');
  const start=L.sled.start[0],railY=p(L.sled.start[2])+22,rail=(k:Mark)=>k.x===p(start)&&k.y===railY&&k.ink==='#8298aa';
  expect(shot().marks.some(rail)).toBe(true);edit(track,start,L.catch[2],'.');expect(shot().marks.some(rail)).toBe(false);
});
test('Grounded drive and local mechanical progress are visually distinct at unchanged actor control',()=>{
  const u=p(L.control[0]+.5),v=p(L.control[1]+1),m=(phase:TrackSledPhase,q:number)=>draw(c=>trackWinchFrame(c,u,v,phase,q)).marks;
  expect(m('idle',0)).not.toEqual(m('outbound',.5));expect(m('window',.7)).not.toEqual(m('open',.7));
  expect(m('outbound',0)).not.toEqual(m('outbound',.5));
  expect(m('open',1).every(k=>k.x>=u-22&&k.x+k.w<=u+22&&k.y>=v-42&&k.y+k.h<=v)).toBe(true);
  const {track,shot}=setup(),foot=(k:Mark)=>k.x===u-7&&k.y===v-4&&k.w===15&&k.h===4;
  expect(shot().marks.some(foot)).toBe(true);
  edit(track,L.control[0],L.control[1]+1,'.');expect(shot().marks.some(foot)).toBe(false);
});
test('Prior Rear painter is preserved exactly, only actual linked new traverse gains rooted braces; future Track02 and Rope remain stone',()=>{
  const {rear,track,shot}=setup(),prefix=draw(base),paint=()=>draw(pamirTrackArchitecture(rear,rear,track,base)),r=paint();
  expect(r.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(r.lights).toEqual(prefix.lights);
  expect(r.marks.length).toBeGreaterThan(prefix.marks.length);
  const u=p(22.5),v=p(16),returnFoot=(k:Mark)=>k.x===u-7&&k.y===v-4&&k.w===15;
  expect(r.marks.some(returnFoot)).toBe(true);
  edit(rear,22,16,'.');expect(paint().marks.some(returnFoot)).toBe(false);edit(rear,22,16,'=');
  const [x,t]=L.rear;edit(rear,x,t,'#');expect(paint()).toEqual(prefix);
  edit(rear,x,t,'.');
  expect(track.rows[L.track02[1]]?.[L.track02[0]]).toBe('#');
  expect(track.rows[L.rope[2]]?.slice(L.rope[0],L.rope[1]+1)).toBe('#'.repeat(L.rope[1]-L.rope[0]+1));
  expect(shot().marks.every(k=>k.x<p(59)||k.y<p(40)||k.y>=p(45))).toBe(true);
  expect(shot().lights).toEqual([]);
});

test('Actual release-window tab sits under the center of the same moving sled, stays visible below the hero and folds away on reverse',()=>{
  const [l,h,f]=L.sled.start,a=p(l),v=p(f),w=p(h-l+1),u=a+w/2;
  const marks=(phase:TrackSledPhase,d:1|-1=1)=>draw(c=>trackSledFrame(c,a,v,w,phase,d,.8)).marks;
  const mount=(m:Mark)=>m.x===u-6&&m.y===v+4&&m.w===13&&m.h===4;
  const open=(m:Mark)=>m.x===u-9&&m.y===v+8&&m.w===19&&m.h===5&&m.ink==='#d0ae82';
  for(const phase of ['idle','outbound','window','returning','ready','open','miss'] as const){
    const frame=marks(phase,phase==='returning'?-1:1);
    expect(frame.some(mount)).toBe(true);
    expect(frame.some(open)).toBe(phase==='window');
  }
  const win=marks('window'),rev=marks('returning',-1),out=marks('outbound');
  for(const dx of [-7,4])expect(win.some(m=>m.x===u+dx&&m.y===v+13&&m.w===4&&m.h===4)).toBe(true);
  expect(out.some(m=>m.x===u-7&&m.y===v+8&&m.w===15&&m.h===4)).toBe(true);
  expect(rev.some(m=>m.x===u-3&&m.y===v+8&&m.w===7&&m.h===8)).toBe(true);
});
