import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {varzobLinenArchitecture} from '../src/gfx/expedition-varzob-linen';
import {linenFabricFrame,linenBundleFrame,linenSecretSheetFrame,linenMapFrame,type LinenFabricPhase} from '../src/gfx/varzob-linen';
import {makeVarzobLinen} from '../src/world/expedition-varzob-linen';
import {makeMillDrying} from '../src/world/expedition-mill-drying';
import {makeMillRoof} from '../src/world/expedition-mill-roof';
import {VARZOB_LINEN_LAYOUT as L} from '../src/world/linen-route';
import {linenLinked} from '../src/story/expedition-linen-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';
type Mark={x:number;y:number;w:number;h:number;ink:string};
type Painter=(c:CanvasRenderingContext2D,g:SceneGlow[])=>void;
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
  const drying=makeMillDrying(true,true),roof=makeMillRoof(true,true,true),linen=makeVarzobLinen(true,true);
  expect(linenLinked(linen,drying,'drying')).toBe(true);expect(linenLinked(linen,roof,'roof')).toBe(true);
  const shot=()=>draw(varzobLinenArchitecture(linen,linen,drying,roof,base));return {drying,roof,linen,shot};
}
test('Actual moving near and far linen body follows actual contact and ray to genuine roof; no static fake moving platform',()=>{
  const {linen,shot}=setup();
  for(const [a,b,roof,rail] of [[L.nearSettled[0],L.near[1],17,19],[L.far[0],L.far[1],7,14]] as const){
    const u=p(a+.5),top=p(roof+1),mount=(k:Mark)=>k.x===u-8&&k.y===top&&k.w===17&&k.h===6;
    expect(shot().marks.some(mount)).toBe(true);edit(linen,b,roof,'.');expect(shot().marks.some(mount)).toBe(false);edit(linen,b,roof,'#');
    const [l,h,f]=a===L.nearSettled[0]?L.near:L.far,frame=(y:number,phase:LinenFabricPhase,loaded:boolean)=>draw(c=>linenFabricFrame(c,p(l),p(y),p(h-l+1),phase,loaded,.6,p(rail))).marks;
    const m=frame(f,'loose',false),n=frame(f+2,'sagging',true);expect(m.length).toBeGreaterThan(100);expect(n).not.toEqual(m);
    const topLine=(fy:number)=>(k:Mark)=>k.x===p(l)&&k.y===p(fy)&&k.w===p(h-l+1)&&k.h===3;
    expect(m.some(topLine(f))).toBe(true);expect(n.some(topLine(f+2))).toBe(true);
    expect(m.every(k=>k.x>=p(l)-1&&k.x+k.w<=p(h+1)+1&&k.y>=p(rail)&&k.y+k.h<=p(f)+24)).toBe(true);
  }
  expect(shot().lights).toEqual([]);
});
test('Actual folded cloth bundle distinct for carrier and load, anchored around its supplied center',()=>{
  const u=100,v=80,frame=(pose:'bench'|'held'|'load',dir:1|-1=1)=>draw(c=>linenBundleFrame(c,u,v,pose,dir)).marks;
  const idle=frame('bench'),held=frame('held'),load=frame('load');expect(idle.length).toBeGreaterThan(20);expect(held).not.toEqual(idle);expect(held).not.toEqual(frame('held',-1));expect(load).not.toEqual(idle);expect(load.some(k=>k.y+k.h===v+10)).toBe(true);
  expect([...idle,...held,...load].every(k=>k.x>=u-15&&k.x+k.w<=u+16&&k.y>=v-9&&k.y+k.h<=v+10)).toBe(true);
});
test('Old dry gallery has two stationary cloths, only central true flap changes with real local sample, no new preview lights',()=>{
  const {drying,roof,linen}=setup(),prior=draw(base),shot=()=>draw(varzobLinenArchitecture(drying,linen,drying,roof,base)),m=shot();
  expect(m.marks.slice(0,prior.marks.length)).toEqual(prior.marks);expect(m.lights).toEqual(prior.lights);
  const v=p(24)+2,rail=(k:Mark)=>k.x===p(10)&&k.y===v&&k.w===1&&k.h===1&&k.ink==='#ad9070';expect(m.marks.some(rail)).toBe(true);
  const flap=(w:number)=>draw(c=>linenSecretSheetFrame(c,p(15),v,40,34,w)).marks;
  expect(flap(0)).not.toEqual(flap(1));expect(flap(-1)).not.toEqual(flap(1));
  expect(flap(1).every(k=>k.x>=p(13)&&k.x+k.w<=p(17)&&k.y>=v-4&&k.y+k.h<=v+34)).toBe(true);
  edit(drying,10,23,'.');expect(shot().marks.some(rail)).toBe(false);
});
test('Nasiba map only actual earned local read; blank rack grounded, full lower dry catch respects real mouth',()=>{
  const {linen,shot}=setup(),[tx,y]=L.read,u=p(tx+.5),v=p(y+1),foot=(k:Mark)=>k.x===u-20-7&&k.y===v-4&&k.w===15&&k.h===4;
  expect(shot().marks.some(foot)).toBe(true);expect(draw(c=>linenMapFrame(c,u,v,false)).marks).toEqual([]);
  const m=draw(c=>linenMapFrame(c,u,v,true)).marks;expect(m.length).toBeGreaterThan(80);
  expect(m.every(k=>k.x>=u-16&&k.x+k.w<=u+17&&k.y>=v-40&&k.y+k.h<=v-7)).toBe(true);
  edit(linen,tx,y+1,'.');expect(shot().marks.some(foot)).toBe(false);
  const [a,b,f]=L.catch,[l,h]=L.bottom,mesh=(k:Mark)=>k.ink==='#ad9070'&&k.y===p(f)-8;
  expect(linen.rows[f]?.slice(l,h+1)).toBe('='.repeat(h-l+1));
  const d=shot().marks.filter(mesh);expect(d.length).toBeGreaterThan(p(b-a+1-(h-l+1))-5);expect(d.every(k=>k.x<p(l)||k.x>=p(h+1))).toBe(true);
});
test('Prior old roof/drying painters exact prefix; only authored reciprocal collars; malformed secret never previews',()=>{
  const {drying,roof,linen}=setup(),prefix=draw(base),dry=()=>varzobLinenArchitecture(drying,linen,drying,roof,base),old=()=>varzobLinenArchitecture(roof,linen,drying,roof,base);
  for(const fn of [dry,old]){const m=draw(fn());expect(m.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(m.lights).toEqual(prefix.lights);expect(m.marks.length).toBeGreaterThan(prefix.marks.length);}
  edit(drying,L.drying[0],L.drying[2],'#');expect(dry()).toBe(base);
  edit(roof,L.oldRoof[0],L.oldRoof[2],'#');expect(old()).toBe(base);
  expect(varzobLinenArchitecture(linen,linen,drying,roof,base)).toBe(base);
});
test('Actual post-load retry treads are both visually rooted only to genuine lower contact, no fake extra platform',()=>{
  const {linen,shot}=setup(),[lo,hi]=L.settledRecovery,[a,b,f]=lo,u=p(a+.5),v=p(f),bed=p(L.catch[2]);
  expect(linen.rows[f]?.slice(a,b+1)).toBe('='.repeat(b-a+1));expect(linen.rows[hi[2]]?.slice(a,b+1)).toBe('='.repeat(b-a+1));
  const lower=(k:Mark)=>k.x===u-4&&k.y===v+5&&k.w===9&&k.h===bed-v-5;
  const upper=(k:Mark)=>k.x===u-4&&k.y===p(hi[2])+5&&k.w===9&&k.h===v-p(hi[2])-5;
  expect(shot().marks.some(lower)).toBe(true);expect(shot().marks.some(upper)).toBe(true);
  edit(linen,a,L.catch[2],'.');expect(shot().marks.some(lower)).toBe(false);
  edit(linen,a,f,'.');expect(shot().marks.some(upper)).toBe(false);
});
