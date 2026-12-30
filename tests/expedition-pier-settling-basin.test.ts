import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Current,Gate } from '../src/game/entities/mech';
import { FloodRecord } from '../src/game/entities/flood-record';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { EXPEDITION } from '../src/world/expedition';
import { CAISSON_LATCH } from '../src/world/expedition-pier-caissons';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
import { SPILLWAY_LATCH,SPILLWAY_ROOM } from '../src/world/expedition-pier-spillway';
import { roomInfos } from '../src/ui/worldmap';
import { BASIN_GATE,BASIN_RECORD,BASIN_ROOM } from '../src/world/expedition-pier-settling-basin';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});
const gallery=EXPEDITION.find(r=>r.id===SPILLWAY_ROOM)!;
const basin=EXPEDITION.find(r=>r.id===BASIN_ROOM)!;
const tower=EXPEDITION.find(r=>r.id==='h_tower')!;

function fixture(save=newSave(),room=SPILLWAY_ROOM,px=84.5,py=7.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE,y=()=>p.player.cy/TILE;
  const hits:Array<{room:string, x:number, y:number, air:number}>=[];
  const damage=p.damage.bind(p);
  vi.spyOn(p,'damage').mockImplementation((n,from,force)=>{
    hits.push({room:p.def.id,x:x(),y:y(),air:p.player.air});damage(n,from,force);
  });
  const status=()=>p.def.id+' x='+x()+' y='+y()+' feet='+p.player.bottom/TILE+' air='+p.player.air+' hp='+p.hp+' hits='+JSON.stringify(hits);
  let minAir=600, tightest='start';
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();
      if(p.player.air<minAir){minAir=p.player.air;tightest=status();}
    }
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  const at=(tx:number,ty:number,n=225)=>{
    for(let i=0;i<n;i++){
      const dx=tx-x(),dy=ty-y();
      if(Math.abs(dx)<.34&&Math.abs(dy)<.23)return;
      const keys:Action[]=[];
      if(Math.abs(dx)>=.34)keys.push(dx>0?'right':'left');
      if(Math.abs(dy)>=.23)keys.push(dy>0?'down':'up');
      tick(1,...keys);
    }
    throw Error(`No movement to ${tx},${ty}: ${status()}`);
  };
  const headDry=()=>p.map.at(p.player.cx,p.player.y+2)!==T.WATER;
  const air=(tx:number,n=180)=>{
    for(let i=0;i<n;i++){
      if(headDry()&&p.player.air===600) return;
      if(x()<tx-.25)tick(1,'up','right');
      else if(x()>tx+.25)tick(1,'up','left');
      else tick(1,'up');
    }
    throw Error('No air at '+status());
  };
  const flows=()=>p.ents.filter((e):e is Current=>e instanceof Current).map(e=>e.flow);
  return {p,tick,x,y,at,until,air,headDry,flows,recorded,status,minAir:()=>minAir,tightest:()=>tightest};
}
type Swimmer=ReturnType<typeof fixture>;
function enter(j:Swimmer){
  j.until(()=>j.x()<82.6,30,'left');
  j.at(81.85,17.65);
  j.at(75,17.65);j.at(75,29.2);j.at(80.6,29.2);j.air(80.6);
  j.at(80.6,29.2);j.at(75,29.2);
  j.until(()=>j.p.def.id===BASIN_ROOM,70,'down');
}
function amber(j:Swimmer){
  j.at(44.8,14.6);
  j.at(31.2,14.6);
  j.air(31.3);
}
function returnToGallery(j:Swimmer){
  j.at(31.5,11.4);j.at(44.5,11.4);
  j.until(()=>j.p.def.id===SPILLWAY_ROOM,155,'up');
  j.at(75,29.2);j.at(80.6,29.2);j.air(80.6);
  j.at(80.6,29.2);j.at(75,29.2);
  j.at(75,17.65);
  j.at(81.85,17.65);
  j.air(81.85);
}
function reachRecordShelf(j:Swimmer){
  j.at(31.5,11.4);j.at(44.6,11.4);j.at(44.6,31.45);
  j.at(38.8,31.45);j.air(38.8);
  j.at(38.8,31.45);j.at(43.5,31.45);j.at(43.5,45.8);j.at(51.6,45.8);j.air(51.6);
  j.at(51.6,45.8);j.at(40,45.8);j.at(40,49.2);j.at(33.3,49.2);j.at(33.3,64.25);
  j.at(39.6,64.25);j.air(39.6);
  j.until(()=>j.y()<=61.8,80,'up');
  j.tick(16,'right','jump');
  j.until(()=>j.x()>43.1,90,'right');j.tick(20);
  expect(j.p.player.bottom/TILE,j.status()).toBe(62);
}
function returnFromShelf(j:Swimmer){
  j.at(39.6,64.25);
  j.at(33.3,63.75);j.at(33.3,50.2);j.at(40,47.8);j.at(51.6,45.75);j.air(51.6);
  j.at(51.6,45.8);j.at(43.5,45.8);j.at(43.5,31.45);j.at(38.8,31.45);j.air(38.8);
  j.at(38.8,31.45);j.at(44.55,31.45);j.at(44.55,14.6);j.at(31.25,14.6);j.air(31.3);
}

