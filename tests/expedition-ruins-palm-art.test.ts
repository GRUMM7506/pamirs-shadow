import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {ruinsPalmArchitecture} from '../src/gfx/expedition-ruins-palm';
import {palmProjectionFrame,palmSketchFrame,type PalmProjectionPhase} from '../src/gfx/panjakent-palm';
import {shrineArchitecture} from '../src/gfx/expedition-shrine';
import {frescoHallArchitecture} from '../src/gfx/expedition-frescoes';
import {makeRuinsPalm} from '../src/world/expedition-ruins-palm';
import {makeShrine} from '../src/world/expedition-shrine';
import {makeFrescoHall} from '../src/world/expedition-frescoes';
import {RUINS_PALM_LAYOUT as L} from '../src/world/palm-route';
import {palmLinked} from '../src/story/expedition-palm-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';
type Mark={x:number;y:number;w:number;h:number;ink:string};
type Painter=(c:CanvasRenderingContext2D,g:SceneGlow[])=>void;
function draw(p:Painter|undefined){
 const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};
 p?.(c as unknown as CanvasRenderingContext2D,lights);return {marks,lights};
}
const p=(x:number)=>Math.round(x*TILE);
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
const glow:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:Painter=(c,g)=>{c.fillRect(8,10,3,4);g.push(glow);};
function setup(){
 const shrine=makeShrine(true),hall=makeFrescoHall(true),palm=makeRuinsPalm(true,true);
 expect(palmLinked(palm,shrine,'shrine')).toBe(true);expect(palmLinked(palm,hall,'hall')).toBe(true);
 const shot=()=>draw(ruinsPalmArchitecture(palm,palm,shrine,hall,base));return {shrine,hall,palm,shot};
}
test('Actual fixed lamp attached to true ceiling, direct fan confined to real dry air and no cue through stone or baffle',()=>{
 const {palm,shot}=setup(),[x]=L.lamp,u=p(x+.5),top=p(3),mount=(k:Mark)=>k.x===u-9&&k.y===top&&k.w===19&&k.h===5;
 const fan=(k:Mark)=>k.ink==='#65503f'||k.ink==='#594638',m=shot().marks;
 expect(m.some(mount)).toBe(true);expect(m.filter(fan).length).toBeGreaterThan(20);
 for(const k of m.filter(fan))for(let z=k.x;z<k.x+k.w;z++)expect(palm.rows[Math.floor(k.y/TILE)]?.[Math.floor(z/TILE)]).toBe('.');
 expect(m.filter(fan).every(k=>k.x>=p(L.beam[0])&&k.x+k.w<=p(L.beam[1]+1))).toBe(true);
 expect(shot().lights).toEqual([]);edit(palm,x,2,'.');expect(shot().marks.some(mount)).toBe(false);expect(shot().marks.some(fan)).toBe(false);
});
test('Actual projected index touches unchanged notch spatially; null ray no shadow, all phases same shape and clipped to real panel',()=>{
 const u=p(L.lamp[0]+.5),y=p(L.lamp[1]+.5),v=p(L.screenY),n=284.4667,a=p(17),b=p(22),frame=(x:number|null,phase:PalmProjectionPhase)=>draw(c=>palmProjectionFrame(c,u,y,v,x,n,phase,a,b)).marks;
 const notch=frame(null,'idle'),aligned=frame(n,'aligned');expect(aligned.slice(0,notch.length)).toEqual(notch);expect(aligned.length).toBeGreaterThan(notch.length);
 const shadow=aligned.slice(notch.length),index=(k:Mark)=>k.x===Math.round(n)&&k.y===v-4;
 expect(shadow.some(index)).toBe(true);
 expect(frame(n+7,'shadow').slice(notch.length)).toEqual(shadow.map(k=>({...k,x:k.x+7})));
 for(const phase of ['beam','shadow','earned'] as const)expect(frame(n,phase)).toEqual(aligned);
 expect(frame(null,'earned')).toEqual(notch);
 for(const k of frame(a-10,'shadow'))expect(k.x>=a&&k.x+k.w<=b&&k.y>=v-11&&k.y+k.h<v+5).toBe(true);
});
test('Physical hard receiving panel never covers actual intentional one-way hatch; blank restoration stand only genuine six-finger sketch',()=>{
 const {palm,shot}=setup(),v=p(L.deck[2]),panel=(k:Mark)=>k.ink==='#be9a70'&&k.y===v-16;
 expect(palm.rows[L.deck[2]]?.slice(13,17)).toBe('====');expect(palm.rows[L.deck[2]]?.slice(17,22)).toBe('#####');
 expect(shot().marks.some(panel)).toBe(true);expect(shot().marks.filter(panel).every(k=>k.x>=p(17)&&k.x+k.w<=p(22))).toBe(true);
 edit(palm,17,L.deck[2],'.');expect(shot().marks.some(panel)).toBe(false);
 const [tx,ty]=L.read,x=p(tx+.5),f=p(ty+1),foot=(k:Mark)=>k.x===x-20-7&&k.y===f-4&&k.w===15&&k.h===4;
 expect(shot().marks.some(foot)).toBe(true);expect(draw(c=>palmSketchFrame(c,x,f,false)).marks).toEqual([]);
 const m=draw(c=>palmSketchFrame(c,x,f,true)).marks;
 for(const [dx,t] of [[-8,10],[-4,6],[0,4],[4,7],[8,11]] as const)expect(m.some(k=>k.x===x+dx&&k.y===f-43+t&&k.ink==='#725445')).toBe(true);
 expect(m.some(k=>k.x===x-14&&k.y===f-43+16&&k.ink==='#725445')).toBe(true);
 expect(m.every(k=>k.x>=x-17&&k.x+k.w<=x+18&&k.y>=f-45&&k.y+k.h<=f-8)).toBe(true);
 edit(palm,tx,ty+1,'.');expect(shot().marks.some(foot)).toBe(false);
});
test('Old Shrine native scene including rear lamp/cache remains exactly unchanged, only real own-side collar prefix addition',()=>{
 const {shrine,hall,palm}=setup(),old=makeShrine(false),prior=shrineArchitecture(shrine),oldPrior=shrineArchitecture(old);
 expect(draw(prior)).toEqual(draw(oldPrior));const prefix=draw(prior),wrap=()=>ruinsPalmArchitecture(shrine,palm,shrine,hall,prior),m=draw(wrap());
 expect(m.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(m.lights).toEqual(prefix.lights);expect(m.marks.length).toBeGreaterThan(prefix.marks.length);
 expect(shrine.ents?.filter(e=>['lamp','secret','shrine'].includes(e.type))).toEqual(old.ents?.filter(e=>['lamp','secret','shrine'].includes(e.type)));
 edit(shrine,L.shrine[0],L.shrine[1],'#');expect(wrap()).toBe(prior);
});
test('Old Hall native murals/access/lamps exact, new supported roof collar only away from actual x76 lower art',()=>{
 const {shrine,hall,palm}=setup(),old=makeFrescoHall(false),prior=frescoHallArchitecture(hall),oldPrior=frescoHallArchitecture(old);
 expect(draw(prior)).toEqual(draw(oldPrior));const prefix=draw(prior),wrap=()=>ruinsPalmArchitecture(hall,palm,shrine,hall,prior),m=draw(wrap());
 expect(m.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(m.lights).toEqual(prefix.lights);expect(m.marks.length).toBeGreaterThan(prefix.marks.length);
 expect(hall.ents?.filter(e=>e.type==='fresco')).toEqual(old.ents?.filter(e=>e.type==='fresco'));
 for(let y=8;y<=11;y++)expect(hall.rows[y]?.[76]).toBe(old.rows[y]?.[76]);
 const added=m.marks.slice(prefix.marks.length);expect(added.every(k=>!(k.x>=p(76)&&k.y>=p(8)))).toBe(true);
 edit(hall,L.hall[0],L.hall[2],'#');expect(wrap()).toBe(prior);
});
