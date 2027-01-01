import './helpers/quiet-passages';
import {T} from '../src/engine/tilemap';
import {MovingPlatform} from '../src/game/entities/mech';
import {makeFlume} from '../src/world/expedition-flume';
import {makeCloudWheel,CLOUD_WHEEL_LAYOUT as W,CLOUD_WHEEL_ROOM as WHEEL} from '../src/world/expedition-cloud-wheel';
import {FLUME_ROOM as ROOM,FLUME_LAYOUT as F,FLUME_DRIVE_FLAG as DRIVE,FLUME_SHORE_GATE,FLUME_SLUICE_GATE,FLUME_STORE_GATE,FLUME_WHEEL_GATE,isAuthoredFlume} from '../src/world/flume-route';
import {boundaries,parseRoom} from '../src/world/room';
import {getRoom} from '../src/world/world';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {newSave,serialize} from '../src/game/save';
import {Play} from '../src/game/play';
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
function fixture(save=newSave(),room='l_wheel',px=6.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:(_frames:number,fn:()=>void)=>fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE;
  const damage:Array<[number,number,number]>=[], hurt=p.damage.bind(p);
  vi.spyOn(p,'damage').mockImplementation((n,from,forced)=>{
    damage.push([x(),p.player.bottom/TILE,from/TILE]);
    hurt(n,from,forced);
  });
  const status=()=>p.def.id+' x='+x()+' feet='+p.player.bottom/TILE+' hp='+p.hp+' damage='+JSON.stringify(damage);
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();
    }
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  return {p,tick,x,until,recorded,status};
}
type Walker=ReturnType<typeof fixture>;

const foot=(j:Walker)=>j.p.player.bottom/TILE;

function walk(j:Walker,target:number,n=650){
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







function drop(j:Walker,f:number,n=90){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===f,n);
}
function dropThrough(j:Walker,room:string){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id===room,90);j.tick(10);
}
function floor(j:Walker,f:number){
  expect([foot(j),j.p.hp,j.p.player.onGround],j.status()).toEqual([f,5,true]);
}
function ride(j:Walker,layout:typeof F.upper|typeof F.lower){
  const p=j.p.ents.find((e):e is MovingPlatform=>e instanceof MovingPlatform&&e.ox/TILE===layout.x);
  expect(p).toBeDefined();return p!;
}

function boardFromCatch(j:Walker,c:MovingPlatform,low:number,f:number){
  const riders=()=>j.p.player.onGround&&foot(j)===c.y/TILE;
  if(riders())return;
  j.until(()=>riders()||j.p.player.onGround&&foot(j)===f&&c.y/TILE>low-1,710);
  if(!riders()){
    j.tick(29,'jump');j.until(riders,80);
  }
}
function toWheelMouth(j:Walker){
  align(j,19.5);drop(j,80,280);
  align(j,30.4);floor(j,82);jump(j,33.5,81);
  align(j,55.9);floor(j,83);jump(j,59.4,82);
  align(j,74.5);floor(j,83);
}
function fromUpperCage(j:Walker){
  j.until(()=>j.p.player.onGround&&(foot(j)===F.upper.y||foot(j)===F.upperCatch),1060);
  if(foot(j)===F.upper.y){
    j.until(()=>j.x()>17.8,125,'right');j.tick(10);
  }else{
    align(j,15.85);jump(j,19,57);
  }
  floor(j,57);
}

test('Wheel dry stop leads to real shaft, both supported galleries and an ordinary reciprocal return',()=>{
  const s=newSave();s.flags[DRIVE]=1;
  const j=fixture(s,WHEEL,31.5,10.375,false);j.tick(10);
  toWheelMouth(j);dropThrough(j,ROOM);floor(j,2);
  const upper=ride(j,F.upper);
  j.tick(2);j.tick(1,'down','jump');
  fromUpperCage(j);
  align(j,17.45);floor(j,57);
  j.until(()=>upper.y/TILE>=56.625,650);
  j.until(()=>j.x()<15.9,45,'left');j.tick(12);
  boardFromCatch(j,upper,57,58);
  j.until(()=>upper.y===5*TILE&&foot(j)===5,650);
  align(j,14.5);jump(j,14.5,2);j.until(()=>j.p.def.id===WHEEL,55,'jump');j.tick(64);
  floor(j,83);
  expect([j.p.def.id,s.coins,s.abilities,s.collected,s.deaths],j.status()).toEqual([WHEEL,0,[],[],0]);
},95000);

test('native Store seam, safe lower carrier and real Sluice stair do not require Grip or a timed middle stop',()=>{
  const s=newSave();s.flags.mill_return=1;s.abilities=['double','swim'];
  const j=fixture(s,'v_mill_store',5.5,10.375,false);j.tick(10);
  j.until(()=>j.p.def.id===ROOM,90,'left');j.tick(10);floor(j,113);
  align(j,96.25);floor(j,113);
  align(j,84.8);floor(j,115);jump(j,80.2,113);
  align(j,74.65);
  const lower=ride(j,F.lower);j.until(()=>lower.y/TILE>=112.625,660);
  j.until(()=>j.x()<72.8,45,'left');j.tick(10);
  boardFromCatch(j,lower,113,114);
  j.until(()=>lower.y===62*TILE&&foot(j)===62,650);
  jump(j,76,62);
  align(j,82.5);for(const f of [65,68,71,74,77,79])drop(j,f);
  j.until(()=>j.p.def.id==='v_mill_sluice',90,'right');j.tick(10);floor(j,28);
  j.until(()=>j.p.def.id===ROOM,90,'left');j.tick(10);floor(j,79);
  align(j,82.5);for(const f of [77,74,71,68,65,62])jump(j,82.5,f);
  align(j,74.8);jump(j,71.1,61);
  align(j,69.5);j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&[113,114].includes(foot(j)),1060);
  if(foot(j)===114){align(j,72.15);jump(j,75.5,113);}
  else {j.until(()=>j.x()>75.1,100,'right');j.tick(10);}
  align(j,93.35);floor(j,115);jump(j,96.8,113);
  j.until(()=>j.p.def.id==='v_mill_store',220,'right');j.tick(10);floor(j,11);
  expect([s.coins,s.flags.mill_return,s.deaths,s.collected],j.status()).toEqual([0,1,0,[]]);
},105000);

