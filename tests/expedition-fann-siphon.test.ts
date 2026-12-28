import {createHash} from 'node:crypto';
import { expect, test } from 'vitest';
import { TILE } from '../src/config';
import type { Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import { phasedCurrent } from '../src/game/swim-current';
import { Player } from '../src/game/player';
import { fannDrain } from '../src/world/expedition-fann-drain';
import { fannSiphon, makeFannSiphon, SIPHON_LAYOUT as S } from '../src/world/expedition-fann-siphon';
import { SIPHON_PHASE, FANN_SIPHON_GATE, FANN_SIPHON_MASK, FANN_SIPHON_LEGACY_MASK, isAuthoredFannSiphon, siphonCheckpoint, siphonUnlocked, siphonGateRoom } from '../src/world/fann-siphon';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries, parseRoom, checkRoomShape, ownsCell } from '../src/world/room';
import { crossing } from '../src/world/threshold';
import { mask, TestHost } from './helpers';

test('both Siphon builder variants retain exact a207e5e bodies and water behind the truthful contour',()=>{
  const variants=[];
  for(const connected of [false,true]){
    const room=makeFannSiphon(connected);
    expect(room.footprint).toEqual(FANN_SIPHON_MASK);
    expect(checkRoomShape(room)).toEqual([]);
    const {map}=parseRoom(room);
    for(const [i,j] of [[5,0],[5,1],[1,2]]){
      expect(ownsCell(room,i,j)).toBe(false);
      for(let y=j*17;y<(j+1)*17;y++)for(let x=i*30;x<(i+1)*30;x++)expect(map.get(x,y)).toBe(T.SOLID);
    }
    expect(isAuthoredFannSiphon(room)).toBe(true);
    expect(isAuthoredFannSiphon({...room,footprint:[...FANN_SIPHON_LEGACY_MASK]})).toBe(true);
    expect(isAuthoredFannSiphon({...room,x:room.x+1})).toBe(false);
    expect(isAuthoredFannSiphon({...room,zone:'city'})).toBe(false);
    expect(isAuthoredFannSiphon({...room,footprint:['111110','100001','100000']})).toBe(false);
    const record={...room};delete record.footprint;variants.push(record);
  }
  expect(siphonGateRoom(fannDrain)).toBe(true);
  expect(createHash('sha256').update(JSON.stringify(variants)).digest('hex')).toBe('9fd38e3e2c50553edcb7e2bc8d7112a841326cfb995fbdfef0a7f72509bc69f9');
});

