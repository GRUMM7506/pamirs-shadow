import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Gate } from '../src/game/entities/mech';
import { HomeRaft } from '../src/game/entities/flooded-home';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { EXPEDITION } from '../src/world/expedition';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
import { roomInfos } from '../src/ui/worldmap';
import { KITCHEN_GUIDE_ROOM,KITCHEN_ROOM } from '../src/world/expedition-home-kitchen';
import { HOME } from '../src/world/flooded-home';
import { validateWorld } from '../src/world/validator';
import { STAIRS_GATE,STAIRS_LAYOUT,STAIRS_ROOM,makeHomeStairs } from '../src/world/expedition-home-stairs';
import {ASHT_CLOSET_ROOM,ASHT_CLOSET_LAYOUT as CLOSET,ASHT_CLOSET_ENTRY_GATE} from '../src/world/asht-closet-route';
import { LAKE_DOOR_ROOM,LAKE_DOOR_GATE } from '../src/world/lake-door';
import { LINE_ROOM,LINE_HOME_GATE,LINE_LAYOUT } from '../src/world/line-route';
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
const kitchen=EXPEDITION.find(r=>r.id===KITCHEN_ROOM)!;
const stairs=EXPEDITION.find(r=>r.id===STAIRS_ROOM)!;
const R=STAIRS_LAYOUT;

