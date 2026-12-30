import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { RescueAnchor } from '../src/game/entities/pamir-relief';
import { Player,type Ability } from '../src/game/player';
import type { Play } from '../src/game/play';
import {
  isAuthoredReliefLedge, makeReliefLedge, reliefLedgeCheckpoint,
  RELIEF_LEDGE_GATE, RELIEF_LEDGE_LAYOUT as a, RELIEF_ROPE_FLAG,
} from '../src/world/expedition-relief-ledge';
import { WATCH_ROUTE } from '../src/world/pamir-watch-route';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,run,TestHost } from './helpers';

vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

test('the true Shrine and Winch cuts exist only when paired; the old Gully route stays stone',()=>{
  for(const [shrine,winch] of [[false,false],[true,false],[true,true]] as const){
    const d=makeReliefLedge(shrine,winch),{map,ents}=parseRoom(d),open=[];
    expect(isAuthoredReliefLedge(d)).toBe(true);
    expect(checkRoomShape(d)).toEqual([]);
    for(const b of boundaries(d))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)open.push([x,y]);
    }
    expect(open.sort()).toEqual([
      ...(shrine?[23,24,25,26,27].map(y=>[0,y]):[]),
      ...(winch?[73,74,75,76].map(x=>[x,0]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='rescueAnchor')).toEqual([{type:'rescueAnchor',x:a.ring[0],y:a.ring[1]}]);
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual([
      ...(shrine?[RELIEF_LEDGE_GATE]:[]),...(winch?[RELIEF_ROPE_FLAG]:[]),
    ]);
    expect(ents.some(e=>['secret','coins','lever','save','enemy'].includes(e.type))).toBe(false);
    expect(map.data.includes(T.WATER)).toBe(false);
    // Both visible ends of the native safety cable land in roof brackets.
    expect(map.get(50,19)).toBe(T.SOLID);
    expect(map.get(58,20)).toBe(T.SOLID);
  }
});