test('Siphon’s Drain seam stays reciprocal and requires real saved gifts and Dark victory', () => {
  const save={abilities:['swim','double'],flags:{'sogd_public:open':1,fann_echo_addressed:1},bosses:['dark']};
  expect(siphonUnlocked(save)).toBe(true);
  expect(siphonUnlocked({...save,flags:{...save.flags,'boss:dark':1},bosses:[]})).toBe(true);
  expect(siphonUnlocked({...save,abilities:['swim']})).toBe(false);
  expect(siphonUnlocked({...save,abilities:['double']})).toBe(false);
  expect(siphonCheckpoint({...save,bosses:['shadow']})).toBe('k_fann_drain');
  const openings=[previewOpenings(fannDrain,fannSiphon,0,3),previewOpenings(fannSiphon,fannDrain,4,-1)];
  for(const seams of openings){expect(seams).toHaveLength(3);expect(seams.every(o=>o.gates[0]===FANN_SIPHON_GATE)).toBe(true);}
  const {map}=parseRoom(fannSiphon);
  for(const b of boundaries(fannSiphon))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(map.get(x,y)).toBe(((y===0&&x>=S.roof[0]&&x<=S.roof[1])||(x===0&&y>=S.bellows[1]&&y<=S.bellows[2]))?T.EMPTY:T.SOLID);
  }
  for(let x=S.beak[0];x<=S.beak[1];x++)expect([map.get(x,8),map.get(x,9),map.get(x,10)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
});

const {map,ents}=parseRoom(fannSiphon);
function sim(x:number,y:number,time:number){
  const player=new Player();
  const currents=ents.filter(e=>e.type==='current');
  class Host extends TestHost {
    sustainedSwimCurrent=true;
    override current(x?:number,y?:number){
      if(x===undefined||y===undefined||map.at(x,y)!==T.WATER)return 0;
      const c=currents.find(c=>x>=c.x*TILE&&x<(c.x+Number(c.w))*TILE&&y>=c.y*TILE&&y<(c.y+Number(c.h))*TILE);
      return c ? phasedCurrent(Number(c.flow),Number(c.period),time) : 0;
    }
  }
  const host=new Host(map,['swim','double']);
  player.place(x*TILE-player.body.w/2,y*TILE-player.body.h/2);
  let low:number=600;
  function tick(...keys:Action[]){
    host.input.feed(mask(...keys));player.update(host);time++;low=Math.min(low,player.air);
  }
  function until(accept:()=>boolean,keys:Action[],limit:number){
    let f=0;while(!accept()&&f<limit){tick(...keys);f++;}
    expect(accept(),JSON.stringify({x:player.cx/TILE,y:player.cy/TILE,time,air:player.air,keys})).toBe(true);
    return f;
  }
  return {player,tick,until,nadir:()=>low};
}

test('all four directed crossings and resurfacing work with actual Player physics',()=>{
  for(const [from,to,dir,phase,bank,floor] of [[119.4,105.6,'left',4,103,10],[105.8,119.3,'right',SIPHON_PHASE+4,122,11],
    [78.6,66.6,'left',SIPHON_PHASE+4,64,10],[66.5,78,'right',4,81,10]] as const){
    const a=sim(from,13.5,phase);
    a.until(()=>dir==='left'?a.player.cx/TILE<=to:a.player.cx/TILE>=to,[dir],117);
    a.until(()=>a.player.cy/TILE<10.33,['up'],75);
    expect(a.nadir()).toBeGreaterThan(430);
    a.tick(dir,'jump');
    a.until(()=>dir==='left'?a.player.cx/TILE<=bank:a.player.cx/TILE>=bank,[dir,'jump'],65);
    a.until(()=>a.player.onGround&&!a.player.inWater,[],75);
    expect(a.player.bottom/TILE).toBe(floor);
    for(let i=0;i<30;i++)a.tick();
    expect(a.player.air).toBe(600);
  }
});

test('adverse phase forces the swimmer back toward the entrance and allows immediate recovery',()=>{
  const a=sim(116.6,13.5,SIPHON_PHASE+4);
  for(let i=0;i<30;i++)a.tick('left');
  expect(a.player.cx/TILE).toBeGreaterThan(117);
  a.until(()=>a.player.cy/TILE<10.33,['right','up'],100);
  expect(a.nadir()).toBeGreaterThan(450);
});

test('dry service hall is traversable in the actual simulation under the Brook and back out of the roof',()=>{
  function travel(room:typeof fannDrain,cx:number,floor:number){
    const host=new TestHost(parseRoom(room).map,['swim','double']);const p=new Player();
    p.place(cx*TILE-p.body.w/2,floor*TILE-p.body.h);
    let crossed:ReturnType<typeof crossing>=null;
    const step=(...keys:Action[])=>{
      const x=p.cx,y=p.cy;
      host.input.feed(mask(...keys));p.update(host);
      crossed=crossed??crossing(room,x,y,p.cx,p.cy);
      const col=room.x+Math.floor(p.cx/(30*TILE));
      if(p.y>host.map.ph)crossed={side:'d',cx:col,cy:room.y+room.h};
      if(p.bottom<0)crossed={side:'u',cx:col,cy:room.y-1};
    };
    const run=(n:number,...keys:Action[])=>{for(let i=0;i<n&&!crossed;i++)step(...keys);};
    return {p,step,run,exit:()=>crossed};
  }
  const down=travel(fannDrain,56.5,38);
  for(const floor of [41,44,47,50]){
    down.run(24,'down'); down.run(8);
    expect(down.p.bottom/TILE).toBe(floor);
  }
  for(let i=0;i<350&&down.p.cx/TILE>14.6;i++)down.step('left');
  down.run(28,'down');
  expect(down.exit()).toMatchObject({side:'d',cx:-19,cy:25});

  const up=travel(fannSiphon,134.5,5);
  up.run(4);up.run(19,'jump');up.run(2);up.run(28,'jump');
  expect(up.exit()).toMatchObject({side:'u',cx:-19,cy:24});

  const returnShaft=travel(fannDrain,56.5,50);
  returnShaft.run(4);
  for(const floor of [47,44,41,38]){
    returnShaft.run(39,'jump'); returnShaft.run(10);
    expect(returnShaft.p.bottom/TILE).toBe(floor);
  }
  returnShaft.run(8,'jump');returnShaft.run(20,'left','jump');returnShaft.run(30);
  expect(returnShaft.p.cx/TILE).toBeLessThan(55);
  expect(returnShaft.p.bottom/TILE).toBe(36);
});