function fixture(save=newSave(),room=KITCHEN_ROOM,px=21.6,py=27.375,checkpoint=false){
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
  const at=(tx:number,ty:number,n=265)=>{
    for(let i=0;i<n;i++){
      const dx=tx-x(),dy=ty-y();
      if(Math.abs(dx)<.40&&Math.abs(dy)<.27)return;
      const keys:Action[]=[];
      if(Math.abs(dx)>=.40)keys.push(dx>0?'right':'left');
      if(Math.abs(dy)>=.27)keys.push(dy>0?'down':'up');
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
  const raft=()=>p.ents.find((e):e is HomeRaft=>e instanceof HomeRaft)!;
  return {p,tick,x,y,at,until,air,headDry,recorded,status,minAir:()=>minAir,tightest:()=>tightest,raft};
}
type Swimmer=ReturnType<typeof fixture>;

function toKitchenAirAndStairs(j:Swimmer){
  j.at(16.85,29.8);j.at(25.2,29.85);j.at(25.2,10.45);
  j.at(15.75,10.45);j.air(15.75);
  j.at(15.75,9.75);j.at(2.2,9.65);
  j.until(()=>j.p.def.id===STAIRS_ROOM,55,'left');
}
function eastAir(j:Swimmer){
  j.at(49.55,9.8);j.air(49.55);
}
function lowerAir(j:Swimmer){
  j.at(49.55,31.05);j.at(40.85,31.05);j.air(40.85);
}
function checkBoard(j:Swimmer){
  expect(j.raft().top/TILE).toBe(R.raft.top);
  expect(j.raft().y).toBe(j.raft().top);
  expect(j.p.player.bottom,j.status()).toBe(j.raft().top);
  expect(j.p.player.inWater,j.status()).toBe(false);
  expect(j.p.player.onGround,j.status()).toBe(true);
}
function toKitchen(j:Swimmer){
  j.until(()=>j.x()>40.65,70,'right');
  j.at(41.05,30.65);j.at(49.55,30.65);
  j.at(49.55,9.8);j.air(49.55);
  j.at(49.55,9.8);j.at(57.7,9.65);
  j.until(()=>j.p.def.id===KITCHEN_ROOM,50,'right');
  j.at(10.55,9.65);j.at(10.65,10.75);j.at(15.75,10.75);j.air(15.75);
}

test('102 preserves old wet/Line/Door collars and the independent hidden Closet roof',()=>{
  expect(checkRoomShape(stairs)).toEqual([]);
  expect([stairs.x,stairs.y,stairs.footprint]).toEqual([-27,-7,['11','01','01']]);
  expect(previewOpenings(stairs,kitchen,2,0).map(o=>[o.x,o.y,o.gates])).toEqual([6,7,8,9].map(y=>[59,y,[STAIRS_GATE]]));
  expect(previewOpenings(kitchen,stairs,-1,0).map(o=>[o.x,o.y,o.gates])).toEqual([6,7,8,9].map(y=>[-1,y,[STAIRS_GATE]]));
  expect(roomInfos().get(STAIRS_ROOM)?.doors.map(d=>d.to).sort()).toEqual([KITCHEN_ROOM,LINE_ROOM,LAKE_DOOR_ROOM,ASHT_CLOSET_ROOM].sort());
  const line=EXPEDITION.find(r=>r.id===LINE_ROOM)!;
  const [l,r,edge]=LINE_LAYOUT.home.home;
  expect(stairs.ents?.filter(e=>e.type==='gate'&&e.flag===LINE_HOME_GATE))
    .toEqual([{type:'gate',x:l,y:edge,w:r-l+1,h:1,flag:LINE_HOME_GATE,style:'stone'}]);
  expect(previewOpenings(stairs,line,1,3).map(o=>o.gates)).toEqual(Array(3).fill([LINE_HOME_GATE]));
  expect(previewOpenings(line,stairs,2,-1).map(o=>o.gates)).toEqual(Array(3).fill([LINE_HOME_GATE]));
  const door=EXPEDITION.find(r=>r.id===LAKE_DOOR_ROOM)!;
  expect(previewOpenings(stairs,door,-1,0).map(o=>o.gates)).toEqual(Array(4).fill([LAKE_DOOR_GATE]));
  expect(previewOpenings(door,stairs,2,1).map(o=>o.gates)).toEqual(Array(4).fill([LAKE_DOOR_GATE]));
  const closet=EXPEDITION.find(r=>r.id===ASHT_CLOSET_ROOM)!;
  expect(closet.secret).toBe(true);
  const [cl,cr,cy]=CLOSET.stairs;
  const [bl,br,by]=CLOSET.bottom;
  expect(stairs.ents?.filter(e=>e.type==='gate'&&e.flag===ASHT_CLOSET_ENTRY_GATE))
    .toEqual([{type:'gate',x:cl,y:cy,w:cr-cl+1,h:1,flag:ASHT_CLOSET_ENTRY_GATE,style:'stone'}]);
  expect(closet.ents?.filter(e=>e.type==='gate'&&e.flag===ASHT_CLOSET_ENTRY_GATE))
    .toEqual([{type:'gate',x:bl,y:by,w:br-bl+1,h:1,flag:ASHT_CLOSET_ENTRY_GATE,style:'stone'}]);
  expect(previewOpenings(stairs,closet,0,-1)).toEqual([]);
  expect(previewOpenings(closet,stairs,1,2).map(o=>o.gates)).toEqual(Array(3).fill([ASHT_CLOSET_ENTRY_GATE]));
  const historical=makeHomeStairs(true,true);
  expect(historical.rows[cy]!.slice(cl,cr+1)).toBe('#'.repeat(cr-cl+1));
  for(let y=8;y<=11;y++)expect(stairs.rows[y]!.slice(11,14)).toEqual(historical.rows[y]!.slice(11,14));
  const map=parseRoom(stairs).map;
  for(const b of boundaries(stairs))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(map.get(x,y),`${x},${y}`).toBe(x===59&&y>=6&&y<=10?T.WATER:(y===edge&&x>=l&&x<=r||x===0&&y>=6&&y<=10||y===cy&&x>=cl&&x<=cr)?T.EMPTY:T.SOLID);
  }
  for(let x=R.raft.x;x<R.raft.x+R.raft.width;x++)for(let y=R.raft.top-2;y<=R.raft.bottom;y++)
    expect([T.WATER,T.EMPTY]).toContain(map.get(x,y));
  expect(map.get(R.rubbing.x,R.raft.top)).toBe(T.EMPTY);
  expect(map.get(R.pin.x,R.pin.y)).toBe(T.WATER);
});

test('both aquatic grilles require the seen flag, not the quest or borrowed future keys',()=>{
  for(const [room,x,dir] of [[KITCHEN_ROOM,2.65,'left'],[STAIRS_ROOM,56.4,'right']] as const){
    const save=newSave();save.abilities.push('swim','dash','light','double','wall');
    save.flags[HOME.quest]=2;save.flags[HOME.raised]=1;save.flags[HOME.rubbing]=1;
    save.flags['design:room']=1;save.flags['design:west']=1;save.flags['boss:bronze']=1;
    save.flags[STAIRS_GATE]=-1;
    const j=fixture(save,room,x,9.6);
    expect(j.p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===STAIRS_GATE)?.solid.active).toBe(true);
    j.tick(31,dir);j.tick(1,dir,'dash');j.tick(20,dir);
    expect(j.p.def.id,j.status()).toBe(room);
    expect(j.p.hp,j.status()).toBe(5);
  }
  const seen=newSave();seen.abilities.push('swim');seen.flags[STAIRS_GATE]=1;
  const j=fixture(seen,KITCHEN_ROOM,2.4,9.45);
  j.until(()=>j.p.def.id===STAIRS_ROOM,50,'left');
  expect(seen.flags[HOME.quest]).toBeUndefined();
});

