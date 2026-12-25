import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {trackOverhangNetFrame} from '../src/gfx/pamir-track-overhang';
import {pamirTrackOverhangArchitecture} from '../src/gfx/expedition-pamir-overhang';
import {pamirTrackMittenArchitecture} from '../src/gfx/expedition-pamir-mitten';
import {makePamirTrack04} from '../src/world/expedition-pamir-track04';
import {makePamirTrack03} from '../src/world/expedition-pamir-track03';
import {makePamirTrack02} from '../src/world/expedition-pamir-track02';
import {PAMIR_TRACK04_LAYOUT as L} from '../src/world/pamir-track04-route';
import {trackFourLinked} from '../src/story/expedition-pamir-track-four-route';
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
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
const glow:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:Painter=(c,g)=>{c.fillRect(8,10,3,4);g.push(glow);};
function setup(){
  const two=makePamirTrack02(true,true),three=makePamirTrack03(true,true),four=makePamirTrack04(true);
  expect(trackFourLinked(three,four)).toBe(true);
  return {two,three,four,shot:()=>draw(pamirTrackOverhangArchitecture(four,three,four,base))};
}
test('Real second net unrolls from actual right spindle, partial hangs below true floor and never previews an active flat collider',()=>{
  const [a,b,f]=L.secondNet,l=p(a),r=p(b+1),v=p(f),w=r-l;
  const frame=(q:number,s:boolean)=>draw(c=>trackOverhangNetFrame(c,l,v,w,q,s)).marks;
  const closed=frame(0,false),half=frame(.5,false),almost=frame(.95,false),stretched=frame(1,true);
  const contact=(m:Mark)=>m.x===l&&m.y===v&&m.w===w&&m.h===3;
  const axle=(m:Mark)=>m.x===r-5&&m.y===v-4&&m.w===8&&m.h===15;
  for(const [m,s] of [[closed,false],[half,false],[almost,false],[frame(1,false),false],[stretched,true]] as const){
    expect(m.some(contact)).toBe(s);expect(m.some(axle)).toBe(true);
    expect(m.every(k=>k.x>=l-3&&k.x+k.w<=r+4&&k.y>=v-4&&k.y+k.h<=v+32)).toBe(true);
  }
  expect(Math.min(...closed.map(k=>k.x))).toBeGreaterThan(r-22);
  expect(Math.min(...half.map(k=>k.x))).toBeGreaterThan(l+20);
  expect(Math.min(...almost.map(k=>k.x))).toBeLessThan(l+10);
  expect(stretched).toEqual(frame(0,true));
  expect(draw(c=>trackOverhangNetFrame(c,NaN,v,w,0,false)).marks).toEqual([]);
});
test('Actual overhang end is visibly marked precisely at the real obstructing stone boundary, no paint beyond the exit',()=>{
  const {four,shot}=setup(),[a,b,f]=L.ceiling,x=p(b+1),v=p(f+1);
  const lip=(k:Mark)=>k.x===x-10&&k.y===v-5&&k.w===10&&k.h===8;
  expect(four.rows[f]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));expect(four.rows[f]?.[b+1]).toBe('.');
  expect(shot().marks.some(lip)).toBe(true);
  edit(four,b,f,'.');expect(shot().marks.some(lip)).toBe(false);edit(four,b,f,'#');
  edit(four,b+1,f,'#');expect(shot().marks.some(lip)).toBe(false);
});
test('Actual second-net mounts rest on true left launch rock and right high ledge, no cached flat contact or painted gap',()=>{
  const {four,shot}=setup(),[a,b,f]=L.secondNet,v=p(f),u=p(a-2+.5),w=p(b-a+1);
  const foot=(k:Mark)=>k.x===u-7&&k.y===p(L.launch[2])-4&&k.w===15&&k.h===4;
  expect(four.rows[f]?.slice(a,b+1)).toBe('.'.repeat(b-a+1));
  expect(four.rows[L.launch[2]]?.[a-2]).toBe('#');expect(four.rows[L.launch[2]]?.[a-1]).toBe('.');
  expect(shot().marks.some(foot)).toBe(true);
  expect(shot().marks.some(k=>k.x===p(a)&&k.y===v&&k.w===w&&k.h===3)).toBe(false);
  edit(four,a-2,L.launch[2],'.');expect(shot().marks.some(foot)).toBe(false);edit(four,a-2,L.launch[2],'#');
  edit(four,b+1,f,'.');expect(shot().marks.some(foot)).toBe(false);
});
test('True hard lower catch remains independent of earned second net, grounded real launch/landing slabs and anchored finish rack',()=>{
  const {four,shot}=setup(),[a,b,f]=L.catch,v=p(f);
  const mat=(k:Mark)=>k.ink==='#a39689'&&k.y===v-8&&k.x>=p(a)&&k.x<p(b+1);
  expect(four.rows[f]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));
  expect(shot().marks.filter(mat).length).toBeGreaterThan(p(b-a+1)-2);
  const u=p(35.5),top=p(L.launch[2]+1),post=(k:Mark)=>k.x===u-4&&k.y===top&&k.w===9&&k.h===v-top;
  expect(shot().marks.some(post)).toBe(true);edit(four,35,f,'.');expect(shot().marks.some(post)).toBe(false);edit(four,35,f,'#');
  const [tx,y]=L.finish,g=p(tx+.5),floor=p(y+1),foot=(k:Mark)=>k.x===g-16-7&&k.y===floor-4&&k.w===15&&k.h===4;
  expect(shot().marks.some(foot)).toBe(true);edit(four,tx,y+1,'.');expect(shot().marks.some(foot)).toBe(false);
  expect(shot().lights).toEqual([]);
});
test('Existing Track03 white ridge remains byte-identical across true new mixed one-way collar, no duplicate or invalid reveal',()=>{
  const {two,three,four}=setup(),old=makePamirTrack03(true);
  const oldPainter=pamirTrackMittenArchitecture(old,two,old),priorBase=pamirTrackMittenArchitecture(three,two,three);
  const ridge=(k:Mark)=>k.x>=p(130)&&k.x<p(146)&&k.y>=p(11)-65&&k.y<p(11)&&k.w===1&&
    ['#435469','#bacbd8','#8298aa','#53677a','#637080'].includes(k.ink);
  const oldRidge=draw(oldPainter).marks.filter(ridge);
  expect(oldRidge.length).toBeGreaterThan(100);
  expect(draw(priorBase).marks.filter(ridge)).toEqual([]);
  const painter=()=>pamirTrackOverhangArchitecture(three,three,four,priorBase);
  expect(draw(painter()).marks.filter(ridge)).toEqual(oldRidge);
  expect(pamirTrackOverhangArchitecture(old,old,four,oldPainter)).toBe(oldPainter);
  // Narrow mixed mouth condition; malformed support or actual
  // mutual hatch removes only the linked redraw, not old art.
  edit(three,130,11,'#');expect(draw(painter()).marks.filter(ridge)).toEqual([]);edit(three,130,11,'=');
  const [l,,edge]=L.prior;edit(three,l,edge,'#');expect(draw(painter())).toEqual(draw(priorBase));
});
test('Old painter prefix exact, new physically linked shaft braces only; future Track05 remains stone and no remote preview',()=>{
  const {three,four,shot}=setup(),prefix=draw(base),paint=()=>draw(pamirTrackOverhangArchitecture(three,three,four,base));
  const result=paint();
  expect(result.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(result.lights).toEqual(prefix.lights);
  expect(result.marks.length).toBeGreaterThan(prefix.marks.length);
  const [x,t,b]=L.future;for(let y=t;y<=b;y++)expect(four.rows[y]?.[x]).toBe('#');
  expect(shot().marks.every(k=>!(k.x<p(x)&&k.y>=p(t)&&k.y<p(b+1)))).toBe(true);
  const [l,,edge]=L.roof;edit(four,l,edge,'#');expect(paint()).toEqual(prefix);
});
