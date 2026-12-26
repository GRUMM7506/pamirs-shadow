import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,BIT} from '../src/engine/input';
import {Player,type Ability,type PlayerHost} from '../src/game/player';
import type {Play} from '../src/game/play';
import {RimKilnEndTrial} from '../src/game/entities/rim-kiln-end-trial';
import {kilnEndController} from '../src/world/kiln-end-input';
import {makeRimKilnRoad} from '../src/world/expedition-rim-kiln-road';
import {makeRimKilnEnd} from '../src/world/expedition-rim-kiln-end';
import {RIM_KILN_ROAD_RECEIPT} from '../src/world/kiln-rim-road-route';
import {RIM_KILN_END_GATE,RIM_KILN_END_LAYOUT as L,RIM_KILN_END_RECEIPT} from '../src/world/kiln-rim-end-route';
import {kilnEndCrossing,kilnEndLinked,kilnEndPaid} from '../src/story/expedition-kiln-end-route';
import {replayKilnEnd,replayKilnEndReturn} from '../src/world/kiln-end-replay';
import {parseRoom,type RoomDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
const rooms=()=>({road:makeRimKilnRoad(false,true),end:makeRimKilnEnd(true)});
const receipt='flag:'+RIM_KILN_END_RECEIPT;
const start=(r:RoomDef,x:number,y:number)=>{const e=r.ents!.find(e=>e.type==='start')!;e.x=x;e.y=y;r.ents!.push({type:'save',x,y});};
const change=(d:RoomDef,x:number,y:number,c:string)=>{d.rows[y]=d.rows[y]!.slice(0,x)+c+d.rows[y]!.slice(x+1);};
function slice(approach=true,light=true,mutation?:(d:RoomDef)=>void){
 const {road,end}=rooms();start(road,41,10);
 if(approach)road.ents!.push({type:'lever',x:41,y:10,flag:RIM_KILN_ROAD_RECEIPT});
 if(light)road.ents!.push({type:'shrine',x:41,y:10,ability:'light'});
 mutation?.(end);return {road,end,rep:validateWorld([road,end],{start:road.id,final:end.id})};
}
test('strict numeric prior approach, exact linked dry return irrespective of kit/receipt',()=>{
 const {road,end}=rooms();expect(kilnEndLinked(end,road)).toBe(true);
 for(const raw of [undefined,0,true,'1',2,-1,NaN]){
  expect(kilnEndCrossing(road,end,{flags:{[RIM_KILN_ROAD_RECEIPT]:raw} as never},'u',44,0)).toBe(false);
  expect(kilnEndPaid({flags:{[RIM_KILN_END_RECEIPT]:raw} as never})).toBe(false);
 }
 expect(kilnEndCrossing(road,end,{flags:{[RIM_KILN_ROAD_RECEIPT]:1}},'u',44,0)).toBe(true);
 expect(kilnEndCrossing(end,road,{flags:{}},'d',74,33)).toBe(true);expect(replayKilnEndReturn(end,road)).toBe(true);
 expect(replayKilnEndReturn(end,road,new Set(['dash']))).toBe(true);
 const bad=structuredClone(road);bad.ents!.find(e=>e.flag===RIM_KILN_END_GATE)!.w=3;expect(kilnEndLinked(end,bad)).toBe(false);expect(replayKilnEndReturn(end,bad)).toBe(false);
});
test('native actual simultaneous 18 supported LOS ticks, fixed base optics with Lens/Wick, physical claim',()=>{
 const def=rooms().end,{map}=parseRoom(def),player=new Player(),input=new Input(),save={abilities:['light'],flags:{[RIM_KILN_ROAD_RECEIPT]:1},amulets:['lens','wick'],equipped:['lens','wick'],visited:[def.id]};
 let writes=0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,light:2,lighting:false,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 const actor=new RimKilnEndTrial(p),host:PlayerHost={map,input,has:a=>a==='light',anchors:()=>[],wind:()=>0,current:()=>0,event:()=>{}};
 player.place(45.5*TILE-player.body.w/2,13*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);p.lighting=input.down('light')&&p.light>0;if(p.lighting)p.light=Math.max(0,p.light-.0025);player.update(host);actor.update(p);return !map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const many=(m:number,n:number)=>{for(let i=0;i<n;i++)expect(step(m)).toBe(true);};many(0,4);
 const c=kilnEndController({player,actor,step});expect(c.fine(43.5,13)).toBe(true);many(BIT.light,24);expect(actor.rays).toEqual([true,false]);expect(actor.holdTicks).toBe(0);expect(actor.nicheOpen).toBe(false);
 expect(c.fine(47.5,13)).toBe(true);many(BIT.light,24);expect(actor.rays).toEqual([false,true]);expect(actor.holdTicks).toBe(0);expect(actor.nicheOpen).toBe(false);
 expect(c.fine(45.5,13)).toBe(true);many(BIT.light,17);expect(actor.rays).toEqual([true,true]);expect(actor.holdTicks).toBe(17);expect(actor.nicheOpen).toBe(false);
 many(0,1);expect(actor.holdTicks).toBe(0);
 many(BIT.light,18);expect(actor.holdTicks).toBe(18);expect(actor.nicheOpen).toBe(true);
 expect(actor.earned).toBe(false);expect(c.claim()).toBe(true);expect(actor.earned).toBe(true);expect(writes).toBe(0);expect(save.amulets).toEqual(['lens','wick']);
});
test('replay rejects missing owned Light and altered reflector, fin, mark, cover, actor or claim',()=>{
 const {end}=rooms(),replay=(d:RoomDef,ab=new Set<Ability>(['light']))=>replayKilnEnd(d,parseRoom(d).map,ab);
 expect(replay(end)).toBe(true);expect(replay(end,new Set())).toBe(false);
 for(const mode of ['missing','shifted','duplicate','reflector','back','fin','mark','cover','claim','tread']){
  const d=structuredClone(end),a=d.ents!.find(e=>e.type==='rimKilnEndTrial')!;
  if(mode==='missing')d.ents=d.ents!.filter(e=>e!==a);
  if(mode==='shifted')a.x++;
  if(mode==='duplicate')d.ents!.push({...a});
  if(mode==='reflector')change(d,L.reflectors[0][0],L.reflectors[0][1],'#');
  if(mode==='back')change(d,L.backs[0],L.baffleRows[0],'.');
  if(mode==='fin')change(d,L.fins[0],L.baffleRows[0],'.');
  if(mode==='mark')change(d,L.mark[0],L.mark[1]+1,'.');
  if(mode==='cover')change(d,L.nicheCover[0],L.nicheCover[1],'#');
  if(mode==='claim')change(d,L.claim[0],L.claim[1],'#');
  if(mode==='tread')change(d,L.treads[0][0],L.treads[0][2],'.');
  expect(replay(d),mode).toBe(false);
 }
});
test('small-world receipt-only entrance independent Bronze, true owned Light required for payoff',()=>{
 const ok=slice();expect(ok.rep.reachableRooms).toBe(2);expect(ok.rep.order).toContain(receipt+' ('+ok.end.id+')');
 const noLight=slice(true,false);expect(noLight.rep.reachableRooms).toBe(2);expect(noLight.rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 const cold=slice(false,true);expect(cold.rep.reachableRooms).toBe(1);expect(cold.rep.order.some(k=>k.startsWith(receipt))).toBe(false);
},90000);
test('small-world lawful entrance and Light but damaged reflectors or missing actor cannot award payoff',()=>{
 for(const mutation of [(d:RoomDef)=>{d.ents=d.ents!.filter(e=>e.type!=='rimKilnEndTrial');},(d:RoomDef)=>change(d,L.reflectors[0][0],L.reflectors[0][1],'#')]){
  const {rep}=slice(true,true,mutation);expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
  expect(rep.errors).toContainEqual(expect.stringContaining('два одновременных реальных луча и физическая ниша не подтверждены вводом'));
 }
},90000);
test('small-world zero-kit End start can return Road without either receipt',()=>{
 const {road,end}=rooms();start(end,...L.start);
 const rep=validateWorld([road,end],{start:end.id,final:road.id});expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt)||k.startsWith('flag:'+RIM_KILN_ROAD_RECEIPT))).toBe(false);
},90000);
