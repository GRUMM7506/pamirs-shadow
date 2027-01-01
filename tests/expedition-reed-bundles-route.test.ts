import './helpers/quiet-passages';
import {MovingPlatform} from '../src/game/entities/mech';
import {ReedBundle} from '../src/game/entities/reed-bundle';
import {REED_LAYOUT as R,REED_ROOM as ROOM} from '../src/world/reed-bundles-route';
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
function intoReeds(j:Walker){
  floor(j,11);align(j,14.5);floor(j,11);
  drop(j,48,250);dropThrough(j,ROOM);floor(j,3);
  for(const f of [6,8])drop(j,f);
}

function backToBasket(j:Walker){
  align(j,14.5);jump(j,14.5,6);jump(j,14.5,3);
  j.until(()=>j.p.def.id==='t_basket',60,'jump');j.tick(16);floor(j,48);
}

function oldPostDeck(j:Walker){
  align(j,17.55);floor(j,48);
  const cage=ride(j,R.basketCabin);boardFromCatch(j,cage,47,48);
  j.until(()=>cage.y===14*TILE&&foot(j)===14,550);
  j.until(()=>j.x()<=17.04,34,'left');
  j.until(()=>j.p.player.onGround&&foot(j)===11,55,'left','jump');
  align(j,11.5);floor(j,11);
}

function bundle(j:Walker,kind:'heavy'|'light'){
  const e=j.p.ents.find((e):e is ReedBundle=>e instanceof ReedBundle&&e.kind===kind);
  expect(e).toBeDefined();return e!;
}

test('missing Double leaves a real dry Basket f50 catch and ordinary cage route to the old traverse',()=>{
  const s=newSave(),j=fixture(s,'t_basket',11.5,10.375,false);j.tick(10);
  align(j,14.5);floor(j,11);drop(j,48,250);drop(j,50);
  const b=j.p.player.body;
  expect([j.p.def.id,j.p.map.solidRect(b.x,b.y,b.w,b.h)],j.status()).toEqual(['t_basket',false]);
  jump(j,14.5,48);oldPostDeck(j);
  expect([s.abilities,s.deaths,s.coins,s.collected]).toEqual([[],0,0,[]]);
},95000);

test('real Double seam, physical light bundle, inspection board and wet-side fallback all return to Post Basket',()=>{
  const s=newSave();s.abilities=['double'];
  const j=fixture(s,'t_basket',11.5,10.375,false);j.tick(10);
  intoReeds(j);
  const light=bundle(j,'light'),heavy=bundle(j,'heavy');
  align(j,21.26);floor(j,8);
  j.until(()=>j.x()>=24.3,40,'right','jump');
  j.until(()=>heavy.contactTicks===1,52,'jump');
  j.tick(1,'right');j.tick(1,'right','jump');
  j.until(()=>j.x()>=30.25,47,'right','jump');
  j.until(()=>j.p.player.onGround&&j.p.player.bottom===light.top+2,76);
  expect([heavy.released,j.p.player.inWater],j.status()).toEqual([0,false]);
  j.tick(20,'right','jump');j.tick(1,'right');j.tick(1,'right','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===8&&j.x()>37,80,'right','jump');
  align(j,50.25);floor(j,8);drop(j,14,155);
  align(j,46.3);floor(j,14);expect(j.p.player.inWater).toBe(false);
  align(j,22.55);floor(j,14);jump(j,22.55,11);jump(j,20,8);
  backToBasket(j);oldPostDeck(j);
  expect([s.abilities,s.deaths,s.coins,s.collected]).toEqual([['double'],0,0,[]]);
},130000);

test('the heavier physical binding releases on real native landing and allows the lower dry drawing and a full return',()=>{
  const s=newSave();s.abilities=['double'];
  const j=fixture(s,'t_basket',11.5,10.375,false);j.tick(10);
  intoReeds(j);const heavy=bundle(j,'heavy');
  align(j,18.8);walk(j,20.9);
  j.until(()=>j.x()>=24.7,45,'right','jump');j.tick(10);
  j.until(()=>heavy.released===1,90);
  j.until(()=>j.p.player.onGround&&foot(j)===14,105);
  expect(j.p.player.inWater,j.status()).toBe(true);
  align(j,46.3);floor(j,14);
  expect(j.p.player.inWater).toBe(false);
  align(j,22.55);floor(j,14);jump(j,22.55,11);jump(j,20,8);
  backToBasket(j);oldPostDeck(j);
  expect([s.abilities,s.deaths,s.coins,s.collected]).toEqual([['double'],0,0,[]]);
},130000);
