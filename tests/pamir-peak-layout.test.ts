import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { bossHpMul, rulesOf } from '../src/game/difficulty';
import { BossShot, Leopard, spawnBoss } from '../src/game/entities/bosses';
import { Gate, gateOpen } from '../src/game/entities/mech';
import type { Entity } from '../src/game/entity';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import { BOSS_HP } from '../src/game/tune';
import { newSave } from '../src/game/save';
import { ledgeOnMap } from '../src/world/ledge';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import {
  isAuthoredPamirPeak, makePamirPeak, PAMIR_PEAK_GATE, PAMIR_PEAK_LAYOUT as a, PAMIR_PEAK_MASK,
  PAMIR_PEAK_SHOT_BOUNDS, PAMIR_PEAK_VICTORY, pamirLeopardWon, pamirPeakCheckpoint, pamirPeakWake,
} from '../src/world/expedition-pamir-peak';
import { mask,run,TestHost } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

test('Peak has one native Leopard, an inner battle-only shutter and exact optional cuts',()=>{
  for(const [chasm,camp,star] of [[false,false,false],[true,false,false],[true,true,true]] as const){
    const d=makePamirPeak(chasm,camp,star),{map,ents}=parseRoom(d),open=[];
    expect(isAuthoredPamirPeak(d)).toBe(true);
    expect(d.footprint).toEqual(PAMIR_PEAK_MASK);
    expect(checkRoomShape(d)).toEqual([]);
    for(const b of boundaries(d))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)open.push([x,y]);
    }
    expect(open.sort()).toEqual([
      ...(chasm?[163,164,165,166].map(x=>[x,33]):[]),...(camp?[43,44,45,46].map(x=>[x,33]):[]),
      ...(star?[6,7,8,9,10].map(y=>[209,y]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='boss')).toEqual([{type:'boss',x:a.boss[0],y:a.boss[1],boss:'leopard'}]);
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual([
      'boss:leopard', ...(chasm?[PAMIR_PEAK_GATE]:[]),...(camp?[PAMIR_PEAK_VICTORY,'boss:leopard']:[]),
      ...(star?[PAMIR_PEAK_VICTORY]:[]),
    ]);
    for(const x of [106,129,154,168,174]) expect(map.get(x,14)).toBe(T.SOLID);
    expect(map.get(156,5)).toBe(T.SOLID);
    expect(map.get(156,6)).toBe(T.EMPTY);
  }
});

const legalFlags={p_watch_route_ready:1,pamir_rope_set:1,pamir_relief_done:1,p_return_report_sent:1};
const proof={flags:legalFlags,bosses:['dark'],abilities:['hook']};

test('entry and wake use genuine proof, ground plus arena coordinates and historic Leopard victory',()=>{
  const onDeck={cx:152*TILE,bottom:14*TILE,onGround:true};
  expect(pamirPeakWake(onDeck,proof)).toBe(true);
  expect(pamirPeakWake({...onDeck,cx:157*TILE},proof)).toBe(false);
  expect(pamirPeakWake({...onDeck,bottom:17*TILE},proof)).toBe(false);
  expect(pamirPeakWake({...onDeck,onGround:false},proof)).toBe(false);
  for(const key of ['pamir_relief_done','p_return_report_sent'] as const)
    expect(pamirPeakWake(onDeck,{...proof,flags:{...proof.flags,[key]:0}})).toBe(false);
  expect(pamirPeakWake(onDeck,{...proof,abilities:['double']})).toBe(false);
  expect(pamirPeakWake(onDeck,{...proof,bosses:['dark','leopard']})).toBe(false);
  expect(pamirLeopardWon({...proof,flags:{'boss:leopard':-1}})).toBe(false);
  expect(pamirPeakCheckpoint(proof)).toBe('p_peak');
  expect(pamirPeakCheckpoint({...proof,flags:{...proof.flags,p_return_report_sent:0}})).toBe('p_bridge');
});

