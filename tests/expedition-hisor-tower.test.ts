import {createHash} from 'node:crypto';
import { expect,test,vi } from 'vitest';
import { sound } from '../src/audio/sound';
import { TILE } from '../src/config';
import type { Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import { deserialize,HISOR_GUARDIANS,newSave,serialize } from '../src/game/save';
import { boundaries,CELL_W,CELL_H,checkRoomShape,ownsCell,parseRoom,type EntDef,type RoomDef } from '../src/world/room';
import { ZONES } from '../src/world/zones';
import { hasGlyph,textWidth,wrapText } from '../src/gfx/font';
import {
  HISOR_TOWER_COIN,HISOR_TOWER_LAYOUT as a,HISOR_TOWER_LETTER,HISOR_TOWER_MASK,
  HISOR_TOWER_SECRET,TOWER_SIGNAL,TOWER_SIGNAL_ENTS,towerSignalMounted,makeHisorTower,isAuthoredHisorTower,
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
    expect(ents.filter(e=>e.type==='coins').map(e=>[e.key,e.amount,e.purse])).toEqual([[HISOR_TOWER_COIN,5,true],[TOWER_SIGNAL.key,TOWER_SIGNAL.amount,true]]);
    expect(ents.filter(e=>e.type==='qitem').map(e=>[e.id,e.concealed])).toEqual([[HISOR_TOWER_LETTER,true]]);
    expect(ents.every(e=>['start','sign','enemy','seal','secret','coins','qitem','platform'].includes(e.type))).toBe(true);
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
  const actual=j.room.ents.filter(e=>['coins','secret','qitem'].includes(e.type)&&e.key!==TOWER_SIGNAL.key);
  expect(j.room.ents.filter(e=>e.type==='coins')).toHaveLength(2);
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
},180_000);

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
},180_000);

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


test('signal pocket carve is confined to its two boxes; all former entities, authored exits, reward and f28 remain intact',()=>{
  for(const linked of [false,true]){
    const old=makeHisorTower(linked,true,true,false),fresh=makeHisorTower(linked,true,true),s=TOWER_SIGNAL;
    expect(towerSignalMounted(fresh)).toBe(true);expect(towerSignalMounted(old)).toBe(false);
    expect(fresh.ents?.slice(0,old.ents!.length)).toEqual(old.ents);
    expect(fresh.ents?.slice(old.ents!.length).map(e=>[e.type,e.x,e.y])).toEqual([
      ['platform',s.platform.x,s.platform.y],['coins',...s.coin],['sign',...s.note],
    ]);
    let n=0;
    for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++)if(old.rows[y]![x]!==fresh.rows[y]![x]){
      n++;expect([old.rows[y]![x],fresh.rows[y]![x]]).toEqual(['#','.']);
      expect([s.shaft,s.pocket].some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b)).toBe(true);
    }
    expect(n).toBe(157);expect(fresh.rows[28]).toBe(old.rows[28]);
    expect(checkRoomShape(fresh)).toEqual([]);
  }
});

async function signalFixture(){
  const {spawnEntity}=await import('../src/game/spawn');
  const {TowerSignalBasket}=await import('../src/game/entities/tower-signal');
  const {Sign,CoinCache}=await import('../src/game/entities/items');
  const j=tower(),save=newSave();save.coins=17;const autosave=vi.fn();
  const ctx={def:j.def,room:j.room,map:j.map,player:j.player,zone:ZONES.hisor,save,autosave,time:0,
    parts:{burst:vi.fn()},ring:vi.fn(),rng:{},game:{settings:{lang:'en'}}} as unknown as Play;
  const basketDef=j.room.ents.find(e=>e.towerSignal===true)!,coinDef=j.room.ents.find(e=>e.key===TOWER_SIGNAL.key)!,noteDef=j.room.ents.find(e=>e.towerSignalInside===true)!;
  const basket=spawnEntity(basketDef,ctx),coin=spawnEntity(coinDef,ctx),sign=spawnEntity(noteDef,ctx);
  if(!(basket instanceof TowerSignalBasket)||!(coin instanceof CoinCache)||!(sign instanceof Sign))throw Error('missing signal fixtures');
  j.updates(()=>{
    ctx.time++;basket.t++;basket.update(ctx);sign.t++;sign.update(ctx);
    if(!coin.dead&&j.player.x<coin.x+coin.w&&j.player.x+j.player.body.w>coin.x&&j.player.y<coin.y+coin.h&&j.player.bottom>coin.y)coin.onTouch(ctx);
    expect(j.map.solidRect(j.player.x,j.player.y,j.player.body.w,j.player.body.h)).toBe(false);
  });
  const until=(condition:()=>boolean,max:number,...keys:Action[])=>{
    for(let i=0;i<max&&!condition();i++)j.tick(1,...keys);
    expect(condition(),`signal x${j.x()} f${j.f()} basket=${basket.y/TILE} t=${basket.t}`).toBe(true);
  };
  return {...j,ctx,basket,coin,sign,autosave,until,basketDef,coinDef,noteDef,spawnEntity};
}

