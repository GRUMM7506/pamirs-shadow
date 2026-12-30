import {describe,it,expect} from 'vitest';
import {TILE} from '../src/config';
import {Player} from '../src/game/player';
import {Input,BIT} from '../src/engine/input';
import {parseRoom} from '../src/world/room';
import {echoEndDropCrossing} from '../src/story/expedition-echo-end-route';
import {makeRimEchoRoad} from '../src/world/expedition-rim-echo-road';
import {makeRimEchoEnd} from '../src/world/expedition-rim-echo-end';
import {replayEchoEndEntrance,replayEchoEndBlocked,replayEchoEndWalkway,replayEchoEndReturn,replayEchoEndControlReturn,replayEchoEndLowerReturn,replayEchoEndFarReturn} from '../src/world/echo-end-replay';
describe('238 actual Player and Input reciprocal dry route without a boss',()=>{
 const road=()=>makeRimEchoRoad(true,true),end=()=>makeRimEchoEnd(true);
 it('walks across the earned one-way catch both ways and only then drops by deliberate native input',()=>{
  expect(replayEchoEndWalkway(road(),end())).toBe(true);
  expect(replayEchoEndEntrance(road(),end())).toBe(true);
 });
 it('accepts held Jump+Down and Down alone through the actual lip on both resting parities',()=>{
  for(const mode of ['release','held','down-hold'] as const)for(const idle of [2,3])
   expect(replayEchoEndEntrance(road(),end(),mode,idle)).toBe(true);
 });
 it('a full-kit player at the exact physical lip can descend in every resting parity, but ordinary standing or wrong proof cannot',()=>{
  const a=makeRimEchoRoad(true,true,true),b=end();
  for(const idle of [0,1,2,3,4,5,6,7])for(const mode of ['release','held','down-hold','none'] as const){
   const map=parseRoom(a).map,p=new Player(),input=new Input();
   const host={map,input,has:(ability:string)=>['double','hook','light'].includes(ability),anchors:()=>[],wind:()=>0,current:()=>0,event:()=>{}};
   p.place(14.5625*TILE-p.body.w/2,33*TILE-p.body.h);
   for(let i=0;i<idle;i++){input.feed(0);p.update(host);}
   let crossed=false;
   for(let i=0;i<32;i++){
    input.feed(mode==='none'?0:mode==='held'||mode==='release'&&i===0?BIT.down|BIT.jump:BIT.down);p.update(host);
    expect(echoEndDropCrossing(a,b,{flags:{'design:rim_echo_approach':'1' as unknown as number}},p,map.ph)).toBe(false);
    if(echoEndDropCrossing(a,b,{flags:{'design:rim_echo_approach':1}},p,map.ph)){crossed=true;expect(p.cy).toBeGreaterThanOrEqual(map.ph-TILE);expect(p.dropT).toBeGreaterThan(0);break;}
   }
   expect(crossed,mode+' '+idle).toBe(mode!=='none');
  }
 });
 it.each([undefined,0,-1,2,'1',true,NaN,Infinity])('the actual cold gate denies malformed or missing receipt %s',(value)=>{
  expect(replayEchoEndBlocked(road(),end(),value)).toBe(true);
 });
 it('does not invent a link from sealed Road or End geometry',()=>{
  expect(replayEchoEndEntrance(makeRimEchoRoad(true,false),end())).toBe(false);
  expect(replayEchoEndEntrance(road(),makeRimEchoEnd(false))).toBe(false);
 });
 it('climbs from foyer, entrance control, lower safety shelf and far reward all the way back without any abilities or receipt',()=>{
  expect(replayEchoEndReturn(end(),road())).toBe(true);
  expect(replayEchoEndControlReturn(end(),road())).toBe(true);
  expect(replayEchoEndLowerReturn(end(),road())).toBe(true);
  expect(replayEchoEndFarReturn(end(),road())).toBe(true);
 });
});
