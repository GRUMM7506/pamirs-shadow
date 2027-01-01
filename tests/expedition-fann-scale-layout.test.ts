import './helpers/quiet-passages';
import { expect,test } from 'vitest';
import {EXPEDITION} from '../src/world/expedition';
import {RUINS_COIN_ROOM,RUINS_COIN_LAYOUT as COIN,RUINS_COIN_EXIT_GATE} from '../src/world/coin-route';
import { MOVE,TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import { fannScale,SCALE_LAYOUT as S } from '../src/world/expedition-fann-scale';
import { makeFannSaltLift } from '../src/world/expedition-fann-salt-lift';
import { scaleCheckpoint } from '../src/world/fann-scale';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,parseRoom } from '../src/world/room';
import { mask,TestHost } from './helpers';

const {map,ents}=parseRoom(fannScale);

test('Scale historical mouths remain exact; live secret bay preserves five original cage tracks',()=>{
  expect([fannScale.x,fannScale.y,fannScale.w,fannScale.h]).toEqual([-35,-7,3,17]);
  for(const b of boundaries(fannScale))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),`edge x${x} y${y}`).toBe(((y===288&&x>=43&&x<=46)||(y===0&&x>=73&&x<=76))?T.EMPTY:T.SOLID);
  }
  const live=EXPEDITION.find(r=>r.id===fannScale.id)!,coin=EXPEDITION.find(r=>r.id===RUINS_COIN_ROOM)!;
  const current=parseRoom(live),[sx,st,sb]=COIN.scale,[wx,wt,wb]=COIN.west;
  expect(coin.secret).toBe(true);
  expect(live.ents?.filter(e=>e.type==='gate'&&e.flag===RUINS_COIN_EXIT_GATE)).toEqual([{type:'gate',x:sx,y:st,w:1,h:sb-st+1,flag:RUINS_COIN_EXIT_GATE,style:'stone'}]);
  expect(coin.ents?.filter(e=>e.type==='gate'&&e.flag===RUINS_COIN_EXIT_GATE)).toEqual([{type:'gate',x:wx,y:wt,w:1,h:wb-wt+1,flag:RUINS_COIN_EXIT_GATE,style:'stone'}]);
  expect(previewOpenings(live,coin,1,6)).toEqual([]);
  expect(previewOpenings(coin,live,-1,0).map(o=>o.gates)).toEqual(Array(4).fill([RUINS_COIN_EXIT_GATE]));
  for(const b of boundaries(live))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(current.map.get(x,y),`live edge ${x}:${y}`).toBe(y===288&&x>=43&&x<=46||y===0&&x>=73&&x<=76||x===sx&&y>=st&&y<=sb?T.EMPTY:T.SOLID);
  }
  expect(current.ents.filter(e=>e.flag!==RUINS_COIN_EXIT_GATE)).toEqual(ents);
  expect(current.map.get(18,113)).toBe(T.ONEWAY);expect(current.map.get(19,113)).toBe(T.ONEWAY);
  expect(current.map.get(25,113)).toBe(T.SOLID);
  expect(ents.filter(e=>e.type==='platform')).toHaveLength(5);
  for(const [x,y,dy] of S.platforms){
    for(let tx:number=x;tx<x+5;tx++)for(let yy=y+dy;yy<=y;yy++){
      expect(map.get(tx,yy),`cage x${tx} y${yy}`).toBe(T.EMPTY);
      expect(current.map.get(tx,yy),`live cage x${tx} y${yy}`).toBe(T.EMPTY);
      for(const headY of [yy-1,yy-2]){
        // The upper hatch lip is one-way, not a blocking ceiling.
        const upperLip=Number(tx)===73&&headY===6;
        expect(map.get(tx,headY),`head x${tx} y${headY}`).toBe(upperLip?T.ONEWAY:T.EMPTY);
        expect(current.map.get(tx,headY),`live head x${tx} y${headY}`).toBe(upperLip?T.ONEWAY:T.EMPTY);
      }
    }
  }
  for(const e of ents.filter(e=>e.type==='sign'||e.type==='start')){
    expect([map.get(e.x,e.y-1),map.get(e.x,e.y)]).toEqual([T.EMPTY,T.EMPTY]);
    expect(map.get(e.x,e.y+1)).toBe(T.SOLID);
  }
});

function pan(abilities:('double')[]){
  const h=new TestHost(map,abilities),p=new Player();
  p.place(33.7*TILE-p.body.w/2,S.pan[3]*TILE-MOVE.hitboxH);
  const run=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){h.input.feed(mask(...keys));p.update(h);}
  };
  return {p,h,run};
}

test('Wings can reach the raised pan while an ordinary jump cannot',()=>{
  const successful:number[]=[];
  for(let delay=11;delay<=28;delay++){
    const {p,run}=pan(['double']);
    run(5);
    run(delay,'left','jump');run(1,'left');run(33,'left','jump');run(21);
    if(p.cx/TILE<26&&p.bottom/TILE===159)successful.push(delay);
  }
  expect(successful.length).toBeGreaterThanOrEqual(5);
  const weak=pan([]);
  weak.run(5);weak.run(55,'left','jump');weak.run(30);
  expect(weak.p.bottom/TILE).not.toBe(159);
  expect(weak.h.events.some(e=>e==='hazard'||e==='drown')).toBe(false);
});

test('a miss in the pans returns to the right-hand stand with ordinary controls alone',()=>{
  const {h,p,run}=pan([]);
  p.place(30.5*TILE-p.body.w/2,169*TILE-MOVE.hitboxH);
  run(4);
  expect([p.bottom/TILE,p.onGround]).toEqual([169,true]);
  run(40,'jump');run(8);
  expect(p.bottom/TILE).toBe(166);
  run(8,'jump');run(23,'jump','right');run(25);
  expect(p.bottom/TILE).toBe(163);
  expect(p.cx/TILE).toBeGreaterThan(33);
  expect(h.events.some(e=>e==='hazard'||e==='drown'||e==='djump')).toBe(false);
});

test('the higher pan descends to the same right-hand stand',()=>{
  const {p,run}=pan([]);
  p.place(25.6*TILE-p.body.w/2,159*TILE-MOVE.hitboxH);
  run(4);
  run(60,'jump','right');
  run(24);
  expect(p.bottom/TILE).toBe(163);
  expect(p.cx/TILE).toBeGreaterThan(33);
});

test('Scale and the interior top of Salt Shaft agree on the real persistent brake',()=>{
  const lift=makeFannSaltLift(true);
  for(const edge of [previewOpenings(fannScale,lift,1,17),previewOpenings(lift,fannScale,2,1)]){
    expect(edge).toHaveLength(3);
    expect(edge.every(p=>p.verticalTravel&&p.gates[0]==='design:lift')).toBe(true);
  }
  const progress={flags:{'sogd_public:open':1,fann_echo_addressed:1},bosses:['dark'],abilities:['swim','double']};
  expect(scaleCheckpoint(progress)).toBe('k_lift');
  expect(scaleCheckpoint({...progress,flags:{...progress.flags,'design:lift':1}})).toBe('k_scale');
});
