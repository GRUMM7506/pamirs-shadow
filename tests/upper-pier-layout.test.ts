import { createHash } from 'node:crypto';
import { expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import { Gate } from '../src/game/entities/mech';
import { UpperPierCrane } from '../src/game/entities/upper-pier-crane';
import { UPPER_PIER_LAYOUT as b, UPPER_PIER_NET, UPPER_PIER_LEGACY_MASK, UPPER_PIER_MASK, isAuthoredUpperPier, makeUpperPierRoom } from '../src/world/expedition-upper-pier';
import { WATER_GAUGE_WEST } from '../src/world/expedition-water-gauge';
import { boundaries, parseRoom, ownsCell, checkRoomShape } from '../src/world/room';
import { mask,run,TestHost } from './helpers';

vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn()}}));
vi.mock('../src/ui/labels',()=>({promptLabel:vi.fn()}));
vi.mock('../src/ui/dialog',()=>({DialogModal:class {}}));

test('all 32 authored Crown variants retain exact a207e5e geometry, mounts and details outside the footprint',()=>{
  const variants=[];
  for(let bits=0;bits<32;bits++){
    const room=makeUpperPierRoom(!!(bits&16),!!(bits&8),!!(bits&4),!!(bits&2),!!(bits&1));
    expect(room.footprint).toEqual(UPPER_PIER_MASK);
    expect(checkRoomShape(room)).toEqual([]);
    const {map}=parseRoom(room);
    for(const [i,j] of [[0,2],[0,3],[3,2],[7,2]]){
      expect(ownsCell(room,i,j)).toBe(false);
      for(let y=j*17;y<(j+1)*17;y++)for(let x=i*30;x<(i+1)*30;x++)expect(map.get(x,y)).toBe(T.SOLID);
    }
    expect(isAuthoredUpperPier(room)).toBe(true);
    expect(isAuthoredUpperPier({...room,footprint:[...UPPER_PIER_LEGACY_MASK]})).toBe(true);
    expect(isAuthoredUpperPier({...room,x:room.x+1})).toBe(false);
    expect(isAuthoredUpperPier({...room,zone:'city'})).toBe(false);
    expect(isAuthoredUpperPier({...room,footprint:['11100000','11111110','10000010','00000010']})).toBe(false);
    // Hash every actual field except the deliberately corrected ownership.
    const record={...room};delete record.footprint;variants.push(record);
  }
  expect(createHash('sha256').update(JSON.stringify(variants)).digest('hex')).toBe('593b73a63aecfcac55c9cd65bf82879c767cb4904d0afead5496d121d06c910f');
});

test('only the paired west threshold opens and it needs the real saved gauge flag',()=>{
  for(const pair of [false,true]){
    const def=makeUpperPierRoom(pair), {map,ents}=parseRoom(def);
    const clear=[];
    for(const s of boundaries(def))for(let i=0;i<s.length;i++){
      const x=s.x+(s.dy?i:0),y=s.y+(s.dx?i:0);
      if(map.get(x,y)!==T.SOLID)clear.push([x,y,map.get(x,y)]);
    }
    expect(clear).toEqual(pair?[23,24,25,26,27].map(y=>[0,y,T.EMPTY]):[]);
    expect(ents.filter(e=>e.type==='gate')).toEqual([
      ...(pair?[{type:'gate',x:0,y:23,w:1,h:5,flag:WATER_GAUGE_WEST,style:'shutter'}]:[]),
      {type:'gate',x:191,y:32,w:4,h:1,flag:UPPER_PIER_NET,style:'shutter'},
    ]);
    expect(ents.find(e=>e.type==='upperPierWinch')).toMatchObject({flag:UPPER_PIER_NET,need:WATER_GAUGE_WEST});
    expect(ents.some(e=>['save','secret','coins','shrine','enemy'].includes(e.type))).toBe(false);
  }
});

