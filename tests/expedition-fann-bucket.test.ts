import { expect,test } from 'vitest';
import { TILE } from '../src/config';
import { Player } from '../src/game/player';
import { mask,TestHost } from './helpers';
import { T } from '../src/engine/tilemap';
import { fannBucket,BUCKET_LAYOUT as B } from '../src/world/expedition-fann-bucket';
import { fannBellows } from '../src/world/expedition-fann-bellows';
import { FANN_SIPHON_GATE } from '../src/world/fann-siphon';
import { bucketCheckpoint } from '../src/world/fann-bucket';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,parseRoom } from '../src/world/room';

test('exact authored 045 footprint, gated two-sided Bellows opening, and no future preview',()=>{
  expect(fannBucket.footprint).toEqual(['110','010','010','010','011','001','001']);
  for(const seams of [previewOpenings(fannBellows,fannBucket,-1,0),previewOpenings(fannBucket,fannBellows,3,6)]){
    expect(seams).toHaveLength(4);
    for(const p of seams)expect(p.gates).toEqual([FANN_SIPHON_GATE]);
  }
  const {map}=parseRoom(fannBucket);
  for(const e of boundaries(fannBucket))for(let i=0;i<e.length;i++){
    const x=e.x+(e.dy?i:0),y=e.y+(e.dx?i:0);
    expect(map.get(x,y),`x${x} y${y}`).toBe((x===89&&y>=108&&y<=112)||(y===0&&x>=13&&x<=16)?T.EMPTY:T.SOLID);
  }
  const {map:m}=parseRoom(fannBellows);
  for(const e of boundaries(fannBellows))for(let i=0;i<e.length;i++){
    const x=e.x+(e.dy?i:0),y=e.y+(e.dx?i:0);
    const door=(x===0&&y>=6&&y<=10)||(x===239&&y>=23&&y<=27);
    expect(m.get(x,y),`x${x} y${y}`).toBe(door?T.EMPTY:T.SOLID);
  }
  const late={flags:{'sogd_public:open':1,fann_echo_addressed:1},bosses:['dark'],abilities:['swim','double']};
  expect(bucketCheckpoint(late)).toBe('k_bucket');
  expect(bucketCheckpoint({...late,abilities:['swim']})).toBe('k_fann_drain');
});

test('each bucket sweeps an open vertical shaft, with dry clearance at the boarding faces',()=>{
  const {map,ents}=parseRoom(fannBucket);
  expect(ents.filter(e=>e.type==='platform')).toHaveLength(3);
  for(const [x,y,w,dy,period] of B.buckets){
    expect(ents).toContainEqual(expect.objectContaining({type:'platform',x,y,w,dy,period}));
    for(let xx=x;xx<x+w;xx++)for(let yy=y+dy;yy<=y;yy++)
      expect(map.get(xx,yy),`travel x${xx} y${yy}`).toBe(T.EMPTY);
  }
});

test('Bellows dry inspection drift is reversible with basic Player jump and drop controls',()=>{
  const map=parseRoom(fannBellows).map;
  const h=new TestHost(map,[]),p=new Player();
  p.place(194.5*TILE-p.body.w/2,26*TILE-p.body.h);
  const tick=(...keys:Parameters<typeof mask>)=>{h.input.feed(mask(...keys));p.update(h);};
  const go=(accept:()=>boolean,keys:Parameters<typeof mask>,n=900)=>{
    for(let i=0;i<n&&!accept();i++)tick(...keys);
    expect(accept(),`x${p.cx/TILE} y${p.bottom/TILE} ${keys}`).toBe(true);
  };
  const at=(x:number)=>p.cx/TILE<=x;
  go(()=>at(95.5),['left']);
  for(let i=0;i<12;i++)tick();
  for(const f of [25,22,19,16,13]){
    for(let i=0;i<40;i++)tick('jump');
    for(let i=0;i<10;i++)tick();
    expect(p.bottom/TILE).toBe(f);
  }
  go(()=>at(92.25),['left'],80);
  for(let i=0;i<6;i++)tick('jump');
  go(()=>at(88),['left','jump'],44);
  for(let i=0;i<18;i++)tick();
  expect(p.bottom/TILE).toBe(10);
  go(()=>at(59.2),['left']);
  go(()=>at(43),['left']);
  expect(p.bottom/TILE).toBe(12);
  go(()=>at(29.85),['left']);
  for(let i=0;i<30;i++)tick('left','jump');
  go(()=>at(0),['left']);
  expect(p.inWater).toBe(false);

  p.place(2.5*TILE-p.body.w/2,11*TILE-p.body.h);
  for(let i=0;i<8;i++)tick();
  go(()=>p.cx/TILE>=55,['right']);
  for(let i=0;i<8;i++)tick('jump');
  go(()=>p.cx/TILE>=60,['right','jump'],55);
  go(()=>p.cx/TILE>=95.5,['right']);
  for(let i=0;i<25;i++)tick();
  expect(p.bottom/TILE).toBe(13);
  for(const f of [16,19,22,25,26]){
    for(let i=0;i<23;i++)tick('down');
    for(let i=0;i<9;i++)tick();
    expect(p.bottom/TILE).toBe(f);
  }
  go(()=>p.cx/TILE>=194,['right']);
  expect([p.bottom/TILE,p.inWater]).toEqual([26,false]);
  expect(h.events.some(e=>e==='hazard'||e==='drown'||e==='djump')).toBe(false);
});

test('upper Bucket service steps reach the shared roof from the ordinary dry landing and return',()=>{
  const h=new TestHost(parseRoom(fannBucket).map,[]), p=new Player();
  p.place(15.5*TILE-p.body.w/2,13*TILE-p.body.h);
  const drive=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){ h.input.feed(mask(...keys)); p.update(h); }
  };
  for(const f of [11,8,5,2]){
    drive(35,'jump'); drive(10);
    expect(p.bottom/TILE).toBe(f);
  }
  for(const f of [5,8,11,13]){
    drive(22,'down'); drive(9);
    expect(p.bottom/TILE).toBe(f);
  }
});
