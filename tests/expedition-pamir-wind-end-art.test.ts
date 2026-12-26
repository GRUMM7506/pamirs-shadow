import {expect,it} from 'vitest';
import {TILE} from '../src/config';
import {rimWindEndArchitecture} from '../src/gfx/expedition-pamir-wind-end';
import {rimWindRoadArchitecture} from '../src/gfx/expedition-pamir-wind-road';
import {windEndLadderFrame,windEndLeverFrame} from '../src/gfx/pamir-wind-end';
import {makeRimWindRoad} from '../src/world/expedition-rim-wind-road';
import {makeRimWindEnd} from '../src/world/expedition-rim-wind-end';
import {makePamirTrack07} from '../src/world/expedition-pamir-track07';
import {RIM_WIND_END_LAYOUT as L} from '../src/world/wind-rim-end-route';
import {windEndLinked} from '../src/story/expedition-wind-end-route';
import type {SceneGlow} from '../src/gfx/scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
type Mark={col:string,x:number,y:number,w:number,h:number};
function cap(f:Painter|undefined){
 const marks:Mark[]=[],lights:SceneGlow[]=[];
 const c={fillStyle:'',save(){},restore(){},fillRect(x:number,y:number,w:number,h:number){marks.push({col:c.fillStyle,x,y,w,h});}};
 f?.(c as unknown as C,lights);return{marks,lights};
}
const p=(n:number)=>Math.round(n*TILE);
const road=makeRimWindRoad(true,true),old=makeRimWindRoad(true),end=makeRimWindEnd(true),prior=makePamirTrack07(true,true,true);

