import { expect,test,vi } from 'vitest';
import { MOVE,TILE } from '../src/config';
import type { Action } from '../src/engine/input';
import { overlapXYWH } from '../src/engine/math';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import { Play } from '../src/game/play';
import { newSave,deserialize,serialize } from '../src/game/save';
import { Fish,Jelly } from '../src/game/entities/enemies';
import { Gate } from '../src/game/entities/mech';
import { Upgrade } from '../src/game/entities/items';
import { Fresco } from '../src/game/entities/npcs';
import { spawnEntity } from '../src/game/spawn';
import { spawnExtra } from '../src/game/spawnextra';
import { HISOR_HALL_DUNGEON_GATE,HISOR_HALL_OPEN } from '../src/world/expedition-hisor-hall';
import { HISOR_LEDGER } from '../src/world/hisor-ledger';
import { PAMIR_RETURN } from '../src/world/pamir-return';
import {
  HISOR_DUNGEON_FRESCO,HISOR_DUNGEON_LAYOUT as a,HISOR_DUNGEON_MASK,
  HISOR_DUNGEON_THRONE_GATE,HISOR_DUNGEON_VESSEL,makeHisorDungeon,
} from '../src/world/expedition-hisor-dungeon';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,TestHost } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

function dungeon(save=newSave(),link=true){
  const def=makeHisorDungeon(link),{map,ents}=parseRoom(def),player=new Player(),host=new TestHost(map,save.abilities);
  const store=vi.fn(),damage=vi.fn();
  const p=Object.assign(Object.create(Play.prototype),{
    def,map,save,player,game:{input:host.input,settings:{lang:'ru'}},light:0,
    ents:[],parts:{burst:vi.fn(),spawn:vi.fn()},rng:{range:()=>0,next:()=>.5},
    time:0,roomTime:0,shake:vi.fn(),autosave:store,toastMsg:vi.fn(),damage,modal:null,
  }) as Play;
  const vesselEnt=ents.find(e=>e.type==='vessel')!;
  const vessel=spawnEntity(vesselEnt,p) as Upgrade|null;
  const fresco=spawnExtra(ents.find(e=>e.type==='fresco')!,p) as Fresco;
  const gates=ents.filter(e=>e.type==='gate').map(e=>spawnEntity(e,p) as Gate);
  const aquatic=ents.filter(e=>e.type==='enemy').map(e=>spawnEntity(e,p) as Fish|Jelly);
  let enemies=false,collisions=0,minAir:number=MOVE.airMax;
  const bumps:{enemy:string;pf:number;px:number;ey:number;ex:number;time:number}[]=[];
  const tick=(frames:number,...keys:Action[])=>{
    for(let i=0;i<frames;i++){
      host.input.feed(mask(...keys));player.update(host);p.time++;
      minAir=Math.min(minAir,player.air);
      if(enemies)for(const e of aquatic){e.t++;e.update(p);
        if(overlapXYWH(player.x,player.y,player.body.w,player.body.h,e.x,e.y,e.w,e.h)){collisions++;bumps.push({enemy:e.anim,px:player.cx/TILE,pf:player.bottom/TILE,ex:e.cx/TILE,ey:e.cy/TILE,time:p.time});}
      }
      if(vessel&&!vessel.dead&&overlapXYWH(player.x,player.y,player.body.w,player.body.h,vessel.x,vessel.y,vessel.w,vessel.h))vessel.onTouch(p);
      if(!p.modal){fresco.t++;fresco.update(p);}
    }
  };
  const x=()=>player.cx/TILE,f=()=>player.bottom/TILE;
  const until=(done:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!done();i++)tick(1,...keys);
    expect(done(),`x=${x()} f=${f()} air=${player.air} onGround=${player.onGround}`).toBe(true);
  };
  const walk=(to:number,tol=.24)=>{
    for(let i=0;i<145;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(64,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(9);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  const stand=(feet:number)=>expect([f(),player.onGround,player.inWater],`x=${x()}`).toEqual([feet,true,false]);
  const place=(px:number,feet:number)=>{player.place(px*TILE-player.body.w/2,feet*TILE-player.body.h);tick(8);};
  const down=()=>{tick(1,'down','jump');tick(28);};
  const up=()=>{tick(32,'jump');tick(14);};
  return{def,map,ents,p,save,player,host,gates,vessel,fresco,vesselEnt,tick,x,f,walk,place,stand,down,up,until,store,damage,aquatic,
    enemies:()=>{enemies=true;},collisions:()=>collisions,bumps,minAir:()=>minAir};
}

function granted(){
  const save=newSave();
  save.flags[HISOR_HALL_OPEN]=1;save.flags[HISOR_LEDGER.done]=1;
  return save;
}

test('089 exact asymmetric shape, old rewards between real supports and no Throne leakage',()=>{
  for(const link of [false,true]){
    const {def,map,ents}=dungeon(granted(),link);
    expect([def.id,def.x,def.y,def.w,def.h,def.footprint]).toEqual(['h_dungeon',-8,9,4,2,HISOR_DUNGEON_MASK]);
    expect(checkRoomShape(def)).toEqual([]);
    const gaps=[];
    for(const b of boundaries(def))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)gaps.push([x,y]);
    }
    expect(gaps).toEqual(link?[6,7,8,9,10].map(y=>[0,y]):[]);
    const [lx,ly]=a.intakeLamp;
    expect([map.get(lx-1,ly),map.get(lx,ly),map.get(lx,ly+1)]).toEqual([T.SOLID,T.EMPTY,T.EMPTY]);
    expect(HISOR_DUNGEON_THRONE_GATE).toBe('hisor_watch_kept');
    expect(ents.filter(e=>e.type==='vessel').map(e=>[e.key,e.x,e.y])).toEqual([[HISOR_DUNGEON_VESSEL,...a.vessel]]);
    expect(ents.filter(e=>e.type==='fresco').map(e=>e.id)).toEqual([HISOR_DUNGEON_FRESCO]);
    expect(ents.filter(e=>e.type==='enemy').map(e=>e.kind)).toEqual(['fish','jelly']);
    expect(ents.every(e=>['start','gate','enemy','vessel','fresco','sign'].includes(e.type))).toBe(true);
    for(const e of ents.filter(e=>e.type!=='gate')){
      expect(map.get(e.x,e.y),JSON.stringify(e)).toBe(e.type==='enemy'?T.WATER:T.EMPTY);
      expect(map.get(e.x,e.y-1)).toBe(e.type==='enemy'?T.WATER:T.EMPTY);
      if(e.type!=='enemy')expect([T.ONEWAY,T.SOLID]).toContain(map.get(e.x,e.y+1));
    }
  }
});

