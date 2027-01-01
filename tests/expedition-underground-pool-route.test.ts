import './helpers/quiet-passages';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { CrystalBug, Fish, Jelly } from '../src/game/entities/enemies';
import { Sign, Upgrade } from '../src/game/entities/items';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { drip, DRIP_ROOM } from '../src/world/expedition-drip';
import { undergroundPool, POOL_LAYOUT, POOL_ROOM } from '../src/world/expedition-underground-pool';
import {FANN_GLASS_ENTRY_GATE} from '../src/world/glass-route';
import { POOL_HEART_KEY } from '../src/world/pool-heart';
import { CAVE_BRACE } from '../src/world/cave-brace';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { EXPEDITION } from '../src/world/expedition';
import { previewOpenings } from '../src/world/preview-passages';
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
function fixture(save=newSave(),room=DRIP_ROOM,px=6.5,py=10.375,checkpoint=true){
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
function eligible(){
  const s=newSave();s.flags[SOGD_PUBLIC]=1;return s;
}
function align(j:Walker,x:number){
  walk(j,x);j.tick(10);
}
function roughWalk(j:Walker,target:number,n=1000){
  const dir=j.x()<target?'right':'left';
  const done=()=>dir==='right'?j.x()>=target:j.x()<=target;
  let stalled=0;
  for(let i=0;i<n&&!done();i++){
    if(stalled>=5&&j.p.player.onGround){
      j.tick(17,dir,'jump');j.tick(8,dir);stalled=0;
    }else{
      const x=j.x();j.tick(1,dir);
      stalled=j.p.player.onGround&&Math.abs(x-j.x())<.03?stalled+1:0;
    }
  }
  expect(done(),j.status()).toBe(true);
}
function enter(j:Walker){
  walk(j,110.8);j.tick(14,'right');
  expect(foot(j),j.status()).toBe(12);
  j.tick(19,'right','jump');j.tick(23);
  expect(foot(j),j.status()).toBe(11);
  j.until(()=>j.p.def.id===POOL_ROOM,90,'right');
  expect(foot(j),j.status()).toBe(11);
}
function overWest(j:Walker,dir:'left'|'right'){
  align(j,dir==='right'?20.28:24.75);
  j.tick(28,dir,'jump');j.tick(22);
  expect(foot(j),j.status()).toBe(11);
}
function overBug(j:Walker,dir:'left'|'right',readVolley=false){
  align(j,dir==='right'?53.2:73.6);
  j.tick(17,dir,'jump');j.tick(23);
  expect(foot(j),j.status()).toBe(10);
  if(dir==='left') {
    // The right-hand boards put us over a beetle which can aim upward.
    // Jump again to let its already-aimed volley pass below our boots.
    if(readVolley){
      const beetle=j.p.ents.find((e):e is CrystalBug=>e instanceof CrystalBug&&!e.dead);
      expect(beetle).toBeDefined();
      if(beetle){
        // Wait on the eastern board to see the real bright tell. Start
        // the already-established return jump as the fan leaves its shell.
        j.until(()=>beetle.windup>0,240);
        j.until(()=>beetle.windup===0,45);
      }
    }
    j.until(()=>j.x()<=66.15,35,'left','jump');
    j.tick(8,'right');j.tick(26);
    expect(foot(j),j.status()).toBe(10);
  } else walk(j,61.9);
  j.tick(26,dir,'jump');j.tick(23);
  expect(foot(j),j.status()).toBe(10);
  if(j.p.ents.some(e=>e instanceof CrystalBug&&!e.dead)){
    j.tick(24,dir,'jump');j.tick(21);
  }
}
function overFord(j:Walker,dir:'left'|'right'){
  align(j,dir==='right'?90.25:94.8);
  j.tick(28,dir,'jump');j.tick(22);
  expect(foot(j),j.status()).toBe(11);
}
function goEast(j:Walker,x=155.5){
  overWest(j,'right');overBug(j,'right');overFord(j,'right');
  roughWalk(j,x);j.tick(10);
  expect(foot(j),j.status()).toBe(11);
}
function goWest(j:Walker,readVolley=false){
  roughWalk(j,99.5);
  overFord(j,'left');overBug(j,'left',readVolley);overWest(j,'left');
  j.until(()=>j.p.def.id===DRIP_ROOM,250,'left');
  expect(foot(j),j.status()).toBe(11);
}
function atSurface(j:Walker):boolean{
  return j.p.map.at(j.p.player.cx,j.p.player.body.y+4)!==T.WATER;
}
function pushToAir(j:Walker,x:number,floor:number){
  j.until(()=>atSurface(j),210,'up');
  const dir=j.x()<x?'right':'left';
  j.tick(15,dir,'jump');
  align(j,x);j.tick(30);
  expect(foot(j),j.status()).toBe(floor);
}
function climbSurface(j:Walker){
  j.until(()=>atSurface(j),260,'up');
  j.tick(18,'up','jump');j.tick(30);
  expect(foot(j),j.status()).toBe(11);
}
function walkUnder(j:Walker,dir:'left'|'right',to:number){
  j.until(()=>dir==='left'?j.x()<=to:j.x()>=to,170,dir,'down');
}

test('108 historical dry passages, native threats and hidden key; live Glass gate is separate and hidden',()=>{
  expect(checkRoomShape(undergroundPool)).toEqual([]);
  expect([undergroundPool.x,undergroundPool.y,undergroundPool.footprint]).toEqual([-6,11,['111111','100001']]);
  for(const openings of [previewOpenings(drip,undergroundPool,4,0),previewOpenings(undergroundPool,drip,-1,0)]){
    expect(openings).toHaveLength(4);
    expect(openings.every(o=>o.gates.length===0&&!o.verticalTravel)).toBe(true);
  }
  const {map,ents}=parseRoom(undergroundPool);
  for(const b of boundaries(undergroundPool))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(map.get(x,y),x+','+y).toBe(((x===0||x===179)&&y>=6&&y<=10||y===33&&x>=163&&x<=166)?T.EMPTY:T.SOLID);
  }
  const live=EXPEDITION.find(r=>r.id===POOL_ROOM)!,glass=EXPEDITION.find(r=>r.id==='k_glass')!;
  expect(glass.secret).toBe(true);
  const liveMap=parseRoom(live).map;
  for(let x=43;x<=46;x++)expect([map.get(x,16),liveMap.get(x,16),liveMap.get(x,15)]).toEqual([T.SOLID,T.EMPTY,T.ONEWAY]);
  expect(live.ents?.filter(e=>e.type==='gate')).toEqual([{type:'gate',x:43,y:16,w:4,h:1,flag:FANN_GLASS_ENTRY_GATE,style:'stone'}]);
  expect(live.ents?.filter(e=>e.type!=='gate')).toEqual(undergroundPool.ents);
  expect(previewOpenings(live,glass,1,1)).toEqual([]);
  const reverse=previewOpenings(glass,live,1,-1);
  expect(reverse).toHaveLength(3);
  expect(reverse.every(o=>o.verticalTravel&&o.gates.length===1&&o.gates[0]===FANN_GLASS_ENTRY_GATE)).toBe(true);
  for(let x=155;x<=167;x++){
    expect([map.get(x,28),map.get(x,29),map.get(x,30)]).toEqual([T.WATER,T.WATER,T.SOLID]);
  }
  expect(ents.filter(e=>e.type==='heart')).toEqual([{type:'heart',x:169,y:25,key:POOL_HEART_KEY,concealed:true}]);
  expect(ents.some(e=>['current','gate','secret'].includes(e.type))).toBe(false);
  expect([map.get(169,24),map.get(169,25),map.get(169,26)]).toEqual([T.FAKE,T.FAKE,T.SOLID]);
  const [fx,fy]=POOL_LAYOUT.fish,[jx,jy]=POOL_LAYOUT.jelly;
  expect([map.get(fx,fy),map.get(jx,jy),map.get(63,14)]).toEqual([T.WATER,T.WATER,T.SOLID]);
});

