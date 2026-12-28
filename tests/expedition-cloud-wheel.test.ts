import {createHash} from 'node:crypto';
import { T } from '../src/engine/tilemap';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { PostCradle } from '../src/game/entities/expedition';
import { gateOpen } from '../src/game/entities/mech';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import { CLOUD_WHEEL_LAYOUT as L, CLOUD_WHEEL_ROOF_GATE, cloudWheelCheckpoint, isAuthoredCloudWheel, makeCloudWheel } from '../src/world/expedition-cloud-wheel';
import { UPPER_PIER_NET } from '../src/world/expedition-upper-pier';
import { boundaries,CELL_W,CELL_H,checkRoomShape,ownsCell,parseRoom } from '../src/world/room';
import { mask, TestHost } from './helpers';

vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

test('Cloud Wheel builds both atlas apertures only when paired and never opens its undeveloped neighbors',()=>{
  for(const [beach,roof] of [[false,false],[true,false],[true,true]] as const) {
    const r=makeCloudWheel(beach,roof);
    expect(isAuthoredCloudWheel(r)).toBe(true);
    expect(checkRoomShape(r)).toEqual([]);
    for(const b of boundaries(r)) for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      expect(r.rows[y]![x]).toBe((beach&&x===0&&y>=125&&y<=129)||(roof&&x===149&&y>=6&&y<=10)?'.':'#');
    }
    expect(r.ents?.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual([
      ...(beach?[UPPER_PIER_NET]:[]),...(roof?[CLOUD_WHEEL_ROOF_GATE]:[]),
    ]);
  }
  const save={flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1},bosses:['dark'],abilities:['swim','double']};
  expect(cloudWheelCheckpoint(save)).toBe('l_crown');
  expect(cloudWheelCheckpoint({...save,flags:{...save.flags,[UPPER_PIER_NET]:1}})).toBe('l_wheel');
});

test('ordinary native suspended platform carries the real Player between both docks',()=>{
  const room=makeCloudWheel(true,false), {map}=parseRoom(room);
  const h=new TestHost(map,[]), p=new Player();
  const {x,width,low,high,period}=L.lift;
  for(let y=high-2;y<=low;y++) {
    expect(room.rows[y]!.slice(x,x+width)).toBe('.'.repeat(width));
    expect(room.rows[y]![x-1]).not.toBe('#');
    expect(room.rows[y]![x+width]).not.toBe('#');
  }
  const host={map,player:p,time:0} as unknown as Play;
  const platform=new PostCradle(host,x,low,width,0,high-low,period);
  p.place((x+3.5)*TILE-p.body.w/2,low*TILE-p.body.h);
  const tick=(...keys:Parameters<typeof mask>)=>{
    h.input.feed(mask(...keys));p.update(h);platform.t++;host.time++;platform.update(host);
  };
  for(let i=0;i<period/2;i++)tick();
  expect([platform.y,p.bottom]).toEqual([high*TILE,high*TILE]);
  for(let i=0;i<period/2;i++)tick();
  expect([platform.y,p.bottom]).toEqual([low*TILE,low*TILE]);
  expect(h.events.some(e=>e==='hazard'||e==='drown')).toBe(false);
});

test('a drop alongside the cage reaches dry rock and one normal jump regains the lower dock',()=>{
  const r=makeCloudWheel(true,false);
  const h=new TestHost(parseRoom(r).map,[]),p=new Player();
  p.place(14*TILE-p.body.w/2,24*TILE-p.body.h);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){h.input.feed(mask(...keys));p.update(h);}
  };
  tick(430);
  expect(p.bottom/TILE).toBe(L.basinFloor);
  tick(24,'left','jump');tick(38);
  expect(p.bottom/TILE).toBeLessThan(L.basinFloor);
  expect(p.inWater).toBe(false);
});

test('ordinary jumps from the dry rough ties can reach the upper drive in both directions',()=>{
  const h=new TestHost(parseRoom(makeCloudWheel(true,true)).map,[]),p=new Player();
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){h.input.feed(mask(...keys));p.update(h);}
  };
  for(const [x,y,direction,target] of [
    [45.5,13,'right',49],[86.5,13,'right',89],
    [44.5,13,'left',40],[85.5,13,'left',83],
  ] as const){
    p.place(x*TILE-p.body.w/2,y*TILE-p.body.h);
    tick(4);
    tick(32,direction,'jump'); tick(17);
    expect(p.bottom/TILE,`x${p.cx/TILE}`).toBe(11);
    expect(direction==='right' ? p.cx/TILE>=target : p.cx/TILE<target,`from ${x} to ${p.cx/TILE}, expected ${direction} ${target}`).toBe(true);
  }
});

