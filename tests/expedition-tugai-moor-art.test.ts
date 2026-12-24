import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {tugaiMoorArchitecture} from '../src/gfx/expedition-tugai-moor';
import {moorBoatFrame,moorLineFrame,moorCarriageFrame,type MoorBoatPhase} from '../src/gfx/tugai-moor-trial';
import {tugaiCottonArchitecture} from '../src/gfx/expedition-tugai-cotton';
import {makeTugaiMoor} from '../src/world/expedition-tugai-moor';
import {makeTugaiCotton} from '../src/world/expedition-tugai-cotton';
import {makeTugaiNet} from '../src/world/expedition-tugai-net';
import {TUGAI_MOOR_LAYOUT as L} from '../src/world/moor-route';
import {moorLinked} from '../src/story/expedition-tugai-moor-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';

type Painter=ReturnType<typeof tugaiMoorArchitecture>;
type Mark={x:number;y:number;w:number;h:number;ink:string};
const glow:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:NonNullable<Painter>=(c,g)=>{c.fillRect(8,10,3,4);g.push(glow);};
function draw(p:Painter){
  const marks:Mark[]=[],lights:SceneGlow[]=[];
  const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
  p?.(c as unknown as CanvasRenderingContext2D,lights);return {marks,lights};
}
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
function setup(){
  const moor=makeTugaiMoor(true,true),cotton=makeTugaiCotton(true,true,true);
  expect(moorLinked(moor,cotton,'free')).toBe(true);expect(moorLinked(moor,cotton,'fare')).toBe(true);
  return {moor,cotton,shot:()=>draw(tugaiMoorArchitecture(moor,moor,cotton,base))};
}
const p=(x:number)=>Math.round(x*TILE),rive=L.carriage;
const railY=p(rive.anchor[1]+.5),floorY=p(rive.start[2]),deckWidth=p(rive.start[1]-rive.start[0]+1);
const ax=p(L.blueRibbon[0]+.5),ay=p(L.blueRibbon[1]+.5),boatX=p(L.boat[1]+.5),waterY=p(L.boat[2]);
test('Actual fixed cable is mounted to real piling, launch and overhead roof, not a second walkable deck',()=>{
  const {moor,shot}=setup(),marks=shot().marks;
  const mast=(m:Mark)=>m.x===p(28.5)-4&&m.y===railY-2&&m.w===9&&m.h===p(L.pile[2])-railY+2;
  const roof=(m:Mark)=>m.x===p(rive.anchor[0]+.5)-8&&m.y===p(rive.anchor[1])&&m.w===17&&m.h===5;
  expect(marks.some(mast)).toBe(true);expect(marks.some(roof)).toBe(true);expect(shot().lights).toEqual([]);
  for(const [l,h,f] of [rive.start,rive.end])expect(moor.rows[f]?.slice(l,h+1).includes('.')).toBe(true);
  const deck=(m:Mark)=>m.y===floorY&&m.w===deckWidth&&m.h===6;
  expect(marks.some(deck)).toBe(false);
  edit(moor,28,L.pile[2],'.');expect(shot().marks.some(mast)).toBe(false);edit(moor,28,L.pile[2],'#');
  edit(moor,rive.anchor[0],rive.anchor[1]-1,'.');expect(shot().marks.some(roof)).toBe(false);
  expect(marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
});
test('Dynamic rope carriage translates the same genuine one-way deck, with no additional deck or phantom landing',()=>{
  const left=p(rive.start[0]),end=p(rive.end[0]);
  const shot=(x:number)=>draw(c=>moorCarriageFrame(c,x,railY,floorY,deckWidth)).marks;
  expect(shot(left)).toEqual(shot(end).map(m=>({...m,x:m.x+left-end})));
  for(const x of [left,end,Math.round((left+end)/2)]){
    const marks=shot(x),deck=(m:Mark)=>m.x===x&&m.y===floorY&&m.w===deckWidth&&m.h===6;
    expect(marks.filter(deck).length).toBe(1);
    expect(marks.every(m=>m.x>=x-1&&m.x+m.w<=x+deckWidth+1&&m.y>=railY-3&&m.y+m.h<=floorY+8)).toBe(true);
  }
  expect(draw(c=>moorCarriageFrame(c,left,railY,railY+2,deckWidth)).marks).toEqual([]);
});
test('The one moving boat is a native hull, not a rectangle or a solid platform; rope follows the genuine connected phase',()=>{
  const boat=(phase:MoorBoatPhase,progress:number,x=boatX)=>draw(c=>moorBoatFrame(c,x,waterY,phase,progress)).marks;
  expect(boat('idle',0).length).toBeGreaterThan(20);expect(boat('idle',0)).toEqual(boat('ready',0));
  expect(boat('drifting',0)).not.toEqual(boat('holding',.5));expect(boat('moored',1)).not.toEqual(boat('caught',0));
  expect(boat('drifting',0)).toEqual(boat('drifting',0,boatX+10).map(m=>({...m,x:m.x-10})));
  const all=['idle','ready','drifting','caught','holding','returning','moored'] as const;
  for(const phase of all){
    const marks=boat(phase,1);
    expect(marks.every(m=>m.x>=boatX-24&&m.x+m.w<=boatX+24&&m.y>=waterY-13&&m.y+m.h<=waterY+4)).toBe(true);
    expect(marks.some(m=>m.ink==='#6d9ead'||m.ink==='#b3d3d4')).toBe(false); // blue ribbon stays on actual pile
  }
  const line=(phase:MoorBoatPhase,p:number)=>draw(c=>moorLineFrame(c,ax,ay,boatX,waterY-7,phase,p)).marks;
  for(const phase of ['idle','ready','drifting'] as const)expect(line(phase,0)).toEqual([]);
  expect(line('holding',.5)).not.toEqual(line('caught',0));const back=draw(c=>moorLineFrame(c,p(L.westBank[1]+.5),p(L.westBank[2]-.5),boatX,waterY-7,'returning',.5)).marks;
  expect(line('holding',.5)).not.toEqual(back);
  expect(back.every(m=>m.x>=p(L.westBank[1]+.5)-4&&m.x+m.w<=boatX+3)).toBe(true);
  expect(line('holding',.5).every(m=>m.x>=boatX-1&&m.x+m.w<=ax+5&&m.y>=ay-3&&m.y+m.h<=waterY-3)).toBe(true);
});
test('Blue ribbon is tied to a truly mounted side horn and shallow reeds sit on real wet ground; lookout hint is local and grounded',()=>{
  const {moor,shot}=setup(),marks=shot().marks,[l,,f]=L.pile;
  const ribbon=(m:Mark)=>m.x===ax-6&&m.y===ay-3&&m.w===8&&m.h===7&&m.ink==='#6d9ead';
  expect(marks.some(ribbon)).toBe(true);expect(moor.rows[f]?.[l]).toBe('#');
  edit(moor,l,f,'.');expect(shot().marks.some(ribbon)).toBe(false);edit(moor,l,f,'#');
  const [wl,,,wb]=L.water[0],reed=(m:Mark)=>m.x===p(wl+.5)-7&&m.y===p(wb+1)-3&&m.w===14&&m.h===3;
  const [,west,wf]=L.westBank,back=(m:Mark)=>m.x===p(west+.5)-6&&m.y===p(wf)-12&&m.w===13&&m.h===8;
  expect(marks.some(back)).toBe(true);
  expect(marks.some(reed)).toBe(true);edit(moor,wl,wb,'.');expect(shot().marks.some(reed)).toBe(false);
  expect(shot().marks.some(back)).toBe(false); // west return post requires genuine waterfront
  const [x,y]=L.upper.lookout;
  const vista=(m:Mark)=>m.ink==='#79664e'&&m.x===p(x+4.5)+6&&m.y===p(y+1)-22&&m.w===10&&m.h===6;
  expect(marks.some(vista)).toBe(true);edit(moor,x,y+1,'.');expect(shot().marks.some(vista)).toBe(false);
  const [rl,rh,ry]=L.rim;
  expect(moor.rows[ry]?.slice(rl,rh+1)).toBe('#'.repeat(rh-rl+1));
  expect(marks.every(m=>m.y>=2*TILE||m.x+m.w<=rl*TILE||m.x>=p(rh+1))).toBe(true);
});
test('Old cotton painter is exact prefix; only real new free/paid collars and actual fare box are painted',()=>{
  const {moor,cotton}=setup(),oldCotton=makeTugaiCotton(true,false,false),net=makeTugaiNet(true,true,true);
  const old=tugaiCottonArchitecture(oldCotton,oldCotton,net,base),prior=tugaiCottonArchitecture(cotton,cotton,net,base);
  expect(draw(old)).toEqual(draw(prior));
  const before=draw(prior),after=draw(tugaiMoorArchitecture(cotton,moor,cotton,prior));
  expect(after.marks.slice(0,before.marks.length)).toEqual(before.marks);expect(after.lights).toEqual(before.lights);
  const extra=after.marks.slice(before.marks.length),[x,y]=L.fareControl;
  const fee=(m:Mark)=>m.x===p(x+.5)-10&&m.y===p(y+1)-37&&m.w===21&&m.h===18;
  expect(extra.some(fee)).toBe(true);
  expect(extra.every(m=>m.x>=0&&m.x+m.w<=5*TILE&&m.y>=19*TILE&&m.y+m.h<=28*TILE)).toBe(true);
  const freeCotton=makeTugaiCotton(true,true,false),freeMoor=makeTugaiMoor(true,false);
  expect(draw(tugaiMoorArchitecture(freeCotton,freeMoor,freeCotton,base)).marks.some(fee)).toBe(false);
  expect(tugaiMoorArchitecture(oldCotton,moor,oldCotton,base)).toBe(base);
  expect(tugaiMoorArchitecture(moor,moor,oldCotton,base)).toBe(base);
  expect(tugaiMoorArchitecture(makeTugaiMoor(false,false),moor,cotton,base)).toBe(base);
  expect(tugaiMoorArchitecture(freeMoor,freeMoor,freeCotton,base)).not.toBe(base);
});
test('East hard step has two visible grounded posts only on its exact authored lower f45 bank',()=>{
  const {moor,shot}=setup(),[l,h,f]=L.eastStep,[,,bottom]=L.eastBank,top=p(f+1),v=p(bottom);
  const post=(x:number)=>(m:Mark)=>m.x===p(x+.5)-4&&m.y===top+3&&m.w===9&&m.h===v-top-3;
  const shoe=(x:number)=>(m:Mark)=>m.x===p(x+.5)-7&&m.y===top&&m.w===15&&m.h===5;
  for(const x of [l,h]){
    expect(shot().marks.some(post(x))).toBe(true);expect(shot().marks.some(shoe(x))).toBe(true);
    expect(moor.rows[f]?.[x]).toBe('#');expect(moor.rows[bottom]?.[x]).toBe('#');
  }
  edit(moor,l,bottom,'.');expect(shot().marks.some(post(l))).toBe(false);expect(shot().marks.some(post(h))).toBe(false);
  edit(moor,l,bottom,'#');edit(moor,h,f,'.');expect(shot().marks.some(shoe(l))).toBe(false);expect(shot().marks.some(shoe(h))).toBe(false);
  edit(moor,h,f,'#');edit(moor,l,f+1,'#');expect(shot().marks.some(post(l))).toBe(false);
});
