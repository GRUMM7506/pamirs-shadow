import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {fannChainArchitecture} from '../src/gfx/expedition-fann-chain';
import {chainWeightFrame,chainWinchFrame,type ChainWeightPhase} from '../src/gfx/fann-chain-weight';
import {makeFannChain} from '../src/world/expedition-fann-chain';
import {makeFannBucket} from '../src/world/expedition-fann-bucket';
import {FANN_CHAIN_LAYOUT as L} from '../src/world/fann-chain';
import {chainLinked} from '../src/story/expedition-fann-chain-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';

type Painter=ReturnType<typeof fannChainArchitecture>;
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
  const chain=makeFannChain(true),bucket=makeFannBucket(true);
  expect(chainLinked(chain,bucket)).toBe(true);
  return {chain,bucket,shot:()=>draw(fannChainArchitecture(chain,chain,bucket,base))};
}
const wetX=(L.wet[0]+.5)*TILE,wetY=(L.wet[1]+.5)*TILE,dryX=(L.dry[0]+.5)*TILE,dryY=(L.dry[1]+.5)*TILE;
const controlX=(L.control[0]+.5)*TILE,floorY=L.lowerFloor*TILE,railY=wetY-43;
const railStart=(L.wet[0]-.5)*TILE,railEnd=(L.dry[0]+3.5)*TILE;
function weight(p:number,phase:ChainWeightPhase){return draw(c=>chainWeightFrame(c,wetX,wetY,dryX,dryY,p,phase)).marks;}
function winch(p:number,phase:ChainWeightPhase){return draw(c=>chainWinchFrame(c,controlX,floorY,p,phase)).marks;}
test('The actual wet and dry guide is suspended from real roof shoes, and the winch and cable are grounded',()=>{
  const {chain,shot}=setup(),marks=shot().marks;
  expect(marks.length).toBeGreaterThan(200);expect(shot().lights).toEqual([]);
  expect(marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
  const rail=(m:Mark)=>m.y===railY-3&&m.x===railStart&&m.w===railEnd-railStart&&m.h===6;
  const shoe=(m:Mark)=>m.x===railStart-9&&m.y===54*TILE&&m.w===19&&m.h===7;
  const winchFoot=(m:Mark)=>m.x===controlX-13-7&&m.y===floorY-4&&m.w===15&&m.h===4;
  expect(marks.some(rail)).toBe(true);expect(marks.some(shoe)).toBe(true);expect(marks.some(winchFoot)).toBe(true);
  expect(chain.rows[L.wet[1]]?.[L.wet[0]]).toBe('~');expect(chain.rows[L.dry[1]]?.[L.dry[0]]).toBe('.');
  edit(chain,L.wet[0]-1,53,'.');expect(shot().marks.some(rail)).toBe(false);
  edit(chain,L.wet[0]-1,53,'#');edit(chain,L.control[0],L.lowerFloor,'.');expect(shot().marks.some(winchFoot)).toBe(false);
  edit(chain,L.control[0],L.lowerFloor,'#');edit(chain,L.wet[0],L.wet[1],'.');expect(shot().marks.some(rail)).toBe(false);
});
test('The same counterweight follows native progress and never shows the dry named link before its actual dock',()=>{
  const plate=(m:Mark)=>m.w===9&&m.h===9&&m.ink==='#b88f6b';
  const body=(p:number)=>(m:Mark)=>m.x===Math.round(wetX+(dryX-wetX)*p)-13&&m.y===wetY-5&&m.w===27&&m.h===11;
  for(const p of [0,.17,.5,.82,1]){
    expect(weight(p,'moving').some(body(p))).toBe(true);
    expect(weight(p,'moving').some(plate)).toBe(false);
    expect(weight(p,'returning')).toEqual(weight(p,'moving'));
    expect(weight(p,'moving').every(m=>m.x>=wetX-14&&m.x+m.w<=dryX+15&&m.y>=wetY-46&&m.y+m.h<=floorY)).toBe(true);
  }
  expect(weight(0,'idle').some(plate)).toBe(false);
  expect(weight(.99,'docked').some(plate)).toBe(false);
  expect(weight(1,'docked').some(plate)).toBe(true);
  expect(weight(1,'docked').some(body(1))).toBe(true);
  expect(weight(1,'docked')).not.toEqual(weight(1,'returning'));
});
test('Local winch gauge is readable without seeing the distant load or hearing sound, and reverses with real progress',()=>{
  const needle=(a:Mark[])=>a.find(m=>m.x===controlX+23&&m.w===7&&m.h===3&&m.ink==='#302838');
  expect(needle(winch(0,'idle'))?.y).toBe(floorY-13);
  expect(needle(winch(.5,'moving'))?.y).toBe(floorY-22);
  expect(needle(winch(1,'moving'))?.y).toBe(floorY-31);
  expect(winch(.5,'moving')).toEqual(winch(.5,'returning'));
  expect(winch(.5,'moving')).not.toEqual(winch(.25,'moving'));
  expect(winch(1,'moving')).not.toEqual(winch(1,'docked'));
  for(let i=0;i<=100;i++)expect(winch(i/100,'moving').every(m=>m.x>=controlX-24&&m.x+m.w<=controlX+32&&m.y>=floorY-45&&m.y+m.h<=floorY+2)).toBe(true);
});
test('Only the exact reciprocal physical seam adds a Bucket collar; old painter is unchanged and future east remains stone',()=>{
  const {chain,bucket,shot}=setup(),oldBucket=makeFannBucket(false);
  const existing=draw(base),composed=draw(fannChainArchitecture(bucket,chain,bucket,base));
  expect(composed.marks.slice(0,existing.marks.length)).toEqual(existing.marks);
  expect(composed.lights).toEqual(existing.lights);
  const extra=composed.marks.slice(existing.marks.length),[x,t,b]=L.bucket;
  expect(extra.length).toBeGreaterThan(2);
  expect(extra.every(m=>m.x>=x*TILE&&m.x+m.w<=(x+6)*TILE&&m.y>=t*TILE&&m.y+m.h<=(b+1)*TILE)).toBe(true);
  expect(fannChainArchitecture(oldBucket,chain,oldBucket,base)).toBe(base);
  expect(fannChainArchitecture(chain,chain,oldBucket,base)).toBe(base);
  expect(fannChainArchitecture(makeFannChain(false),chain,bucket,base)).toBe(base);
  const [east,et,eb]=L.futureWaves;
  expect(chain.rows.slice(et,eb+1).every(r=>r[east]==='#')).toBe(true);
  expect(shot().marks.every(m=>m.x+m.w<=east*TILE||m.y+m.h<=et*TILE||m.y>=TILE*(eb+1))).toBe(true);
});
test('Intentional one-way descending mouths are outlined only on their real hinges, both service landings remain grounded',()=>{
  const {chain,shot}=setup();
  for(const [l,h,f] of L.shaft.treads.filter(([,,floor])=>L.landings.some(([,,g])=>floor===g))){
    const hinge=(m:Mark)=>m.x===l*TILE+1&&m.y===f*TILE-2&&m.w===6&&m.h===2&&m.ink==='#a98970';
    expect(shot().marks.some(hinge)).toBe(true);
    edit(chain,l,f,'#');expect(shot().marks.some(hinge)).toBe(false);edit(chain,l,f,'=');
    expect(chain.rows[f]?.[h+1]).toBe('#');
  }
  const [a,b,f]=L.landings[1],u=(Math.floor((a+b)/2)+.5)*TILE;
  const box=(m:Mark)=>m.x===u-19&&m.y===f*TILE-19&&m.w===39&&m.h===15;
  expect(shot().marks.some(box)).toBe(true);
  edit(chain,Math.floor((a+b)/2),f,'.');expect(shot().marks.some(box)).toBe(false);
});
