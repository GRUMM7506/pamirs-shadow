import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Gate } from '../src/game/entities/mech';
import { FloodedHome } from '../src/game/entities/flooded-home';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { EXPEDITION } from '../src/world/expedition';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
import { roomInfos } from '../src/ui/worldmap';
import { KITCHEN_GATE,KITCHEN_GUIDE_ROOM,KITCHEN_ROOM } from '../src/world/expedition-home-kitchen';
import { HOME } from '../src/world/flooded-home';
import { validateWorld } from '../src/world/validator';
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
const bell=EXPEDITION.find(r=>r.id===KITCHEN_GUIDE_ROOM)!;
const kitchen=EXPEDITION.find(r=>r.id===KITCHEN_ROOM)!;

function fixture(save=newSave(),room=KITCHEN_GUIDE_ROOM,px=50.5,py=10.375,checkpoint=true){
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
  return {p,tick,x,y,at,until,air,headDry,recorded,status,minAir:()=>minAir,tightest:()=>tightest};
}
type Swimmer=ReturnType<typeof fixture>;

function bellDeckToMouth(j:Swimmer){
  j.until(()=>j.x()<37.55,120,'left');
  j.tick(16,'left','jump');
  j.until(()=>j.x()<32.25,65,'left');
  j.at(13.65,11.75);
  j.at(13.65,23.85);
  j.at(5.8,23.85);j.air(5.8);
  j.at(5.8,25.25);
}
function enterKitchen(j:Swimmer){
  j.until(()=>j.p.def.id===KITCHEN_ROOM,70,'left');
}
function eastKitchen(j:Swimmer){
  j.at(81.75,9.72);j.air(81.75);
}
function kitchenMiddle(j:Swimmer){
  j.at(81.75,12.9);j.at(72.15,12.9);j.at(71.25,10.35);
  j.at(47.75,10.35,285);j.air(47.75);
}
function reachStove(j:Swimmer){
  j.at(47.75,10.45);j.at(25.2,10.45);
  j.at(25.2,29.8);j.at(16.85,29.8);j.air(16.85);
  j.until(()=>j.y()<27.85,100,'up');
  j.tick(15,'right','jump');
  j.until(()=>j.x()>20.6,68,'right');j.tick(16);
  expect(j.p.player.bottom/TILE,j.status()).toBe(28);
}
function stoveToMiddle(j:Swimmer){
  j.at(16.85,29.8);
  j.at(25.2,29.85);j.at(25.2,16.1);
  j.at(41.8,10.45);j.at(47.75,10.45);j.air(47.75);
}
function middleToBell(j:Swimmer){
  j.at(47.75,10.35);j.at(71.25,10.35,285);
  j.at(72.15,12.9);j.at(81.75,12.9);j.air(81.75);
  j.at(81.75,9.7);j.at(87.3,9.65);j.until(()=>j.p.def.id===KITCHEN_GUIDE_ROOM,55,'right');
  j.at(5.8,25.25);j.air(5.8);
}

test('101 exact quest-gated faces keep every future Kitchen exit solid and the authentic Guide routes unchanged',()=>{
  expect(checkRoomShape(kitchen)).toEqual([]);
  expect([kitchen.x,kitchen.y,kitchen.footprint]).toEqual([-25,-7,['111','101']]);
  const marks=previewOpenings(bell,kitchen,-1,1);
  expect(marks.map(o=>[o.verticalTravel,o.x,o.y,o.gates])).toEqual([23,24,25,26].map(y=>[false,-1,y,[KITCHEN_GATE]]));
  expect(previewOpenings(kitchen,bell,3,0).map(o=>[o.x,o.y,o.gates])).toEqual([6,7,8,9].map(y=>[89,y,[KITCHEN_GATE]]));
  expect(roomInfos().get(KITCHEN_ROOM)?.doors.map(d=>d.to).sort()).toEqual([KITCHEN_GUIDE_ROOM,'l_home_stairs'].sort());
  const map=parseRoom(kitchen).map;
  for(const b of boundaries(kitchen))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(map.get(x,y),`${x},${y}`).toBe((x===89||x===0)&&y>=6&&y<=10?T.WATER:T.SOLID);
  }
  const prior=parseRoom(bell);
  for(let y=23;y<=27;y++)for(let x=0;x<=10;x++)expect(prior.map.get(x,y)).toBe(T.WATER);
  expect([prior.map.get(19,24),prior.map.get(29,42),prior.map.get(14,84)]).toEqual([T.WATER,T.WATER,T.WATER]);
  expect(prior.ents.find(e=>e.flag==='l_guide_done')).toMatchObject({x:42,y:10});
  expect(prior.ents.find(e=>e.type==='floodedHome')).toMatchObject({part:'gulchehra',x:52,y:10});
});

