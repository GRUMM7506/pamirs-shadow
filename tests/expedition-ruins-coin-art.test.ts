import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {ruinsCoinArchitecture} from '../src/gfx/expedition-ruins-coin';
import {coinMeasureFrame,coinWeightFrame,coinCageFrame,coinMarkerFrame,type CoinCagePhase} from '../src/gfx/panjakent-coin';
import {measurePivotArchitecture} from '../src/gfx/expedition-measure-pivot';
import {makeRuinsCoin} from '../src/world/expedition-ruins-coin';
import {makeMeasurePivot} from '../src/world/expedition-measure-pivot';
import {makeFannScale,SCALE_LAYOUT} from '../src/world/expedition-fann-scale';
import {RUINS_COIN_LAYOUT as L} from '../src/world/coin-route';
import {coinLinked} from '../src/story/expedition-coin-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';
type Mark={x:number;y:number;w:number;h:number;ink:string};
type Painter=(c:CanvasRenderingContext2D,g:SceneGlow[])=>void;
function draw(p:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:c.fillStyle});}};p?.(c as unknown as CanvasRenderingContext2D,lights);return {marks,lights};}
const p=(x:number)=>Math.round(x*TILE);
function edit(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
const glow:SceneGlow={x:1,y:2,r:20,a:.2,color:'#fff',flicker:0};
const base:Painter=(c,g)=>{c.fillRect(8,10,3,4);g.push(glow);};
function setup(){const pivot=makeMeasurePivot(true),scale=makeFannScale(true),coin=makeRuinsCoin(true,true);expect(coinLinked(coin,pivot,'pivot')).toBe(true);expect(coinLinked(coin,scale,'scale')).toBe(true);const shot=()=>draw(ruinsCoinArchitecture(coin,coin,pivot,scale,base));return {pivot,scale,coin,shot};}
test('Actual single moving cage has mounted roof rail and spatial white stripe meets fixed physical pin only true crest',()=>{
 const {coin,shot}=setup(),[a,b,f]=L.cage,[l,h,y]=L.crest,u=p(l+.5),top=p(12),mount=(k:Mark)=>k.x===u-8&&k.y===top&&k.w===17&&k.h===6;
 expect(shot().marks.some(mount)).toBe(true);expect(shot().lights).toEqual([]);edit(coin,b,11,'.');expect(shot().marks.some(mount)).toBe(false);edit(coin,b,11,'#');
 const pin=(k:Mark)=>k.x===p(l-.5)&&k.y===p(y)&&k.w===8&&k.h===1&&k.ink==='#f0ddbd';expect(shot().marks.some(pin)).toBe(true);
 const frame=(a:number,f:number,phase:CoinCagePhase,loaded:boolean)=>draw(c=>coinCageFrame(c,p(a),p(f),p(b-L.cage[0]+1),phase,loaded,.6,p(14))).marks;
 const low=frame(a,f,'rest',false),high=frame(l,y,'aligned',true),stripe=(lx:number,fy:number)=>(k:Mark)=>k.x===p(lx)+2&&k.y===p(fy)&&k.w===5&&k.ink==='#f0ddbd';
 expect(low.some(stripe(a,f))).toBe(true);expect(low.some(stripe(l,y))).toBe(false);expect(high.some(stripe(l,y))).toBe(true);
 expect(high.some(k=>k.x===p(l)&&k.y===p(y)&&k.w===p(h-l+1)&&k.h===7)).toBe(true);
 expect(high.every(k=>k.x>=p(l)-1&&k.x+k.w<=p(h+1)+1&&k.y>=p(14)&&k.y+k.h<=p(y)+7)).toBe(true);
});
test('Two actual local measure cups empty only after checked and unnumbered weight stays physically in carrier/rack/load',()=>{
 const {coin,shot}=setup();for(const [tx,y] of L.measures){const x=p(tx+.5),v=p(y+1),foot=(k:Mark)=>k.x===x-19-7&&k.y===v-4&&k.w===15&&k.h===4;expect(shot().marks.some(foot)).toBe(true);edit(coin,tx,y+1,'.');expect(shot().marks.some(foot)).toBe(false);edit(coin,tx,y+1,'#');}
 const frame=(index:0|1,checked:boolean)=>draw(c=>coinMeasureFrame(c,100,120,index,checked)).marks;expect(frame(0,false)).not.toEqual(frame(1,false));expect(frame(0,true)).toEqual(frame(1,true));expect(frame(0,false).length).toBeGreaterThan(frame(0,true).length);
 const weight=(pose:'rack'|'held'|'load',d:1|-1=1)=>draw(c=>coinWeightFrame(c,100,80,pose,d)).marks;expect(weight('rack')).not.toEqual(weight('held'));expect(weight('held',-1)).not.toEqual(weight('held',1));expect(weight('load').some(k=>k.y+k.h===90)).toBe(true);
});
test('Actual dry catch and safe recovery mounted; white landing mark fixed before earned and real latch only proof',()=>{
 const {coin,shot}=setup(),[a,b,f]=L.catch,v=p(f),mesh=(k:Mark)=>k.ink==='#a57a52'&&k.y===v-7&&k.x>=p(a)&&k.x<p(b+1);
 expect(coin.rows[f]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));expect(shot().marks.filter(mesh).length).toBeGreaterThan(p(b-a+1)-4);
 const [tx,y]=L.read,x=p(tx+.5),floor=p(y+1),foot=(k:Mark)=>k.x===x-7&&k.y===floor-4&&k.w===15&&k.h===4;
 expect(shot().marks.some(foot)).toBe(true);const frame=(e:boolean)=>draw(c=>coinMarkerFrame(c,x,floor,e)).marks;
 expect(frame(true).slice(0,frame(false).length)).toEqual(frame(false));expect(frame(true).length).toBeGreaterThan(frame(false).length);
 edit(coin,tx,y+1,'.');expect(shot().marks.some(foot)).toBe(false);
});
test('Previous Pivot native well art, lamps, pin exact; new real upper shoulder and empty pan only on genuine link',()=>{
 const {pivot,scale,coin}=setup(),old=makeMeasurePivot(false),prior=measurePivotArchitecture(pivot),oldPrior=measurePivotArchitecture(old);expect(draw(prior)).toEqual(draw(oldPrior));
 const prefix=draw(prior),wrap=()=>ruinsCoinArchitecture(pivot,coin,pivot,scale,prior),m=draw(wrap());expect(m.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(m.lights).toEqual(prefix.lights);expect(m.marks.length).toBeGreaterThan(prefix.marks.length);
 expect(pivot.ents?.filter(e=>e.type==='marketMeasure')).toEqual(old.ents?.filter(e=>e.type==='marketMeasure'));
 edit(pivot,L.pivot[0],L.pivot[1],'#');expect(wrap()).toBe(prior);
});
test('Old Scale actual native cage/pans and seamed routes exact; new mid stop art restricted to actual side bay',()=>{
 const {pivot,scale,coin}=setup(),old=makeFannScale(false),prefix=draw(base),wrap=()=>ruinsCoinArchitecture(scale,coin,pivot,scale,base),m=draw(wrap());expect(m.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(m.lights).toEqual(prefix.lights);
 expect(scale.ents?.filter(e=>e.type==='platform')).toEqual(old.ents?.filter(e=>e.type==='platform'));
 for(let y=108;y<=112;y++)expect(scale.rows[y]?.slice(13,18)).toBe(old.rows[y]?.slice(13,18));
 for(const face of [SCALE_LAYOUT.shaftMouth,SCALE_LAYOUT.bankMouth])expect(scale.rows[face[2]]?.slice(face[0],face[1]+1)).toBe(old.rows[face[2]]?.slice(face[0],face[1]+1));
 const added=m.marks.slice(prefix.marks.length);expect(added.length).toBeGreaterThan(0);expect(added.every(k=>k.x>=p(18)-4&&k.x+k.w<=p(30)+1&&k.y>=p(108)-3)).toBe(true);
 edit(scale,L.scale[0],L.scale[1],'#');expect(wrap()).toBe(base);
});