function fixture(x=2.5,f=28,abilities:Ability[]=['dash','double','hook']){
  const d=makeReliefLedge(true,false),p=new Player(),h=new TestHost(parseRoom(d).map,abilities);
  const anchor=new RescueAnchor(...a.ring);
  h.anchors=()=>[{x:anchor.cx,y:anchor.cy,active:true}];
  // No renderer/player-state replacement. The actual entity reads the actual
  // player movement, just as it does after each native game update.
  const state={
    def:d,player:p,has:(ab:Ability)=>h.has(ab),
    save:{flags:{} as Record<string,number>,coins:81,collected:['old']},autosave:vi.fn(),toastMsg:vi.fn(),
  };
  const play=state as unknown as Play;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){run(p,h,1,()=>mask(...keys));anchor.update(play);}
  };
  const feet=()=>p.bottom/TILE,cx=()=>p.cx/TILE;
  const stand=(y:number)=>expect([feet(),p.onGround,p.inWater],`x=${cx()}`).toEqual([y,true,false]);
  const walk=(to:number,tol=.3)=>{
    for(let i=0;i<50;i++){
      const dx=to-cx();if(Math.abs(dx)<=tol)return;
      tick(Math.max(1,Math.min(85,Math.floor((Math.abs(dx)-.19)*6))),dx>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(4);
  return {p,h,anchor,play,state,tick,feet,cx,stand,walk};
}

test('native Hook tightens the authentic line once, only upon arrival at the ring',()=>{
  const j=fixture();
  j.walk(42);j.stand(28);
  j.tick(1,'right','dash');j.tick(42);
  expect(j.state.save.flags).toEqual({});
  // Brake close to the lip; aim without already crossing the drop.
  j.walk(47.15);
  expect(j.p.aimAnchor(j.h)).toMatchObject({x:j.anchor.cx,y:j.anchor.cy});
  j.tick(1,'right','dash');
  expect(j.p.state).toBe('hook');
  expect(j.state.save.flags).toEqual({}); // merely acquiring the target isn't the latch
  for(let i=0;i<35&&!j.state.save.flags[RELIEF_ROPE_FLAG];i++)j.tick(1,'right');
  expect(j.state.save.flags).toEqual({[RELIEF_ROPE_FLAG]:1});
  j.tick(34,'right');j.tick(35);
  j.stand(27);expect(j.cx()).toBeGreaterThan(55);
  expect(j.state.autosave).toHaveBeenCalledTimes(1);
  expect(j.state.toastMsg).toHaveBeenCalledWith(expect.stringContaining('пока в породе'),'#ffe0a2');
  expect(j.state.save).toMatchObject({coins:81,collected:['old']});
  new RescueAnchor(...a.ring).update(j.play);
  expect(j.state.autosave).toHaveBeenCalledTimes(1);
});

test('normal input, a near miss and an unearned Hook leave the rope unchanged; the basin has two dry exits',()=>{
  const j=fixture(47.3,28,['dash','double']);
  j.tick(27,'right');j.tick(35);
  j.stand(32);
  expect(j.state.save.flags[RELIEF_ROPE_FLAG]).toBeUndefined();
  expect(j.state.autosave).not.toHaveBeenCalled();

  const l=fixture(50.5,32,[]);
  l.tick(10,'jump');l.tick(13,'left','jump');l.tick(35);l.stand(30);
  l.walk(48.3);l.tick(8,'jump');l.tick(15,'left','jump');l.tick(35);l.stand(28);
  l.walk(2.5);l.stand(28);
  const r=fixture(50.5,32,[]);
  r.tick(10,'jump');r.tick(15,'right','jump');r.tick(35);r.stand(30);
  r.walk(54.1);r.tick(6,'jump');r.tick(17,'right','jump');r.tick(35);r.stand(27);
  expect([...j.h.events,...l.h.events,...r.h.events].filter(e=>['drown','hazard','deep'].includes(e))).toEqual([]);
});

test('old save addresses fall back before the Hook seam instead of granting the ability',()=>{
  const proof={flags:{[WATCH_ROUTE.ready]:1},bosses:['dark'],abilities:[]};
  expect(reliefLedgeCheckpoint(proof)).toBe('p_shrine');
  expect(reliefLedgeCheckpoint({...proof,abilities:['hook']})).toBe('p_relief_ledge');
  expect(reliefLedgeCheckpoint({...proof,bosses:[],abilities:['hook']})).not.toBe('p_relief_ledge');
});

test('installed Relief connects Shrine and Winch with their distinct proofs, not the future Gully path',async()=>{
  const { EXPEDITION }=await import('../src/world/expedition');
  const { previewOpenings }=await import('../src/world/preview-passages');
  const shrine=EXPEDITION.find(r=>r.id==='p_shrine')!,ledge=EXPEDITION.find(r=>r.id==='p_relief_ledge')!;
  for(const openings of [previewOpenings(shrine,ledge,3,0),previewOpenings(ledge,shrine,-1,1)]){
    expect(openings).toHaveLength(4);
    expect(openings.every(o=>!o.verticalTravel&&o.gates.join('|')===RELIEF_LEDGE_GATE)).toBe(true);
  }
  const winch=EXPEDITION.find(r=>r.id==='p_relief_winch')!,gully=EXPEDITION.find(r=>r.id==='p_watch_gully')!;
  for(const openings of [previewOpenings(ledge,winch,2,-1),previewOpenings(winch,ledge,0,2)]){
    expect(openings).toHaveLength(3);
    expect(openings.every(o=>o.verticalTravel&&o.gates.join('|')===RELIEF_ROPE_FLAG)).toBe(true);
  }
  expect(previewOpenings(ledge,gully,2,3)).toEqual([]);
  expect(previewOpenings(gully,ledge,2,-1)).toEqual([]);
  for(const [def,y] of [[ledge,50],[gully,0]] as const)
    for(const x of [73,74,75,76])expect(parseRoom(def).map.get(x,y)).toBe(T.SOLID);
});