test('089 using real west Gate collision, only either positive pair opens, regardless of optional report or legacy later visits',()=>{
  for(const flags of [[0,0],[1,0],[0,1],[-1,1],[1,-1],[1,1],[2,7]]){
    const save=newSave();save.flags[HISOR_HALL_OPEN]=flags[0]!;
    save.flags[HISOR_LEDGER.done]=flags[1]!;
    save.flags[PAMIR_RETURN.sent]=1;save.flags[HISOR_DUNGEON_THRONE_GATE]=1;
    save.visited.push('h_throne');save.bosses.push('shadow');
    const j=dungeon(deserialize(serialize(save))),gate=j.gates.find(g=>g.flag===HISOR_HALL_DUNGEON_GATE)!;
    const ok=flags.every(v=>v>0);
    expect(gate.isOpen(j.p)).toBe(ok);expect(gate.solid.active).toBe(!ok);
    j.place(2,11);j.tick(40,'left');
    expect(j.x()<0).toBe(ok);
    const [x,t,b]=a.throne;
    for(let y=t;y<=b;y++)expect(j.map.get(x,y)).toBe(T.SOLID);
    expect(j.save.ending).toBeNull();expect(j.save.collected).toEqual([]);
  }
  const genuine=granted(),j=dungeon(genuine);
  expect(j.gates.some(g=>g.flag===HISOR_HALL_DUNGEON_GATE&&g.isOpen(j.p))).toBe(true);
  expect(genuine.flags[PAMIR_RETURN.sent]).toBeUndefined();
});

test('089 native dry entry, both jump directions and missed drop onto climbable ledge, without Hook Wings or Swimming',()=>{
  const j=dungeon(granted());
  j.place(.6,11);j.walk(60.5);j.stand(11);
  j.tick(40,'right','jump');j.tick(25);j.stand(11);expect(j.x()).toBeGreaterThan(65);
  j.walk(99.5);j.stand(11);
  expect(j.save.frescoes).toEqual([]);expect(j.save.collected).toEqual([]);expect(j.p.modal).toBeNull();
  j.walk(65.6);j.stand(11);
  j.tick(40,'left','jump');j.tick(25);j.stand(11);expect(j.x()).toBeLessThan(61);
  j.walk(62.5);j.tick(29);j.stand(14);
  j.tick(26,'left','jump');j.tick(23);j.stand(11);
  j.walk(11.5);
  for(const f of [14,17,20,23]){j.down();j.stand(f);}
  expect(j.gates[0]!.solid.active).toBe(true);
  expect(j.host.events).not.toContain('deep');expect(j.minAir()).toBe(MOVE.airMax);
  for(const f of [20,17,14,11]){j.up();j.stand(f);}
  j.walk(3);j.tick(45,'left');expect(j.x()).toBeLessThan(0);
  expect(j.host.abilities).toEqual([]);expect(j.store).not.toHaveBeenCalled();
});

