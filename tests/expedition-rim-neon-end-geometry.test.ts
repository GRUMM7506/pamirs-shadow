import {expect,test} from 'vitest';
import {makeRimNeonRoad} from '../src/world/expedition-rim-neon-road';
import {makeRimNeonEnd} from '../src/world/expedition-rim-neon-end';
import {RIM_NEON_END_LAYOUT as L,isAuthoredRimNeonEnd} from '../src/world/neon-rim-end-route';
import {NEON_END_ART,neonEndSamovarMounted,neonEndArchitecture} from '../src/gfx/expedition-city-neon-end';
import {boundaries,CELL_W,CELL_H} from '../src/world/room';
test('241 opens exactly five Road face tiles and adds the approach-gated entity',()=>{
 const a=makeRimNeonRoad(true),b=makeRimNeonRoad(true,true),d=makeRimNeonEnd(true);
 for(let y=0;y<a.rows.length;y++)for(let x=0;x<a.rows[y]!.length;x++){expect(b.rows[y]![x]).toBe(x===59&&y>=40&&y<=44?'.':a.rows[y]![x]);}
 expect(b.ents?.filter(e=>e.flag!=='design:rim_neon_approach')).toEqual(a.ents);
 expect(b.ents?.filter(e=>e.flag==='design:rim_neon_approach')).toEqual([{type:'gate',flag:'design:rim_neon_approach',x:59,y:40,w:1,h:5,style:'bars'}]);
 expect(b.x*CELL_W+L.road[0]+1).toBe(d.x*CELL_W+L.west[0]);expect(b.y*CELL_H+L.road[1]).toBe(d.y*CELL_H+L.west[1]);
});
test('241 all actual treads, mounts and reciprocal seam, with every future face sealed',()=>{
 const d=makeRimNeonEnd(true),sealed=makeRimNeonEnd();expect(isAuthoredRimNeonEnd(d)).toBe(true);
 for(const v of boundaries(d))for(let i=0;i<v.length;i++){const x=v.x+(v.dy?i:0),y=v.y+(v.dx?i:0);expect(d.rows[y]![x]).toBe(x===0&&y>=57&&y<=61?'.':'#');expect(sealed.rows[y]![x]).toBe('#');}
 for(const [span,fs]of [[L.shaftA,L.treadsA],[L.shaftB,L.treadsB],[L.shaftC,L.treadsC]]as const)for(const f of fs)for(let x=span[0];x<=span[1];x++)expect(d.rows[f]![x]).toBe('=');
 for(const [x,y]of [L.start,L.host,L.vista,L.samovar,L.landing1Mark,L.landing2Mark]){expect(d.rows[y-1]![x]).toBe('.');expect(d.rows[y]![x]).toBe('.');expect(d.rows[y+1]![x]).toBe('#');}
});
test('241 full nickel samovar art fits 8 by 5 actual air tiles, and old city painter is unmodified',()=>{
 const d=makeRimNeonEnd(true);expect(neonEndSamovarMounted(d,NEON_END_ART.samovar)).toBe(true);
 const blocked={...d,rows:d.rows.map((r,i)=>i===6?r.substring(0,52)+'#'+r.substring(53):r)};expect(neonEndSamovarMounted(blocked,NEON_END_ART.samovar)).toBe(false);
 const base=()=>{};expect(neonEndArchitecture(d,NEON_END_ART,false,base)).toBe(base);expect(neonEndArchitecture({...d,id:'c_last_call'},NEON_END_ART,true,base)).toBe(base);expect(neonEndArchitecture(d,NEON_END_ART,true,base)).not.toBe(base);
});