test('signal basket: early dismount falls to old gallery; ordinary ride and timed jump yield a guarded purse once, then dry return',async()=>{
  const j=await signalFixture(),s=TOWER_SIGNAL,initialFlags={...j.ctx.save.flags};
  // Place only at the old f28 route. Every subsequent action uses Player/Input.
  j.place(98,28);
  expect(j.sign.isVisible(j.ctx)).toBe(false);expect(j.coin.onHit(j.ctx)).toBe(false);
  const board=()=>{
    j.until(()=>j.basket.y===s.platform.y*TILE&&(j.basket.t%s.platform.period>=208||j.basket.t%s.platform.period<=4),s.platform.period);
    j.tick(2);
    j.until(()=>j.player.bottom===j.basket.y&&j.player.onGround,44,'jump');
  };
  board();
  j.until(()=>j.basket.y/TILE<=22.4,120);
  j.tick(28,'right','jump');j.tick(36,'right');
  expect(j.f()).toBe(28);expect(j.ctx.save.coins).toBe(17);expect(j.coin.onHit(j.ctx)).toBe(false);
  j.walk(98);j.stand(28);board();
  j.until(()=>j.basket.y/TILE<=15.3,150);
  const lifted=j.f();expect(lifted).toBeLessThan(16);
  j.until(()=>j.x()>=99.1,20,'right');j.tick(4);
  j.until(()=>j.basket.y/TILE===15,45);
  j.tick(28,'right','jump');j.tick(10,'right');j.tick(15);
  j.stand(13);expect(j.x()).toBeGreaterThan(104);j.walk(110.5);j.stand(13);
  expect(j.sign.isVisible(j.ctx)).toBe(true);expect(j.sign.text).toContain('white cloth');
  expect(j.ctx.save.coins).toBe(47);expect(j.ctx.save.collected).toEqual([s.key]);
  expect(j.ctx.save.flags).toEqual(initialFlags);expect(j.autosave).toHaveBeenCalledTimes(1);
  const again={...j.ctx,save:deserialize(serialize(j.ctx.save))} as Play;
  expect(j.spawnEntity(j.coinDef,again)).toBeNull();expect(again.save.coins).toBe(47);
  j.until(()=>j.x()<102.5,100,'left');j.tick(80);
  j.stand(28);expect(j.host.events).not.toContain('hazard');expect(j.ctx.save.coins).toBe(47);
  expect(j.ctx.save.flags).toEqual(initialFlags);expect(j.autosave).toHaveBeenCalledTimes(1);
});

test('signal basket never blocks the old walking route across every sampled phase; reward and localized caption remain guarded',async()=>{
  const j=await signalFixture();
  for(const start of [0,60,120,180])for(const dir of [-1,1] as const){
    j.place(dir===1?89.5:116.5,28);
    // Reset the platform cycle as on a room load, advance from there by idle inputs.
    j.basket.t=0;j.basket.update(j.ctx);j.tick(start);
    j.walk(dir===1?116.5:89.5);j.stand(28);
    expect(j.ctx.save.coins).toBe(17);expect(j.sign.isVisible(j.ctx)).toBe(false);
    expect(j.coin.onHit(j.ctx)).toBe(false);
  }
  for(const [lang,quote] of [['ru','белое полотнище'],['tg','парчами сафедро'],['en','white cloth']]){
    const local=j.spawnEntity(j.noteDef,{...j.ctx,game:{settings:{lang}}} as unknown as Play);
    expect(local&&'text'in local&&local.text).toContain(quote);
  }
  expect(j.spawnEntity({...j.coinDef,x:109},j.ctx)).toBeNull();
  expect(j.spawnEntity({...j.basketDef,dy:-8},j.ctx)).toBeNull();
  expect(j.spawnEntity({...j.noteDef,x:107},j.ctx)).toBeNull();
  const old={...j.ctx,def:makeHisorTower(true,false,false,false)} as Play;
  expect(j.spawnEntity(j.basketDef,old)).toBeNull();expect(j.spawnEntity(j.coinDef,old)).toBeNull();expect(j.spawnEntity(j.noteDef,old)).toBeNull();
  expect(j.autosave).not.toHaveBeenCalled();
});


