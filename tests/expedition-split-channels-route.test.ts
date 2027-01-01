import './helpers/quiet-passages';
import {MovingPlatform} from '../src/game/entities/mech';
import {SPLIT_LAYOUT as R,SPLIT_ROOM as ROOM} from '../src/world/split-route';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {newSave} from '../src/game/save';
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
function fixture(save=newSave(),room:string=ROOM,px=6.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:(_frames:number,fn:()=>void)=>fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1);
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>{},hintOnce:()=>{}});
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
  return {p,tick,x,until,status};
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
function ride(j:Walker,layout:{x:number}){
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

function atLowerHatch(j:Walker){
  floor(j,8);align(j,64.5);floor(j,8);drop(j,59,300);
  align(j,44.5);floor(j,59);drop(j,82,155);
}

function rideBack(j:Walker,c:typeof R.reedUpper|typeof R.reedLower,x:number,high:number,target:number){
  align(j,x);floor(j,c.y+1);
  const lift=ride(j,c);boardFromCatch(j,lift,c.y,c.y+1);
  j.until(()=>lift.y===high*TILE&&foot(j)===high,620);
  j.until(()=>j.x()<=c.x+.04,35,'left');
  j.until(()=>j.p.player.onGround&&foot(j)===target,62,'left','jump');
}

function oldReedDeck(j:Walker){
  rideBack(j,R.reedLower,47.55,62,59);
  rideBack(j,R.reedUpper,67.55,11,8);
  align(j,54.5);floor(j,8);
}

test('real Reed–Split seam and dry ford return via both native cages with only Double',()=>{
  const s=newSave();s.abilities=['double'];
  const j=fixture(s,'t_reed',55.5,7.375,false);j.tick(12);
  atLowerHatch(j);dropThrough(j,ROOM);j.until(()=>j.p.player.onGround&&foot(j)===3,100);floor(j,3);
  for(const f of [6,8,11,14,17,20,23])drop(j,f);
  align(j,75.5);
  for(const [x,f] of [[72,21],[67.5,21],[64.5,23]] as const){jump(j,x,f);expect(j.p.player.inWater).toBe(false);}
  expect(j.p.player.inWater).toBe(false);
  align(j,74.5);floor(j,23);
  for(const f of [20,17,14,11,8,6,3])jump(j,74.5,f);
  j.until(()=>j.p.def.id==='t_reed',65,'jump');
  j.until(()=>j.p.player.onGround&&foot(j)===82,75);
  oldReedDeck(j);
  expect([s.abilities,s.coins,s.deaths,s.collected]).toEqual([['double'],0,0,[]]);
},130000);

test('without Double, the real Reed shutter closes safely and both cages return with no kit',()=>{
  const s=newSave(),j=fixture(s,'t_reed',55.5,7.375,false);j.tick(12);
  atLowerHatch(j);drop(j,84);
  const b=j.p.player.body;
  expect([j.p.def.id,j.p.map.solidRect(b.x,b.y,b.w,b.h)],j.status()).toEqual(['t_reed',false]);
  jump(j,44.5,82);oldReedDeck(j);
  expect([s.abilities,s.coins,s.deaths,s.collected]).toEqual([[],0,0,[]]);
},100000);