test('089 the optional dry fresco records only itself via native study, even with no Light, and does not duplicate',()=>{
  const j=dungeon(granted());j.place(99.5,11);
  expect(j.p.modal).toBeNull();expect(j.save.frescoes).toEqual([]);
  j.tick(1,'up');
  expect(j.p.modal).not.toBeNull();expect(j.save.frescoes).toEqual([HISOR_DUNGEON_FRESCO]);
  expect(j.store).toHaveBeenCalledTimes(1);expect(j.save.collected).toEqual([]);
  const again=dungeon(deserialize(serialize(j.save)));again.place(99.5,11);again.tick(1,'up');
  expect(again.p.modal).not.toBeNull();expect(again.store).not.toHaveBeenCalled();
  expect(again.save.frescoes).toEqual([HISOR_DUNGEON_FRESCO]);expect(again.save.ending).toBeNull();
  expect(again.vessel).not.toBeNull();
});

test('089 a native wet out-and-back with acquired Swimming earns exactly the old Vessel, not the fresco or another flag',()=>{
  const save=granted();save.abilities.push('swim');
  const j=dungeon(save);j.enemies();j.place(12.5,11);
  expect(j.gates[0]!.solid.active).toBe(false);
  for(const f of [14,17,20]){j.down();j.stand(f);}
  j.down();j.until(()=>j.player.inWater,70);
  j.until(()=>j.f()>=32.35,110,'down');
  j.until(()=>j.x()>=21.2,175,'right','down');
  j.until(()=>j.map.at(j.player.cx,j.player.y+3)!==T.WATER,120,'up');
  j.tick(28,'right','jump');j.tick(25);j.stand(25);j.walk(25.5);
  expect(j.save.collected).toEqual([HISOR_DUNGEON_VESSEL]);expect(j.save.lightMax).toBe(4);
  expect(j.save.frescoes).toEqual([]);expect(j.store).toHaveBeenCalledTimes(1);expect(j.player.air).toBe(MOVE.airMax);
  expect(dungeon(deserialize(serialize(j.save))).vessel).toBeNull();
  j.walk(24.6);j.until(()=>j.x()<=19.55,70,'left','jump');j.until(()=>j.f()>=32.35,145,'down');
  j.until(()=>j.x()<=12.9,165,'left','down');j.until(()=>j.map.at(j.player.cx,j.player.y+3)!==T.WATER,120,'up');
  j.tick(6,'up');j.tick(27,'left','jump');j.tick(25);j.stand(23);
  j.tick(24,'jump','right');j.tick(20);j.stand(20);
  j.walk(12.5);
  for(const f of [17,14,11]){j.up();j.stand(f);}
  expect(j.player.air).toBe(MOVE.airMax);expect(j.minAir()).toBeGreaterThan(350);
  expect(j.host.events).not.toContain('drown');expect(j.damage).not.toHaveBeenCalled();expect(j.collisions(),JSON.stringify(j.bumps)).toBe(0);
  expect(j.save.flags).toEqual({[HISOR_HALL_OPEN]:1,[HISOR_LEDGER.done]:1});expect(j.save.ending).toBeNull();
});

test('089 both original water foes remain live and warn only in or near their lower bays, away from the dry route',()=>{
  const save=granted();save.abilities.push('swim');
  const j=dungeon(save);j.enemies();
  j.place(9.5,23);j.tick(160);
  expect(j.collisions()).toBe(0);expect(j.damage).not.toHaveBeenCalled();j.stand(23);
  expect(j.aquatic[0]).toBeInstanceOf(Fish);expect(j.aquatic[1]).toBeInstanceOf(Jelly);
  j.place(12.55,26.8);
  j.until(()=>j.aquatic[0]!.windup>0,130);
  expect(j.aquatic[0]!.state).toBe(1);
  j.until(()=>j.map.at(j.player.cx,j.player.y+3)!==T.WATER,85,'up');
  j.tick(6,'up');j.tick(27,'left','jump');j.tick(25);j.stand(23);
  const collisions=j.collisions();
  j.tick(100);expect(j.collisions()).toBe(collisions);
  j.place(25.5,25);
  j.until(()=>j.aquatic[1]!.windup>0,280);
  expect(j.aquatic[1]!.state).toBe(1);
  j.tick(41);j.stand(25);
  expect(j.damage).not.toHaveBeenCalled();
  expect(j.aquatic.every(e=>!e.dead)).toBe(true);
});

