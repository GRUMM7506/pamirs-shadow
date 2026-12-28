import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {drawMasonsRestTerrain,hallArchitecture} from '../src/gfx/expedition-hall';
import type {SceneGlow} from '../src/gfx/scenery';
import {hall,MASONS_LID,MASONS_TREADS} from '../src/world/expedition-hall';
import {parseRoom} from '../src/world/room';

type Mark={x:number;y:number;w:number;h:number;ink:string;alpha:number};
function frame(){
 const marks:Mark[]=[],lights:SceneGlow[]=[];
 const c={fillStyle:'',globalAlpha:1,saved:1,save(){this.saved=this.globalAlpha;},restore(){this.globalAlpha=this.saved;},
   fillRect(x:number,y:number,w:number,h:number){marks.push({x,y,w,h,ink:this.fillStyle,alpha:this.globalAlpha});}};
 return {c:c as unknown as CanvasRenderingContext2D,marks,lights};
}
const actor=(x:number,f:number)=>({x:x*TILE-5,y:f*TILE-20,w:10,h:20});
function opened(){
 const {map}=parseRoom(hall);
 for(let x=MASONS_LID.left;x<=MASONS_LID.right;x++)map.set(x,MASONS_LID.y,T.EMPTY);
 return map;
}
test('the cutaway does not paint a single edge outside the real private cavity even from another faded secret',()=>{
 const {map}=parseRoom(hall),open=opened();
 for(const [terrain,body,alpha] of [
   [map,actor(165.5,31),.15],
   [open,actor(165.5,31),1],
   [open,actor(8.5,45),.15],
   [open,actor(152.5,23),.15],
   [open,actor(139.3,23),.15],
 ] as const){
   const a=frame();drawMasonsRestTerrain(a.c,hall,terrain,body,alpha,0,0);
   expect(a.marks).toEqual([]);expect(a.c.globalAlpha).toBe(1);
 }
 const a=frame();drawMasonsRestTerrain(a.c,{...hall,id:'unrelated'},open,actor(165.5,31),.15,0,0);
 expect(a.marks).toEqual([]);
});

test('after entry the readable contacts trace only real stone faces and actual one-way supports, never air or fake stone',()=>{
 const map=opened(),original=map.data.slice(),a=frame();
 drawMasonsRestTerrain(a.c,hall,map,actor(165.5,31),.15,0,0);
 expect(a.marks.length).toBeGreaterThan(60);expect(a.c.globalAlpha).toBe(1);
 expect(map.data).toEqual(original);
 for(const m of a.marks){
   for(let y=Math.floor(m.y/TILE);y<=Math.floor((m.y+m.h-1)/TILE);y++)
     for(let x=Math.floor(m.x/TILE);x<=Math.floor((m.x+m.w-1)/TILE);x++)
       expect([T.SOLID,T.ONEWAY]).toContain(map.raw(x,y));
   expect(m.alpha).toBeCloseTo(1,4);
 }
 const has=(tx:number,ty:number,ink:string)=>a.marks.some(m=>m.x===tx*TILE&&m.y===ty*TILE&&m.ink===ink&&m.w===TILE&&m.h===2);
 for(let x=146;x<=168;x++)expect(has(x,31,'#c29c70'),`ground at ${x}/31`).toBe(x<155||x>157);
 for(let x=155;x<=157;x++)expect(has(x,29,'#c29c70'),`footing at ${x}/29`).toBe(true);
 for(const [l,r,y] of MASONS_TREADS)for(let x=l;x<=r;x++)expect(has(x,y,'#bd986a')).toBe(true);
 const fading=frame();drawMasonsRestTerrain(fading.c,hall,map,actor(165.5,31),.575,128,64);
 expect(fading.marks.map(m=>({...m,alpha:1}))).toEqual(a.marks.map(m=>({...m,x:m.x-128,y:m.y-64})));
 for(const m of fading.marks)expect(m.alpha).toBeCloseTo(.5,4);
});

test('backing and ochre handprints stay in the fully veiled authored pocket without new glows',()=>{
 const a=frame();
 hallArchitecture(hall)?.(a.c,a.lights);
 const backing=['#5b4433','#594232','#574131','#503a2d','#4e382b','#634a36','#bfa078','#b58c62'];
 const pocket=a.marks.filter(m=>backing.includes(m.ink));
 expect(pocket.length).toBeGreaterThan(120);
 for(const m of pocket)for(let y=Math.floor(m.y/TILE);y<=Math.floor((m.y+m.h-1)/TILE);y++)
   for(let x=Math.floor(m.x/TILE);x<=Math.floor((m.x+m.w-1)/TILE);x++)
     expect(['?','=']).toContain(hall.rows[y]?.[x]);
 expect(a.lights.some(g=>g.x>=146*TILE&&g.x<=169*TILE&&g.y>=24*TILE&&g.y<31*TILE)).toBe(false);
});
