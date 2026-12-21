import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {deserialize,newSave,serialize} from '../src/game/save';
import {Play} from '../src/game/play';
import {EXPEDITION} from '../src/world/expedition';
import {PAMIR_ROAD_DOOR_RULE,PAMIR_ROAD_SEAMS,pamirRoad} from '../src/world/expedition-pamir-road';
import {PAMIR_ROAD_CACHE} from '../src/world/pamir-road-letter';
import {boundaries,checkRoomShape,parseRoom} from '../src/world/room';
import {Gate,NeonSign} from '../src/game/entities/mech';
import {Wolf} from '../src/game/entities/enemies';
import {T} from '../src/engine/tilemap';
import {previewOpenings} from '../src/world/preview-passages';
import {mask} from './helpers';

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
function fixture(save=newSave(),room='p_road',px=6.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE,y=()=>p.player.cy/TILE;
  let minAir=600,wetFrames=0;
  const damage:Array<[number,number,number]>=[], hurt=p.damage.bind(p);
  vi.spyOn(p,'damage').mockImplementation((n,from,forced)=>{
    damage.push([x(),p.player.bottom/TILE,from/TILE]);
    hurt(n,from,forced);
  });
  const status=()=>p.def.id+' x='+x()+' feet='+p.player.bottom/TILE+' hp='+p.hp+' damage='+JSON.stringify(damage);
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();minAir=Math.min(minAir,p.player.air);if(p.player.inWater)wetFrames++;
    }
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  return {p,tick,x,y,until,recorded,status,minAir:()=>minAir,wetFrames:()=>wetFrames};
}
type Walker=ReturnType<typeof fixture>;

const foot=(j:Walker)=>j.p.player.bottom/TILE;

function walk(j:Walker,target:number,n=400){
  const dir=j.x()<target?'right':'left';
  j.until(()=>dir==='right'?j.x()>=target:j.x()<=target,n,dir);
}
function align(j:Walker,x:number){
  walk(j,x);j.tick(10);
}
function jump(j:Walker,to:number,floor:number,doubleAt=0){
  j.tick(2);
  const close=()=>Math.abs(j.x()-to)<.2;
  for(let i=0;i<55;i++){
    if(i>0&&j.p.player.onGround&&foot(j)===floor&&close()){j.tick(5);return;}
    const steer=close()?[]:j.x()<to?['right' as const]:['left' as const];
    const keys:Action[]=[...steer];
    if(doubleAt ? i<doubleAt-1 || (i>=doubleAt&&i<doubleAt+17) : i<24)keys.push('jump');
    j.tick(1,...keys);
  }
  expect([foot(j),Math.round(j.x())],j.status()).toEqual([floor,Math.round(to)]);
}


function drop(j:Walker,floor:number,frames=50) {
  j.tick(2);
  j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===floor,frames);
}


const prepare=(double=true)=>{
  const save=newSave();
  save.abilities=double?['double']:['dash'];
  save.flags.v_river_crossing=1;
  return save;
};
test('ordinary road precision: first jump misses safely, double climbs, and descent has clear return',()=>{
  const j=fixture(prepare(),'p_road',5.55,23.3125,false);
  j.tick(10);
  align(j,39.75);
  expect(foot(j)).toBe(24);
  j.tick(18,'jump');
  j.tick(34);
  expect(foot(j)).toBe(24);
  jump(j,39.75,19,18);
  jump(j,39.75,15,18);
  jump(j,39.75,11,18);
  align(j,37.5);
  drop(j,15);
  drop(j,19);
  drop(j,24);
  expect(j.p.hp).toBe(5);
});
test('real Tower high approach with double, separate from concealed archive purse',()=>{
  const j=fixture(prepare(),'c_tower',50.75,10.3125,false);
  j.tick(10);
  j.tick(17,'jump');
  j.tick(2);
  j.tick(17,'right','jump');
  j.tick(25);
  expect(j.p.def.id).toBe('c_tower');
  expect(foot(j),j.status()).toBe(5);
  j.until(()=>j.p.def.id==='p_road',100,'right');
  j.tick(15);
  expect(foot(j),j.status()).toBe(24);
  align(j,39.75);
  for(const f of [19,15,11])jump(j,39.75,f,18);
  j.until(()=>j.p.def.id==='p_kishlak',100,'left');
  j.tick(15);
  expect(foot(j),j.status()).toBe(28);
  j.until(()=>j.p.def.id==='p_road',120,'right');
  j.tick(12);
  align(j,37.5);
  for(const f of [15,19,24])drop(j,f);
  expect(j.p.hp,j.status()).toBe(5);
  expect(j.p.save.flags['qi:let_alpinist']).toBeUndefined();
  expect(j.p.save.collected).not.toContain('coins:c_tower:18,13');
  j.until(()=>j.p.def.id==='c_tower',340,'left');
  j.tick(13);
  expect(foot(j),j.status()).toBe(7);
  expect(j.p.save.collected).not.toContain('coins:c_tower:18,13');
});
test('old Tower +20 can still be collected along the original normal jump beneath the new catwalk',()=>{
  const j=fixture(prepare(false),'c_tower',51.0,10.3125,false);
  j.tick(10);
  j.tick(18,'right','jump');
  j.tick(34,'right');
  expect(j.p.save.collected,j.status()).toContain('coins:c_tower:18,13');
  expect(j.p.save.coins).toBe(20);
});
test('Kishlak lower shoulder remains gated without double and fits both directions with it',()=>{
  const fake=prepare(false);
  fake.flags[PAMIR_ROAD_DOOR_RULE]=99;
  const locked=fixture(fake,'p_kishlak',25.6,27.3125,false);
  locked.tick(100,'right');
  expect(locked.status()).toMatch(/^p_kishlak x=28/);
  expect(locked.p.ents.some(e=>e instanceof Gate&&e.flag===PAMIR_ROAD_DOOR_RULE&&e.solid.active)).toBe(true);
  const j=fixture(prepare(),'p_kishlak',25.6,27.3125,false);
  j.until(()=>j.p.def.id==='p_road',90,'right');
  j.tick(20);
  expect(foot(j),j.status()).toBe(11);
  expect(j.x()).toBeGreaterThan(30);
  j.until(()=>j.p.def.id==='p_kishlak',90,'left');
  j.tick(20);
  expect(foot(j),j.status()).toBe(28);
});


