import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {fannSumpArchitecture} from '../src/gfx/expedition-fann-sump';
import {fannBellowsArchitecture} from '../src/gfx/expedition-fann-bellows';
import {makeFannSump} from '../src/world/expedition-fann-sump';
import {makeFannBellows} from '../src/world/expedition-fann-bellows';
import {FANN_SUMP_LAYOUT as S} from '../src/world/fann-sump';
import {sumpLinked} from '../src/story/expedition-fann-sump-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';

type Painter=ReturnType<typeof fannSumpArchitecture>;
type Mark={x:number;y:number;w:number;h:number;ink:string};
const glow:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Painter>=(_c,g)=>{g.push(glow);};
function draw(p:Painter){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);
  return {marks,lights};
}
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
const center=(x:number)=>(x+.5)*TILE;
function setup(){
  const sump=makeFannSump(true),bellows=makeFannBellows(true);
  const shot=()=>draw(fannSumpArchitecture(sump,sump,bellows,base));
  expect(sumpLinked(sump,bellows)).toBe(true);
  return {sump,bellows,shot};
}
test('The recovery spare chain has a real dry supported rack and finite, restrained pixel geometry',()=>{
  const {sump,shot}=setup(),a=shot(),marks=a.marks,[x,y]=S.chain,u=center(x),v=(y+1)*TILE;
  expect(a.lights).toEqual([]);
  expect(marks.length).toBeGreaterThan(300);
  expect(marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
  const mount=(m:Mark)=>m.x===u-20&&m.y===v-40&&m.w===41&&m.h===7&&m.ink==='#31283a';
  const metal=(m:Mark)=>m.x===u-6&&m.y===v-30&&m.w===5&&m.h===7&&m.ink==='#31283a';
  expect(marks.some(mount)).toBe(true);
  expect(marks.some(metal)).toBe(true);
  // A broken support or submerged head-space must remove the fixture,
  // rather than drawing a recovery that the real actor cannot use.
  edit(sump,x-1,y+1,'.');expect(shot().marks.some(mount)).toBe(false);
  edit(sump,x-1,y+1,'#');edit(sump,x,y-1,'~');expect(shot().marks.some(mount)).toBe(false);
});
test('Stopper tabs are anchored to actual masonry and stop far above the quiet deep passage; no static fake bubbles',()=>{
  const {sump,shot}=setup(),[l,t,h,b]=S.stopper,v=(b+1)*TILE,u=center(l);
  const tabs=(m:Mark)=>m.x===u-5&&m.y===v&&m.w===11&&m.h===4;
  const a=shot().marks;
  expect(a.some(tabs)).toBe(true);
  const hoist=(m:Mark)=>m.x===(h+1)*TILE+1&&m.y===(t+1)*TILE+1&&m.w===20&&m.h===13;
  expect(a.some(hoist)).toBe(true);
  edit(sump,h+1,t+1,'~');expect(shot().marks.some(hoist)).toBe(false);
  edit(sump,h+1,t+1,'.');
  const lip=a.filter(m=>m.x>=l*TILE&&m.x+m.w<=(h+1)*TILE&&m.y>=v&&m.y+m.h<=v+10);
  expect(lip.length).toBeGreaterThan(0);
  // Nothing painted in the quiet throat's body; only tiny mounted
  // lower tabs close to its ceiling and floor wear at the real bed.
  expect(a.filter(m=>m.x>=l*TILE&&m.x+m.w<=(h+1)*TILE&&m.y>=v+8&&m.y+m.h<=(S.pool[3]+1)*TILE-4)).toEqual([]);
  // No bright water-bubble palette, or any unearned light source.
  expect(a.some(m=>m.ink==='#a9d5d3'||m.ink==='#658f96'||m.ink==='#dffcff')).toBe(false);
  const [bx,by]=S.bubbles,[cx,cy,cw,ch]=S.current;
  expect(sump.ents?.filter(e=>e.type==='fannAirBubbles'||e.type==='bubbles')).toEqual([{type:'fannAirBubbles',x:bx,y:by}]);
  expect(bx>=cx&&bx<cx+cw&&by>=cy&&by<cy+ch&&by<b).toBe(true);
  expect(sump.rows[by]?.[bx]).toBe('~');
  edit(sump,l,t-1,'.');expect(shot().marks.some(tabs)).toBe(false);
  edit(sump,l,t-1,'#');edit(sump,l,b+1,'.');expect(shot().marks.some(tabs)).toBe(false);
});
test('The roof and refuge trims are narrow accents attached only to real water and solid faces',()=>{
  const {sump,shot}=setup(),[l,,y]=S.roof;
  const mark=(m:Mark)=>m.x===l*TILE&&m.y===y*TILE&&m.w===6&&m.ink==='#31283a';
  const all=shot().marks;
  expect(all.some(mark)).toBe(true);
  edit(sump,l-1,y,'.');
  expect(shot().marks.some(mark)).toBe(false);
  // Unknown or closed planned exits never acquire an art threshold.
  expect(all.some(m=>m.x<4*TILE&&m.y>=5*TILE&&m.y<12*TILE)).toBe(false);
  expect(all.some(m=>m.x>=115*TILE&&m.y>=39*TILE&&m.y<=45*TILE)).toBe(false);
});
test('The old exact Bellows artist is preserved byte-for-byte before local shaft trim, malformed links produce none',()=>{
  const {sump,bellows}=setup();
  const old=makeFannBellows(false);
  const prior=draw(fannBellowsArchitecture(old)),next=draw(fannBellowsArchitecture(bellows));
  expect(next).toEqual(prior);
  const combined=draw(fannSumpArchitecture(bellows,sump,bellows,fannBellowsArchitecture(bellows)));
  expect(combined.marks.slice(0,prior.marks.length)).toEqual(prior.marks);
  const newMarks=combined.marks.slice(prior.marks.length);
  expect(newMarks.length).toBeGreaterThan(20);
  expect(newMarks.every(m=>m.x>=72*TILE&&m.x+m.w<=100*TILE&&m.y>=28*TILE&&m.y+m.h<=51*TILE)).toBe(true);
  expect(fannSumpArchitecture(makeFannSump(false),sump,bellows,base)).toBe(base);
  expect(fannSumpArchitecture(sump,sump,old,base)).toBe(base);
  expect(fannSumpArchitecture({...sump,x:sump.x+1},sump,bellows,base)).toBe(base);
  edit(sump,S.roof[0],S.roof[2],'#');
  expect(fannSumpArchitecture(bellows,sump,bellows,base)).toBe(base);
});
