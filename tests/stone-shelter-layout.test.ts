import { expect,test,vi } from 'vitest';
import { createHash } from 'node:crypto';
import { TILE } from '../src/config';
import { hasGlyph,textWidth,wrapText } from '../src/gfx/font';
import { T } from '../src/engine/tilemap';
import { ShelterRepairMarks,ShelterRibbons } from '../src/game/entities/shelter-ribbons';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import {
  makeStoneShelter,shelterGust,shelterSailUnlocked,stoneShelterCheckpoint,stoneShelterWind,
  SHELTER_REPAIR_NOOK,shelterRepairNookMounted,isAuthoredStoneShelter,STONE_SHELTER_MASK,STONE_SHELTER_LEGACY_MASK,STONE_SHELTER_LAYOUT as b, STONE_SHELTER_RIBS_GATE, STONE_SHELTER_SAIL_GATE,
} from '../src/world/expedition-stone-shelter';
import { boundaries,checkRoomShape,mapAnchor,ownsCell,parseRoom } from '../src/world/room';
import { mask,run,TestHost } from './helpers';

vi.mock('../src/ui/labels',()=>({promptLabel:vi.fn()}));

test('paired only: real Swim on the west and normalized Dark plus Double at the future lower face',()=>{
  for(const [ribs,sail] of [[false,false],[true,false],[true,true]] as const){
    const def=makeStoneShelter(ribs,sail), {map,ents}=parseRoom(def),clear=[];
    expect(checkRoomShape(def)).toEqual([]);
    for(const s of boundaries(def))for(let i=0;i<s.length;i++){
      const x=s.x+(s.dy?i:0),y=s.y+(s.dx?i:0);
      if(map.get(x,y)!==T.SOLID)clear.push([x,y,map.get(x,y)]);
    }
    expect(clear.sort()).toEqual([
      ...(ribs?[23,24,25,26,27].map(y=>[0,y,T.EMPTY]):[]),
      ...(sail?[40,41,42,43,44].map(y=>[59,y,T.EMPTY]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual([
      ...(ribs?[STONE_SHELTER_RIBS_GATE]:[]),...(sail?[STONE_SHELTER_SAIL_GATE]:[]),
    ]);
    expect(ents.find(e=>e.type==='save')).toMatchObject({id:'p_shelter',x:12,y:27});
    expect(ents.some(e=>['secret','coins','lever','shrine','enemy'].includes(e.type))).toBe(false);
    expect(map.data.includes(T.WATER)).toBe(false);
  }
  const old={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1},bosses:['dark']};
  expect(stoneShelterCheckpoint({...old,abilities:['wall','double']})).toBe('l_cave');
  expect(stoneShelterCheckpoint({...old,abilities:['swim']})).toBe('v_wall');
  expect(stoneShelterCheckpoint({...old,abilities:['wall','swim','double']})).toBe('p_shelter');
  expect(shelterSailUnlocked({flags:{},bosses:['dark'],abilities:['double']})).toBe(true);
  expect(shelterSailUnlocked({flags:{'boss:dark':1},bosses:[],abilities:['double']})).toBe(true);
  expect(shelterSailUnlocked({flags:{},bosses:['dark'],abilities:['swim']})).toBe(false);
  expect(shelterSailUnlocked({flags:{},bosses:[],abilities:['double','swim']})).toBe(false);
});

function fixture(x:number,f:number,start=0){
  const p=new Player(),h=new TestHost(parseRoom(makeStoneShelter(true,false)).map,['swim']);
  let time=start;h.wind=()=>stoneShelterWind(p.cx,p.cy,time);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){run(p,h,1,()=>mask(...keys));time++;}
  };
  const feet=()=>p.bottom/TILE,cx=()=>p.cx/TILE;
  const stand=(y:number)=>expect([feet(),p.onGround,p.inWater]).toEqual([y,true,false]);
  const walk=(to:number,tol=.24)=>{
    for(let i=0;i<55;i++){
      const a=to-cx();if(Math.abs(a)<=tol)return;
      tick(Math.max(a<0?7:1,Math.min(80,Math.floor((Math.abs(a)-tol)*6))),a>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(4);
  return {p,h,cx,feet,stand,tick,walk};
}

test('a true Swim-only courier can descend the bend and return by ordinary hops in either wind',()=>{
  for(const start of [80,240]){
    const j=fixture(2.5,28,start);
    j.walk(12.5);j.stand(28);
    for(const [x,f] of [[20.9,31],[25.2,34],[28.5,37],[33,40],[41.5,43],[49,45]] as const){
      j.walk(x,.45);j.tick(14);j.stand(f);
    }
    j.walk(53,.6);j.stand(45);
    const up=(x:number,f:number)=>{
      j.walk(x,.45);
      j.tick(6,'jump');j.tick(16,'left','jump');j.tick(33);j.stand(f);
    };
    up(46.8,43);
    up(38.7,40);
    up(30.85,37);
    up(27.75,34);
    up(24.75,31);
    up(20.75,28);
    j.walk(2.5);j.stand(28);
    expect(j.h.events.filter(e=>['hazard','drown','deep','djump'].includes(e))).toEqual([]);
  }
});

test('unfolding is a local repeatable forecast, not a key, save or reward',()=>{
  const j=fixture(18.5,28);
  const r=new ShelterRibbons(...b.ribbon);
  const state={
    player:j.p,input:j.h.input,modal:null,game:{settings:{lang:'en'}},time:80,
    save:{flags:{},coins:9,collected:['old']},autosave:vi.fn(),toastMsg:vi.fn(),
  };
  const p=state as unknown as Play;
  const press=()=>{j.tick(1);j.tick(1,'up');};
  j.tick(1,'jump');j.tick(1,'up');r.update(p);
  expect(r.unfolded).toBe(false);
  j.tick(60);press();r.update(p);
  expect(r.unfolded).toBe(true);
  expect(state.toastMsg).toHaveBeenLastCalledWith(expect.stringContaining('leans right'),'#d0cba9');
  state.time=240;
  press();r.update(p);
  expect(state.toastMsg).toHaveBeenLastCalledWith(expect.stringContaining('leans left'),'#d0cba9');
  state.time=160;press();r.update(p);
  expect(state.toastMsg).toHaveBeenLastCalledWith(expect.stringContaining('briefly calm'),'#d0cba9');
  expect(state.save).toEqual({flags:{},coins:9,collected:['old']});
  expect(state.autosave).not.toHaveBeenCalled();
  expect(new ShelterRibbons(...b.ribbon).unfolded).toBe(false);
  for(const time of [0,80,160,240,320]){
    expect(stoneShelterWind(18.5*TILE,27*TILE,time)).toBe(0);
    expect(stoneShelterWind(49*TILE,43*TILE,time)).toBe(shelterGust(time));
  }
});


test('The old stone mass gives up exactly one backed, dry and human nook, never a new key or opening',()=>{
  for(const [ribs,sail] of [[false,false],[true,false],[true,true]] as const){
    const old=makeStoneShelter(ribs,sail,false),next=makeStoneShelter(ribs,sail);
    expect([next.x,next.y,next.footprint,next.w,next.h]).toEqual([old.x,old.y,old.footprint,old.w,old.h]);
    const changes:string[]=[];
    for(let y=0;y<next.rows.length;y++)for(let x=0;x<next.rows[y]!.length;x++){
      if(old.rows[y]![x]===next.rows[y]![x])continue;
      expect([old.rows[y]![x],next.rows[y]![x]]).toEqual(['#','.']);
      changes.push(x+','+y);
    }
    const intended=SHELTER_REPAIR_NOOK.chambers.flatMap(([l,t,r,b])=>Array.from({length:b-t+1},(_,j)=>
      Array.from({length:r-l+1},(_,i)=>(l+i)+','+(t+j))).flat()).sort();
    expect(changes.sort()).toEqual(intended);expect(changes).toHaveLength(27);
    for(let x=27;x<=29;x++)expect(next.rows[37]![x]).toBe('#'); // ascent support unchanged
    for(let x=20;x<=29;x++)expect(next.rows[40]![x]).toBe('#');
    expect(next.ents!.filter(e=>!old.ents!.some(v=>JSON.stringify(v)===JSON.stringify(e))).map(e=>e.type)).toEqual(['shelterRibbons','sign']);
    expect(next.ents!.find(e=>e.type==='shelterRibbons'&&e.part==='repair-marks')).toMatchObject({x:20,y:37});
    expect(shelterRepairNookMounted(next)).toBe(true);
    expect(shelterRepairNookMounted(old)).toBe(false);
    expect(old.ents!.every(e=>next.ents!.some(v=>JSON.stringify(v)===JSON.stringify(e)))).toBe(true);
    expect(checkRoomShape(next)).toEqual([]);
    const note=next.ents!.find(e=>e.type==='sign'&&e.x===22&&e.y===39)!;
    for(const s of [note.text,note.textTg,note.textEn]){
      expect(typeof s).toBe('string');expect([...s as string].every(hasGlyph)).toBe(true);
      const lines=wrapText(s as string,170);expect(lines).toHaveLength(4);
      expect(lines.every(line=>textWidth(line)<=170)).toBe(true);
    }
  }
});

test('Actual no-kit walk into the repair nook and a free reverse on the original floor',()=>{
  const p=new Player(),h=new TestHost(parseRoom(makeStoneShelter(true,true)).map,[]);
  p.place(33.125*TILE-p.body.w/2,40*TILE-p.body.h);
  const step=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);
      expect(h.map.solidRect(p.x,p.y,p.body.w,p.body.h)).toBe(false);
      expect([p.bottom/TILE,p.onGround,p.inWater]).toEqual([40,true,false]);
      expect(h.map.touches(p.x,p.y,p.body.w,p.body.h,T.SPIKE)).toBe(false);
    }
  };
  step(4);step(90,'left');step(12);expect(p.cx/TILE).toBe(20.3125);
  step(90,'right');step(12);expect(p.cx/TILE).toBe(33.125);
  expect(h.events.filter(e=>['hazard','drown','deep','jump','djump'].includes(e))).toEqual([]);
});

test('The still life is physical scenery, not an invisible new collision or trigger',()=>{
  const a=new ShelterRepairMarks(),p={} as Play;
  expect([a.x/TILE,a.y/TILE,a.w/TILE,a.h/TILE]).toEqual([20,37,10,3]);
  expect([a.hittable,a.touchDamage,a.enemy]).toEqual([false,0,false]);
  const r: number[][]=[];
  const c={fillStyle:'',fillRect:(...box:number[])=>r.push(box)} as unknown as CanvasRenderingContext2D;
  a.render(c,p,0,0);a.update(p);a.onTouch(p);
  const m=parseRoom(makeStoneShelter(true,true)).map;
  expect(r.length).toBeGreaterThan(20);
  for(const [x,y,w,h] of r){
    expect(x).toBeGreaterThanOrEqual(0);expect(x+w).toBeLessThanOrEqual(160);
    expect(y).toBeGreaterThanOrEqual(0);expect(y+h).toBeLessThanOrEqual(48);
    // Art is within true air (excluding the actual floor at its terminating edge).
    for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)
      expect(m.get(20+Math.floor(u/TILE),37+Math.floor(v/TILE))).not.toBe(T.SOLID);
  }
});

