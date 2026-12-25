import {expect,test} from 'vitest';
import {replayMailbag} from '../src/world/mailbag-replay';
import {parseRoom} from '../src/world/room';
import {makePamirMailbag} from '../src/world/expedition-pamir-mailbag';
import {PAMIR_MAILBAG_LAYOUT as L} from '../src/world/mailbag-route';
import type {Ability} from '../src/game/player';
test('actual Hook, native close pop, fresh airborne clasp Up, real deployed bridge and far grounded read',()=>{
 const d=makePamirMailbag(true,true);
 expect(replayMailbag(d,parseRoom(d).map,new Set<Ability>(['hook']))).toBe(true);
 expect(replayMailbag(d,parseRoom(d).map,new Set<Ability>())).toBe(false);
 for(const kind of ['pamirMailbagTrial','anchor']){const removed={...d,ents:d.ents?.filter(e=>e.type!==kind)};expect(replayMailbag(removed,parseRoom(removed).map,new Set<Ability>(['hook']))).toBe(false);}
 const moved={...d,ents:d.ents?.map(e=>e.type==='anchor'?{...e,x:e.x+1}:e)};expect(replayMailbag(moved,parseRoom(moved).map,new Set<Ability>(['hook']))).toBe(false);
 for(const [x,y,ch] of [[L.control[0],L.control[1]+1,'.'],[L.block[0],L.block[2],'.'],[L.clasp[0],L.clasp[1],'#'],[L.bridge[0],L.bridge[2],'#'],[L.catch[0],L.catch[2],'.'],[L.read[0],L.read[1]+1,'.']] as const){
  const changed={...d,rows:[...d.rows]};changed.rows[y]=changed.rows[y]!.slice(0,x)+ch+changed.rows[y]!.slice(x+1);
  expect(replayMailbag(changed,parseRoom(changed).map,new Set<Ability>(['hook']))).toBe(false);
 }
});

import {TILE} from '../src/config';
import {Input,BIT} from '../src/engine/input';
import {Player,type PlayerHost,type PlayerEvent} from '../src/game/player';
import {Anchor} from '../src/game/entities/items';
import {PamirMailbagTrial,mailbagTrialMounted} from '../src/game/entities/pamir-mailbag-trial';
import type {Play} from '../src/game/play';

test('native obstructed pull cannot counterfeit the postal pop even when the actual Hook event occurs',()=>{
 const d=makePamirMailbag(true,true);
 // Independent mutation: the central vertical obstacle is not part of the
 // authored room. It obstructs the native body, not the exact real ring.
 const rows=[...d.rows];
 for(let y=19;y<=29;y++)rows[y]=rows[y]!.slice(0,30)+'#'+rows[y]!.slice(31);
 const altered={...d,rows};
 const player=new Player(),input=new Input(),map=parseRoom(altered).map,anchor=new Anchor(L.ring[0],L.ring[1]),
  p={def:altered,map,player,input,ents:[anchor],save:{abilities:['hook'],bosses:['leopard'],flags:{},visited:[d.id]},slot:-1,disposablePreview:true,hp:5,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{throw Error('unexpected save');}} as unknown as Play;
 expect(mailbagTrialMounted(p)).toBe(true);
 const a=new PamirMailbagTrial(p),nativeEvents:PlayerEvent[]=[],host:PlayerHost={map,input,has:ab=>ab==='hook',anchors:()=>[{x:anchor.cx,y:anchor.cy,active:true}],current:()=>0,wind:()=>0,
  event:(e:PlayerEvent,x:number,y:number)=>{nativeEvents.push(e);if(e==='jump')a.recordTakeoff(p,x,y);else if(e==='hook')a.recordHook(p,x,y);}};
 const tick=(m=0,n=1)=>{for(let i=0;i<n;i++){p.time++;input.feed(m);player.update(host);a.update(p);}};
 const x=()=>player.cx/TILE;
 player.place((L.control[0]+.5)*TILE-player.body.w/2,(L.control[1]+1)*TILE-player.body.h);
 tick(0,4);tick(BIT.up);expect(a.phase).toBe('ready');
 for(let i=0;i<220;i++){if(Math.abs(x()-26.125)<.13&&Math.abs(player.body.vx)<.4){tick(0,3);break;}tick(Math.abs(x()-26.125)<.13?0:x()<26.125?BIT.right:BIT.left);}
 tick(BIT.right|BIT.jump);
 for(let i=0;i<75&&(!player.aimAnchor(host)||player.onGround);i++)tick(BIT.right|BIT.jump);
 expect(player.aimAnchor(host)).toEqual({x:anchor.cx,y:anchor.cy,active:true});tick(BIT.right|BIT.dash);
 expect(nativeEvents.filter(e=>e==='hook')).toHaveLength(1);expect(a.hookWitness).toBe(true);
 for(let i=0;i<75&&player.state==='hook';i++)tick(BIT.right);
 console.info('actual obstructed native pull end',player.hookT,player.cx/TILE,player.cy/TILE,player.body.vy,a.phase);
 expect(player.hookT).toBe(51);expect(player.body.vy).toBe(-5);expect(Math.hypot(player.cx-anchor.cx,player.cy-anchor.cy)).toBeGreaterThan(10);
 expect((player as unknown as {hookUsed:{x:number;y:number}[]}).hookUsed).toContainEqual({x:anchor.cx,y:anchor.cy});
 expect(a.phase).toBe('miss');expect(a.popWitness).toBe(false);expect(a.bridge.active).toBe(false);
 tick(BIT.up);expect(a.releaseWitness).toBe(false);expect(a.earned).toBe(false);
});
