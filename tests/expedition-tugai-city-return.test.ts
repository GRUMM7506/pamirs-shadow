import {expect,test,vi} from 'vitest';
import {Gate,gateOpen} from '../src/game/entities/mech';
import type {Play} from '../src/game/play';
import {EXPEDITION} from '../src/world/expedition';
import {Player} from '../src/game/player';
import {type Action} from '../src/engine/input';
import {TILE} from '../src/config';
import {parseRoom,type RoomDef} from '../src/world/room';
import {previewOpenings} from '../src/world/preview-passages';
import {TUGAI_CITY_RETURN_KEYS as keys,TUGAI_CITY_RETURN_STORY as story,TUGAI_CITY_RETURN_GATE as gate,tugaiCityLinked,tugaiCityReturnAllowed,tugaiCityGateProof,tugaiCityGraphAllows} from '../src/world/tugai-city-return';
import {mask,TestHost} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});
const city=EXPEDITION.find(r=>r.id==='c_underpass')!,edge=EXPEDITION.find(r=>r.id==='t_edge')!;
const flags=Object.fromEntries(keys.map(k=>[k,1])),proof={flags,bosses:[] as string[]};
const graphKeys=new Set(keys.map(k=>'flag:'+k));
test('exact reciprocal shutters, no abilities required, no key or archive forgery grants a shortcut by itself',()=>{
  expect(EXPEDITION).toHaveLength(292);
  expect(tugaiCityLinked(city,edge)).toBe(true);
  expect(tugaiCityReturnAllowed(proof)).toBe(true);
  for(const [from,to,dir,x,offset] of [[city,edge,'r',59,2],[edge,city,'l',0,-1]] as const){
    expect(previewOpenings(from,to,offset,0)).toEqual(expect.arrayContaining([expect.objectContaining({gates:[gate],verticalTravel:false})]));
    expect(tugaiCityGateProof(from,to,proof,[x,11])).toBe(true);
    expect(tugaiCityGateProof(from,to,proof,[x,10])).toBe(false);
    expect(tugaiCityGraphAllows(from,to,dir,13,graphKeys)).toBe(true);
    for(const k of keys){
      const missing={...flags};expect(Reflect.deleteProperty(missing,k)).toBe(true);
      expect(tugaiCityGateProof(from,to,{flags:missing,bosses:[]},[x,11]),k).toBe(false);
      const g=new Set(graphKeys);g.delete('flag:'+k);
      expect(tugaiCityGraphAllows(from,to,dir,13,g),k).toBe(false);
    }
    expect(tugaiCityGraphAllows(from,to,dir,10,graphKeys)).toBe(false);
    expect(tugaiCityGateProof(from,{...to,ents:to.ents!.filter(e=>e.flag!==gate)},proof,[x,11])).toBe(false);
    expect(tugaiCityGateProof(from,{...to,ents:[...to.ents!,to.ents!.find(e=>e.flag===gate)!]},proof,[x,11])).toBe(false);
  }
  const archive={flags:Object.fromEntries(story.map(k=>[k,1])),bosses:keys.filter(k=>k.startsWith('boss:')).map(k=>k.slice(5))};
  expect(tugaiCityReturnAllowed(archive)).toBe(true);
  for(const k of story)for(const bad of [-1,0,NaN,Infinity,'1',true])
    expect(tugaiCityReturnAllowed({...archive,flags:{...archive.flags,[k]:bad} as typeof flags}),k).toBe(false);
});

function setup(d:RoomDef,x:number,f:number,save=proof,mount=true){
  const {map}=parseRoom(d),p=new Player(),host=new TestHost(map);
  const ctx={def:d,map,player:p,save} as unknown as Play;
  const shutter=mount?new Gate(ctx,d.id===city.id?59:0,11,4,gate,'shutter'):null;
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const tick=(n:number,...a:Action[])=>{for(let i=0;i<n;i++){host.input.feed(mask(...a));p.update(host);}};
  tick(8);return {p,host,tick,shutter,x:()=>p.cx/TILE,f:()=>p.bottom/TILE};
}
test('walking both approaches and a single ordinary return jump; a shut gate stops both faces',()=>{
  const a=setup(city,49.5,12);a.tick(95,'right');expect(a.x()).toBeGreaterThan(60);expect(a.f()).toBe(15);
  const b=setup(edge,.5,15);b.tick(45,'right');expect(b.x()).toBeGreaterThan(4);expect(b.f()).toBe(15);
  b.tick(90,'left');expect(b.x()).toBeLessThan(0);expect(b.f()).toBe(15);
  const c=setup(city,59.5,15);c.tick(42,'left');c.tick(70,'left','jump');c.tick(12);
  expect(c.x()).toBeLessThan(49);expect(c.f()).toBe(12);
  for(const j of [a,b,c])expect(j.host.events).not.toContain('hazard');
  for(const missing of keys){
    const save={...proof,flags:{...flags,[missing]:0}};
    const left=setup(edge,5.5,15,save),right=setup(city,54.5,15,save);
    expect(left.shutter?.solid.active,missing).toBe(true);expect(right.shutter?.solid.active,missing).toBe(true);
    left.tick(90,'left');right.tick(90,'right');
    expect(left.x(),missing).toBeGreaterThan(1);expect(right.x(),missing).toBeLessThan(59);
  }
  for(const j of [a,b,c])expect(j.shutter?.solid.active).toBe(false);
  expect(gateOpen({def:city,save:proof,rush:true} as unknown as Play,gate)).toBe(false);

});

test('original fare pocket geometry and receipts are retained, and the old reed gate is unchanged',()=>{
  expect(city.rows[7].slice(53,58)).toBe('?????');
  expect(city.rows[8].slice(53,58)).toBe('?????');
  expect(city.rows[9].slice(53,58)).toBe('#####');
  expect(city.ents?.filter(e=>String(e.id??e.key??'').includes('c_underpass:fare'))).not.toHaveLength(0);
  expect(edge.ents?.find(e=>e.type==='gate'&&e.x===89)).toMatchObject({flag:'ab:double',x:89,y:6,w:1,h:5});
});

test('historical fare jump follows exactly the old collision trajectory',()=>{
  const original={...city,rows:city.rows.map((r,y)=>y>=10&&y<=14?r.slice(0,52)+(y<=11?'.':'#')+'#######':r)};
  const a=setup(original,51,12,proof,false),b=setup(city,51,12,proof,false);
  for(let i=0;i<55+8;i++){
    const input:Action[]=i<55?['right','jump']:[];
    a.tick(1,...input);b.tick(1,...input);
    expect([a.x(),a.f(),a.p.body.vx,a.p.body.vy]).toEqual([b.x(),b.f(),b.p.body.vx,b.p.body.vy]);
  }
});
