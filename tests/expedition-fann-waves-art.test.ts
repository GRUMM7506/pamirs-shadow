import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {fannWavesArchitecture} from '../src/gfx/expedition-fann-waves';
import {fannWavesLamp,fannWavesFloor,fannWavesEnemy,type FannWavesEnemyPhase,type FannWavesLampPhase} from '../src/gfx/fann-waves-trial';
import {fannChainArchitecture} from '../src/gfx/expedition-fann-chain';
import {fannSumpArchitecture} from '../src/gfx/expedition-fann-sump';
import {makeFannWaves} from '../src/world/expedition-fann-waves';
import {makeFannChain} from '../src/world/expedition-fann-chain';
import {makeFannSump} from '../src/world/expedition-fann-sump';
import {makeFannBucket} from '../src/world/expedition-fann-bucket';
import {makeFannBellows} from '../src/world/expedition-fann-bellows';
import {FANN_WAVES_LAYOUT as L} from '../src/world/fann-waves';
import {fannWavesLinked} from '../src/story/expedition-fann-waves-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';

type Painter=ReturnType<typeof fannWavesArchitecture>;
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
  const waves=makeFannWaves(true,true),chain=makeFannChain(true,true),sump=makeFannSump(true,true,true);
  expect(fannWavesLinked(waves,chain,'chain')).toBe(true);expect(fannWavesLinked(waves,sump,'sump')).toBe(true);
  return {waves,chain,sump,shot:()=>draw(fannWavesArchitecture(waves,waves,{chain,sump},base))};
}
const [ll,lh,lf]=L.lamp,railStart=(ll+.5)*TILE,railEnd=(lh+.5)*TILE,railY=lf*TILE;
const [fl,fh,ff]=L.platform,left=fl*TILE,right=(fh+1)*TILE,floorY=ff*TILE;
const lamp=(x:number,p:FannWavesLampPhase,engraved=false)=>draw(c=>fannWavesLamp(c,x,railY,p,engraved)).marks;
test('Moving lamp rail is genuinely mounted from both roof supports, and stop chain rests on the dry refuge',()=>{
  const {waves,shot}=setup(),marks=shot().marks;
  const rail=(m:Mark)=>m.x===railStart&&m.y===railY-3&&m.w===railEnd-railStart&&m.h===6;
  const shoe=(m:Mark)=>m.x===railStart-9&&m.y===18*TILE&&m.w===19&&m.h===7;
  const [cx,cy]=L.control,u=(cx+.5)*TILE,v=(cy+1)*TILE;
  const post=(m:Mark)=>m.x===u-14&&m.y===v-42&&m.w===9&&m.h===38;
  expect(marks.length).toBeGreaterThan(300);expect(shot().lights).toEqual([]);
  expect(marks.some(rail)).toBe(true);expect(marks.some(shoe)).toBe(true);expect(marks.some(post)).toBe(true);
  edit(waves,ll,17,'.');expect(shot().marks.some(rail)).toBe(false);
  edit(waves,ll,17,'#');edit(waves,cx,cy+1,'.');expect(shot().marks.some(post)).toBe(false);
  expect(marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
});
test('Dynamic fading floor never bakes a bridge across the real open gap; warning and lower catch are truthful',()=>{
  const {waves,shot}=setup(),marks=shot().marks,[cl,ch,cf]=L.catch;
  expect(waves.rows[ff]?.slice(fl,fh+1)).toBe('.'.repeat(fh-fl+1));
  expect(waves.rows[cf]?.slice(cl,ch+1)).toBe('#'.repeat(ch-cl+1));
  // The static art contains no floor-spanning marks in the raw hole.
  expect(marks.some(m=>m.x>left&&m.x+m.w<right&&m.y>=floorY-4&&m.y<cf*TILE-5)).toBe(false);
  const catchEdge=(m:Mark)=>m.x===left+3&&m.y===cf*TILE-5&&m.w===10&&m.h===3;
  expect(marks.some(catchEdge)).toBe(true);
  edit(waves,cl,cf,'.');expect(shot().marks.some(catchEdge)).toBe(false);
  const solid=draw(c=>fannWavesFloor(c,left,right,floorY,'solid',0)).marks;
  const warn=(p:number)=>draw(c=>fannWavesFloor(c,left,right,floorY,'warning',p)).marks;
  expect(draw(c=>fannWavesFloor(c,left,right,floorY,'open',1)).marks).toEqual([]);
  expect(warn(0)).not.toEqual(solid);expect(warn(1)).not.toEqual(warn(0));
  expect(warn(0).every(m=>m.x>=left&&m.x+m.w<=right&&m.y>=floorY-11&&m.y+m.h<=floorY+2)).toBe(true);
});
test('Moving lamp is the same localized fixture at any true coordinate; only a genuine earned idle/won dock displays the engraving',()=>{
  const plate=(m:Mark)=>m.ink==='#ad8d70'&&m.w===9&&m.h===7;
  const x=railStart+40,shift=64;
  expect(lamp(x,'live')).toEqual(lamp(x+shift,'live').map(m=>({...m,x:m.x-shift})));
  for(const p of ['warning','live'] as const)expect(lamp(x,p,true).some(plate)).toBe(false);
  expect(lamp(railStart,'idle',false).some(plate)).toBe(false);
  expect(lamp(railStart,'idle',true).some(plate)).toBe(true); // previously earned strict receipt
  expect(lamp(railStart,'won',false).some(plate)).toBe(false);
  expect(lamp(railStart,'won',true).some(plate)).toBe(true);
  expect(lamp(x,'warning')).not.toEqual(lamp(x,'live'));
  expect(lamp(x,'idle')).not.toEqual(lamp(x,'live'));
  expect(lamp(x,'live').every(m=>m.x>=x-11&&m.x+m.w<=x+12&&m.y>=railY-2&&m.y+m.h<=railY+33)).toBe(true);
});
test('Enemy approach, directional warning, lunge and recovery read as distinct native body poses without sound',()=>{
  const shot=(p:FannWavesEnemyPhase,d:1|-1,tick=0,hurt=false)=>draw(c=>fannWavesEnemy(c,100,80,16,24,p,d,tick,hurt)).marks;
  const s=['approach','tell','lunge','recover'] as const;
  const shape=(a:Mark[])=>a.map(({x,y,w,h})=>[x,y,w,h]);
  expect(new Set(s.map(p=>JSON.stringify(shape(shot(p,1))))).size).toBe(4);
  expect(shot('tell',1)).not.toEqual(shot('tell',-1));
  expect(shot('tell',1).some(m=>m.ink==='#d4a16f'&&m.y===103&&m.w===16)).toBe(true);
  expect(shot('tell',1,0)).toEqual(shot('tell',1,0,false));
  expect(shot('tell',1,0,true).some(m=>m.ink==='#d4a16f'&&m.y===103&&m.w===16)).toBe(true);
  expect(s.every(p=>shot(p,1).every(m=>m.x>=99&&m.x+m.w<=118&&m.y>=80&&m.y+m.h<=106))).toBe(true);
});
test('Only exact independent linked mouths receive narrow art; old Chain and wet Sump painter stay untouched',()=>{
  const {waves,chain,sump}=setup(),oldChain=makeFannChain(true,false),oldSump=makeFannSump(true,true,false);
  const bucket=makeFannBucket(true),bellows=makeFannBellows(true);
  const priorC=fannChainArchitecture(chain,chain,bucket,base),priorS=fannSumpArchitecture(sump,sump,bellows,base);
  expect(draw(priorC)).toEqual(draw(fannChainArchitecture(oldChain,oldChain,bucket,base)));
  expect(draw(priorS)).toEqual(draw(fannSumpArchitecture(oldSump,oldSump,bellows,base)));
  const linkC=draw(fannWavesArchitecture(chain,waves,{chain,sump},priorC)),beforeC=draw(priorC);
  expect(linkC.marks.slice(0,beforeC.marks.length)).toEqual(beforeC.marks);
  const c=linkC.marks.slice(beforeC.marks.length),[cx,ct,cb]=L.chain;
  expect(c.length).toBeGreaterThan(2);expect(c.every(m=>m.x>=cx*TILE&&m.x+m.w<=(cx+1)*TILE&&m.y>=ct*TILE&&m.y+m.h<=(cb+1)*TILE)).toBe(true);
  const linkS=draw(fannWavesArchitecture(sump,waves,{chain,sump},priorS)),beforeS=draw(priorS);
  expect(linkS.marks.slice(0,beforeS.marks.length)).toEqual(beforeS.marks);
  const a=linkS.marks.slice(beforeS.marks.length);
  expect(a.length).toBeGreaterThan(2);expect(a.every(m=>m.x>=0&&m.x+m.w<=8*TILE&&m.y>=6*TILE&&m.y+m.h<=11*TILE)).toBe(true);
  expect(fannWavesArchitecture(waves,waves,{chain:oldChain,sump:oldSump},base)).toBe(base);
  expect(fannWavesArchitecture(oldChain,waves,{chain:oldChain,sump},base)).toBe(base);
  expect(fannWavesArchitecture(oldSump,waves,{chain,sump:oldSump},base)).toBe(base);
  expect(fannWavesArchitecture(makeFannWaves(true,false),waves,{chain},base)).not.toBe(base);
  expect(fannWavesArchitecture(makeFannWaves(false,true),waves,{sump},base)).not.toBe(base);
});