test('the low road safely catches both bad timings and offers a broad genuine second-input window',()=>{
  for(const timing of [4,12,16,20,24,36]){
    const j=fixture(prepare(),'p_road',39.75,23.3125,false);
    j.tick(10);
    j.tick(timing-1,'jump');j.tick(1);j.tick(18,'jump');j.tick(45);
    expect([foot(j),j.p.hp,j.p.save.flags['qi:let_alpinist']],timing+': '+j.status())
      .toEqual([timing>=12&&timing<=24?19:24,5,undefined]);
  }
});
test('fake serialized ability flags keep both new Tract exits and Tower arch genuinely solid',()=>{
  const fake=prepare(false);fake.flags[PAMIR_ROAD_DOOR_RULE]=999;
  for(const [room,x,floor,dir] of [['p_road',3.5,24,'left'],['p_road',33.5,11,'left'],['c_tower',55.5,5,'right']] as const){
    const j=fixture(deserialize(serialize(fake)),room,x,floor-.6875,false);
    j.tick(75,dir);
    expect(j.p.ents.filter((e):e is Gate=>e instanceof Gate&&e.flag===PAMIR_ROAD_DOOR_RULE).every(e=>e.solid.active),j.status()).toBe(true);
    expect([j.p.def.id,j.p.hp,j.p.save.abilities,j.p.save.flags[PAMIR_ROAD_DOOR_RULE]],j.status()).toEqual([room,5,['dash'],999]);
  }
});
test('archived Tract checkpoints either retain the lawful route or restore the preceding camp without altering progress',()=>{
  for(const [cross,double,destination,floor] of [[0,false,'v_camp',30],[1,false,'p_kishlak',8],[0,true,'p_road',24]] as const){
    const s=prepare(double);s.flags.v_river_crossing=cross;
    s.flags['qi:let_alpinist']=1;s.flags[PAMIR_ROAD_DOOR_RULE]=5;
    s.room=s.saveId='p_road';s.coins=31;s.collected=['legacy-item',PAMIR_ROAD_CACHE.zone.key];
    s.dropped={room:'c_shrine',x:121,y:88,amount:6};
    const expected={flags:{...s.flags},coins:31,collected:[...s.collected],dropped:{...s.dropped}};
    const j=fixture(deserialize(serialize(s)),'p_road');j.tick(15);
    expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual([destination,floor,5]);
    expect(j.p.save).toMatchObject(expected);
    if(destination==='p_road'){
      j.until(()=>j.p.def.id==='c_tower',140,'left');j.tick(15);
      expect([foot(j),j.p.hp],j.status()).toEqual([7,5]);
    }else{
      const bytes=j.recorded.at(-1)!;
      expect(deserialize(bytes)).toMatchObject({room:destination,saveId:destination,...expected});
    }
  }
});
test('inactive future ice remains capped even with all available movement, and all four adjacent faces match exactly',()=>{
  const s=prepare();s.abilities=['double','dash','wall','swim','light','pogo','hook'];
  s.flags.p_ice=99;s.flags['boss:leopard']=1;
  const j=fixture(s,'p_road',40.52,10.3125,false);
  j.tick(10);j.tick(20,'right','jump');j.tick(2);j.tick(22,'jump');j.tick(22);
  expect(j.p.def.id).toBe('p_road');
  expect(j.p.hp).toBe(5);
  const village=EXPEDITION.find(r=>r.id==='p_kishlak')!,tower=EXPEDITION.find(r=>r.id==='c_tower')!;
  expect(EXPEDITION.some(r=>r.id==='p_ice')).toBe(false);
  expect(checkRoomShape(pamirRoad)).toEqual([]);
  for(const [from,to,i,k,width] of [[tower,pamirRoad,2,0,5],[pamirRoad,tower,-1,1,5],[village,pamirRoad,1,1,4],[pamirRoad,village,0,0,4]] as const){
    const o=previewOpenings(from,to,i,k);
    expect(o).toHaveLength(width);
    expect(o.every(x=>!x.verticalTravel&&x.gates.join(',')===PAMIR_ROAD_DOOR_RULE)).toBe(true);
  }
  for(const b of boundaries(pamirRoad))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(j.p.map.get(x,y),x+','+y).toBe(x===0&&y>=18&&y<=23||x===30&&y>=6&&y<=10?T.EMPTY:T.SOLID);
  }
  const towerMap=parseRoom(tower).map;
  for(let y=6;y<=7;y++)for(let x=53;x<=57;x++)expect(towerMap.get(x,y)).toBe(T.FAKE);
  for(let x=PAMIR_ROAD_SEAMS.ice[0];x<=PAMIR_ROAD_SEAMS.ice[1];x++)for(let y=0;y<=4;y++)
    expect(j.p.map.get(x,y)).toBe(T.SOLID);
});
test('purposeful concealed descent has real dry return; the native wolf is in a separate visible bay',()=>{
  const j=fixture(prepare(),'p_road');j.tick(10);
  align(j,40.6);
  const wolf=j.p.ents.find((e):e is Wolf=>e instanceof Wolf)!;
  expect((wolf.y+wolf.h)/TILE).toBe(27);
  expect(j.p.save.flags['qi:let_alpinist']).toBeUndefined();
  drop(j,28);
  drop(j,32);
  expect(j.p.save.flags['qi:let_alpinist']).toBeUndefined();
  align(j,49.6);
  expect(j.p.save.flags['qi:let_alpinist']).toBe(1);
  expect(j.p.save.collected).toContain(PAMIR_ROAD_CACHE.zone.key);
  expect(foot(j),j.status()).toBe(32);
  align(j,40.6);
  jump(j,40.6,28,18);
  jump(j,40.6,24,18);
  expect(j.p.hp,j.status()).toBe(5);
});