test('without the actual quest, slow movement and Dash do not unlock either face',()=>{
  for(const [room,x,y,dir] of [[KITCHEN_GUIDE_ROOM,3,25.2,'left'],[KITCHEN_ROOM,86,8.85,'right']] as const){
    const save=newSave();save.abilities.push('swim','dash');
    save.flags.l_guide_done=1;save.flags[HOME.kitchen]=1;
    save.flags[KITCHEN_GATE]=-1;
    const j=fixture(save,room,x,y,false);
    expect(j.p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===KITCHEN_GATE)?.solid.active).toBe(true);
    j.tick(38,dir);j.tick(1,dir,'dash');j.tick(19,dir);
    expect(j.p.def.id,j.status()).toBe(room);
    expect(j.p.hp,j.status()).toBe(5);
  }
});

test('actual Bell deck to Kitchen stove and back follows air pockets without touching the main bell flag',()=>{
  const save=newSave();save.abilities.push('swim');save.flags[KITCHEN_GATE]=1;
  const j=fixture(save);
  expect(j.p.player.bottom/TILE).toBe(11);
  bellDeckToMouth(j);enterKitchen(j);
  eastKitchen(j);kitchenMiddle(j);reachStove(j);
  expect(j.p.ents.some(e=>e instanceof FloodedHome&&e.part==='kitchen')).toBe(true);
  expect(j.p.player.inWater,j.status()).toBe(false);
  expect(j.x(),j.status()).toBeGreaterThan(20.6);
  stoveToMiddle(j);middleToBell(j);
  expect([j.p.def.id,j.p.hp,j.p.save.deaths],j.status()).toEqual([KITCHEN_GUIDE_ROOM,5,0]);
  expect(j.minAir(),j.tightest()).toBeGreaterThan(80);
  expect(save.flags.l_guide_done).toBeUndefined();
});

test('valid completed address remains escapable; incompatible imports recover dry with every flag and coin intact',()=>{
  const save=newSave();save.abilities.push('swim');save.flags[KITCHEN_GATE]=2;save.flags[HOME.kitchen]=1;
  save.room=save.saveId=KITCHEN_ROOM;save.coins=63;save.collected.push('coins:retained');
  const valid=fixture(save,KITCHEN_ROOM);
  expect(valid.p.def.id).toBe(KITCHEN_ROOM);
  expect(valid.p.player.bottom/TILE).toBe(8);
  valid.until(()=>valid.x()<82.55,35,'left');valid.at(81.75,9.7);valid.at(87.3,9.65);
  valid.until(()=>valid.p.def.id===KITCHEN_GUIDE_ROOM,55,'right');
  expect([valid.p.hp,save.flags[KITCHEN_GATE],save.flags[HOME.kitchen],save.coins]).toEqual([5,2,1,63]);
  expect(save.collected).toContain('coins:retained');
  expect(deserialize(serialize(save))?.flags[HOME.kitchen]).toBe(1);

  save.flags=Object.fromEntries(Object.entries(save.flags).filter(([key])=>key!==KITCHEN_GATE));
  save.room=save.saveId=KITCHEN_ROOM;
  const stale=fixture(save,KITCHEN_ROOM);
  expect([stale.p.def.id,save.room,save.saveId,stale.p.player.bottom/TILE]).toEqual([KITCHEN_GUIDE_ROOM,KITCHEN_GUIDE_ROOM,KITCHEN_GUIDE_ROOM,11]);
  expect([save.flags[HOME.kitchen],save.flags[KITCHEN_GATE],save.coins]).toEqual([1,undefined,63]);
  save.flags[KITCHEN_GATE]=2;save.abilities=[];save.room=save.saveId=KITCHEN_ROOM;
  const withoutSwim=fixture(save,KITCHEN_ROOM);
  expect([withoutSwim.p.def.id,withoutSwim.p.player.inWater,save.flags[KITCHEN_GATE],save.coins]).toEqual(['l_cave',false,2,63]);
});