test('native Kitchen course reaches air and the wet pin, then stands on the actual lifted shutter',()=>{
  const save=newSave();save.abilities.push('swim');save.flags[HOME.quest]=1;save.flags[HOME.kitchen]=1;
  const j=fixture(save);
  toKitchenAirAndStairs(j);eastAir(j);lowerAir(j);
  j.at(39.3,41.75);
  j.until(()=>j.p.player.bottom/TILE===43,70,'down');j.tick(1);
  j.tick(1,'up');
  expect(save.flags[HOME.raised],j.status()).toBe(1);
  j.until(()=>j.raft().y<=j.raft().top+TILE,90);
  expect(j.raft().y).toBeGreaterThan(j.raft().top);
  j.tick(1,'up');
  expect(save.flags[HOME.rubbing]).toBeUndefined();
  j.tick(17);
  checkBoard(j);
  j.until(()=>j.x()<38.1,25,'left');j.tick(8);
  j.tick(1,'up');
  expect(save.flags[HOME.rubbing],j.status()).toBe(1);
  expect(save.flags['design:room']).toBeUndefined();expect(save.flags['design:west']).toBeUndefined();
  toKitchen(j);
  expect([j.p.def.id,j.p.hp,j.p.save.deaths],j.status()).toEqual([KITCHEN_ROOM,5,0]);
  expect(j.minAir(),j.tightest()).toBeGreaterThan(75);
});

test('a saved settled shutter can be boarded from the broken tread after missing its rise',()=>{
  const save=newSave();save.abilities.push('swim');save.flags[HOME.quest]=1;save.flags[HOME.kitchen]=1;save.flags[HOME.raised]=1;
  const reloaded=deserialize(serialize(save))!;
  const j=fixture(reloaded,STAIRS_ROOM,43.6,28.375);
  j.tick(6);
  expect([j.p.player.bottom/TILE,j.raft().y/TILE,j.p.player.onGround]).toEqual([29,27,true]);
  j.tick(23,'left','jump');
  j.until(()=>j.x()<37.7,39,'left');j.tick(26);
  checkBoard(j);
  j.tick(1,'up');
  expect(reloaded.flags[HOME.rubbing],j.status()).toBe(1);
});

test('a full old ability loadout cannot read a grounded rubbing without support below the mark',()=>{
  const save=newSave();save.abilities.push('swim','dash','double','wall','light','hook','pogo');
  save.flags[HOME.quest]=1;save.flags[HOME.kitchen]=1;save.flags['boss:bronze']=1;
  save.flags['design:room']=1;save.flags['design:west']=1;
  const j=fixture(save,STAIRS_ROOM,43.5,28.375);
  j.tick(7);j.tick(15,'left','jump');j.tick(1,'left','up');j.tick(1,'left','jump');
  j.tick(13,'left');j.tick(1,'left','dash');j.tick(20,'up');
  expect(j.p.def.id).toBe(STAIRS_ROOM);expect(j.p.hp).toBe(5);
  expect(j.raft().y/TILE).toBe(R.raft.bottom);
  expect(save.flags[HOME.rubbing]).toBeUndefined();
});