test('signal mount denies each missing/duplicate/altered authored actor and generic fallback at the reserved positions',async()=>{
  const j=await signalFixture(),room=j.def;
  const actors=[j.basketDef,j.coinDef,j.noteDef],original=room.ents!;
  // The three objects are copied from the authored data, not inferred from
  // the save, markers alone or a similar-looking custom room.
  const missing=(a:EntDef)=>original.filter(e=>!(e.type===a.type&&e.x===a.x&&e.y===a.y));
  const change=(from:EntDef,to:EntDef)=>original.map(e=>e.type===from.type&&e.x===from.x&&e.y===from.y?to:e);
  const noMarker={...j.noteDef};delete noMarker.towerSignalInside;
  const noBasket={...j.basketDef};delete noBasket.towerSignal;
  const variants:EntDef[][]=[...actors.flatMap(a=>[missing(a),[...original,{...a}]]),
    change(j.noteDef,noMarker),change(j.basketDef,noBasket),
    change(j.noteDef,{...j.noteDef,x:107}),change(j.noteDef,{...j.noteDef,wall:false}),
    change(j.noteDef,{...j.noteDef,textEn:'wrong'}),
    change(j.coinDef,{...j.coinDef,key:'coins:h_tower:forged'}),
    change(j.coinDef,{...j.coinDef,amount:31}),change(j.coinDef,{...j.coinDef,purse:false}),
    change(j.coinDef,{...j.coinDef,concealed:false}),change(j.coinDef,{...j.coinDef,x:109}),
    [...original,{...j.coinDef,key:'coins:h_tower:forged'}],
    [...original,{...j.coinDef,x:109}], [...original,noMarker], [...original,noBasket],
  ];
  for(const ents of variants){
    const def={...room,ents};const host={...j.ctx,def} as Play;
    expect(towerSignalMounted(def)).toBe(false);
    for(const e of actors)expect(j.spawnEntity(e,host)).toBeNull();
    // Even a markerless object at its reserved coordinate or a different key
    // cannot silently become a generic duplicate actor. The old stash stays real.
    for(const e of [noMarker,noBasket,{...j.coinDef,key:'coins:h_tower:forged'}])expect(j.spawnEntity(e,host)).toBeNull();
    const old=original.find(e=>e.key===HISOR_TOWER_COIN)!;
    const coin=j.spawnEntity(old,host);
    expect(coin&&'key'in coin&&coin.key).toBe(HISOR_TOWER_COIN);
  }
  expect(j.ctx.save.coins).toBe(17);expect(j.autosave).not.toHaveBeenCalled();
  expect(j.spawnEntity({...j.coinDef,amount:31},j.ctx)).toBeNull();
  expect(j.spawnEntity(noMarker,j.ctx)).toBeNull();
  expect(j.spawnEntity(noBasket,j.ctx)).toBeNull();
});

test('signal sign in each language uses only real bitmap glyphs and fits its 170px wrapped label',()=>{
  const n=TOWER_SIGNAL_ENTS.note;
  for(const [lang,text] of [['ru',n.text],['tg',n.textTg],['en',n.textEn]] as const){
    expect([...text].filter(ch=>!hasGlyph(ch)),lang).toEqual([]);
    expect(wrapText(text,170).every(line=>textWidth(line)<=170),lang).toBe(true);
  }
  expect(n.textEn.startsWith('"')&&n.textEn.endsWith('"')).toBe(true);
});