test('native east gate needs both actually owned abilities while the west gate only needs net',()=>{
  const state=(abilities:string[],net:number)=>({
    has:(ab:string)=>abilities.includes(ab),save:{flags:{[UPPER_PIER_NET]:net}},
  }) as unknown as Play;
  expect(gateOpen(state(['swim'],1),CLOUD_WHEEL_ROOF_GATE)).toBe(false);
  expect(gateOpen(state(['wall'],1),CLOUD_WHEEL_ROOF_GATE)).toBe(false);
  expect(gateOpen(state(['swim','wall'],0),CLOUD_WHEEL_ROOF_GATE)).toBe(true);
  expect(gateOpen(state(['swim','wall'],0),UPPER_PIER_NET)).toBe(false);
  expect(gateOpen(state([],1),UPPER_PIER_NET)).toBe(true);
});

test('the active dune mouth tests its same real design:net on both sides, independent of the cliff line',async()=>{
  const {makeBeachOverlook}=await import('../src/world/expedition-beach-overlook');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const beach=makeBeachOverlook(true,true,true),wheel=makeCloudWheel(true,false);
  for(const p of [previewOpenings(beach,wheel,6,3),previewOpenings(wheel,beach,-1,7)]){
    expect(p).toHaveLength(4);
    expect(p.every(s=>!s.verticalTravel&&s.gates.length===1&&s.gates[0]===UPPER_PIER_NET)).toBe(true);
  }
});

test('the east Beach inspection deck reaches the seam from its existing dry brace and back',async()=>{
  const {makeBeachOverlook}=await import('../src/world/expedition-beach-overlook');
  const r=makeBeachOverlook(true,true,true);
  const h=new TestHost(parseRoom(r).map,['double']),p=new Player();
  p.place(155*TILE-p.body.w/2,59*TILE-p.body.h);
  const tick=(...keys:Parameters<typeof mask>)=>{h.input.feed(mask(...keys));p.update(h);};
  for(let i=0;i<60&&p.cx/TILE<157.4;i++)tick('right');
  for(let i=0;i<36;i++)tick('right','jump');
  for(let i=0;i<160&&p.cx/TILE<176;i++)tick('right');
  expect([p.cx/TILE,p.bottom/TILE],`x${p.cx/TILE} f${p.bottom/TILE}`)
    .toEqual([expect.closeTo(176,0),62]);
  for(let i=0;i<160&&p.cx/TILE>162.8;i++)tick('left');
  for(let i=0;i<12;i++)tick('left','jump');
  tick('left');
  for(let i=0;i<45&&p.cx/TILE>155.5;i++)tick('left','jump');
  for(let i=0;i<28;i++)tick();
  expect(p.bottom/TILE).toBeLessThanOrEqual(62);
  expect(p.inWater).toBe(false);
});

test('the lowest dry dock boards the moving cage through a real jump',()=>{
  const {map}=parseRoom(makeCloudWheel(true,false));
  const h=new TestHost(map,[]),p=new Player(), sys={map,player:p,time:0} as unknown as Play;
  const l=L.lift;
  const cage=new PostCradle(sys,l.x,l.low,l.width,0,l.high-l.low,l.period);
  p.place(9.45*TILE-p.body.w/2,l.low*TILE-p.body.h);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);sys.time++;cage.t++;cage.update(sys);
    }
  };
  tick(8);
  tick(27,'right','jump');tick(20);
  expect(p.cx/TILE).toBeGreaterThan(l.x);
  expect(p.cx/TILE).toBeLessThan(l.x+l.width);
  expect(p.bottom).toBe(cage.y);
});

test('at the upper reversal the real cage lets the player jump right onto the fixed gallery',()=>{
  const {map}=parseRoom(makeCloudWheel(true,true));
  const h=new TestHost(map,[]),p=new Player(), sys={map,player:p,time:0} as unknown as Play;
  const l=L.lift;
  const cage=new PostCradle(sys,l.x,l.low,l.width,0,l.high-l.low,l.period);
  p.place(14.5*TILE-p.body.w/2,l.low*TILE-p.body.h);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);sys.time++;cage.t++;cage.update(sys);
    }
  };
  tick(l.period/2);
  expect(p.bottom/TILE).toBe(l.high);
  tick(42,'right','jump');tick(35);
  expect(p.cx/TILE).toBeGreaterThan(18.32);
  tick(28,'right');tick(12);
  expect(p.cx/TILE).toBeGreaterThan(22);
  expect(p.bottom/TILE).toBe(l.high);
  expect(p.onGround).toBe(true);
});

test('live Wheel-Horn reciprocal shoulder uses only Net, not either prior eastward key',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const wheel=EXPEDITION.find(r=>r.id==='l_wheel')!,horn=EXPEDITION.find(r=>r.id==='l_horn')!;
  expect(wheel.rows[28]!.slice(0,11)).toBe('########===');
  for(const p of [previewOpenings(horn,wheel,6,0),previewOpenings(wheel,horn,-1,1)]){
    expect(p).toHaveLength(4);
    expect(p.every(o=>!o.verticalTravel&&o.gates.join()===UPPER_PIER_NET)).toBe(true);
  }
  expect(wheel.ents?.filter(e=>e.type==='gate'&&e.x===0&&e.y===23).map(e=>e.flag)).toEqual([UPPER_PIER_NET]);
});


