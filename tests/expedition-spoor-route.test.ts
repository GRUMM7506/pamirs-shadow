import {SPOOR_ROOM as ROOM} from '../src/world/spoor-route';
import {T} from '../src/engine/tilemap';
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

function floor(j:Walker,f:number){
  expect([foot(j),j.p.hp,j.p.player.onGround],j.status()).toEqual([f,5,true]);
}



test('real Willow shoulder, optional breakable den and ordinary dry return through the same gate',()=>{
  const s=newSave();s.abilities=['double'];
  const j=fixture(s,'t_willow',14.5,24.375,false);j.tick(12);
  align(j,8.5);j.tick(20);floor(j,28);
  j.until(()=>j.p.def.id===ROOM,130,'left');j.tick(16);floor(j,11);
  align(j,53);j.tick(20);floor(j,13);
  jump(j,50,11);align(j,25.5);
  for(const f of [14,17,20,23,26,28]){
    j.tick(3);j.tick(1,'down','jump');
    j.until(()=>j.p.player.onGround&&foot(j)===f,80);
  }
  align(j,13.7);floor(j,28);
  expect([j.p.map.get(12,26),j.p.map.get(12,27)]).toEqual([T.BREAK,T.BREAK]);
  j.tick(1,'attack');
  j.until(()=>j.p.map.get(12,26)===T.EMPTY&&j.p.map.get(12,27)===T.EMPTY,60);
  align(j,8.5);floor(j,28);
  expect(s.collected.some(k=>k.startsWith('wall:t_spoor:12,'))).toBe(true);
  align(j,25.5);
  for(const f of [26,23,20,17,14,11])jump(j,25.5,f);
  align(j,69);j.tick(20);floor(j,13);
  jump(j,74,11);
  j.until(()=>j.p.def.id==='t_willow',160,'right');j.tick(18);floor(j,28);
  align(j,9.4);jump(j,11.7,25);
  expect([s.flags['boss:albasty'],s.abilities,s.coins,s.deaths,j.p.hp]).toEqual([undefined,['double'],0,0,5]);
},105000);

test('without Double the actual Willow-side shutter stays shut and the old shoulder returns',()=>{
  const s=newSave(),j=fixture(s,'t_willow',14.5,24.375,false);j.tick(12);
  align(j,8.5);j.tick(20);floor(j,28);
  j.tick(130,'left');j.tick(12);
  expect([j.p.def.id,j.x(),foot(j),j.p.hp]).toEqual(['t_willow',1.3125,28,5]);
  align(j,9.4);jump(j,11.7,25);
},85000);
