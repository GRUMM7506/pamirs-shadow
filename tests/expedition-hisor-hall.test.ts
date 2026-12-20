import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import type { Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import { Play } from '../src/game/play';
import { newSave,deserialize,serialize } from '../src/game/save';
import { Crystal } from '../src/game/entities/items';
import { Lamp,Gate } from '../src/game/entities/mech';
import { Golem } from '../src/game/entities/enemies';
import { sound } from '../src/audio/sound';
import {
  HISOR_HALL_LAYOUT as a,HISOR_HALL_MASK,HISOR_HALL_OPEN as OPEN,HISOR_HALL_COUNT as COUNT,
  HISOR_HALL_DUNGEON_GATE,HISOR_HALL_LAMPS as LAMPS,HISOR_HALL_HOLD as HOLD,makeHisorHall,
} from '../src/world/expedition-hisor-hall';
import { HISOR_LEDGER as H } from '../src/world/hisor-ledger';
import { PAMIR_RETURN } from '../src/world/pamir-return';
import { ledgeOnMap } from '../src/world/ledge';
import { crossing,openSeams } from '../src/world/threshold';
import { makeHisorOpenLedger } from '../src/world/expedition-hisor-ledger';
import { boundaries,checkRoomShape,parseRoom,type RoomDef } from '../src/world/room';
import { mask,TestHost } from './helpers';

const peer=vi.hoisted(()=>({archive:null as RoomDef|null}));
vi.mock('../src/world/world',async orig=>({...await orig<typeof import('../src/world/world')>(),
  roomAtCell:(x:number,y:number)=>x===-12&&y===8?peer.archive:undefined,
}));
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

function hall(def=makeHisorHall(true),save=newSave(),light=0){
  const {map,ents}=parseRoom(def),player=new Player(),host=new TestHost(map,save.abilities);
  const store=vi.fn(),toast=vi.fn();
  const p=Object.assign(Object.create(Play.prototype),{
    def,map,save,player,game:{input:host.input,settings:{lang:'ru'}},light,
    ents:[],parts:{burst:vi.fn(),spawn:vi.fn()},rng:{range:()=>0},time:12,attack:null,attackCd:0,comboT:0,castCd:0,comboN:0,
    focusT:0,chargeT:0,shake:vi.fn(),hintOnce:vi.fn(),autosave:store,toastMsg:toast,impact:vi.fn(),
  }) as Play;
  const updateCombat=(Play.prototype as unknown as {updateCombat(this:Play):void}).updateCombat;
  const lamps=LAMPS.map(([x,y,k])=>new Lamp(p,x,y,COUNT,LAMPS.length,[],true,true,k));
  const crystal=new Crystal(...a.crystal),golem=new Golem(p,...a.golem);
  p.ents.push(...lamps,crystal,golem);
  let combat=false,enemy=false;
  const tick=(frames:number,...keys:Action[])=>{
    for(let i=0;i<frames;i++){
      host.input.feed(mask(...keys));player.update(host);p.time++;
      p.lighting=p.has('light')&&host.input.down('light')&&p.light>0;
      if(p.lighting){p.light=Math.max(0,p.light-.0025);p.lighting=p.light>0;}
      if(combat)updateCombat.call(p);
      if(enemy)golem.update(p);
      for(const lamp of lamps){
        lamp.update(p);
        if(p.lighting&&Math.hypot(lamp.cx-player.cx,lamp.cy-player.cy)<p.lightRadius())lamp.onLit(p);
      }
    }
  };
  const x=()=>player.cx/TILE,f=()=>player.bottom/TILE;
  const walk=(to:number,tol=.24)=>{
    for(let i=0;i<145;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(65,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  const stand=(feet:number)=>expect([f(),player.onGround,player.inWater],`x=${x()}`).toEqual([feet,true,false]);
  const place=(px:number,feet:number)=>{player.place(px*TILE-player.body.w/2,feet*TILE-player.body.h);tick(8);};
  const up=()=>{tick(33,'jump');tick(16);};
  const drop=()=>{tick(1,'down','jump');tick(28);};
  return{def,map,ents,p,save,lamps,crystal,golem,player,host,tick,x,f,walk,place,stand,up,drop,store,toast,
    combat:()=>{combat=true;},enemy:()=>{enemy=true;}};
}

test('088 exact asymmetric mask, two independent optional faces and no premature dungeon, reward or final entity',()=>{
  for(const archive of [false,true])for(const tower of [false,true]){
    const {def,map,ents}=hall(makeHisorHall(archive,tower));
    expect([def.id,def.x,def.y,def.w,def.h,def.footprint]).toEqual(['h_hall',-12,7,4,3,HISOR_HALL_MASK]);
    expect(checkRoomShape(def)).toEqual([]);
    const gaps=[];
    for(const b of boundaries(def))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)gaps.push(`${x},${y}`);
    }
    const expected=[...(archive?[13,14,15,16].map(x=>`${x},16`):[]),...(tower?[13,14,15,16].map(x=>`${x},0`):[])];
    expect(gaps.sort()).toEqual(expected.sort());
    expect(a.dungeon).toEqual([119,40,44]);
    for(let y=a.dungeon[1];y<=a.dungeon[2];y++)expect(map.get(a.dungeon[0],y)).toBe(T.SOLID);
    expect(ents.filter(e=>e.type==='lamp').map(e=>[e.x,e.y,e.legacyKey])).toEqual(LAMPS);
    expect(ents.filter(e=>e.type==='enemy').map(e=>[e.kind,e.x,e.y])).toEqual([['golem',...a.golem]]);
    expect(ents.every(e=>['start','enemy','crystal','lamp','sign'].includes(e.type))).toBe(true);
    for(const e of ents){
      expect(map.get(e.x,e.y-1),JSON.stringify(e)).toBe(T.EMPTY);
      expect(map.get(e.x,e.y),JSON.stringify(e)).toBe(T.EMPTY);
      expect([T.ONEWAY,T.SOLID]).toContain(map.get(e.x,e.y+1));
    }
  }
});

test('088 a native dry no-ability entrance and return, quick stair drop, and third bowl approach behind masonry',()=>{
  const j=hall();
  const archive=makeHisorOpenLedger(true);
  archive.rows[0]=archive.rows[0]!.slice(0,103)+'....'+archive.rows[0]!.slice(107);
  peer.archive=archive;
  try{openSeams(j.def,j.map);}finally{peer.archive=null;}
  const spot=ledgeOnMap(j.map,14.5*TILE-j.player.body.w/2,17*TILE-j.player.body.h-2,j.player.body.w,j.player.body.h,1);
  expect(spot).not.toBeNull();j.player.place(spot!.x,spot!.y);j.tick(10);j.stand(12);
  j.walk(25.5);j.stand(12);j.walk(72.5);j.stand(12);
  j.walk(107.5);j.stand(15);
  for(const f of [18,21,24,27,30,33,36,39,42]){j.drop();j.stand(f);}
  j.walk(112.5);j.tick(18);j.stand(45);
  j.tick(17,'jump','left');j.tick(35);j.stand(42);
  j.walk(107.5);
  for(const f of [39,36,33,30,27,24,21,18,15]){j.up();j.stand(f);}
  j.walk(105.5);j.tick(27,'jump','left');j.tick(28);j.stand(12);
  j.walk(14.5);j.stand(12);
  let seam:ReturnType<typeof crossing>=null;
  for(let i=0;i<25&&!seam;i++){
    const {cx,cy}=j.player;
    j.tick(1,...(i===0?['down','jump'] as const:[]));seam=crossing(j.def,cx,cy,j.player.cx,j.player.cy);
  }
  expect(seam).toEqual({side:'d',cx:-12,cy:8});
  expect(j.host.abilities).toEqual([]);
  expect(j.host.events).not.toContain('hazard');
});

test('088 optional Tower hatch is a separate grounded descent and ordinary jump escape, not a witness',()=>{
  const j=hall(makeHisorHall(false,true));
  j.player.place(14.5*TILE-j.player.body.w/2,1);j.tick(24);j.stand(3);
  for(const f of [6,9,12]){j.drop();j.stand(f);}
  j.walk(25.5);j.stand(12);
  j.walk(14.5);j.stand(12);
  for(const f of [9,6,3]){j.up();j.stand(f);}
  j.tick(23,'jump');
  expect(j.f()).toBeLessThan(0);expect(j.save.flags).toEqual({});
});

test('088 ordinary blade replenishes an empty charog on dry deck; each bowl needs a genuine grounded hold and distinct legacy identity',()=>{
  const save=newSave();save.abilities.push('light');save.flags[COUNT]=99;
  const j=hall(makeHisorHall(true),save);
  j.place(25.5,12);j.tick(HOLD+10,'light');
  expect(j.lamps[0]!.lit).toBe(false);expect(j.store).not.toHaveBeenCalled();
  j.combat();j.walk(20.1);j.player.facing=1;j.tick(1,'attack');j.tick(19);
  expect(j.crystal.glow).toBeGreaterThan(0);expect(j.p.light).toBeGreaterThanOrEqual(1);
  j.walk(25.5);j.tick(HOLD-1,'light');
  expect(j.lamps[0]!.charge).toBe(HOLD-1);expect(j.store).not.toHaveBeenCalled();
  j.tick(1,'jump','light');expect(j.store).not.toHaveBeenCalled();
  j.tick(38);j.walk(25.5);j.tick(HOLD,'light');
  expect(j.save.flags).toEqual({[COUNT]:1,[LAMPS[0][2]]:1});
  expect(j.store).toHaveBeenCalledTimes(1);
  j.tick(HOLD+10,'light');expect(j.store).toHaveBeenCalledTimes(1);
  const reload=hall(j.def,deserialize(serialize(j.save)),j.p.light);
  expect(reload.lamps.map(l=>l.lit)).toEqual([true,false,false]);
  reload.place(72.5,12);reload.tick(HOLD,'light');
  expect(reload.save.flags[COUNT]).toBe(2);expect(reload.save.flags[OPEN]).toBeUndefined();
  expect(reload.store).toHaveBeenCalledTimes(1);
  reload.walk(107.5);
  for(let k=0;k<9;k++)reload.drop();
  reload.walk(112.5);reload.tick(18);reload.stand(45);reload.tick(HOLD,'light');
  expect(reload.save.flags[COUNT]).toBe(3);expect(reload.save.flags[OPEN]).toBe(1);
  expect(reload.store).toHaveBeenCalledTimes(2);
  expect(reload.save.flags[H.done]).toBeUndefined();expect(reload.save.flags[PAMIR_RETURN.sent]).toBeUndefined();
  expect(reload.save.ending).toBeNull();
  expect(hall(j.def,deserialize(serialize(reload.save))).lamps.every(l=>l.lit)).toBe(true);
});

test('088 interruption, no acquired Light, and the future Dungeon require real independent proof',()=>{
  const imported=newSave();imported.flags[OPEN]=4;imported.flags[PAMIR_RETURN.sent]=1;
  imported.visited.push('h_dungeon','h_throne');imported.bosses.push('shadow');
  const old=hall(makeHisorHall(true),imported,3);old.place(25.5,12);old.tick(HOLD,'light');
  expect(old.lamps.every(l=>l.lit)).toBe(true);expect(old.store).not.toHaveBeenCalled();expect(imported.flags[OPEN]).toBe(4);
  const future=new Gate(old.p,119,40,5,HISOR_HALL_DUNGEON_GATE,'light');
  expect(future.isOpen(old.p)).toBe(false);
  imported.flags[H.done]=1;expect(future.isOpen(old.p)).toBe(true);
  imported.flags[OPEN]=0;expect(future.isOpen(old.p)).toBe(false);
  const j=hall(makeHisorHall(),newSave(),3);
  j.place(25.5,12);j.tick(HOLD+5,'light');expect(j.save.flags).toEqual({});
  j.save.abilities.push('light');j.tick(HOLD-1,'light');j.p.time+=3;j.tick(1,'light');
  expect(j.lamps[0]!.lit).toBe(false);expect(j.lamps[0]!.charge).toBe(1);
  j.tick(HOLD,'light');expect(j.store).toHaveBeenCalledTimes(1);
});

test('088 the original live Golem gives its windup but cannot shoot through the third bowl’s stone baffle',()=>{
  const j=hall();
  j.place(112.5,45);j.enemy();
  const sfx=vi.spyOn(sound,'sfx').mockImplementation(()=>{});
  try{
    j.tick(75);
    expect(j.golem.state).toBe(3);expect(j.golem.windup).toBeGreaterThan(0);
    expect(sfx).toHaveBeenCalledWith('windup',.5,.8);
    j.tick(40);j.stand(45);
    expect(j.golem.dead).toBe(false);
    const shots=j.p.ents.filter(e=>!j.lamps.includes(e as Lamp)&&e!==j.crystal&&e!==j.golem);
    expect(shots.length).toBeGreaterThan(0);
    for(let f=0;f<95;f++)for(const shot of shots){
      if(!shot.dead)shot.update(j.p);
      if(!shot.dead)expect(shot.cx).toBeLessThan(105*TILE);
    }
    expect(shots.every(s=>s.dead)).toBe(true);
  }finally{sfx.mockRestore();}
});

test('088 does not alter Classic h_hall’s legacy Lamp or existing fallback gate declaration',async()=>{
  const { HISOR }=await import('../src/world/rooms/hisor');
  const { spawnEntity }=await import('../src/game/spawn');
  const classic=HISOR.find(r=>r.id==='h_hall')!,j=hall(classic,newSave(),2);
  j.p.ents.length=0;
  const def=classic.ents!.find(e=>e.type==='lamp')!;
  const old=spawnEntity(def,j.p) as Lamp;
  expect(old.key).toBe(LAMPS[0][2]);
  j.p.lighting=true;
  // Original lamps can be charged by the radial beam without a specific grounded hold or per-bowl autosave.
  for(let t=0;t<42;t++){old.update(j.p);old.onLit(j.p);}
  expect(old.lit).toBe(true);expect(j.save.flags[old.key]).toBe(1);expect(j.save.flags[COUNT]).toBe(1);
  expect(j.store).not.toHaveBeenCalled();expect(classic.ents!.find(e=>e.type==='gate')?.fallbackFlag).toBe(OPEN);
});

test('088 local graph follows the paired Tower and inset Archive seams; Light and exact support are independent',async()=>{
  const [{makeHisorTower},{validateWorld},{previewOpenings}]=await Promise.all([
    import('../src/world/expedition-hisor-tower'),import('../src/world/validator'),import('../src/world/preview-passages'),
  ]);
  for(const variant of ['paired','airborne','no-light','archive-only','duplicate'] as const){
    const fromArchive=variant==='archive-only';
    const tower=makeHisorTower(false,false,!fromArchive);
    const archive=makeHisorOpenLedger(false,true);
    const def=makeHisorHall(true,!fromArchive);
    const source=fromArchive?archive:tower;
    if(variant!=='no-light')source.ents!.push({type:'shrine',x:fromArchive?44:205,y:fromArchive?2:27,ability:'light'});
    if(variant==='duplicate'){
      const first=def.ents!.find(e=>e.type==='lamp')!;
      def.ents=def.ents!.filter(e=>e.legacyKey!==LAMPS[2][2]).concat({...first});
    }
    if(variant==='airborne')def.rows[12]=def.rows[12]!.slice(0,23)+'.....'+def.rows[12]!.slice(28);
    const report=validateWorld(fromArchive?[archive,def]:[tower,archive,def],{start:source.id,final:def.id});
    expect(report.reachableRooms,variant).toBe(fromArchive?2:3);
    expect(report.order.includes('flag:hall:open (h_hall)'),variant).toBe(variant==='paired'||variant==='archive-only');
    if(variant==='paired'||variant==='archive-only')
      expect(report.errors.filter(e=>!e.includes(H.done)),variant).toEqual([]);
    const lower=previewOpenings(def,archive,0,1);
    expect(lower.some(o=>o.verticalTravel&&o.gates.length===0)).toBe(true);
    const upper=previewOpenings(archive,def,3,-1);
    expect(upper.some(o=>o.verticalTravel&&o.gates.length===0)).toBe(true);
  }
});


test('088 real seven-room history remains reachable and reversible with advanced movement, without skipping the Archive books',async()=>{
  const [{makeHisorGate},{makeHisorSealTrial},{makeHisorWatchChange},{makeHisorWall},{makeHisorTower},{validateWorld}]=await Promise.all([
    import('../src/world/expedition-hisor-gate'),import('../src/world/expedition-hisor-seal-test'),
    import('../src/world/expedition-hisor-watch-change'),import('../src/world/expedition-hisor-wall'),
    import('../src/world/expedition-hisor-tower'),import('../src/world/validator'),
  ]);
  const gate=makeHisorGate(false,true),trial=makeHisorSealTrial(true,true),watch=makeHisorWatchChange(true,true);
  const wall=makeHisorWall(true,true),tower=makeHisorTower(true,true,true),archive=makeHisorOpenLedger(true,true),room=makeHisorHall(true,true);
  // Provide the movement already earned before Hisor at the test entrance;
  // the real Trial, Watch, books and bowls must still be earned in sequence.
  gate.ents=gate.ents!.concat(['light','dash','wall','pogo','double','hook','swim'].map(ability=>({type:'shrine',x:33,y:14,ability})));
  const result=validateWorld([gate,trial,watch,wall,tower,archive,room],{start:gate.id,final:room.id});
  expect(result.reachableRooms).toBe(7);
  expect(result.errors).toEqual([]);
  for(const key of [H.duty,H.receipt,H.done,OPEN])expect(result.order.some(k=>k.startsWith('flag:'+key+' '))).toBe(true);
  expect(result.order.some(k=>k.startsWith('flag:p_return_report_sent ')||k.startsWith('flag:boss:shadow '))).toBe(false);
});