function floorFixture() {
  const d=makePamirPeak(true),{map}=parseRoom(d),pl=new Player(),h=new TestHost(map);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>run(pl,h,n,()=>mask(...keys));
  const stand=(f:number)=>expect([pl.bottom/TILE,pl.onGround,pl.inWater],`x=${pl.cx/TILE}`).toEqual([f,true,false]);
  const walk=(to:number,tol=.3)=>{
    for(let i=0;i<65;i++){
      const delta=to-pl.cx/TILE;if(Math.abs(delta)<=tol)return;
      tick(Math.max(1,Math.min(75,Math.floor((Math.abs(delta)-tol)*6))),delta>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+pl.cx/TILE+' / '+pl.bottom/TILE);
  };
  return {d,map,pl,h,tick,stand,walk};
}

test('paired arrival snaps to a real lower tread; the dry stand and return use ordinary controls',()=>{
  const j=floorFixture();
  const startX=164.5*TILE-j.pl.body.w/2;
  const catchAt=ledgeOnMap(j.map,startX,33*TILE-j.pl.body.h-2,j.pl.body.w,j.pl.body.h,1);
  expect(catchAt).not.toBeNull();
  if(!catchAt)throw Error('no lower sill at the actual incoming coordinates');
  j.pl.place(catchAt.x,catchAt.y);j.tick(5);j.stand(29);
  j.walk(164.5);
  for(const f of [26,23,20,17,14]){j.tick(34,'jump');j.tick(10);j.stand(f);}
  j.walk(174);j.stand(14);
  j.walk(157.8);j.stand(14);
  j.walk(164.5);j.stand(14);
  for(const f of [17,20,23,26,29,31]){j.tick(2,'down','jump');j.tick(25);j.stand(f);}
  j.tick(2,'down','jump');j.tick(25);
  expect(j.pl.y).toBeGreaterThan(33*TILE);
  expect(j.h.events.filter(e=>['hazard','deep','drown'].includes(e))).toEqual([]);
});

test('the authentic Leopard keeps its health and telegraph, confines icicles and saves original coins once',()=>{
  const j=floorFixture(),save=newSave();
  save.flags={...legalFlags};save.abilities=['hook'];save.bosses=['dark'];save.coins=41;
  const stored: {coins:number;bosses:string[];flags:Record<string,number>}[]=[];
  const state={
    def:j.d,map:j.map,rush:null,player:j.pl,save,rules:rulesOf(save),lockedDoors:false,bossActive:null,
    hitsTaken:0,zone:{music:'pamir'},ents:[] as Entity[], hitstop:0,
    rng:{next:()=>.6,chance:()=>false,range:()=>90},vrng:{range:()=>0},
    parts:{spawn:vi.fn(),burst:vi.fn()},ring:vi.fn(),shake:vi.fn(),heal:vi.fn(),
    autosave:()=>stored.push({coins:save.coins,bosses:[...save.bosses],flags:{...save.flags}}),
  };
  const p=state as unknown as Play;
  const boss=spawnBoss(p,'leopard',...a.boss);
  if(!(boss instanceof Leopard))throw Error('native summon was not the original Leopard');
  const roomGate=new Gate(p,a.eastShutter,a.gateTop,a.floor-a.gateTop,'boss:leopard','shutter');
  j.pl.place(174*TILE-j.pl.body.w/2,14*TILE-j.pl.body.h);j.tick(4);
  boss.update(p);roomGate.update(p);
  expect(boss.awake).toBe(false);expect(boss.touchDamage).toBe(0);expect(roomGate.solid.active).toBe(false);
  j.pl.place(153*TILE-j.pl.body.w/2,14*TILE-j.pl.body.h);j.tick(4);
  boss.update(p);roomGate.update(p);
  expect(boss.awake).toBe(true);expect(boss.hp).toBe(Math.round(46*BOSS_HP.leopard!*bossHpMul(p.rules,'leopard')));expect(boss.hp).toBe(86);expect(boss.introT).toBe(150);
  expect(boss.touchDamage).toBe(0);expect(roomGate.solid.active).toBe(true);
  for(let i=0;i<150;i++)boss.update(p);
  expect(boss.introT).toBe(0);expect(boss.touchDamage).toBe(1);
  for(let i=0;i<65&&boss.state===0;i++)boss.update(p);
  expect(boss.state).toBe(2);expect(boss.windup).toBe(30);
  expect(state.ents.filter(e=>e instanceof BossShot)).toHaveLength(0);
  for(let i=0;i<35&&boss.stateT<27;i++)boss.update(p);
  expect(state.ents.filter(e=>e instanceof BossShot)).toHaveLength(0);
  for(let i=0;i<8&&!state.ents.some(e=>e instanceof BossShot);i++)boss.update(p);
  expect(boss.stateT).toBeGreaterThanOrEqual(30);
  const shot=state.ents.find(e=>e instanceof BossShot) as BossShot|undefined;
  expect(shot?.horizontalBounds).toEqual(PAMIR_PEAK_SHOT_BOUNDS);
  expect(shot?.cx).toBe(PAMIR_PEAK_SHOT_BOUNDS[1]-3);
  state.hitsTaken=1;
  boss.die(p);
  expect(stored).toEqual([]);
  for(let i=0;i<111&&!boss.dead;i++)boss.update(p);
  expect(boss.dead).toBe(true);
  expect(stored).toEqual([{coins:81,bosses:['dark','leopard'],flags:{...legalFlags,'boss:leopard':1}}]);
  expect(roomGate.isOpen(p)).toBe(true);
  expect(spawnBoss(p,'leopard',...a.boss)).toBeNull();
  delete save.flags['boss:leopard']; // Real historic list-only win after a reload.
  expect(spawnBoss(p,'leopard',...a.boss)).toBeNull();
  expect(save.coins).toBe(81);
});

test('installed pair advertises the same three saved conditions in each direction, while the planned Camp stays sealed',async()=>{
  const { EXPEDITION }=await import('../src/world/expedition');
  const { previewOpenings }=await import('../src/world/preview-passages');
  const from=EXPEDITION.find(r=>r.id==='p_bridge')!,to=EXPEDITION.find(r=>r.id==='p_peak')!;
  for(const openings of [previewOpenings(from,to,2,-1),previewOpenings(to,from,5,2)]){
    expect(openings).toHaveLength(3);
    expect(openings.every(o=>o.verticalTravel&&o.gates.join('|')===PAMIR_PEAK_GATE)).toBe(true);
  }
  expect(EXPEDITION.some(d=>d.id==='p_camp')).toBe(false);
});


test('native compound gate reads Hook and each durable proof on both authored faces, never a raw ability flag',async()=>{
  const { makePamirChasm }=await import('../src/world/expedition-pamir-chasm');
  for(const def of [makePamirChasm(true,true),makePamirPeak(true)]){
    const make=(save:typeof proof)=>({def,save,has:(id:string)=>save.abilities.includes(id)}) as unknown as Play;
    expect(gateOpen(make(proof),PAMIR_PEAK_GATE)).toBe(true);
    expect(gateOpen(make({...proof,flags:{...legalFlags,pamir_relief_done:0}}),PAMIR_PEAK_GATE)).toBe(false);
    expect(gateOpen(make({...proof,flags:{...legalFlags,p_return_report_sent:0}}),PAMIR_PEAK_GATE)).toBe(false);
    const forged={...legalFlags,'ab:hook':1};
    expect(gateOpen(make({...proof,flags:forged,abilities:[]}),PAMIR_PEAK_GATE)).toBe(false);
  }
});
