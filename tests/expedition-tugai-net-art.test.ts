import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {tugaiNetArchitecture} from '../src/gfx/expedition-tugai-net';
import {netKnotFrame,netCatchFrame,netWinchFrame,type NetKnotPhase} from '../src/gfx/tugai-net-trial';
import {spoorArchitecture} from '../src/gfx/expedition-spoor';
import {wavesArchitecture} from '../src/gfx/expedition-waves';
import {makeTugaiNet} from '../src/world/expedition-tugai-net';
import {makeTugaiSpoor} from '../src/world/expedition-tugai-spoor';
import {makeTugaiWaves} from '../src/world/expedition-tugai-waves';
import {makeWillow} from '../src/world/expedition-willow';
import {TUGAI_NET_LAYOUT as N} from '../src/world/net-route';
import {netLinked} from '../src/story/expedition-tugai-net-route';
import type {RoomDef} from '../src/world/room';
import type {SceneGlow} from '../src/gfx/scenery';

type Painter=ReturnType<typeof tugaiNetArchitecture>;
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
  const net=makeTugaiNet(true,true),spoor=makeTugaiSpoor(true,true,true),waves=makeTugaiWaves(true,true);
  expect(netLinked(net,spoor,'spoor')).toBe(true);expect(netLinked(net,waves,'waves')).toBe(true);
  return {net,spoor,waves,shot:()=>draw(tugaiNetArchitecture(net,net,{spoor,waves},base))};
}
const p=(x:number)=>Math.round(x*TILE);
test('Dry rig is actually supported by both banks and the true central post, all three knots are raw open air',()=>{
  const {net,shot}=setup(),marks=shot().marks;
  const mast=(m:Mark)=>m.x===p(58.5)-4&&m.y===3*TILE+3&&m.w===9&&m.h===7*TILE-3;
  expect(marks.some(mast)).toBe(true);expect(shot().lights).toEqual([]);
  expect(net.rows[10]?.[58]).toBe('#');expect(net.rows[10]?.[82]).toBe('#');expect(net.rows[12]?.[70]).toBe('#');
  for(const [l,h,f] of N.knots){
    expect(net.rows[f]?.slice(l,h+1)).toBe('.'.repeat(h-l+1));
    // Static rig can attach only at the ends; no native top chord
    // spans the dormant contact surface before its real activation.
    expect(marks.some(m=>m.y===f*TILE&&m.x<=l*TILE+3&&m.x+m.w>=(h+1)*TILE-3)).toBe(false);
  }
  edit(net,70,12,'.');expect(shot().marks.some(mast)).toBe(false);
  edit(net,70,12,'#');edit(net,N.knots[0][0],N.knots[0][2],'#');expect(shot().marks.some(mast)).toBe(false);
  expect(marks.every(m=>[m.x,m.y,m.w,m.h].every(Number.isFinite)&&m.w>0&&m.h>0)).toBe(true);
});
test('Wet/drying rope hangs below true floor; only firm and loosening draw full native contact at y, with a real landed tie',()=>{
  for(const [l,h,f] of N.knots){
    const a=p(l),v=p(f),w=p(h-l+1),shot=(phase:NetKnotPhase,contacted=false)=>draw(c=>netKnotFrame(c,a,v,w,phase,contacted)).marks;
    const wet=shot('wet'),dry=shot('drying'),firm=shot('firm'),loose=shot('loosening');
    expect(wet.every(m=>m.y>v)).toBe(true);expect(dry.every(m=>m.y>v)).toBe(true);
    expect(wet).not.toEqual(dry);expect(firm).not.toEqual(loose);
    const chord=(m:Mark)=>m.x===a&&m.y===v&&m.w===w&&m.h===2;
    expect(firm.some(chord)).toBe(true);expect(loose.some(chord)).toBe(true);
    expect(wet.some(chord)).toBe(false);expect(dry.some(chord)).toBe(false);
    expect(shot('firm',true)).not.toEqual(firm);expect(shot('wet',true)).toEqual(wet);
    for(const marks of [wet,dry,firm,loose])expect(marks.every(m=>m.x>=a-1&&m.x+m.w<=a+w+3&&m.y>=v&&m.y+m.h<=v+26)).toBe(true);
  }
});
test('The two woven catches sit flush on actual hard f16; repair niche is grounded, not a false future exit',()=>{
  const {net,shot}=setup(),marks=shot().marks;
  for(const [l,h,f] of N.hammock){
    expect(net.rows[f]?.slice(l,h+1)).toBe('#'.repeat(h-l+1));
    const hem=(m:Mark)=>m.x===p(l)+1&&m.y===p(f)-10&&m.w===1;
    expect(marks.some(hem)).toBe(true);
    edit(net,l,f,'.');expect(shot().marks.some(hem)).toBe(false);edit(net,l,f,'#');
  }
  const [l,,h,b]=N.repair,[nx,ny]=N.repairNote;
  expect(net.rows[b+1]?.slice(l,h+1)).toBe('#'.repeat(h-l+1));
  const bench=(m:Mark)=>m.x===p(l+1.5)-17&&m.y===p(b+1)-20&&m.w===35&&m.h===5;
  const note=(m:Mark)=>m.x===p(nx+.5)-10&&m.y===p(ny+1)-28&&m.w===21&&m.h===11;
  expect(marks.some(bench)).toBe(true);expect(marks.some(note)).toBe(true);
  for(const dx of [-6,7])expect(marks.some(m=>m.x===p(l+1.5)+dx&&m.y===p(b+1)-20&&m.w===1&&m.h===1&&m.ink==='#3d4739')).toBe(true);
  edit(net,l,b+1,'.');expect(shot().marks.some(bench)).toBe(false);
  const [cx,ct,cb]=N.cotton;
  expect(net.rows.slice(ct,cb+1).every(row=>row[cx]==='#')).toBe(true);
  expect(marks.every(m=>m.x>=30*TILE||m.y+m.h<=ct*TILE||m.y>=p(cb+1))).toBe(true);
});
test('The single real left receiver raises a hanging mesh between actual posts; no filled fake platform',()=>{
  const {net,shot}=setup(),[x,y]=N.finish,u=p(x+.5),floor=p(y+1),top=6*TILE;
  const frame=(m:Mark)=>m.x===u-35&&m.y===top-3&&m.w===71&&m.h===7;
  expect(net.rows[y+1]?.slice(x-2,x+3)).toBe('#####');expect(shot().marks.some(frame)).toBe(true);
  const catchShot=(progress:number,raised:boolean)=>draw(c=>netCatchFrame(c,u,top,floor,progress,raised)).marks;
  expect(catchShot(0,false)).not.toEqual(catchShot(.5,false));expect(catchShot(.5,false)).not.toEqual(catchShot(1,true));
  const bag=(m:Mark)=>m.w===13&&m.h===4&&m.ink==='#3b483b';
  expect(catchShot(1,true).find(bag)!.y).toBeLessThan(catchShot(0,false).find(bag)!.y);
  for(let i=0;i<=100;i++)expect(catchShot(i/100,i===100).every(m=>m.x>=u-29&&m.x+m.w<=u+29&&m.y>=top-3&&m.y+m.h<=floor)).toBe(true);
  expect(catchShot(1,true).every(m=>m.w<=13&&m.h<=6)).toBe(true);
});
test('New real Spoor and Waves collars are exact narrow prefixes, old art and unconnected neighbors unchanged',()=>{
  const {net,spoor,waves}=setup(),oldSpoor=makeTugaiSpoor(true,true,false),oldWaves=makeTugaiWaves(true,false),willow=makeWillow(true,true,true);
  const s0=spoorArchitecture(spoor,spoor,willow,base),w0=wavesArchitecture(waves,waves,spoor,base);
  expect(draw(s0)).toEqual(draw(spoorArchitecture(oldSpoor,oldSpoor,willow,base)));
  expect(draw(w0)).toEqual(draw(wavesArchitecture(oldWaves,oldWaves,oldSpoor,base)));
  const s=draw(tugaiNetArchitecture(spoor,net,{spoor,waves},s0)),sb=draw(s0);
  expect(s.marks.slice(0,sb.marks.length)).toEqual(sb.marks);
  expect(s.marks.slice(sb.marks.length).every(m=>m.x>=0&&m.x+m.w<=16*TILE&&m.y>=4*TILE&&m.y+m.h<=11*TILE)).toBe(true);
  const w=draw(tugaiNetArchitecture(waves,net,{spoor,waves},w0)),wb=draw(w0);
  expect(w.marks.slice(0,wb.marks.length)).toEqual(wb.marks);
  expect(w.marks.slice(wb.marks.length).every(m=>m.x>=12*TILE&&m.x+m.w<=28*TILE&&m.y>=0&&m.y+m.h<=12*TILE)).toBe(true);
  expect(tugaiNetArchitecture(oldSpoor,net,{spoor:oldSpoor,waves},base)).toBe(base);
  expect(tugaiNetArchitecture(oldWaves,net,{spoor,waves:oldWaves},base)).toBe(base);
  expect(tugaiNetArchitecture(net,net,{spoor:oldSpoor,waves:oldWaves},base)).toBe(base);
  expect(tugaiNetArchitecture(makeTugaiNet(true,false),net,{spoor},base)).not.toBe(base);
  expect(tugaiNetArchitecture(makeTugaiNet(false,true),net,{waves},base)).not.toBe(base);
});
test('Right grounded winch shows true remote-net raise progress with moving drum and terminal lashing',()=>{
  const {net,shot}=setup(),[x,y]=N.control,u=p(x+.5),v=p(y+1);
  expect(net.rows[y+1]?.slice(x-1,x+2)).toBe('###');
  const housing=(m:Mark)=>m.x===u-16&&m.y===v-34&&m.w===33&&m.h===6;
  expect(shot().marks.some(housing)).toBe(true);
  const wheel=(progress:number,raised=false)=>draw(c=>netWinchFrame(c,u,v,progress,raised)).marks;
  const collar=(m:Mark)=>m.y===v-10&&m.w===3&&m.h===3&&m.ink==='#ccad79';
  expect(wheel(0).find(collar)?.x).toBe(u-8);
  expect(wheel(.5).find(collar)?.x).toBe(u-1);
  expect(wheel(1).find(collar)?.x).toBe(u+6);
  const silhouette=(a:Mark[])=>a.map(({x,y,w,h})=>[x,y,w,h]);
  expect(new Set([0,.25,.5,.75,1].map(q=>JSON.stringify(silhouette(wheel(q))))).size).toBe(5);
  expect(wheel(1,true)).not.toEqual(wheel(1));
  expect(wheel(.5,true)).toEqual(wheel(.5));
  for(let i=0;i<=100;i++)expect(wheel(i/100,i===100).every(m=>m.x>=u-16&&m.x+m.w<=u+17&&m.y>=v-35&&m.y+m.h<=v)).toBe(true);
  expect(draw(c=>netWinchFrame(c,u,v,NaN,false)).marks).toEqual([]);
});
