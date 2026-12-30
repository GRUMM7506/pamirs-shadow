import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimKilnRoadArchitecture} from '../src/gfx/expedition-ruins-kiln-road';
import {kilnRoadVentFrame,kilnRoadTraceFrame} from '../src/gfx/ruins-kiln-road';
import {makeRimKilnRoad} from '../src/world/expedition-rim-kiln-road';
import {makeKiln} from '../src/world/expedition-kiln';
import {RIM_KILN_ROAD_LAYOUT as L} from '../src/world/kiln-rim-road-route';
import type {SceneGlow} from '../src/gfx/scenery';
type Painter=(c:CanvasRenderingContext2D,l:SceneGlow[])=>void;type Mark={col:string,x:number,y:number,w:number,h:number};
const room=makeRimKilnRoad(true),old=makeKiln(true,true),p=(x:number)=>Math.round(x*TILE);
function cap(f:Painter|undefined){const marks:Mark[]=[],lights:SceneGlow[]=[];const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};f?.(c as unknown as CanvasRenderingContext2D,lights);return{marks,lights};}
it('only true paired collar extends old art prefix',()=>{
 const base:Painter=(c,l)=>{c.fillStyle='#abc';c.fillRect(1,2,3,4);l.push({x:2,y:4,r:8,a:.2,color:'#abc',flicker:0});};
 expect(rimKilnRoadArchitecture(makeKiln(true,false),room,old,base)).toBe(base);expect(rimKilnRoadArchitecture(old,makeRimKilnRoad(false),old,base)).toBe(base);
 const shot=cap(rimKilnRoadArchitecture(old,room,old,base));expect(shot.marks.slice(0,1)).toEqual(cap(base).marks);expect(shot.lights).toEqual(cap(base).lights);
 expect(shot.marks.slice(1).every(m=>m.x>=p(13)&&m.x+m.w<=p(17)&&m.y<=p(8)+5)).toBe(true);
});
it('soot apertures respond only actual draft; smooth panel always blank',()=>{
 const x=p(32.5),y=p(25.5),draw=(kind:'soot'|'smooth',d:number,q:number)=>cap(c=>kilnRoadVentFrame(c,x,y,1,kind,d,q,[24,0]));
 expect(draw('smooth',0,0)).toEqual(draw('smooth',.66,1));expect(draw('soot',0,0)).not.toEqual(draw('soot',.66,1));expect(draw('soot',.66,1).lights).toEqual([]);
 expect(draw('soot',0,0).marks.every(m=>m.y>=y-10)).toBe(true);expect(draw('soot',.66,1).marks.some(m=>m.y<y-18&&m.x>x+12)).toBe(true);
});
it('both actual catch slats remain mounted, no artificial tray',()=>{
 const marks=cap(rimKilnRoadArchitecture(room,room,old)).marks;
 for(const s of [L.retry1,L.retry2]){expect(room.rows[s[2]]?.slice(s[0],s[1]+1)).toBe('='.repeat(s[1]-s[0]+1));expect(marks.some(m=>m.col==='#a57962'&&m.x>=p(s[0])&&m.x<p(s[1]+1)&&m.y===p(s[2])+1)).toBe(true);}
 expect(room.rows[22]?.[35]).toBe('.');expect(room.rows[16]?.[46]).toBe('.');
});
it('earned mark no display before proof',()=>{
 expect(cap(c=>kilnRoadTraceFrame(c,p(51.5),p(15),false)).marks).toEqual([]);expect(cap(c=>kilnRoadTraceFrame(c,p(51.5),p(15),true)).marks.length).toBeGreaterThan(3);
});
it('smooth polished panel has actual grounded mount, not an empty floating plaque',()=>{
 const [x,y]=L.smooth,f=y+2;expect(room.rows[f]?.[x]).toBe('#');const marks=cap(rimKilnRoadArchitecture(room,room,old)).marks;
 expect(marks.some(m=>m.col==='#493337'&&m.x===p(x+.5)-7&&m.y===p(f)-19&&m.y+m.h===p(f))).toBe(true);
});
