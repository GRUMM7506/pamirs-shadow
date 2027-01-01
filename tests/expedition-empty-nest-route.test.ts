import './helpers/quiet-passages';
import {EMPTY_NEST_ROOM as ROOM} from '../src/world/empty-nest-route';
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
function floor(j:Walker,f:number){
  expect([foot(j),j.p.hp,j.p.player.onGround],j.status()).toEqual([f,5,true]);
}

function splitWest(j:Walker){
  align(j,45);j.tick(18);floor(j,10);
  align(j,25.5);j.tick(18);floor(j,12);
  jump(j,22,11);
  align(j,13.5);jump(j,10.5,10);
  align(j,9.5);
  for(const f of [13,16,19,22,25,28])drop(j,f);
}
function splitEast(j:Walker){
  align(j,9.5);
  for(const f of [25,22,19,16,13,10])jump(j,9.5,f);
  align(j,39.8);j.tick(18);floor(j,12);
  jump(j,45,10);
  align(j,57.9);jump(j,61.7,8);
  align(j,81.5);floor(j,8);
}
function reachPerch(j:Walker){
  align(j,74.5);floor(j,28);jump(j,70.5,25);
  align(j,67.5);floor(j,25);
  align(j,64.3);jump(j,61,22);
  align(j,50.4);jump(j,46.8,21);
  align(j,20.5);jump(j,20,20);
  for(const f of [17,14,11])jump(j,19.8,f);
  align(j,21.5);floor(j,11);
}

test('real old Split bay leads to the upper twig perch and takes the same dry route home',()=>{
  const s=newSave();s.abilities=['double'];
  const j=fixture(s,'t_split',81.5,7.375,false);j.tick(11);
  splitWest(j);
  j.until(()=>j.p.def.id===ROOM,145,'left');j.tick(14);floor(j,28);
  reachPerch(j);
  align(j,19.85);for(const f of [14,17,20,21])drop(j,f);
  j.until(()=>j.p.def.id==='t_split',640,'right');j.tick(20);floor(j,28);
  splitEast(j);
  expect([j.p.hp,s.abilities,s.coins,s.deaths,s.collected]).toEqual([5,['double'],0,0,[]]);
},100000);

test('old Split roof remains naturally recoverable from the real closed west shutter without Double',()=>{
  const s=newSave(),j=fixture(s,'t_split',81.5,7.375,false);j.tick(11);
  splitWest(j);j.tick(145,'left');j.tick(12);floor(j,28);
  expect([j.p.def.id,j.x()]).toEqual(['t_split',1.3125]);
  splitEast(j);
  expect([j.p.hp,s.coins,s.deaths]).toEqual([5,0,0]);
},85000);