test('the Stairs collar shoulders remain physical rock after comparison and a deliberate west Dash',()=>{
  const save=newSave();save.abilities.push('swim','dash');save.flags[KITCHEN_GATE]=1;save.flags[HOME.kitchen]=1;
  const j=fixture(save,KITCHEN_ROOM,12.75,13.15,false);
  j.tick(40,'left');j.tick(1,'left','dash');j.tick(28,'left');
  expect(j.p.def.id,j.status()).toBe(KITCHEN_ROOM);expect(j.p.hp,j.status()).toBe(5);
  for(const y of [4,5,11,12])expect(j.p.map.get(0,y)).toBe(T.SOLID);
});

test('the new return pocket leads safely back up to Gulchehra on the original deck',()=>{
  const save=newSave();save.abilities.push('swim');save.flags[KITCHEN_GATE]=1;
  const j=fixture(save,KITCHEN_GUIDE_ROOM,1.4,25.25,false);
  j.at(5.8,25.25);j.air(5.8);
  j.at(5.8,23.85);j.at(13.65,23.85);
  j.at(13.65,11.75);j.at(31.7,11.65);
  j.air(31.7);
  j.tick(19,'right','jump');
  j.until(()=>j.x()>36.8,75,'right');
  j.until(()=>j.x()>51.2,120,'right');
  j.tick(12);
  expect([j.p.def.id,j.p.player.bottom/TILE,j.p.player.inWater,j.p.hp],j.status()).toEqual([KITCHEN_GUIDE_ROOM,11,false,5]);
  expect(j.minAir(),j.tightest()).toBeGreaterThan(100);
  expect(j.p.ents.find(e=>e instanceof FloodedHome&&e.part==='gulchehra')?.x).toBe(52*TILE);
});

test('a bounded validator sees the real Swim/quest gate and the dry inspection standing tile',()=>{
  const room={...bell,
    // Close unrelated faces in the bounded fixture only. This is not an edit to the main route.
    rows:bell.rows.map((r,y)=>y>=40&&y<=44?r.slice(0,29)+'#'+r.slice(30)
      :y===84?r.slice(0,13)+'####'+r.slice(17):r),
    ents:bell.ents!.filter(e=>e.type!=='gate'||e.flag===KITCHEN_GATE),
  };
  const kitchenOnly={...kitchen,rows:kitchen.rows.map((r,y)=>y>=6&&y<=10?'#'+r.slice(1):r),ents:kitchen.ents!.filter(e=>!(e.type==='gate'&&e.x===0))};
  const blocked=validateWorld([room,kitchenOnly],{start:KITCHEN_GUIDE_ROOM,final:KITCHEN_ROOM});
  expect(blocked.reachableRooms).toBe(1);
  room.ents.push({type:'shrine',x:49,y:10,ability:'swim'});
  let keys:ReadonlySet<string>=new Set();
  const ready=validateWorld([room,kitchenOnly],{start:KITCHEN_GUIDE_ROOM,final:KITCHEN_ROOM,onReach:k=>{keys=k;}});
  expect(ready.errors).toEqual([]);
  expect(ready.reachableRooms).toBe(2);
  expect(keys.has('flag:'+KITCHEN_GATE)).toBe(true);
  expect(keys.has('flag:'+HOME.kitchen)).toBe(true);
});