it('only the real reciprocal new dry collar extends unchanged Road architecture and flowers of distant snow',()=>{
 const base=rimWindRoadArchitecture(road,road,prior),oldShot=cap(rimWindRoadArchitecture(old,old,prior)),before=cap(base);
 expect(windEndLinked(end,road)).toBe(true);expect(before).toEqual(oldShot);
 expect(rimWindEndArchitecture(old,end,old,base)).toBe(base);expect(rimWindEndArchitecture(road,makeRimWindEnd(false),road,base)).toBe(base);
 const out=cap(rimWindEndArchitecture(road,end,road,base));
 expect(out.marks.slice(0,before.marks.length)).toEqual(before.marks);expect(out.lights).toEqual(before.lights);
 const [x,,b]=L.road;const delta=out.marks.slice(before.marks.length);
 expect(delta.length).toBeGreaterThan(3);expect(delta.every(m=>m.x>=p(x-1)&&m.x+m.w<=p(x+1)&&m.y>=p(b+1)-4)).toBe(true);
});
it('real window and snow timber architecture rest on actual solid tea ledge, fully inside dry air, native save is unique',()=>{
 const [a,b,f]=L.ledge,s=cap(rimWindEndArchitecture(end,end,road)),wnd=s.marks.filter(m=>m.col==='#e9ad72'||m.col==='#ffd99c');
 expect(end.rows[f]?.slice(a,b+1)).toBe('#'.repeat(b-a+1));expect(wnd.length).toBeGreaterThanOrEqual(2);
 expect(wnd.every(m=>m.w>=20&&m.h>=8&&m.x>=p(a)&&m.x+m.w<=p(b+1)&&m.y>=p(f-5)&&m.y+m.h<p(f-1))).toBe(true);
 for(const m of wnd)for(let x=Math.floor(m.x/TILE);x<=Math.floor((m.x+m.w-1)/TILE);x++)for(let y=Math.floor(m.y/TILE);y<=Math.floor((m.y+m.h-1)/TILE);y++)expect(end.rows[y]?.[x]).toBe('.');
 expect(s.marks.some(m=>m.col==='#65494a'&&m.y<p(f)-50&&m.y+m.h===p(f)-1)).toBe(true);
 expect(s.lights).toEqual([]);expect(end.ents?.filter(e=>e.type==='save').map(e=>[e.x,e.y])).toEqual([L.samovar]);
 const damaged={...end,rows:end.rows.map((r,y)=>y===f?r.slice(0,a)+'.'+r.slice(a+1):r)};
 expect(cap(rimWindEndArchitecture(damaged,damaged,road)).marks.some(m=>m.col==='#e9ad72')).toBe(false);
});
it('only the one real last hook receives a physically overhead iron mount, no extra fake ring',()=>{
 const s=cap(rimWindEndArchitecture(end,end,road));const [tx,ty]=L.ring,[rx,ry]=L.ringRoof;
 const x=p(tx+.5),top=p(ry+1),bottom=p(ty+.5)-4;
 expect(rx).toBe(tx);expect(end.rows[ry]?.[tx]).toBe('#');expect(end.rows.slice(ry+1,ty+1).every(r=>r[tx]==='.')).toBe(true);
 expect(end.ents?.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual([L.ring]);
 expect(s.marks.some(m=>m.col==='#576875'&&m.x===x-8&&m.y===top-1&&m.w===17)).toBe(true);
 expect(s.marks.some(m=>m.col==='#bca48d'&&m.x===x-4&&m.y===bottom-10&&m.w===9)).toBe(true);
 expect(s.lights).toEqual([]);
});
it('the emergency lower rungs appear only when actual active slats are supplied, never ghost solid floor when retracted',()=>{
 const x=p(L.ladder[0]),w=p(L.ladder[1]-L.ladder[0]+1),ys=L.ladderTreads.map(p);
 expect(L.ladderTreads.every(f=>end.rows[f]?.slice(L.ladder[0],L.ladder[1]+1)==='...')).toBe(true);
 const folded=cap(c=>windEndLadderFrame(c,x,w,ys,false));expect(folded).toEqual({marks:[],lights:[]});
 const active=cap(c=>windEndLadderFrame(c,x,w,ys,true));expect(active).toEqual(cap(c=>windEndLadderFrame(c,x,w,ys,true)));expect(active.lights).toEqual([]);
 const slats=active.marks.filter(m=>m.col==='#322f3b'&&m.x===x&&m.w===w&&m.h===7);
 expect(slats.map(m=>m.y)).toEqual(ys);
 expect(active.marks.every(m=>m.x>=x&&m.x+m.w<=x+w&&m.y>=ys[0]!-2*TILE&&m.y+m.h<=ys[ys.length-1]!+TILE)).toBe(true);
 expect(cap(c=>windEndLadderFrame(c,x,w,[],true)).marks).toEqual([]);
 // Actual static scene does not bake those moving slats.
 expect(cap(rimWindEndArchitecture(end,end,road)).marks.some(m=>m.x===x&&m.w===w&&ys.includes(m.y))).toBe(false);
});
it('grounded lever shown as physical actual two detents rather than invented prompt or glow',()=>{
 const [tx,ty]=L.lever,x=p(tx+.5),v=p(ty+1);
 expect(end.rows[ty+1]?.[tx]).toBe('#');
 const a=cap(c=>windEndLeverFrame(c,x,v,false)),b=cap(c=>windEndLeverFrame(c,x,v,true));
 expect(a).not.toEqual(b);expect(a.lights).toEqual([]);expect(b.lights).toEqual([]);
 expect(a.marks.every(m=>m.x+m.w<=x+3&&m.y>=v-32&&m.y+m.h<v)).toBe(true);
 expect(b.marks.every(m=>m.x>=x-2&&m.y>=v-32&&m.y+m.h<v)).toBe(true);
});
it('actual lower service straps and upper snow viewpoint are grounded, no fake mountain exit',()=>{
 const s=cap(rimWindEndArchitecture(end,end,road)),[a,b,f]=L.upperVista;
 const view=s.marks.filter(m=>['#566779','#8195a2','#46596c'].includes(m.col));
 expect(view.length).toBeGreaterThan(100);expect(view.every(m=>m.x>=p(a)&&m.x+m.w<=p(b+1)&&m.y<p(f)&&end.rows[Math.floor(m.y/TILE)]?.[Math.floor(m.x/TILE)]==='.')).toBe(true);
 const [z,,bed]=L.service,x=p(z+1.5),v=p(bed);
 expect(s.marks.some(m=>m.col==='#65494a'&&m.x===x-13&&m.y===v-31&&m.w===27)).toBe(true);
 expect(end.rows[bed]?.slice(z,z+3)).toBe('###');
 expect(end.rows.slice(bed-3,bed).every(row=>row.slice(z,z+3)==='...')).toBe(true);
 expect(end.rows[L.serviceTreads[L.serviceTreads.length-1]]?.slice(L.serviceShaft[0],L.serviceShaft[1]+1)).toBe('====');
 const blocked={...end,rows:end.rows.map((row,y)=>y===bed-2?row.slice(0,z+1)+'#'+row.slice(z+2):row)};
 expect(cap(rimWindEndArchitecture(blocked,blocked,road)).marks.some(m=>m.col==='#65494a'&&m.x===x-13&&m.y===v-31&&m.w===27)).toBe(false);
 expect(s.lights).toEqual([]);
});
