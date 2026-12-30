import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {ashtClosetArchitecture} from '../src/gfx/expedition-asht-closet';
import {closetHingeFrame,closetChestFrame,closetScarfFrame} from '../src/gfx/asht-closet';
import {lakeDoorArchitecture} from '../src/gfx/expedition-lake-door';
import {expeditionAshtSaltArchitecture} from '../src/gfx/expedition-asht-salt';
import {makeAshtCloset} from '../src/world/expedition-asht-closet';
import {makeHomeStairs} from '../src/world/expedition-home-stairs';
import {makeAshtSalt} from '../src/world/expedition-asht-salt';
import {makeLakeDoor} from '../src/world/expedition-lake-door';
import {ASHT_CLOSET_LAYOUT as L} from '../src/world/asht-closet-route';
import {ASHT_SALT_LAYOUT as S} from '../src/world/asht-salt-route';
import {closetLinked} from '../src/story/expedition-asht-closet-route';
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
 const stairs=makeHomeStairs(true,true,true),salt=makeAshtSalt(true,true,true),closet=makeAshtCloset(true,true);
 expect(closetLinked(closet,stairs,'stairs')).toBe(true);expect(closetLinked(closet,salt,'salt')).toBe(true);
 const shot=()=>draw(ashtClosetArchitecture(closet,closet,stairs,salt,base));return {stairs,salt,closet,shot};
}
test('Actual dry hinge hardware responds only to supplied native light progress, real grounded old panel not a new glowing portal',()=>{
 const {closet,shot}=setup(),[tx,y]=L.hinge,u=p(tx+.5),v=p(y+1),foot=(k:Mark)=>k.x===u-18-7&&k.y===v-4&&k.w===15&&k.h===4;
 expect(shot().marks.some(foot)).toBe(true);expect(shot().lights).toEqual([]);
 const frame=(lit:boolean,q:number)=>draw(c=>closetHingeFrame(c,u,v,lit,q)).marks;
 const idle=frame(false,0),warm=frame(false,.5),lit=frame(true,1);expect(warm.length).toBeGreaterThan(idle.length);expect(lit.length).toBeGreaterThan(warm.length);
 expect(lit.every(k=>k.x>=u-12&&k.x+k.w<=u+13&&k.y>=v-41&&k.y+k.h<v)).toBe(true);
 edit(closet,tx,y+1,'.');expect(shot().marks.some(foot)).toBe(false);
});
test('Old dry chest shelf actual, closed and opened chest silhouettes distinct; earned scarf local only no cached duplicate',()=>{
 const {closet,shot}=setup(),[tx,y]=L.chest,u=p(tx+.5),v=p(y+1),mount=(k:Mark)=>k.x===u-14-5&&k.y===v-5&&k.w===11&&k.h===5;
 expect(shot().marks.some(mount)).toBe(true);
 const frame=(opened:boolean)=>draw(c=>closetChestFrame(c,u,v,opened)).marks;
 expect(frame(false)).not.toEqual(frame(true));expect(frame(true).every(k=>k.x>=u-18&&k.x+k.w<=u+19&&k.y>=v-40&&k.y+k.h<=v)).toBe(true);
 const scarf=draw(c=>closetScarfFrame(c,u,v-24)).marks;
 expect(scarf.length).toBeGreaterThan(30);expect(scarf.every(k=>k.x>=u-13&&k.x+k.w<=u+14&&k.y>=v-30&&k.y+k.h<=v-17)).toBe(true);
 expect(shot().marks.some(k=>k.ink==='#a05c54')).toBe(false);
 edit(closet,tx,y+1,'.');expect(shot().marks.some(mount)).toBe(false);
});
test('Head-clear bell is literal air above wet mouth; grounded cap and submerged support, no artificial bubble or water painting',()=>{
 const {closet,shot}=setup(),[a,t,b,h]=L.bell,top=p(t),band=(k:Mark)=>k.x===p(a)&&k.y===top&&k.w===p(b-a+1)&&k.h===7;
 for(let y=t;y<=h;y++)expect(closet.rows[y]?.slice(a,b+1)).toBe('.'.repeat(b-a+1));expect(closet.rows[h+1]?.slice(a,b+1)).toBe('~'.repeat(b-a+1));
 expect(shot().marks.some(band)).toBe(true);edit(closet,a,h+1,'.');expect(shot().marks.some(band)).toBe(false);edit(closet,a,h+1,'~');
 const tx=26,u=p(tx+.5),v=p(25),bed=p(31),post=(k:Mark)=>k.x===u-4&&k.y===v&&k.w===9&&k.h===bed-v;
 expect(shot().marks.some(post)).toBe(true);edit(closet,tx,31,'.');expect(shot().marks.some(post)).toBe(false);
});
test('Existing dry Door hook and scenery exact unchanged; only new roof collar draws subdued old Stairs salt jamb',()=>{
 const {stairs,closet,salt}=setup(),old=makeHomeStairs(true,true),door=makeLakeDoor(false,true),prior=lakeDoorArchitecture(stairs,door,{stairs},base),oldPrior=lakeDoorArchitecture(old,door,{stairs:old},base);
 expect(draw(prior)).toEqual(draw(oldPrior));
 const next=()=>draw(ashtClosetArchitecture(stairs,closet,stairs,salt,prior)),prefix=draw(prior),m=next();expect(m.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(m.lights).toEqual(prefix.lights);
 const jamb=(k:Mark)=>k.x===p(17)-7&&k.y===p(1)&&k.w===7&&k.h===p(4);
 expect(m.marks.some(jamb)).toBe(true);
 const sx=p(14.5),foot=(k:Mark)=>k.x===sx-4&&k.y===p(8)+4&&k.w===9&&k.h===p(11)-p(8)-4;
 expect(m.marks.some(foot)).toBe(true);edit(stairs,14,11,'.');expect(next().marks.some(foot)).toBe(false);edit(stairs,14,11,'#');
 edit(stairs,17,2,'.');expect(next().marks.some(jamb)).toBe(false);
});
test('Old Aqsukon cache, purse, vessel and wolf visual prefix remain exact; new offset support does not expose blind pocket',()=>{
 const {stairs,closet,salt}=setup(),old=makeAshtSalt(true,true),prior=expeditionAshtSaltArchitecture(salt),oldPrior=expeditionAshtSaltArchitecture(old);
 expect(draw(prior)).toEqual(draw(oldPrior));
 const prefix=draw(prior),wrap=()=>ashtClosetArchitecture(salt,closet,stairs,salt,prior),m=draw(wrap());expect(m.marks.slice(0,prefix.marks.length)).toEqual(prefix.marks);expect(m.marks.length).toBeGreaterThan(prefix.marks.length);
 const [a,,b,h]=S.blind,added=m.marks.slice(prefix.marks.length);expect(added.every(k=>k.y>=p(h+1)||k.x+k.w<=p(a)||k.x>=p(b+1))).toBe(true);
 for(const e of ['coins','vessel','enemy'] as const)expect(salt.ents?.filter(q=>q.type===e)).toEqual(old.ents?.filter(q=>q.type===e));
 edit(salt,L.salt[0],L.salt[2],'#');expect(wrap()).toBe(prior);
});

test('Protected west dry service shaft uses actual side stone brackets and restored old f46 remains untouched',()=>{
 const {stairs,salt,closet}=setup(),shot=()=>draw(ashtClosetArchitecture(salt,closet,stairs,salt)),[a,b]=L.saltShaft.span;
 for(const f of L.saltShaft.treads){
   expect(salt.rows[f]?.slice(a,b+1)).toBe('='.repeat(b-a+1));
   expect(salt.rows[f]?.[a-1]).toBe('#');
   const u=p(a),v=p(f),bracket=(k:Mark)=>k.x===u-3&&k.y===v+4&&k.w===3;
   expect(shot().marks.some(bracket)).toBe(true);edit(salt,a-1,f,'.');expect(shot().marks.some(bracket)).toBe(false);edit(salt,a-1,f,'#');
 }
 expect(salt.rows[46]?.slice(19,23)).toBe('####');
 expect(shot().marks.every(k=>!(k.x>=p(19)&&k.x<p(23)&&k.y>=p(46)&&k.y<p(48)))).toBe(true);
 for(let y=32;y<=46;y++)expect(salt.rows[y]?.[7]).toBe('#');
});