test('signal purse refuses a stale second live instance after the canonical payment',async()=>{
  const j=await signalFixture();
  const duplicate=j.spawnEntity(j.coinDef,j.ctx);
  if(!duplicate)throw Error('expected one hypothetical stale in-memory instance');
  // This isolates the one-time receipt guard, not the route: the earlier
  // complete Player/Input test proves physical arrival at this same stance.
  j.place(110.5,13);
  expect(j.ctx.save.coins).toBe(47);expect(j.autosave).toHaveBeenCalledTimes(1);
  expect(duplicate.onHit(j.ctx,1,1,'melee')).toBe(false);
  duplicate.onTouch(j.ctx);
  expect(j.ctx.save.coins).toBe(47);expect(j.ctx.save.collected).toEqual([TOWER_SIGNAL.key]);
  expect(j.autosave).toHaveBeenCalledTimes(1);
});


test('all sixteen old Tower builders keep exactly the same masonry, actors and art outside the retired ownership',()=>{
  const variants=[];
  for(let i=0;i<16;i++){
    const [wall,ledger,hall,signal]=[0,1,2,3].map(j=>Boolean(i&(1<<j)));
    const r=makeHisorTower(wall,ledger,hall,signal),{map}=parseRoom(r);
    variants.push([r.rows,r.ents,r.decorations]);
    expect([r.x,r.y,r.w,r.h,r.indoor,r.dark]).toEqual([-14,4,7,4,false,.26]);
    expect(checkRoomShape(r)).toEqual([]);
    expect(isAuthoredHisorTower(r)).toBe(true);
    expect(isAuthoredHisorTower({...r,footprint:['1111100','1111111','1010000','1100000']})).toBe(false);
    expect(towerSignalMounted(r)).toBe(signal);
    expect(r.footprint?.join('').split('1').length).toBe(13);
    for(const [cx,cy] of [[0,0],[1,0],[2,0],[1,3]] as const){
      expect(ownsCell(r,cx,cy)).toBe(false);
      for(let y=cy*CELL_H;y<(cy+1)*CELL_H;y++)for(let x=cx*CELL_W;x<(cx+1)*CELL_W;x++){
        expect(r.rows[y]?.[x]).toBe('#');
        expect(map.get(x,y)).toBe(T.SOLID);
      }
    }
    expect(ownsCell(r,3,0)).toBe(true); // actual signal pocket
    expect(ownsCell(r,4,0)).toBe(true); // real lookout
    expect(ownsCell(r,0,3)).toBe(true); // actual Ledger hatch
  }
  // Recorded directly from a207e5e4 before this contour correction.
  expect(createHash('sha256').update(JSON.stringify(variants)).digest('hex')).toBe('5bb8f2e6ff9fa03e358e876b64fae6e422c13da1226ea70ed5827eaf80b4d8a0');
});

test('actual Tower mutual faces preserve Wall, Hall, Ledger and do not invent Basin or Well transit',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const room=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
  const tower=room('h_tower'),basin=room('l_pier_settling_basin'),well=room('r_well');
  expect(towerSignalMounted(tower)).toBe(true);
  for(const [id,i,j,u,v,n,vertical,gate] of [
    ['h_wall',7,1,-1,0,4,false,''],
    ['h_hall',2,3,0,-1,3,true,''],
    ['h_open_ledger',0,4,1,-1,3,true,'hisor_watch_kept'],
  ] as const){
    const next=room(id);
    for(const windows of [previewOpenings(tower,next,i,j),previewOpenings(next,tower,u,v)]){
      expect(windows).toHaveLength(n);
      expect(windows.every(w=>w.verticalTravel===vertical&&w.gates.join()===gate)).toBe(true);
    }
  }
  expect(previewOpenings(tower,basin,1,-1)).toEqual([]);
  expect(previewOpenings(basin,tower,1,4)).toEqual([]);
  expect(previewOpenings(tower,well,-1,1)).toEqual([]);
  expect(previewOpenings(well,tower,2,0)).toEqual([]);
  expect(basin.ents?.filter(e=>e.type==='floodRecord')).toEqual([{type:'floodRecord',x:53,y:61}]);
  expect(tower.ents?.filter(e=>e.type==='qitem'&&e.id===HISOR_TOWER_LETTER)).toHaveLength(1);
  expect(tower.ents?.filter(e=>e.key===TOWER_SIGNAL.key)).toEqual([TOWER_SIGNAL_ENTS.purse]);
});
