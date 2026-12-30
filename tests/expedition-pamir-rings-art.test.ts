import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {trackRingsChainFrame} from '../src/gfx/pamir-track-rings';
import {pamirTrackRingsArchitecture} from '../src/gfx/expedition-pamir-rings';
import {pamirTrackIceReboundArchitecture,iceReboundLinkedCatchMat} from '../src/gfx/expedition-pamir-ice-rebound';
import {makePamirTrack06} from '../src/world/expedition-pamir-track06';
import {makePamirTrack05} from '../src/world/expedition-pamir-track05';
import {makePamirTrack04} from '../src/world/expedition-pamir-track04';
import {PAMIR_TRACK06_LAYOUT as L} from '../src/world/pamir-track06-route';
import {trackSixLinked} from '../src/story/expedition-pamir-track-six-route';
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
  const four=makePamirTrack04(true,true),five=makePamirTrack05(true,true),six=makePamirTrack06(true);
  expect(trackSixLinked(five,six)).toBe(true);
  return {four,five,six,shot:()=>draw(pamirTrackRingsArchitecture(six,five,six,base))};
}
test('Two exact native Anchor entities have genuine roof suspension ending at actual native ring top, no fake hook circle or light added',()=>{
  const {six,shot}=setup(),m=shot().marks;
  expect(six.ents?.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual([L.first,L.second]);
  for(const [[tx,ty],roof] of [[L.first,4],[L.second,5]] as const){
    const u=p(tx+.5),top=p(roof+1),end=p(ty+.5)-4;
    const mount=(k:Mark)=>k.x===u-9&&k.y===top&&k.w===19&&k.h===7;
    const tip=(k:Mark)=>k.x===u-3&&k.y===end-4&&k.w===7&&k.h===5;
    expect(six.rows[roof]?.[tx]).toBe('#');expect(m.some(mount)).toBe(true);expect(m.some(tip)).toBe(true);
    edit(six,tx,roof,'.');expect(shot().marks.some(mount)).toBe(false);edit(six,tx,roof,'#');
    edit(six,tx,ty-1,'#');expect(shot().marks.some(mount)).toBe(false);edit(six,tx,ty-1,'.');
    const e=six.ents!.find(z=>z.type==='anchor'&&z.x===tx&&z.y===ty)!;
    six.ents!.push({...e});expect(shot().marks.some(mount)).toBe(false);six.ents!.pop();
  }
  expect(m.some(k=>['#1f8f96','#e0fff8','#7af0e8','#3fe0d0'].includes(k.ink))).toBe(false); // engine-only sprite
  expect(shot().lights).toEqual([]);
});
test('Earned local cord line and square shackle appear only after genuine proof, remain inside note plane, never a third hook',()=>{
  const u=p(L.read[0]+.5),v=p(L.read[1]+1);
  expect(draw(c=>trackRingsChainFrame(c,u,v,false)).marks).toEqual([]);
  const m=draw(c=>trackRingsChainFrame(c,u,v,true)).marks;
  expect(m.length).toBeGreaterThan(25);
  expect(m.every(k=>k.x>=u-18&&k.x+k.w<=u+21&&k.y>=v-38&&k.y+k.h<=v-10)).toBe(true);
  expect(m.some(k=>k.x===u+11&&k.y===v-30&&k.w===8&&k.h===10)).toBe(true);
  expect(m.some(k=>['#1f8f96','#e0fff8','#7af0e8','#3fe0d0'].includes(k.ink))).toBe(false);
});
test('Actual lower catch and return landing remain firmly rooted, physical note mount cannot float or reveal reward',()=>{
  const {six,shot}=setup(),[a,b,f]=L.catch,v=p(f),mat=(k:Mark)=>k.ink==='#a39689'&&k.y===v-8&&k.x>=p(a)&&k.x<p(b+1);
  expect(six.rows[f]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));
  expect(shot().marks.filter(mat).length).toBeGreaterThan(p(b-a+1)-2);
  const u=p(61.5),post=(k:Mark)=>k.x===u-4&&k.y===p(12)&&k.w===9&&k.h===v-p(12);
  expect(shot().marks.some(post)).toBe(true);edit(six,61,f,'.');expect(shot().marks.some(post)).toBe(false);edit(six,61,f,'#');
  const [x,y]=L.read,g=p(x+.5),floor=p(y+1),foot=(k:Mark)=>k.x===g-17-7&&k.y===floor-4&&k.w===15&&k.h===4;
  expect(shot().marks.some(foot)).toBe(true);edit(six,x,y+1,'.');expect(shot().marks.some(foot)).toBe(false);
});
test('Existing 05 exact woven catch survives mixed real one-way descent with byte-identical draw sequence, no duplicate or ghost support',()=>{
  const {four,five,six}=setup(),old=makePamirTrack05(true),oldPainter=pamirTrackIceReboundArchitecture(old,four,old);
  const basePainter=pamirTrackIceReboundArchitecture(five,four,five),preserved=draw(c=>iceReboundLinkedCatchMat(c,five)).marks;
  expect(preserved.length).toBeGreaterThan(100);
  const seq=(marks:Mark[])=>{
    const first=JSON.stringify(preserved[0]);
    return marks.reduce((n,m,i)=>n+(JSON.stringify(m)===first&&JSON.stringify(marks.slice(i,i+preserved.length))===JSON.stringify(preserved)?1:0),0);
  };
  expect(seq(draw(oldPainter).marks)).toBe(1);
  expect(seq(draw(basePainter).marks)).toBe(0);
  const linked=()=>pamirTrackRingsArchitecture(five,five,six,basePainter);
  expect(seq(draw(linked()).marks)).toBe(1);
  expect(pamirTrackRingsArchitecture(old,old,six,oldPainter)).toBe(oldPainter);
  expect(draw(c=>iceReboundLinkedCatchMat(c,old)).marks).toEqual([]);
  edit(five,44,47,'.');expect(seq(draw(linked()).marks)).toBe(0);edit(five,44,47,'=');
  edit(five,48,46,'#');expect(seq(draw(linked()).marks)).toBe(0);
});
test('Prior painter prefix exact and genuine new collar only; future bottom remains stone without decorative preview',()=>{
  const {five,six,shot}=setup(),prefix=draw(base),paint=()=>draw(pamirTrackRingsArchitecture(five,five,six,base)),result=paint();
  expect(result.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(result.lights).toEqual(prefix.lights);
  expect(result.marks.length).toBeGreaterThan(prefix.marks.length);
  const [a,b,f]=L.future;expect(six.rows[f]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));
  expect(shot().marks.every(k=>!(k.x>=p(a)&&k.x<p(b+1)&&k.y>=p(f-1)))).toBe(true);
  const [l,,edge]=L.prior;edit(five,l,edge,'#');expect(paint()).toEqual(prefix);
});