test('100 cutout room, ungated water mouths and physically sealed Tower face match the atlas',()=>{
  expect(checkRoomShape(basin)).toEqual([]);
  expect([basin.x,basin.y,basin.footprint]).toEqual([-14,0,['11','01','01','01']]);
  expect(previewOpenings(gallery,basin,2,2).map(o=>[o.x,o.y,o.gates])).toEqual([[73,33,[]],[74,33,[]],[75,33,[]]]);
  expect(previewOpenings(basin,gallery,1,-1).map(o=>[o.x,o.y,o.gates])).toEqual([[43,-1,[]],[44,-1,[]],[45,-1,[]]]);
  expect(previewOpenings(basin,tower,1,4)).toEqual([]);
  expect(previewOpenings(tower,basin,1,-1)).toEqual([]);
  expect(roomInfos().get(BASIN_ROOM)?.doors.map(d=>d.to)).toEqual([SPILLWAY_ROOM]);
  const map=parseRoom(basin).map;
  for(const b of boundaries(basin))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(map.get(x,y),`${x},${y}`).toBe(y===0&&x>=43&&x<=46?T.WATER:T.SOLID);
  }
  const spill=parseRoom(gallery).map;
  for(let y=18;y<=33;y++)for(let x=73;x<=76;x++)expect(spill.get(x,y)).toBe(T.WATER);
  expect([map.get(49,53),map.get(49,62)]).toEqual([T.SOLID,T.SOLID]);
});

test('native wet route gains air in the amber refuge and returns to Gallery before both latches',()=>{
  const save=newSave();save.abilities.push('swim');
  const j=fixture(save);
  enter(j);amber(j);expect(j.flows()).toEqual([2.6,-2.6]);
  returnToGallery(j);
  expect([j.p.def.id,j.p.hp,j.p.save.deaths],j.status()).toEqual([SPILLWAY_ROOM,5,0]);
  expect(j.p.player.air,j.status()).toBeGreaterThanOrEqual(575);
  expect(j.minAir(),j.tightest()).toBeGreaterThan(90);
  expect(save.flags[BASIN_RECORD]).toBeUndefined();
});

test('the dry ledger grate needs both actual latches, not any guardian count or forged ability',()=>{
  const cases:Array<[Record<string,number>,boolean]>=[
    [{},false],[{[CAISSON_LATCH]:1},false],[{[SPILLWAY_LATCH]:1},false],
    [{[CAISSON_LATCH]:1,[SPILLWAY_LATCH]:1},true],
  ];
  for(const [flags,allowed] of cases){
    const save=newSave();save.flags={...save.flags,...flags};
    save.abilities.push('swim');
    save.bosses=['serpent','dev','nahang','bronze','dark'];
    const j=fixture(save,BASIN_ROOM,45,61.375,false);
    const gate=j.p.ents.find((e):e is Gate=>e instanceof Gate)!;
    expect(gate.flag).toBe(BASIN_GATE);
    expect(gate.solid.active,j.status()).toBe(!allowed);
    j.tick(70,'right');
    expect(j.x(),j.status())[allowed?'toBeGreaterThan':'toBeLessThan'](49);
    expect(Boolean(save.flags[BASIN_RECORD]),j.status()).toBe(allowed);
    expect(save.coins).toBe(0);
  }
  const forged=newSave();forged.flags['ab:swim']=1;forged.flags[CAISSON_LATCH]=forged.flags[SPILLWAY_LATCH]=1;
  const j=fixture(forged,BASIN_ROOM,53.5,61.375,false);
  j.tick(5);
  expect(forged.flags[BASIN_RECORD]).toBeUndefined();
});

