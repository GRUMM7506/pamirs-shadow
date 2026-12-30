import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {trackMittenFrame,type TrackMittenPhase} from '../src/gfx/pamir-track-mitten';
import {pamirTrackMittenArchitecture} from '../src/gfx/expedition-pamir-mitten';
import {makePamirTrack03} from '../src/world/expedition-pamir-track03';
import {makePamirTrack02} from '../src/world/expedition-pamir-track02';
import {PAMIR_TRACK03_LAYOUT as L} from '../src/world/pamir-track03-route';
import {trackThreeLinked} from '../src/story/expedition-pamir-track-three-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';
type Painter=(c:CanvasRenderingContext2D,g:SceneGlow[])=>void;
type Mark={x:number;y:number;w:number;h:number;ink:string};
function draw(p:Painter|undefined){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);return {marks,lights};
}
const p=(x:number)=>Math.round(x*TILE);
test('Recognizable physical mitten hangs by cuff, real thumb silhouette unlike a rectangle; only genuine earned phase adds stitched sole/heel',()=>{
  const u=p(91.5),v=p(8),frame=(phase:TrackMittenPhase,q=0)=>draw(c=>trackMittenFrame(c,u,v,phase,q)).marks;
  const idle=frame('idle'),earned=frame('earned');
  for(const phase of ['armed','wall','swap','dash','miss'] as const)expect(frame(phase,.8)).toEqual(idle);
  expect(earned.slice(0,idle.length)).toEqual(idle);
  const shape=idle.filter(k=>k.ink==='#332f40'&&k.y>=v-42&&k.y<v-12&&k.w>=8);
  const widths=new Set(shape.map(k=>k.w));
  expect(widths.size).toBeGreaterThan(5);
  expect(shape.some(k=>k.x<=u-14&&k.y>=v-33&&k.y<v-23)).toBe(true); // actual thumb
  expect(idle.some(k=>k.x===u-7&&k.y===v-51&&k.w===15&&k.h===4)).toBe(true); // peg
  expect(earned.length).toBeGreaterThan(idle.length);
  expect(earned.slice(idle.length).every(k=>k.x>=u-6&&k.x+k.w<=u+6&&k.y>=v-34&&k.y+k.h<=v-16)).toBe(true);
  expect(earned.every(k=>k.y>=v-51&&k.y+k.h<=v-10)).toBe(true);
  expect(draw(c=>trackMittenFrame(c,NaN,v,'earned')).marks).toEqual([]);
});