test('all sixteen old builder variants retain exactly their previous tiles and entities after retiring the four false cells',()=>{
  const variants=[];
  for(let i=0;i<16;i++){
    const [beach,roof,flume,horn]=[0,1,2,3].map(j=>Boolean(i&(1<<j)));
    const r=makeCloudWheel(beach!,roof!,flume,horn), {map}=parseRoom(r);
    variants.push([r.rows,r.ents,r.decorations]);
    expect([r.x,r.y,r.w,r.h,r.indoor,r.dark]).toEqual([-6,-22,5,8,true,.35]);
    expect(checkRoomShape(r)).toEqual([]);
    expect(isAuthoredCloudWheel(r)).toBe(true);
    expect(isAuthoredCloudWheel({...r,x:r.x+1})).toBe(false);
    expect(isAuthoredCloudWheel({...r,footprint:['11111','10001','10001','10011','11100','10000','10000','10000']})).toBe(false);
    expect(r.footprint?.join('').split('1').length).toBe(15);
    for(const [cx,cy] of [[4,1],[4,2],[3,3],[4,3]] as const){
      expect(ownsCell(r,cx,cy)).toBe(false);
      for(let y=cy*CELL_H;y<(cy+1)*CELL_H;y++)for(let x=cx*CELL_W;x<(cx+1)*CELL_W;x++){
        expect(r.rows[y]?.[x]).toBe('#');
        expect(map.get(x,y)).toBe(T.SOLID);
      }
    }
  }
  // Recorded from the actual a207e5e4 official builders before this patch.
  expect(createHash('sha256').update(JSON.stringify(variants)).digest('hex')).toBe('2db93e6042ed5aac2eca75f946dea1a09bf4f00c911b31b91a98d344f0051bb2');
});

test('four genuine mutual pairs are still open at exactly their original faces; the right lower neighbor stays closed',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const {lakeHornLinked}=await import('../src/story/expedition-lake-horn-route');
  const {flumeLinked}=await import('../src/story/expedition-flume-pairs');
  const room=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
  const wheel=room('l_wheel'),horn=room('l_horn'),flume=room('v_flume'),roof=room('v_roof');
  expect(lakeHornLinked(horn,wheel,'wheel')).toBe(true);
  expect(flumeLinked(flume,wheel,'wheel')).toBe(true);
  for(const [id,i,j,u,v,n,vertical,gate] of [
    ['l_beach',-1,7,6,3,4,false,UPPER_PIER_NET],
    ['l_horn',-1,1,6,0,4,false,UPPER_PIER_NET],
    ['v_flume',2,5,0,-1,3,true,'design:mill'],
    ['v_roof',5,0,-1,0,4,false,CLOUD_WHEEL_ROOF_GATE],
  ] as const){
    const next=room(id);
    for(const windows of [previewOpenings(wheel,next,i,j),previewOpenings(next,wheel,u,v)]){
      expect(windows).toHaveLength(n);
      expect(windows.every(w=>w.verticalTravel===vertical&&w.gates.join()===gate)).toBe(true);
    }
  }
  expect(previewOpenings(wheel,roof,5,1)).toEqual([]);
  expect(previewOpenings(roof,wheel,-1,1)).toEqual([]);
});

test('old ordinary Wheel save and exceptional Horn arrival retain their dry independent starts',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {flumeCheckpoint}=await import('../src/story/expedition-flume-checkpoint');
  const {lakeHornWheelResume,LAKE_HORN_WHEEL_ENTERED}=await import('../src/story/expedition-lake-horn-route');
  const {LAKE_HORN_LAYOUT:H}=await import('../src/world/lake-horn-route');
  const {newSave,serialize,deserialize}=await import('../src/game/save');
  const room=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
  const s=newSave();
  s.room=s.saveId='l_wheel';s.visited=['l_horn','l_wheel'];s.coins=74;s.collected=['preserved:old'];
  s.abilities=['swim','double'];s.bosses=['dark'];
  s.flags={'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1,[UPPER_PIER_NET]:1};
  const old=deserialize(serialize(s)),wheel=room('l_wheel'),horn=room('l_horn');
  expect(cloudWheelCheckpoint(old)).toBe('l_wheel');
  expect(flumeCheckpoint(old,room('v_flume'),wheel,room('v_store'),room('v_sluice'),room('l_shore'))).toBe('l_wheel');
  expect(wheel.ents?.filter(e=>e.type==='start')).toEqual([{type:'start',x:L.start[0],y:L.start[1]}]);
  expect(lakeHornWheelResume(old,horn,wheel)).toBeUndefined();
  const extra=deserialize(serialize(s));extra.abilities=[];extra.bosses=[];extra.flags[LAKE_HORN_WHEEL_ENTERED]=1;
  expect(lakeHornWheelResume(extra,horn,wheel)).toEqual(H.wheelResume);
  expect(lakeHornWheelResume({...extra,flags:{...extra.flags,[LAKE_HORN_WHEEL_ENTERED]:2}},horn,wheel)).toBeUndefined();
  expect([old.coins,old.collected,extra.coins,extra.collected]).toEqual([74,['preserved:old'],74,['preserved:old']]);
});