test('089 local straight-through progression needs both real proofs; no cutout or future Throne leaks a camera',async()=>{
  const [{makeHisorGate},{makeHisorSealTrial},{makeHisorWatchChange},{makeHisorWall},{makeHisorTower},{makeHisorOpenLedger},
    {makeHisorHall},{validateWorld},{previewOpenings},{HISOR}]=await Promise.all([
    import('../src/world/expedition-hisor-gate'),import('../src/world/expedition-hisor-seal-test'),
    import('../src/world/expedition-hisor-watch-change'),import('../src/world/expedition-hisor-wall'),
    import('../src/world/expedition-hisor-tower'),import('../src/world/expedition-hisor-ledger'),
    import('../src/world/expedition-hisor-hall'),import('../src/world/validator'),import('../src/world/preview-passages'),import('../src/world/rooms/hisor'),
  ]);
  for(const variant of ['no-light','no-bowl','no-desk','full'] as const){
    const hasLight=variant!=='no-light';
    const gate=makeHisorGate(false,true),trial=makeHisorSealTrial(true,true),watch=makeHisorWatchChange(true,true);
    const wall=makeHisorWall(true,true),tower=makeHisorTower(true,true,true),archive=makeHisorOpenLedger(true,true);
    const hall=makeHisorHall(true,true,true),cellar=makeHisorDungeon(true);
    // Only this test perimeter supplies previously earned abilities. Inside,
    // the native Trial/Watch, both Books and three supported bowls stay strict.
    if(hasLight)gate.ents=gate.ents!.concat(['light','dash','wall','pogo','double','hook','swim'].map(ability=>({type:'shrine',x:33,y:14,ability})));
    if(variant==='no-bowl')hall.ents=hall.ents!.filter(e=>e.legacyKey!=='lamp:h_hall:26,5');
    if(variant==='no-desk')archive.ents=archive.ents!.filter(e=>e.type!=='hisorLedger'||e.part!=='desk');
    const seen:number[]=[];
    const result=validateWorld([gate,trial,watch,wall,tower,archive,hall,cellar],{start:gate.id,final:cellar.id,
      onReach:(keys,rooms)=>{
        expect(rooms.has(cellar.id)).toBe(rooms.has(hall.id)&&keys.has('flag:'+HISOR_HALL_OPEN)&&keys.has('flag:'+HISOR_LEDGER.done));
        seen.push(rooms.size);
      }});
    expect(result.reachableRooms,variant).toBe(variant==='full'?8:hasLight?7:2);
    if(variant==='full'){
      expect(result.errors).toEqual([]);
      expect(result.warnings).not.toContain(`Предмет недостижим: vessel (25,24)`);
      expect(seen.at(-1)).toBe(8);
    }else if(variant==='no-bowl'||variant==='no-desk'){
      expect(result.order.includes('flag:'+HISOR_HALL_OPEN+' (h_hall)')).toBe(variant==='no-desk');
      expect(result.order.includes('flag:'+HISOR_LEDGER.done+' (h_open_ledger)')).toBe(variant==='no-bowl');
    }
    for(const routes of [previewOpenings(hall,cellar,4,2),previewOpenings(cellar,hall,-1,0)]){
      expect(routes).toHaveLength(4);
      expect(routes.every(r=>r.gates.length===1&&r.gates[0]===HISOR_HALL_DUNGEON_GATE&&r.verticalTravel===false)).toBe(true);
    }
    const old=HISOR.find(room=>room.id===cellar.id)!;
    const newDry=cellar.ents!.find(e=>e.type==='gate'&&e.flag===HISOR_HALL_DUNGEON_GATE);
    expect(newDry).not.toHaveProperty('fallbackFlag');
    expect(old.ents!.find(e=>e.type==='gate')).toMatchObject({flag:HISOR_DUNGEON_THRONE_GATE,unlessBoss:'shadow'});
    expect(previewOpenings(cellar,{...old,x:cellar.x+4,y:cellar.y},4,0)).toEqual([]);
  }
});