test('Shore roof climb and lower Flume throat cross both ways on the exact old records',()=>{
  const s=newSave();s.flags.v_upper_lantern=1;s.abilities=['swim'];
  const j=fixture(s,'l_shore',44.5,13.375,false);j.tick(10);
  jump(j,44.5,11);jump(j,41.8,8);jump(j,44.5,5);jump(j,44.5,2);
  j.until(()=>j.p.def.id===ROOM,60,'jump');j.tick(20);floor(j,116);
  jump(j,48.6,115);align(j,52.5);floor(j,115);
  align(j,44.5);floor(j,116);dropThrough(j,'l_shore');floor(j,2);
  for(const f of [5])drop(j,f);
  expect([s.flags.v_upper_lantern,s.flags[DRIVE],s.deaths,s.coins,s.collected],j.status()).toEqual([1,undefined,0,0,[]]);
},55000);

test('a blocked Shore hatch has enough headroom after an intentional drop and a dry ordinary exit',()=>{
  const s=newSave();s.abilities=['swim'];
  const j=fixture(s,ROOM,52.5,114.375,false);j.tick(10);
  align(j,44.5);floor(j,116);
  drop(j,118);
  const b=j.p.player.body;
  expect([j.p.def.id,j.p.player.state,s.flags.v_upper_lantern,s.deaths]).toEqual([ROOM,'normal',undefined,0]);
  expect(b.y-F.shoreTread[2]*TILE).toBeGreaterThanOrEqual(12);
  expect(j.p.map.solidRect(b.x,b.y,b.w,b.h)).toBe(false);
  jump(j,44.5,116);jump(j,48.6,115);
  expect([foot(j),j.p.hp,s.deaths,s.coins],j.status()).toEqual([115,5,0,0]);
},55000);

test('four physically owned cuts, exact native gates, dry bellies and no changed original Wheel rail or dock',()=>{
  const room=getRoom(ROOM)!;expect(isAuthoredFlume(room)).toBe(true);
  const {map,ents}=parseRoom(room),closed=parseRoom(makeFlume()).map;
  const flip=(x:number,y:number)=>y===0&&x>=13&&x<=16||y===118&&x>=43&&x<=46||x===89&&y>=74&&y<=78||x===119&&y>=108&&y<=112;
  for(const b of boundaries(room))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe(flip(x,y)?T.EMPTY:T.SOLID);
    expect(closed.get(x,y)).toBe(T.SOLID);
  }
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([
    [13,0,4,1,FLUME_WHEEL_GATE],[119,108,1,5,FLUME_STORE_GATE],[89,74,1,5,FLUME_SLUICE_GATE],[43,118,4,1,FLUME_SHORE_GATE],
  ]);
  expect(ents.filter(e=>e.type==='platform')).toEqual([{type:'platform',...F.upper,suspended:true},{type:'platform',...F.lower,suspended:true}]);
  for(const [x,y] of [F.start,F.shaft])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  for(const [hoist,catchFloor] of [[F.upper,F.upperCatch],[F.lower,F.lowerCatch]] as const){
    for(let x=hoist.x;x<hoist.x+hoist.w;x++){
      for(let y=hoist.y+hoist.dy-1;y<=hoist.y;y++)
        expect(map.get(x,y),x+','+y).toBe(x>=66&&y===61?T.ONEWAY:T.EMPTY);
      expect(map.get(x,catchFloor)).toBe(T.SOLID);
    }
  }
  expect([...map.data].some(t=>t===T.WATER||t===T.SPIKE||t===T.LAVA||t===T.BREAK||t===T.FAKE)).toBe(false);
  const w=parseRoom(makeCloudWheel(true,true,true)),old=parseRoom(makeCloudWheel(true,true));
  for(let x=W.lift.x;x<W.lift.x+W.lift.width;x++)for(let y=0;y<=W.lift.low;y++)expect(w.map.get(x,y)).toBe(old.map.get(x,y));
  for(let x=73;x<=76;x++)expect([w.map.get(x,83),w.map.get(x,84),old.map.get(x,84)]).toEqual([T.ONEWAY,T.EMPTY,T.SOLID]);
  expect(w.ents.filter(e=>e.type==='flumeDrive')).toEqual([{type:'flumeDrive',x:F.drive[0],y:F.drive[1]}]);
  expect([w.map.get(F.drive[0],F.drive[1]),w.map.get(F.drive[0],F.drive[1]+1)]).toEqual([T.EMPTY,T.SOLID]);
});
