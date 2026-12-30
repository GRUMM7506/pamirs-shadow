import { expect,test } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import { EXPEDITION } from '../src/world/expedition';
import { makeUpperPierRoom,UPPER_PIER_NET } from '../src/world/expedition-upper-pier';
import { ladderDropOnly,ordinaryLadder,ordinaryLadderCheckpoint } from '../src/world/expedition-ordinary-ladder';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,parseRoom,type RoomDef } from '../src/world/room';
import { mask,TestHost } from './helpers';

const crown=makeUpperPierRoom(true,true), pier=EXPEDITION.find(r=>r.id==='l_pier')!;

test('both Crown descents are distinct, but only the plank chute can preview the return',()=>{
  const exits=previewOpenings(crown,ordinaryLadder,6,4);
  expect(exits.map(e=>e.x)).toEqual([193,194,195,202,203]);
  const backs=previewOpenings(ordinaryLadder,crown,0,-1);
  expect(backs.map(e=>e.x)).toEqual([13,14,15]);
  for(const e of [...exits,...backs]){
    expect(e.verticalTravel).toBe(true);expect(e.gates).toEqual([UPPER_PIER_NET]);
  }
  for(const e of [previewOpenings(ordinaryLadder,pier,0,3),previewOpenings(pier,ordinaryLadder,1,-1)]){
    expect(e).toHaveLength(3);
    expect(e.every(o=>o.gates[0]===UPPER_PIER_NET)).toBe(true);
  }
  for(const [x,allowed] of [[21,false],[22,true],[23,true],[24,true],[25,false]] as const)
    expect(ladderDropOnly(ordinaryLadder,x)).toBe(allowed);
  const {map}=parseRoom(ordinaryLadder);
  for(const e of boundaries(ordinaryLadder))for(let i=0;i<e.length;i++){
    const x=e.x+(e.dy?i:0),y=e.y+(e.dx?i:0);
    const open=(y===0&&((x>=13&&x<=16)||(x>=22&&x<=24)))||(y===50&&x>=13&&x<=16);
    expect(map.get(x,y),`edge ${x},${y}`).toBe(open?T.EMPTY:T.SOLID);
  }
  expect(pier.ents).toContainEqual(expect.objectContaining({type:'npc',id:'sitora',x:90,y:10}));
  expect(pier.ents).toContainEqual(expect.objectContaining({type:'save',id:'l_pier',x:85,y:10}));
  expect(pier.ents).toContainEqual(expect.objectContaining({type:'secret',key:'secret:l_pier:mooring'}));
});

const simulation=(def:RoomDef,x:number,f:number)=>{
  const map=parseRoom(def).map,p=new Player(),h=new TestHost(map,[]);
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const run=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){h.input.feed(mask(...keys));p.update(h);}
  };
  run(4);
  return {p,h,run,feet:()=>p.bottom/TILE};
};

test('a normal Player fits through the narrower offset drop and lands on its dry safety boards',()=>{
  const source=simulation(crown,203.5,39);
  source.run(105);
  expect(source.p.y).toBeGreaterThan(parseRoom(crown).map.ph);
  expect(source.h.events).not.toContain('hazard');
  const land=simulation(ordinaryLadder,23.5,1);
  land.run(75);
  expect([land.feet(),land.p.onGround,land.p.inWater]).toEqual([14,true,false]);
  land.run(2,'down','jump');land.run(38);
  expect(land.feet()).toBe(17);
  land.run(64,'left');land.run(12);
  expect(land.p.cx/TILE).toBeLessThan(18);
  expect(land.h.events).not.toContain('hazard');
});

test('the neighbouring ladder and the old Pier roof can each be ascended without Wings or dash',()=>{
  for(const [room,x,from,n] of [[ordinaryLadder,14.5,48,15],[pier,44.5,11,3]] as const){
    const j=simulation(room,x,from);
    for(let i=1;i<=n;i++){
      j.run(38,'jump');j.run(11);
      expect([j.feet(),j.p.onGround,j.p.inWater]).toEqual([from-i*3,true,false]);
    }
    let min=j.feet();
    for(let i=0;i<35;i++){j.run(1,'jump');min=Math.min(min,j.feet());}
    expect(min).toBeLessThan(0);
  }
});

test('a transferred Ladder slot needs the existing winch flag, never a forged second key',()=>{
  const save={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1},bosses:['dark'],abilities:['swim','double']};
  expect(ordinaryLadderCheckpoint(save)).toBe('l_crown');
  expect(ordinaryLadderCheckpoint({...save,flags:{...save.flags,[UPPER_PIER_NET]:1}})).toBe('l_ladder');
});