function fixture(x:number,f:number){
  const p=new Player(),h=new TestHost(parseRoom(makeUpperPierRoom(true)).map,['dash','double']);
  const tick=(n:number,...k:Parameters<typeof mask>)=>run(p,h,n,()=>mask(...k));
  const feet=()=>p.bottom/TILE;
  const cx=()=>p.cx/TILE;
  const stand=(y:number)=>expect([feet(),p.onGround,p.inWater]).toEqual([y,true,false]);
  const walk=(to:number,tol=.25)=>{
    for(let i=0;i<40;i++){
      const a=to-cx();if(Math.abs(a)<=tol)return;
      tick(Math.max(1,Math.min(80,Math.floor((Math.abs(a)-tol)*6))),a>0?'right':'left');tick(9);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  const hop=()=>{tick(39,'jump');tick(13);};
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(4);
  return {p,h,cx,feet,stand,tick,walk,hop};
}

test('winch awards exactly one durable flag. The crane gives a local caption, never progress',()=>{
  const {p,h,tick}=fixture(187.5,32);
  const w=new UpperPierCrane(...b.winch,true), c=new UpperPierCrane(...b.winch,false);
  const s={
    player:p,input:h.input,modal:null,game:{settings:{lang:'en'}},
    save:{flags:{} as Record<string,number>,coins:9,collected:['old']},autosave:vi.fn(),toastMsg:vi.fn(),
  };
  const host=s as unknown as Play;
  const press=()=>{tick(1);tick(1,'up');};
  press();c.update(host);
  expect(s.toastMsg).toHaveBeenCalledWith(expect.stringContaining('A dull knock to the right'),'#cfb18a');
  w.update(host);
  expect(s.save.flags).toEqual({});
  expect(s.autosave).not.toHaveBeenCalled();
  s.save.flags[WATER_GAUGE_WEST]=1;
  tick(1,'up');w.update(host); // held input does not repeat
  expect(w.deployed(host)).toBe(false);
  s.modal={} as never;press();w.update(host);s.modal=null;
  tick(1,'jump');tick(1,'up');w.update(host);
  expect(w.deployed(host)).toBe(false);
  tick(60);press();w.update(host);
  expect(s.save).toEqual({flags:{[WATER_GAUGE_WEST]:1,[UPPER_PIER_NET]:1},coins:9,collected:['old']});
  expect(s.autosave).toHaveBeenCalledTimes(1);
  const reentered=new UpperPierCrane(...b.winch,true);press();reentered.update(host);
  expect(reentered.deployed(host)).toBe(true);
  expect(s.autosave).toHaveBeenCalledTimes(1);
});

test('from the west dock via the crane: actual braces, failed jump dry retry, and upper route',()=>{
  const j=fixture(2,28);
  j.walk(70.5);j.stand(33);
  j.walk(74.5);j.hop();j.stand(30);
  j.walk(76.0);j.tick(14,'right','jump');j.tick(40);j.stand(27);
  j.tick(10,'left','jump');j.tick(40);j.stand(25);
  j.tick(16,'right','jump');j.tick(40);j.stand(23);
  j.walk(87.8);j.stand(23);
  j.tick(19,'right');j.tick(80);j.stand(33);
  expect(j.cx()).toBeLessThan(96);
  // Retry from below, with the same braces.
  j.walk(74.5);j.hop();j.stand(30);
  j.walk(76.0);j.tick(14,'right','jump');j.tick(40);j.stand(27);
  j.tick(10,'left','jump');j.tick(40);j.stand(25);
  j.tick(16,'right','jump');j.tick(40);j.stand(23);
  j.walk(87.8);
  j.tick(12,'right','jump');j.tick(1,'right');j.tick(10,'right','dash');j.tick(12,'right');j.tick(35,'right','jump');j.tick(20);
  expect(j.cx()).toBeGreaterThan(96);j.stand(21);
  j.walk(187.5);j.stand(32);
  // Return through the step-shaped east deck and the crane (no wall kick).
  function jumpBack(to:number){
    for(let i=0;i<60&&j.cx()>to;i++){
      const n=Math.max(1,Math.min(24,Math.round((j.cx()-to)*5)));
      j.tick(n,'left','jump');j.tick(35);
    }
    expect(j.cx()).toBeLessThanOrEqual(to);
  }
  jumpBack(97.2);j.stand(21);
  j.tick(12,'left','jump');j.tick(1,'left');j.tick(10,'left','dash');j.tick(7,'left');j.tick(25,'left','jump');j.tick(38);
  expect(j.cx()).toBeLessThan(89);j.stand(23);
  jumpBack(16);j.walk(2.2);j.stand(28);
  expect(j.h.events.filter(e=>['deep','drown','hazard'].includes(e))).toEqual([]);
});

test('released hatch leads to a reachable lower deck and ordinary climb back',()=>{
  const j=fixture(187.5,32);
  const s={
    map:j.h.map,player:j.p,save:{flags:{[WATER_GAUGE_WEST]:1} as Record<string,number>},shake:vi.fn(),
  };
  const host=s as unknown as Play;
  const gate=new Gate(host,b.hatch[0],b.hatch[2],1,UPPER_PIER_NET,'shutter',4);
  expect(gate.solid.active).toBe(true);
  j.walk(192.5);j.stand(32);
  s.save.flags[UPPER_PIER_NET]=1;
  for(let i=0;i<40;i++)gate.update(host);
  expect(gate.solid.active).toBe(false);
  j.tick(70,'right');j.tick(30);j.stand(40);
  j.walk(194.5);j.hop();j.stand(37);j.hop();j.stand(35);
  j.walk(191.8);j.tick(10,'jump');j.tick(15,'left','jump');j.tick(45);j.stand(32);
  expect(j.cx()).toBeLessThan(191);
});

test('installed Nets and Pier have only the matching five-tile physical thresholds and recover old slots',async()=>{
  const { EXPEDITION }=await import('../src/world/expedition');
  const { previewOpenings }=await import('../src/world/preview-passages');
  const { upperPierCheckpoint }=await import('../src/world/expedition-upper-pier');
  const nets=EXPEDITION.find(r=>r.id==='l_threads')!, pier=EXPEDITION.find(r=>r.id==='l_crown')!;
  for(const p of [previewOpenings(nets,pier,6,1),previewOpenings(pier,nets,-1,1)]){
    expect(p).toHaveLength(4);
    expect(p.every(o=>!o.verticalTravel&&o.gates.join()===WATER_GAUGE_WEST)).toBe(true);
  }
  const rigger=EXPEDITION.find(r=>r.id==='l_rigger')!;
  expect(previewOpenings(pier,rigger,2,2).every(o=>o.verticalTravel&&o.gates.length===0)).toBe(true);
  expect(previewOpenings(pier,rigger,2,2)).toHaveLength(3);
  const bird=EXPEDITION.find(r=>r.id==='l_bird')!;
  expect(previewOpenings(pier,bird,5,0)).toHaveLength(3);
  expect(previewOpenings(pier,bird,5,0).every(o=>o.verticalTravel&&o.gates.join()===UPPER_PIER_NET)).toBe(true);
  const horn=EXPEDITION.find(r=>r.id==='l_horn')!;
  // Chime was installed after the original Crown test was written. Require
  // the existing reciprocal gated faces, rather than its obsolete absence.
  const chime=EXPEDITION.find(r=>r.id==='l_chime')!;
  const {LAKE_CHIME_GATE}=await import('../src/world/lake-chime-route');
  for(const [from,to,i,j,x,y] of [
    [bird,chime,1,-1,43,-1],[chime,bird,3,3,103,50],
    [horn,chime,0,0,13,16],[chime,horn,5,3,163,50],
  ] as const){
    expect(previewOpenings(from,to,i,j)).toEqual([0,1,2].map(k=>({
      x:x+k,y,w:2,h:2,verticalTravel:true,gates:[LAKE_CHIME_GATE],
    })));
  }
  for(const p of [previewOpenings(bird,horn,3,0),previewOpenings(horn,bird,-1,1)]){
    expect(p).toHaveLength(4);
    expect(p.every(o=>!o.verticalTravel&&o.gates.join()===UPPER_PIER_NET)).toBe(true);
  }
  // The already built Orchard is not connected to Crown by this work.
  for(let y=57;y<=61;y++)expect(parseRoom(pier).map.get(0,y)).toBe(T.SOLID);
  const s={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1},bosses:['dark'],abilities:['swim','double']};
  expect(upperPierCheckpoint(s)).toBe('l_weight');
  expect(upperPierCheckpoint({...s,flags:{...s.flags,[WATER_GAUGE_WEST]:1}})).toBe('l_crown');
});