test('unbraced late bank and the two reciprocals can be used on foot without Swim, Light, or flags',()=>{
  const j=fixture(newSave(),DRIP_ROOM,104.75,11.375,false);
  enter(j);walk(j,6.6);j.tick(10);
  expect(j.p.player.inWater).toBe(false);
  j.until(()=>j.p.def.id===DRIP_ROOM,130,'left');
  expect([foot(j),j.p.hp,j.p.save.flags[CAVE_BRACE],j.p.save.abilities]).toEqual([11,5,undefined,[]]);
});

test('whole no-Swim upper traverse and ordinary west return stay dry and spare the native patrols',()=>{
  const j=fixture(newSave(),DRIP_ROOM,104.75,11.375,false);
  enter(j);goEast(j,172.5);
  expect([j.p.player.inWater,j.p.hp,j.minAir(),j.p.save.deaths]).toEqual([false,5,600,0]);
  expect(j.p.ents.some(e=>e instanceof CrystalBug&&!e.dead)).toBe(true);
  expect(j.p.ents.some(e=>e instanceof Fish&&!e.dead)).toBe(true);
  expect(j.p.ents.some(e=>e instanceof Jelly&&!e.dead)).toBe(true);
  goWest(j);
  expect([j.p.player.inWater,j.p.hp,j.minAir(),j.p.save.deaths,j.p.save.collected,j.wetFrames()],j.status()).toEqual([false,5,600,0,[],0]);
});