test('Existing descent and climb are exactly invariant frame by frame under all four wind samples',()=>{
  for(const phase of [0,80,160,240]){
    const a=new Player(),b=new Player(),ha=new TestHost(parseRoom(makeStoneShelter(true,true,false)).map,['swim']),
      hb=new TestHost(parseRoom(makeStoneShelter(true,true)).map,['swim']);
    let t=phase,frames=0;ha.wind=()=>stoneShelterWind(a.cx,a.cy,t);hb.wind=()=>stoneShelterWind(b.cx,b.cy,t);
    for(const p of [a,b])p.place(2.5*TILE-p.body.w/2,28*TILE-p.body.h);
    const tick=(n:number,...keys:Parameters<typeof mask>)=>{
      for(let i=0;i<n;i++){ha.input.feed(mask(...keys));hb.input.feed(mask(...keys));a.update(ha);b.update(hb);t++;frames++;
        expect([b.x,b.y,b.body.vx,b.body.vy,b.onGround,b.state]).toEqual([a.x,a.y,a.body.vx,a.body.vy,a.onGround,a.state]);}
    };
    const walk=(to:number,tol=.24)=>{
      for(let i=0;i<55;i++){
        const d=to-a.cx/TILE;if(Math.abs(d)<=tol)return;
        tick(Math.max(d<0?7:1,Math.min(80,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(7);
      }
      throw Error('old shelter walk '+to);
    };
    tick(4);walk(12.5);
    for(const [x,f] of [[20.9,31],[25.2,34],[28.5,37],[33,40],[41.5,43],[49,45]]){walk(x!,.45);tick(14);expect(a.bottom/TILE).toBe(f);}
    walk(53,.6);
    for(const [x,f] of [[46.8,43],[38.7,40],[30.85,37],[27.75,34],[24.75,31],[20.75,28]]){
      walk(x!,.45);tick(6,'jump');tick(16,'left','jump');tick(33);expect(a.bottom/TILE).toBe(f);
    }
    walk(2.5);expect(b.bottom/TILE).toBe(28);expect(hb.events).toEqual(ha.events);expect(frames).toBeGreaterThan(1500);
  }
});


test('A missing tile, duplicate descriptor or missing floor never mounts invisible repair art',()=>{
  for(const [x,y] of [[20,37],[27,38],[29,39],[25,40]]){
    const room=makeStoneShelter(true,true);
    room.rows[y!]=room.rows[y!]!.slice(0,x)+(y===40?'.':'#')+room.rows[y!]!.slice(x!+1);
    expect(shelterRepairNookMounted(room)).toBe(false);
  }
  const room=makeStoneShelter(true,true);
  room.ents!.push({...room.ents!.find(e=>e.part==='repair-marks')!});
  expect(shelterRepairNookMounted(room)).toBe(false);
});

test('the three untraversable overhead cells relinquish ownership but keep the shelter roof, save, wind and repair nook',()=>{
  // SHA256 of official a207e5e4, in Ribs/Sail/repair boolean loop order.
  const rows=[
    '7bf4ec5471a0e9edb1aedf3f3f1d0df87979f34d3f347d134a5a4737c9dfd188',
    '1f5d9354766f53480387edd50c4d701ace8471241c716b0eca87fb21cf7902e1',
    '48b065ec2144035a157b942c6ad4d81567d213f874044f28778f1c1ccf1ee145',
    '7bc29605287891add6b051833bb286a98ee14bc5f2e8e2aa26c2cd38081ca29c',
    '9a859ef99663bc9fc671a02c8330ba742096776a3b240d60a5444b29bf8e972f',
    '6d8521ef5d9c0910e98656712b197c844895b026433a54dda688a98cc983fa0c',
    '014c11ed578c9eb12e2de320bbd7d218aca9ef75489a1a0aeb46b578fb91e692',
    '390ef3a21d698b10bf14cec035a26fc82f4c524144de6ebf8763c16c450cd7e1',
  ];
  const ents=[
    'f25adaaa93793cbd9f409c423542eb4a4359d798881e9a78d02986aa5fb3511d',
    '9f30bccbc91a88cc18017b8b6a4068820b0632d99d72ade6a2ebf47e89359aee',
    '23e99bae752b0e1cde0b0d255d5d825ab356b6ff9323b3b6b1d7341ce0ffa2d9',
    '97218d29a02ff343e0020cbbf8f3f14a3d7c7edbcc340c5aa551c0c3f60fea14',
    '3d5d80b41b1a19b891c230d606ad1fde2ad6d1ab2d3d6a7ad8f73550400f971f',
    'b858586010f9bca88c0c75b12f9a351b3c3b6ed2058d7522a30a3ecc108df23b',
    '5a7b5934e2ffbc56c78f35a62f728b306d8b012f1f2e946b3ea83670517010a0',
    'f2d515bb31d47d496930a3417ef452999cfd9d952cae99495631147e98394fd9',
  ];
  const sha=(s:string)=>createHash('sha256').update(s).digest('hex');
  let n=0;
  for(const ribs of [false,true])for(const sail of [false,true])for(const repair of [false,true]){
    const next=makeStoneShelter(ribs,sail,repair);
    const old={...next,footprint:[...STONE_SHELTER_LEGACY_MASK]};
    expect(next.footprint).toEqual(STONE_SHELTER_MASK);
    expect([next.x,next.y,next.w,next.h]).toEqual([9,-24,3,3]);
    expect(sha(next.rows.join('\n'))).toBe(rows[n]);
    expect(sha(JSON.stringify(next.ents))).toBe(ents[n++]);
    expect(checkRoomShape(next)).toEqual([]);
    expect(parseRoom(next).map.data).toEqual(parseRoom(old).map.data);
    expect([isAuthoredStoneShelter(old),isAuthoredStoneShelter(next),shelterRepairNookMounted(next),shelterRepairNookMounted(old)]).toEqual([true,true,repair,repair]);
    expect(isAuthoredStoneShelter({...next,footprint:['001','100','110']})).toBe(false);
    const removed=[];
    for(let j=0;j<next.h;j++)for(let i=0;i<next.w;i++)if(ownsCell(old,i,j)&&!ownsCell(next,i,j))removed.push([i,j]);
    expect(removed).toEqual([[0,0],[1,0],[2,0]]);
    expect(next.rows.slice(0,18)).toEqual(Array(18).fill('#'.repeat(90)));
    expect(next.ents!.every(e=>ownsCell(next,Math.floor(e.x/30),Math.floor(e.y/17)))).toBe(true);
    expect(mapAnchor(next)).toEqual([.5,1.5]);expect(mapAnchor(next)).toEqual(mapAnchor(old));
  }
});