function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
const glow:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:Painter=(c,g)=>{c.fillRect(8,10,3,4);g.push(glow);};
function setup(){
  const two=makePamirTrack02(true,true),three=makePamirTrack03(true);
  expect(trackThreeLinked(two,three)).toBe(true);
  return {two,three,shot:()=>draw(pamirTrackMittenArchitecture(three,two,three,base))};
}
test('Actual opposite rock faces and low roof have narrow attached scuffs, not visual footholds or invented ice',()=>{
  const {three,shot}=setup(),m=shot().marks;
  for(const [[x,a,b],d] of [[L.leftWall,1],[L.rightWall,-1]] as const){
    const u=p(x+(d===1?1:0))+(d===1?0:-5);
    const exposed=Array.from({length:b-a+1},(_,i)=>a+i).find(y=>three.rows[y]?.[x+d]==='.');
    expect(exposed).toBeDefined();if(exposed===undefined)continue;
    const v=p(exposed+.5),mount=(k:Mark)=>k.x===u&&k.y===v-5&&k.w===5&&k.h===10;
    expect(three.rows[exposed]?.[x]).toBe('#');
    expect(m.some(mount)).toBe(true);edit(three,x,exposed,'.');expect(shot().marks.some(mount)).toBe(false);edit(three,x,exposed,'#');
    for(let y=a;y<exposed;y++)expect(m.some(k=>k.x===u&&k.y===p(y+.5)-5&&k.w===5&&k.h===10)).toBe(false);
  }
  const [a,b,f]=L.ceiling,roof=(k:Mark)=>k.x===p(a)+1&&k.y===p(f+1)&&k.w===14&&k.h===3;
  expect(m.some(roof)).toBe(true);edit(three,b,f,'.');expect(shot().marks.some(roof)).toBe(false);edit(three,b,f,'#');
  const [l,h,ff]=L.ice,ice=(k:Mark)=>k.ink==='#86adbd'&&k.y===p(ff)-2;
  expect(three.rows[ff]?.slice(l,h+1)).toBe('I'.repeat(h-l+1));
  expect(shot().marks.filter(ice).length).toBeGreaterThan(20);
  expect(shot().marks.filter(ice).every(k=>k.x>=p(l)&&k.x+k.w<=p(h+1))).toBe(true);
  edit(three,l,ff,'#');expect(shot().marks.filter(ice)).toEqual([]);
});
test('Genuine hard launch and landing slabs are supported by rooted legs into actual hard catch; entire flat safety mesh is within native catch',()=>{
  const {three,shot}=setup(),[a,b,f]=L.net,v=p(f);
  expect(three.rows[f]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));
  const net=(k:Mark)=>k.ink==='#a39689'&&k.y===v-8&&k.x>=p(a)&&k.x<p(b+1);
  expect(shot().marks.filter(net).length).toBeGreaterThan(p(b-a+1)-2);
  expect(shot().marks.filter(net).every(k=>k.x+k.w<=p(b+1))).toBe(true);
  const tx=L.launch[0]+3,u=p(tx+.5),top=p(L.launch[2]+4),post=(k:Mark)=>k.x===u-4&&k.y===top&&k.w===9&&k.h===v-top;
  expect(shot().marks.some(post)).toBe(true);
  edit(three,a+1,f,'.');expect(shot().marks.filter(net).length).toBeLessThan(10);edit(three,a+1,f,'#');
  edit(three,tx,f,'.');expect(shot().marks.some(post)).toBe(false);
});
test('Far physical glove rack and lower repair bench are grounded; no cached reward embroidery or distant Track04 preview',()=>{
  const {three,shot}=setup(),[x,y]=L.glove,u=p(x+.5),v=p(y+1),foot=(k:Mark)=>k.x===u-23-7&&k.y===v-4&&k.w===15&&k.h===4;
  expect(shot().marks.some(foot)).toBe(true);edit(three,x,y+1,'.');expect(shot().marks.some(foot)).toBe(false);edit(three,x,y+1,'#');
  const r=p(29.5),f=p(30),repair=(k:Mark)=>k.x===r-16-7&&k.y===f-4&&k.w===15&&k.h===4;
  expect(shot().marks.some(repair)).toBe(true);edit(three,29,30,'.');expect(shot().marks.some(repair)).toBe(false);edit(three,29,30,'#');
  expect(shot().marks.some(k=>k.ink==='#93625f'||k.ink==='#cfb28d')).toBe(false);
  expect(shot().lights).toEqual([]);
  expect(three.rows[L.future[2]]?.slice(L.future[0],L.future[1]+1)).toBe('#'.repeat(L.future[1]-L.future[0]+1));
  expect(shot().marks.every(k=>!(k.x>=p(120)&&k.y>=p(17)))).toBe(true);
});
test('Exact old Gust painter prefix unchanged, new roof collar supported only when both exact linked hatches are authored',()=>{
  const {two,three}=setup(),prefix=draw(base),paint=()=>draw(pamirTrackMittenArchitecture(two,two,three,base)),result=paint();
  expect(result.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(result.lights).toEqual(prefix.lights);
  expect(result.marks.length).toBeGreaterThan(prefix.marks.length);
  const [a,b,f]=L.priorSteps[0],u=p(b+.5),v=p(f),post=(k:Mark)=>k.x===u-4&&k.y===v+5&&k.w===9;
  expect(result.marks.some(post)).toBe(true);
  const [l,,edge]=L.prior;edit(two,l,edge,'#');expect(paint()).toEqual(prefix);edit(two,l,edge,'.');
  const [la,,be]=L.bottom;edit(three,la,be-1,'.');expect(paint()).toEqual(prefix);
  expect(a<b).toBe(true);
});