test('unsupported and completed historical checkpoint imports cannot manufacture a new record',()=>{
  const save=newSave();save.room=save.saveId=BASIN_ROOM;
  save.flags[CAISSON_LATCH]=1;save.coins=37;
  const recovered=fixture(save,BASIN_ROOM);
  expect([recovered.p.def.id,save.room,save.saveId,save.coins]).toEqual(['l_cave','l_cave','l_cave',37]);
  expect(save.flags[CAISSON_LATCH]).toBe(1);
  save.abilities.push('swim');save.flags[SPILLWAY_LATCH]=1;save.flags['q:flood_record']=2;
  const copy=fixture(save,BASIN_ROOM,53.5,61.375,false);copy.tick(8);
  expect(save.flags[BASIN_RECORD]).toBeUndefined();expect(copy.recorded).toHaveLength(0);
  expect(copy.p.ents.filter(e=>e instanceof FloodRecord)).toHaveLength(1);
  const dry=fixture(save,BASIN_ROOM);dry.tick(3);
  expect([dry.p.def.id,dry.p.player.inWater,dry.p.player.bottom/TILE]).toEqual([BASIN_ROOM,false,9]);
});

test('native dive reaches the physical ledger, commits it once and returns by the actual same shaft',()=>{
  const save=newSave();save.abilities.push('swim');save.flags[CAISSON_LATCH]=save.flags[SPILLWAY_LATCH]=1;
  const j=fixture(save);
  enter(j);amber(j);reachRecordShelf(j);
  expect(save.flags[BASIN_RECORD]).toBeUndefined();
  j.until(()=>Boolean(save.flags[BASIN_RECORD]),105,'right');
  expect(save.flags[BASIN_RECORD]).toBe(1);
  expect(j.recorded).toHaveLength(1);expect(save.coins).toBe(0);
  const persisted=deserialize(j.recorded[0]!)!;
  const reload=fixture(persisted,BASIN_ROOM,53.5,61.375,false);reload.tick(6);
  expect(reload.recorded).toHaveLength(0);expect(reload.p.save.flags[BASIN_RECORD]).toBe(1);
  returnFromShelf(j);returnToGallery(j);
  expect([j.p.def.id,j.p.hp,j.p.save.deaths],j.status()).toEqual([SPILLWAY_ROOM,5,0]);
  expect(j.minAir(),j.tightest()).toBeGreaterThan(90);
});

test('a stale behind-bars position cannot take the ledger and all six wins never open the lower face',()=>{
  const save=newSave();save.abilities.push('swim','dash');save.flags[CAISSON_LATCH]=1;
  save.bosses=['serpent','dev','nahang','bronze','dark','leopard'];
  for(const boss of save.bosses) save.flags['boss:'+boss]=1;
  const stale=fixture(save,BASIN_ROOM,53.5,61.375,false);
  stale.tick(5);
  expect(save.flags[BASIN_RECORD]).toBeUndefined();expect(stale.recorded).toHaveLength(0);
  save.flags[SPILLWAY_LATCH]=1;
  const bottom=fixture(save,BASIN_ROOM,44.8,65.375,false);
  bottom.tick(95,'down');bottom.tick(1,'down','dash');bottom.tick(12,'down');
  expect([bottom.p.def.id,bottom.p.player.bottom/TILE,bottom.p.hp]).toEqual([BASIN_ROOM,66,5]);
  expect(save.flags[BASIN_RECORD]).toBeUndefined();
});