test('incompatible old checkpoints move to dry addresses and keep old rubbing, funds and evidence',()=>{
  const save=newSave();save.abilities.push('swim');save.room=save.saveId=STAIRS_ROOM;
  save.flags[HOME.quest]=1;save.flags[HOME.raised]=1;save.flags[HOME.rubbing]=1;save.coins=21;
  const qless=fixture(save,STAIRS_ROOM,0,0,true);
  expect([qless.p.def.id,qless.p.player.inWater,save.coins]).toEqual([KITCHEN_ROOM,false,21]);
  expect(save.flags[HOME.rubbing]).toBe(1);
  save.room=save.saveId=STAIRS_ROOM;save.flags[HOME.quest]=0;save.flags[HOME.kitchen]=1;
  const guide=fixture(save,STAIRS_ROOM,0,0,true);
  expect([guide.p.def.id,guide.p.player.inWater,save.coins]).toEqual([KITCHEN_GUIDE_ROOM,false,21]);
  save.room=save.saveId=STAIRS_ROOM;save.flags[HOME.quest]=2;save.abilities=[];
  const cave=fixture(save,STAIRS_ROOM,0,0,true);
  expect([cave.p.def.id,cave.p.player.inWater,save.flags[HOME.rubbing],save.coins]).toEqual(['l_cave',false,1,21]);
});

test('an early swimmer outside the board can breathe and jump on after it settles',()=>{
  const save=newSave();save.abilities.push('swim');save.flags[HOME.quest]=1;save.flags[HOME.kitchen]=1;
  const j=fixture(save,STAIRS_ROOM,41.7,42.325);
  j.tick(2);j.tick(1,'up');
  j.until(()=>j.x()<38.8,40,'left');
  expect(j.p.player.y,j.status()).toBeGreaterThan(j.raft().y+j.raft().h);
  expect(j.p.hp).toBe(5);
  j.tick(80);
  expect(save.flags[HOME.raised],j.status()).toBe(1);
  expect(j.raft().y).toBe(j.raft().top);
  expect(j.p.player.bottom/TILE,j.status()).toBeGreaterThan(39);
  expect(save.flags[HOME.rubbing]).toBeUndefined();
  j.at(41.2,30.65);j.air(41.2);
  j.until(()=>j.y()<28.7,85,'up');j.tick(14,'right','jump');
  j.until(()=>j.x()>43.25,40,'right');j.tick(16);
  expect([j.p.player.bottom/TILE,j.p.player.inWater],j.status()).toEqual([29,false]);
  j.at(43.6,28.375);j.tick(12);
  expect(j.p.player.onGround,j.status()).toBe(true);
  j.tick(23,'left','jump');j.until(()=>j.x()<37.7,45,'left');j.tick(26);
  checkBoard(j);
  j.tick(1,'up');
  expect(save.flags[HOME.rubbing],j.status()).toBe(1);
  expect(j.p.hp,j.status()).toBe(5);
});

test('bounded graph validates the actual comparison, wet pin and geometry-supported rubbing',()=>{
  const bell=EXPEDITION.find(r=>r.id===KITCHEN_GUIDE_ROOM)!;
  const guide={...bell,
    rows:bell.rows.map((r,y)=>y>=40&&y<=44?r.slice(0,29)+'#'+r.slice(30)
      :y===84?r.slice(0,13)+'####'+r.slice(17):r),
    ents:[...bell.ents!.filter(e=>e.type!=='gate'||e.flag===HOME.quest),{type:'shrine',x:49,y:10,ability:'swim'}],
  };
  let keys:ReadonlySet<string>=new Set();
  const historicalStairs=makeHomeStairs(true,false);
  const ready=validateWorld([guide,kitchen,historicalStairs],{start:KITCHEN_GUIDE_ROOM,final:STAIRS_ROOM,onReach:k=>{keys=k;}});
  expect(ready.errors).toEqual([]);
  expect(ready.reachableRooms).toBe(3);
  for(const key of [HOME.quest,HOME.kitchen,HOME.raised,HOME.rubbing])expect(keys.has('flag:'+key),key).toBe(true);
  expect(keys.has('flag:design:room')).toBe(false);
  expect(keys.has('flag:design:west')).toBe(false);
});
