import { expect, test } from 'vitest';
import { MOVE, TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import { fannBellows,BELLOWS_LAYOUT as B } from '../src/world/expedition-fann-bellows';
import { fannSiphon,SIPHON_LAYOUT as S } from '../src/world/expedition-fann-siphon';
import { bellowsCheckpoint } from '../src/world/fann-bellows';
import { FANN_SIPHON_GATE } from '../src/world/fann-siphon';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,parseRoom } from '../src/world/room';
import { mask,TestHost } from './helpers';

test('Bellows still has its gated dry seam to the Siphon and the Sump stays solid',()=>{
  for(const seams of [previewOpenings(fannBellows,fannSiphon,8,1),previewOpenings(fannSiphon,fannBellows,-1,0)]){
    expect(seams).toHaveLength(4);
    expect(seams.every(s=>!s.verticalTravel&&s.gates[0]===FANN_SIPHON_GATE)).toBe(true);
  }
  const map=parseRoom(fannBellows).map;
  const siphon=parseRoom(fannSiphon).map;
  for(const e of boundaries(fannBellows))for(let i=0;i<e.length;i++){
    const x=e.x+(e.dy?i:0),y=e.y+(e.dx?i:0);
    expect(map.get(x,y)).toBe(((x===B.seam[0]&&y>=B.seam[1]&&y<=B.seam[2])||(x===0&&y>=6&&y<=10))?T.EMPTY:T.SOLID);
  }
  expect(map.get(239,28)).toBe(T.SOLID);
  expect(siphon.get(S.bellows[0],11)).toBe(T.SOLID);
  const prior={flags:{'sogd_public:open':1,fann_echo_addressed:1},bosses:['dark'],abilities:['swim','double']};
  expect(bellowsCheckpoint(prior)).toBe('k_bellows');
  expect(bellowsCheckpoint({...prior,abilities:['swim']})).toBe('k_fann_drain');
  expect(bellowsCheckpoint({...prior,bosses:['shadow']})).toBe('k_fann_drain');
});

test('dry rescue net catches a missed membrane and ordinary jumps can reach the same east exit',()=>{
  const {map,ents}=parseRoom(fannBellows);
  for(const [type,x,y,w] of [['left',206,28,3],['right',212,28,3],['tank',208,30,5]] as const){
    expect(ents).toContainEqual(expect.objectContaining({type:'fannBellows',part:type,x,y,w}));
    for(let tx=x;tx<x+w;tx++)expect(map.get(tx,y)).toBe(T.EMPTY);
  }
  for(let tx=B.net[0];tx<=B.net[1];tx++)expect(map.get(tx,B.net[2])).toBe(T.ONEWAY);
  const p=new Player(),host=new TestHost(map,[]);
  p.place(216.5*TILE-p.body.w/2,26*TILE-MOVE.hitboxH);
  const tick=(...keys:Parameters<typeof mask>)=>{host.input.feed(mask(...keys));p.update(host);};
  for(let i=0;i<85;i++)tick();
  expect([p.bottom/TILE,p.onGround,p.inWater]).toEqual([32,true,false]);
  for(const [from,target,floor] of [[216,222,30],[226,230,28]] as const){
    for(let i=0;i<80&&p.cx/TILE<from;i++)tick('right');
    for(let i=0;i<9;i++)tick();
    for(let i=0;i<8;i++)tick('jump');
    for(let i=0;i<55&&p.cx/TILE<target;i++)tick('right','jump');
    for(let i=0;i<45;i++)tick();
    expect(p.bottom/TILE).toBe(floor);
  }
  for(let i=0;i<100&&p.cx<map.pw;i++)tick('right');
  expect(p.cx).toBeGreaterThan(map.pw);
  expect(host.events.some(e=>e==='hazard'||e==='drown')).toBe(false);
});

test('Siphon gauge inspection gallery reaches its west seam and reverses without water or double jump',()=>{
  for(const direction of ['left','right'] as const){
    const map=parseRoom(fannSiphon).map, host=new TestHost(map,[]), p=new Player();
    const start=direction==='left'?52.5:3.5;
    p.place(start*TILE-p.body.w/2,(direction==='left'?10:11)*TILE-p.body.h);
    let worst=0;
    const tick=(jump=false)=>{host.input.feed(jump?mask(direction,'jump'):mask(direction));p.update(host);worst=Math.max(worst,p.bottom/TILE);};
    let xBefore=Number.NaN,stuck=0,hold=0;
    for(let i=0;i<670;i++){
      if(direction==='left'?p.cx/TILE<0:p.cx/TILE>52)break;
      stuck=p.cx===xBefore?stuck+1:0;
      xBefore=p.cx;
      if(stuck===3&&p.onGround)hold=18;
      tick(hold>0);
      hold=Math.max(0,hold-1);
    }
    expect(direction==='left'?p.cx/TILE<0:p.cx/TILE>52).toBe(true);
    expect(worst).toBeLessThanOrEqual(12);
    expect(host.events.some(e=>e==='splash'||e==='djump'||e==='hazard')).toBe(false);
  }
});
