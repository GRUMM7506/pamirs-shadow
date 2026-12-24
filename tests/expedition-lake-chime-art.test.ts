import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {lakeChimeArchitecture} from '../src/gfx/expedition-lake-chime';
import {lakeChimeStationFrame,lakeChimePulse,lakeChimeIndicator,lakeChimeReflection,type LakeChimePhase} from '../src/gfx/lake-chime-trial';
import {makeLakeChime} from '../src/world/expedition-lake-chime';
import {makeBird} from '../src/world/expedition-bird';
import {makeLakeHorn} from '../src/world/expedition-lake-horn';
import {LAKE_CHIME_LAYOUT as L} from '../src/world/lake-chime-route';
import {lakeChimeLinked} from '../src/story/expedition-lake-chime-route';
import type {SceneGlow} from '../src/gfx/scenery';
import type {RoomDef} from '../src/world/room';

type Painter=ReturnType<typeof lakeChimeArchitecture>;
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
  const chime=makeLakeChime(true,true),bird=makeBird(true,true,true),horn=makeLakeHorn(true,true,true,true);
  expect(lakeChimeLinked(chime,bird,'bird')).toBe(true);expect(lakeChimeLinked(chime,horn,'horn')).toBe(true);
  return {chime,bird,horn,shot:()=>draw(lakeChimeArchitecture(chime,chime,{bird,horn},base))};
}
test('All three tube detents visibly change the real native tube shape; no correct-setting highlight before signal',()=>{
  const u=p(30.5),v=p(11);
  const marks=(s:number,phase:LakeChimePhase='idle',d:1|-1=1)=>draw(c=>lakeChimeStationFrame(c,u,v,s,phase,d)).marks;
  for(const s of [0,1,2]){
    const m=marks(s);
    expect(m.length).toBeGreaterThan(30);
    expect(m.every(q=>q.x>=u-35&&q.x+q.w<=u+35&&q.y>=v-57&&q.y+q.h<=v)).toBe(true);
    expect(m.filter(q=>q.ink==='#e0c49b'&&q.w===7&&q.h===1)).toHaveLength(2);
    expect(m).toEqual(marks(s,'matched')); // no early solution colour or post-result flicker on tube
  }
  expect(marks(0)).not.toEqual(marks(1));expect(marks(1)).not.toEqual(marks(2));
  expect(marks(1)).not.toEqual(marks(1,'outbound'));expect(marks(1)).not.toEqual(marks(1,'idle',-1));
  expect(marks(4)).toEqual([]);
});
test('Actual transient echo is a compact moving wave, outbound/return distinguishable by geometry not just colour',()=>{
  const wave=(t:number,k:'outbound'|'return')=>draw(c=>lakeChimePulse(c,20,40,220,40,t,k)).marks;
  const a=wave(.2,'outbound'),b=wave(.8,'outbound');
  expect(a.length).toBeGreaterThan(0);expect(a.every(q=>q.x>=45&&q.x+q.w<=65)).toBe(true);
  expect(b).toEqual(a.map(q=>({...q,x:q.x+120})));
  expect(wave(.2,'return').length).toBeGreaterThan(a.length);
  // On timber, the single outgoing arc has a brighter 3px core
  // surrounded by 5px dark pixels; returned double arcs are unchanged.
  expect(a.every(q=>q.ink==='#f2dfb9'?q.w===3&&q.h===3:q.ink==='#24383b'&&q.w===5&&q.h===5)).toBe(true);
  expect(a.some(q=>q.ink==='#f2dfb9')).toBe(true);
  expect(a.map(q=>q.ink).lastIndexOf('#24383b')).toBeLessThan(a.map(q=>q.ink).indexOf('#f2dfb9'));
  expect(wave(.2,'return').every(q=>q.ink==='#9dcfc1'?q.w===2&&q.h===2:q.ink==='#24383b'&&q.w===4&&q.h===4)).toBe(true);
  expect(wave(.2,'return').every(q=>q.x>=40&&q.x+q.w<=65)).toBe(true);
  expect(draw(c=>lakeChimePulse(c,0,20,0,20,.5,'return')).marks).toEqual([]);
});
test('Real mounted receiver reed plate distinguishes arrival, reflection, miss and matching without sound or global flashes',()=>{
  const u=p(57.5),v=p(11),marks=(phase:LakeChimePhase)=>draw(c=>lakeChimeIndicator(c,u,v,phase)).marks;
  for(const phase of ['idle','outbound','return','miss','matched'] as const){
    const m=marks(phase);
    expect(m.every(q=>q.x>=u-14&&q.x+q.w<=u+15&&q.y>=v-36&&q.y+q.h<=v-9)).toBe(true);
  }
  expect(new Set((['idle','outbound','return','miss','matched'] as const).map(q=>JSON.stringify(marks(q)))).size).toBe(5);
  const partial=(a:readonly boolean[],b:readonly boolean[],phase:LakeChimePhase)=>draw(c=>lakeChimeIndicator(c,u,v,phase,a,b)).marks;
  const west=partial([false,true],[false,true],'miss'),east=partial([true,false],[true,false],'miss');
  expect(west).not.toEqual(east);
  expect(west.some(q=>q.ink==='#9dcfc1'&&q.x===u-7&&q.y===v-30)).toBe(true);
  expect(east.some(q=>q.ink==='#9dcfc1'&&q.x===u+3&&q.y===v-30)).toBe(true);
  expect(partial([false,false],[false,true],'return')).not.toEqual(partial([false,false],[true,false],'return'));

});
test('Authored Chime only caches true mounted tube/receiver hardware and real bed-rooted water piers',()=>{
  const {chime,shot}=setup(),m=shot().marks;
  expect(shot().lights).toEqual([]);
  for(const [x,y] of [L.pipeA,L.pipeB]){
    const u=p(x+.5),v=p(y+1),foot=(k:Mark)=>k.x===u-14-6&&k.y===v-4&&k.w===13&&k.h===4;
    expect(m.some(foot)).toBe(true);
    edit(chime,x,y+1,'.');expect(shot().marks.some(foot)).toBe(false);edit(chime,x,y+1,'#');
  }
  for(const [a,b,f] of [...L.piers,...L.recovery]){
    const u=p(a+.5),foot=(k:Mark)=>k.x===u-6&&k.y===p(15)-4&&k.w===13&&k.h===4;
    expect(chime.rows[f]?.slice(a,b+1)).toBe('='.repeat(b-a+1));expect(m.some(foot)).toBe(true);
    edit(chime,a,15,'.');expect(shot().marks.some(foot)).toBe(false);edit(chime,a,15,'#');
  }
  expect(m.every(q=>!(q.x>=p(13)&&q.x<p(17)&&q.y<p(1)))).toBe(true); // future rim still stone
});
test('Old Bird/Horn painter prefix remains exact; absent or malformed actual reciprocals do not expose new collar art',()=>{
  const {chime,bird,horn}=setup(),prefix=draw(base);
  for(const [r,branch] of [[bird,'bird'],[horn,'horn']] as const){
    const painter=()=>lakeChimeArchitecture(r,chime,{bird,horn},base),result=draw(painter());
    expect(result.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(result.lights).toEqual(prefix.lights);
    expect(result.marks.length).toBeGreaterThan(prefix.marks.length);
    const gate=r.ents?.find(q=>q.type==='gate'&&q.flag==='design:net'&&q.x===(branch==='bird'?43:13)&&q.y===(branch==='bird'?0:17));
    expect(gate).toBeDefined();if(!gate)continue;
    edit(r,gate.x,gate.y,'#');expect(draw(painter())).toEqual(prefix);
  }
});

test('Wet glint is transient and local to exact water centers, not an idle hint or a fake support',()=>{
  const {chime}=setup();
  for(const [x,y] of [L.reflect,L.reflect2]){
    expect(chime.rows[y]?.[x]).toBe('~');
    const u=p(x+.5),v=p(y+.5),glint=(phase:LakeChimePhase)=>draw(c=>lakeChimeReflection(c,u,v,phase)).marks;
    expect(glint('idle')).toEqual([]);expect(glint('outbound')).toEqual([]);expect(glint('miss')).toEqual([]);
    expect(glint('return').length).toBeGreaterThan(5);
    expect(glint('return').every(q=>q.x>=u-12&&q.x+q.w<=u+13&&q.y>=v-3&&q.y+q.h<=v+4)).toBe(true);
  }
});
