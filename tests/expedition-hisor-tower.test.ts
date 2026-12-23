import { expect,test,vi } from 'vitest';
import { sound } from '../src/audio/sound';
import { TILE } from '../src/config';
import type { Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import { deserialize,HISOR_GUARDIANS,newSave,serialize } from '../src/game/save';
import { boundaries,checkRoomShape,parseRoom,type RoomDef } from '../src/world/room';
import { ZONES } from '../src/world/zones';
import {
  HISOR_TOWER_COIN,HISOR_TOWER_LAYOUT as a,HISOR_TOWER_LETTER,HISOR_TOWER_MASK,
  HISOR_TOWER_SECRET,makeHisorTower,
} from '../src/world/expedition-hisor-tower';
import { mask,TestHost } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
const loadFixture=vi.hoisted(()=>({def:null as RoomDef|null}));
vi.mock('../src/world/world',async importOriginal=>{
  const real=await importOriginal<typeof import('../src/world/world')>();
  return {...real,getRoom:(id:string)=>loadFixture.def?.id===id?loadFixture.def:real.getRoom(id)};
});
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

function tower(link=true){
  const def=makeHisorTower(link),room=parseRoom(def),{map}=room,player=new Player(),host=new TestHost(map);
  let update=()=>{};
  const tick=(frames:number,...keys:Action[])=>{
    for(let i=0;i<frames;i++){host.input.feed(mask(...keys));player.update(host);update();}
  };
  const x=()=>player.cx/TILE,f=()=>player.bottom/TILE;
  const walk=(to:number,tol=.22)=>{
    for(let i=0;i<120;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(78,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  const stand=(feet:number)=>expect([f(),player.onGround,player.inWater],`x=${x()}`).toEqual([feet,true,false]);
  const place=(px:number,feet:number)=>{player.place(px*TILE-player.body.w/2,feet*TILE-player.body.h);tick(8);};
  const hop=(dir:Action,t=25)=>{tick(t,dir,'jump');tick(28);};
  const up=()=>{tick(34,'jump');tick(17);};
  const drop=()=>{tick(1,'down','jump');tick(29);};
  place(a.start[0]+.5,28);
  return {def,room,map,player,host,tick,x,f,walk,place,stand,hop,up,drop,updates:(fn:()=>void)=>{update=fn;}};
}

test('086 exact mask and sole active Wall seam; native secret and optional contents enclosed away from boundaries',()=>{
  for(const linked of [false,true]){
    const def=makeHisorTower(linked),{map,ents}=parseRoom(def);
    expect([def.id,def.x,def.y,def.w,def.h,def.footprint]).toEqual(['h_tower',-14,4,7,4,HISOR_TOWER_MASK]);
    expect(checkRoomShape(def)).toEqual([]);
    const holes=[];
    for(const b of boundaries(def))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)holes.push([x,y]);
    }
    expect(holes).toEqual(linked?[23,24,25,26,27].map(y=>[209,y]):[]);
    expect(ents.filter(e=>e.type==='seal').map(e=>[e.x,e.y,e.h,e.side])).toEqual([[a.seal[0],a.seal[1],2,'right']]);
    expect(ents.filter(e=>e.type==='enemy').map(e=>[e.kind,e.x,e.y])).toEqual([['knight',...a.guard]]);
    expect(ents.filter(e=>e.type==='secret').map(e=>e.key)).toEqual([HISOR_TOWER_SECRET]);
    expect(ents.filter(e=>e.type==='coins').map(e=>[e.key,e.amount,e.purse])).toEqual([[HISOR_TOWER_COIN,5,true]]);
    expect(ents.filter(e=>e.type==='qitem').map(e=>[e.id,e.concealed])).toEqual([[HISOR_TOWER_LETTER,true]]);
    expect(ents.every(e=>['start','sign','enemy','seal','secret','coins','qitem'].includes(e.type))).toBe(true);
    for(const [x,y] of [a.purse,a.letter]){
      expect(map.get(x,y-1)).toBe(T.FAKE);expect(map.get(x,y)).toBe(T.FAKE);expect(map.get(x,y+1)).toBe(T.SOLID);
    }
    const [sx,t,b]=a.seal;
    for(let y=t;y<=b;y++){
      expect(map.get(0,y)).toBe(T.SOLID);expect(map.get(sx,y)).toBe(T.BREAK);
    }
  }
});

test('086 main east-west route, upper slit and return back to Wall remain dry without Wings/Hook and never cross the stash',()=>{
  const j=tower();
  let hidden=0;
  j.updates(()=>{if(j.f()>33)hidden++;});
  j.walk(182.5);j.tick(14);j.stand(31);j.hop('left',20);j.stand(28);
  j.walk(145.5);j.up();j.stand(25);j.up();j.stand(22);j.up();j.stand(19);
  j.walk(136.5);j.up();j.stand(16);j.walk(132.5);j.stand(16);
  j.walk(136.65);j.drop();j.stand(19);
  j.walk(142.5);j.drop();j.stand(22);j.walk(146.5);j.drop();j.stand(25);j.drop();j.stand(28);
  j.walk(81.2);j.stand(28);j.walk(5.2);j.stand(28);
  j.walk(180.4);j.tick(14);j.stand(31);j.hop('right',25);j.stand(28);
  j.walk(207.5);j.stand(28);
  for(let i=0;i<50&&j.x()<=210;i++)j.tick(1,'right');
  expect(j.x()).toBeGreaterThan(210);
  expect(hidden).toBe(0);expect(j.host.events).not.toContain('hazard');
});

test('086 concealed stash is intentionally reached and left with plain jumps; original items are credited once',async()=>{
  const [{spawnEntity},{SecretZone},{CoinCache},{QuestItem}]=await Promise.all([
    import('../src/game/spawn'),import('../src/game/entities/mech'),import('../src/game/entities/items'),import('../src/game/entities/quest'),
  ]);
  const j=tower();j.place(81.3,28);
  for(const feet of [31,34,37,40,43,46]){j.drop();j.stand(feet);}
  j.walk(78.4);j.stand(46);
  expect(j.map.get(Math.floor(j.x()),45)).toBe(T.FAKE);
  const save=newSave(),autosave=vi.fn();
  const ctx={def:j.def,map:j.map,player:j.player,save,autosave,parts:{burst:vi.fn()},rng:{},
    ring:vi.fn(),toastMsg:vi.fn()} as unknown as Play;
  const actual=j.room.ents.filter(e=>['coins','secret','qitem'].includes(e.type));
  const objects=actual.map(e=>spawnEntity(e,ctx));
  expect(objects[0]).toBeInstanceOf(SecretZone);expect(objects[1]).toBeInstanceOf(QuestItem);expect(objects[2]).toBeInstanceOf(CoinCache);
  const seen=new Set();
  j.updates(()=>{
    for(const o of objects){
      if(!o||j.player.x>=o.x+o.w||j.player.x+j.player.body.w<=o.x||j.player.y>=o.y+o.h||j.player.bottom<=o.y)continue;
      o.onTouch(ctx);seen.add(o);
    }
  });
  j.walk(67.5);j.stand(46);
  expect(seen.size).toBe(3);expect(save.collected).toEqual([HISOR_TOWER_SECRET,HISOR_TOWER_COIN]);
  expect(save.flags).toEqual({['qi:'+HISOR_TOWER_LETTER]:1});expect(save.coins).toBe(5);
  expect(autosave).toHaveBeenCalledTimes(2);expect(save.ending).toBeNull();
  j.walk(81.3);
  for(const feet of [43,40,37,34,31,28]){j.up();j.stand(feet);}
  j.walk(93.3);j.stand(28);
  const resumed={...ctx,save:deserialize(serialize(save))} as Play;
  expect(spawnEntity(actual[1]!,resumed)).toBeNull();
  expect(spawnEntity(actual[2]!,resumed)).toBeNull();
  spawnEntity(actual[0]!,resumed)?.onTouch(resumed);
  expect(resumed.save.coins).toBe(5);expect(resumed.save.collected).toEqual(save.collected);
});

test('086 a real west-to-east hit cannot break the plate; the east strike saves before the inscription can be read',async()=>{
  const {Play}=await import('../src/game/play');
  const {Sign}=await import('../src/game/entities/items');
  const {spawnEntity}=await import('../src/game/spawn');
  const j=tower(),save=newSave(),[x,t,b]=a.seal;
  save.room=save.saveId=j.def.id;
  save.abilities=['light','dash'];j.host.abilities=[...save.abilities];
  save.coins=17;
  const hint=vi.fn(),recorded:string[]=[];
  const autosave=vi.fn(()=>recorded.push(serialize(save)));
  const game={input:j.host.input,settings:{lang:'en'}};
  const ctx=Object.assign(Object.create(Play.prototype),{
    def:j.def,room:j.room,map:j.map,zone:ZONES.hisor,save,player:j.player,game,autosave,
    ents:[],parts:{burst:vi.fn()},rng:{},time:12,attack:null,attackCd:0,comboT:0,castCd:0,comboN:0,
    focusT:0,chargeT:0,rebake:vi.fn(),shake:vi.fn(),hintOnce:hint,
  }) as Play;
  const updateCombat=(Play.prototype as unknown as {updateCombat(this:Play):void}).updateCombat;
  const detail=j.room.ents.find(e=>e.type==='sign'&&e.towerInside===true)!;
  const trace=spawnEntity(detail,ctx);
  if(!(trace instanceof Sign))throw new Error('missing native Tower inscription');
  j.updates(()=>{updateCombat.call(ctx);trace.update(ctx);});
  const hit=(from:number,facing:1|-1)=>{
    j.place(from,28);j.player.facing=facing;
    j.tick(1,'attack');j.tick(21);
  };
  hit(1.65,1);
  expect(j.map.get(x,t)).toBe(T.BREAK);expect(j.map.get(x,b)).toBe(T.BREAK);
  expect(save.collected).toEqual([]);expect(hint).toHaveBeenCalled();
  expect(trace.isVisible(ctx)).toBe(false);
  expect(autosave).not.toHaveBeenCalled();
  j.place(5,28);j.tick(50,'left','light');j.stand(28);
  j.tick(1,'left','dash');j.tick(25);
  expect(j.x()).toBeGreaterThan(4);
  expect([j.map.get(x,t),j.map.get(x,b)]).toEqual([T.BREAK,T.BREAK]);
  expect([trace.isVisible(ctx),trace.show]).toEqual([false,0]);
  expect(autosave).not.toHaveBeenCalled();
  hit(4.9,-1);
  expect(j.map.get(x,t)).toBe(T.EMPTY);expect(j.map.get(x,b)).toBe(T.EMPTY);
  expect(j.map.get(0,t)).toBe(T.SOLID);expect(j.map.get(0,b)).toBe(T.SOLID);
  expect(save.collected).toEqual([`wall:h_tower:${x},${t}`]);expect(save.flags).toEqual({});
  expect(trace.isVisible(ctx)).toBe(false);
  expect(autosave).toHaveBeenCalledTimes(1);
  expect(recorded).toHaveLength(1);

  const stop=new Error('room colliders restored; stop before canvas bake');
  const eligible=deserialize(recorded[0]!);
  eligible.bosses=[...HISOR_GUARDIANS];
  eligible.flags.hisor_trace_read=1;
  eligible.flags.hisor_watch_kept=1;
  const resumed=Object.assign(Object.create(Play.prototype),{
    save:eligible,planScene:()=>{throw stop;},
  }) as Play;
  const restore=()=>{
    loadFixture.def=j.def;
    try {
      expect(()=>resumed.loadRoom(j.def.id,'save')).toThrow(stop);
    }finally{loadFixture.def=null;}
    expect([resumed.map.get(x,t),resumed.map.get(x,b),resumed.map.get(0,t),resumed.map.get(0,b)])
      .toEqual([T.EMPTY,T.EMPTY,T.SOLID,T.SOLID]);
    expect(resumed.save.flags).toEqual({hisor_trace_read:1,hisor_watch_kept:1});
    expect([resumed.save.coins,resumed.save.ending,resumed.save.bosses]).toEqual([17,null,HISOR_GUARDIANS]);
  };
  restore(); // snapshot from the actual hit, still outside the recess
  eligible.collected=['wall:h_tower:'+x+','+b];restore(); // historical lower tile key
  expect(eligible.collected).toEqual(['wall:h_tower:'+x+','+b]);

  j.walk(1.65);j.stand(28);
  expect(trace.isVisible(ctx)).toBe(true);
  expect(trace.show).toBeGreaterThan(0);
  expect(trace.text).toContain('"You can no longer hear the water. The passage is filled."');
  expect(trace.text).toContain('the next watchkeeper');
  for(const [lang,quote] of [['ru','Воды больше не слышно. Проход засыпан'],['tg','Овози об дигар намеояд. Роҳ зери санг монд']] as const){
    const local=spawnEntity(detail,{...ctx,game:{...game,settings:{lang}}} as unknown as Play);
    expect(local).toBeInstanceOf(Sign);
    if(!(local instanceof Sign))throw new Error('missing localized Tower inscription');
    expect(local.text).toContain(quote);
  }
  expect(spawnEntity({...detail,x:5},ctx)).toBeNull();
  j.tick(4,'jump');expect(trace.isVisible(ctx)).toBe(false);
  j.tick(40);j.walk(5);j.stand(28);
  expect(trace.isVisible(ctx)).toBe(false);
  expect(autosave).toHaveBeenCalledTimes(1);
});

test('086 a real Knight telegraphs and lunges while the courier evades, reaches the plate and can cross back',async()=>{
  const {Knight}=await import('../src/game/entities/enemies');
  const j=tower();j.place(47,28);
  const dmg=vi.fn(),p={def:j.def,map:j.map,save:newSave(),player:j.player,damage:dmg,parts:{},rng:{}} as unknown as Play;
  const knight=new Knight(p,...a.guard);knight.patrolRadius=4*TILE;
  let contacts=0;
  j.updates(()=>{
    knight.update(p);
    if(j.player.x<knight.x+knight.w&&j.player.x+j.player.body.w>knight.x&&
       j.player.y<knight.y+knight.h&&j.player.bottom>knight.y)contacts++;
  });
  const sfx=vi.spyOn(sound,'sfx').mockImplementation(()=>{});
  try{
    for(let i=0;i<150&&knight.state!==1;i++)j.tick(1,'left');
    expect(knight.state).toBe(1);expect(knight.windup).toBeGreaterThan(0);
    expect(sfx).toHaveBeenCalledWith('windup',1,.6);
    j.tick(34,'left','jump');j.tick(15);j.stand(28);
    expect(j.x()).toBeLessThan(knight.cx/TILE);expect(contacts).toBe(0);expect(dmg).not.toHaveBeenCalled();
    j.walk(5);j.stand(28);
    for(let i=0;i<185&&knight.state!==1;i++)j.tick(1,'right');
    expect(knight.state).toBe(1);
    j.tick(34,'right','jump');j.tick(15);j.stand(28);
    expect(j.x()).toBeGreaterThan(knight.cx/TILE);
    expect(contacts).toBe(0);expect(dmg).not.toHaveBeenCalled();expect(knight.dead).toBe(false);
  }finally{sfx.mockRestore();}
});

test('086 the local graph recognizes the east-only native plate, not a sim:well grant or a phantom exit',async()=>{
  const [{makeHisorWall},{validateWorld}]=await Promise.all([
    import('../src/world/expedition-hisor-wall'),import('../src/world/validator'),
  ]);
  const wall=makeHisorWall(false,true),room=makeHisorTower(true);
  const result=validateWorld([wall,room],{start:wall.id,final:room.id});
  expect(result.errors).toEqual([]);
  expect(result.reachableRooms).toBe(2);
  expect(result.order).toContain('flag:seal:h_tower:3,26 (h_tower)');
  expect(result.order.join(' ')).not.toContain('sim:well');
});