test('authored western field bell gives real air between two fish-side wet legs',()=>{
  const s=eligible();s.abilities.push('swim');
  const j=fixture(s,DRIP_ROOM,104.75,11.375,false);
  enter(j);align(j,15.4);
  j.until(()=>j.y()>=24.1,190,'down');
  j.tick(5,'up');walk(j,23.0);j.tick(7);
  pushToAir(j,21.35,22);
  expect([j.p.player.inWater,j.p.hp]).toEqual([false,5]);
  expect(j.p.ents.find((e):e is Sign=>e instanceof Sign&&Math.floor(e.x/TILE)===21)?.show).toBeGreaterThan(.9);
  walk(j,23.35);j.until(()=>j.y()>=24.26,100,'down');
  walk(j,15.45);
  climbSurface(j);
  expect([foot(j),j.p.hp,s.deaths]).toEqual([11,5,0]);
  expect(j.minAir()).toBeGreaterThan(220);
});

test('the real wet eastern route reaches a stable hidden heart jaw and returns without damage',()=>{
  const s=eligible();s.abilities.push('swim');s.flags['design:discover_k_glass']=1;
  const j=fixture(s,DRIP_ROOM,104.75,11.375,false);
  enter(j);goEast(j,155.5);
  j.until(()=>j.y()>=28.4,235,'down');
  walkUnder(j,'right',165.25);
  expect(j.y(),j.status()).toBeGreaterThanOrEqual(28.4);
  expect(foot(j),j.status()).toBeLessThanOrEqual(30);
  pushToAir(j,162.45,26);
  expect(s.collected).not.toContain(POOL_HEART_KEY);
  align(j,163.35);
  j.tick(32,'right','jump');j.tick(24);
  expect([foot(j),j.p.hp,s.deaths]).toEqual([26,5,0]);
  expect(s.collected).toContain(POOL_HEART_KEY);
  expect([s.heartShards,s.maxHp]).toEqual([1,5]);
  expect(deserialize(j.recorded.at(-1)!).collected).toContain(POOL_HEART_KEY);
  walk(j,166.0);j.until(()=>j.y()>=28.4,100,'down');
  walkUnder(j,'left',155.55);
  climbSurface(j);
  expect([foot(j),j.p.hp,s.deaths]).toEqual([11,5,0]);
  expect(j.minAir()).toBeGreaterThan(180);
  goWest(j,true);
  expect([j.p.hp,j.p.save.deaths],j.status()).toEqual([5,0]);
  const old=deserialize(j.recorded.at(-1)!);
  const resumed=fixture(old,POOL_ROOM);
  expect(resumed.p.ents.some(e=>e instanceof Upgrade&&e.key===POOL_HEART_KEY)).toBe(false);
});

test('an archived shard already in the slot does not become a second reward when continuing Pool',()=>{
  const s=newSave();s.room=POOL_ROOM;s.saveId=POOL_ROOM;s.heartShards=2;s.maxHp=6;s.collected=[POOL_HEART_KEY];
  const j=fixture(s,POOL_ROOM);
  expect([foot(j),j.p.hp,s.heartShards,s.maxHp,s.collected]).toEqual([11,6,2,6,[POOL_HEART_KEY]]);
  expect(j.p.ents.some(e=>e instanceof Upgrade&&e.key===POOL_HEART_KEY)).toBe(false);
});