test('from the genuine Tower west apron its three existing gaps still precede the new east threshold',()=>{
  const s=prepare();s.abilities.push('dash');
  const j=fixture(s,'c_tower',2.8,10.3125,false);
  j.tick(10);
  const sign=j.p.ents.find((e):e is NeonSign=>e instanceof NeonSign&&e.word==='ТОК')!;
  align(j,9.5);
  j.until(()=>sign.phase()<10,200);
  j.tick(12,'right');j.tick(25,'right','jump');j.tick(11,'right','dash');
  j.until(()=>j.p.player.onGround&&j.x()>20.65,36,'right');
  j.until(()=>j.x()>22.15,24,'right');
  function next(landing:number){
    j.tick(18,'right','jump');j.tick(1,'right');j.tick(17,'right','jump');
    j.tick(11,'right','dash');
    j.until(()=>j.p.player.onGround&&j.x()>landing,52,'right');
  }
  next(34.0);
  j.until(()=>j.x()>35.1,20,'right');
  next(46);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
  align(j,50.75);
  j.tick(17,'jump');j.tick(2);j.tick(17,'right','jump');j.tick(25);
  j.until(()=>j.p.def.id==='p_road',100,'right');j.tick(20);
  expect([foot(j),j.p.hp,j.p.save.collected.includes('coins:c_tower:18,13')],j.status()).toEqual([24,5,false]);
});
test('the roadside wolf actually winds up and commits without reaching the stone waiting perch',()=>{
  const j=fixture(prepare(),'p_road');j.tick(10);
  align(j,44.5);
  const wolf=j.p.ents.find((e):e is Wolf=>e instanceof Wolf)!;
  j.until(()=>wolf.state===1,200);
  expect(wolf.windup).toBe(18);
  expect(foot(j),j.status()).toBe(24);
  j.until(()=>wolf.state===2,20);
  j.tick(22);
  expect(j.p.hp,j.status()).toBe(5);
  align(j,39.75);
  expect(foot(j),j.status()).toBe(24);
});

test('the old Murghab samovar remains reachable through the split foyer even before Double',()=>{
  const s=prepare(false);
  s.room=s.saveId='p_kishlak';
  const j=fixture(s,'p_kishlak');j.tick(10);
  expect(foot(j),j.status()).toBe(8);
  align(j,28.5);
  j.until(()=>j.p.player.onGround,20);
  expect(foot(j),j.status()).toBe(11);
  drop(j,28,58);
  j.tick(44,'right');
  expect([j.p.def.id,j.p.hp],j.status()).toEqual(['p_kishlak',5]);
  align(j,22.35);jump(j,22.35,26);
  jump(j,24.25,23);jump(j,24.15,20);jump(j,24.15,17);
  jump(j,24.15,14);jump(j,25.25,11);jump(j,25.25,8);
  align(j,17.5);
  expect([foot(j),j.p.hp,j.p.save.abilities],j.status()).toEqual([8,5,['dash']]);
});
