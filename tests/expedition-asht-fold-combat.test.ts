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
function fixture(save=newSave(),room='a_orchard',px=23.5,py=13.375,checkpoint=false){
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





import {ASHT_FOLD_LAYOUT as A} from '../src/world/asht-fold-route';
import {Crook,K,Khurshed,StampedeSheep,TossedSheep} from '../src/game/entities/bosses3';
import {Shockwave} from '../src/game/entities/bosses';
import {Gate} from '../src/game/entities/mech';

function enter(j:Walker){
  align(j,20.5);jump(j,17.5,13);jump(j,16.5,10);
  jump(j,13.5,8);
  j.until(()=>j.p.def.id==='a_fold',220,'left');j.tick(6);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
}

function start(save = newSave()) {
  const j = fixture(save);
  j.tick(10);
  enter(j);
  const b = j.p.ents.find((e):e is Khurshed=>e instanceof Khurshed)!;
  const gate = j.p.ents.find((e):e is Gate=>e instanceof Gate && e.flag==='boss:khurshed')!;
  expect([b.awake,gate.solid.active,j.p.hp]).toEqual([false,false,5]);
  return {...j,b,gate};
}

test('grounded commitment at the marked Fold line wakes Khurshed and locks the real retreat gate, not the porch or landing',()=>{
  const j=start();
  align(j,97.5);
  expect(foot(j)).toBe(13);
  align(j,94.5);
  expect(foot(j)).toBe(15);
  j.tick(75);
  expect([j.b.awake,j.b.touchDamage,j.gate.solid.active,j.p.hp]).toEqual([false,0,false,5]);
  j.tick(30,'left','jump');
  expect([j.b.awake,j.gate.solid.active,j.p.hp]).toEqual([false,false,5]);
  j.until(()=>j.b.awake,80,'left');
  expect(j.x()).toBeLessThanOrEqual(A.wake);
  expect(foot(j)).toBe(A.lane[2]);
  j.tick(2);
  expect([j.p.bossActive,j.gate.solid.active,j.b.touchDamage,j.p.hp]).toEqual([j.b,true,0,5]);
  j.tick(75,'right');
  expect(j.x()).toBeLessThan(A.retreat[0]);
  expect([j.p.def.id,j.p.hp,j.p.save.flags['boss:khurshed']]).toEqual(['a_fold',5,undefined]);
  expect(j.p.save.abilities).toEqual([]);
});

test('authored-only minions and slam are born and expire within the real Fold combat lane',()=>{
  const j=start();
  j.until(()=>j.b.awake,520,'left');
  j.until(()=>j.b.introT===0,260);
  const [l,r]=j.b.foldDeck!;
  const check=(e:{x:number;w:number;dead:boolean})=>{
    if(!e.dead) expect([e.x>=l,e.x+e.w<=r]).toEqual([true,true]);
  };
  // Exercise individual attacks deterministically, independently of selecting them in a genuine fight.
  for(const [attack,Type,ticks] of [[K.whistle,StampedeSheep,220],[K.crook,Crook,170],[K.toss,TossedSheep,140],[K.flop,Shockwave,140]] as const){
    let observed=false;
    j.b.begin(attack);
    for(let i=0;i<ticks;i++){
      j.tick(1);
      for(const e of j.p.ents)if(e instanceof Type){observed=true;check(e);}
      check(j.b);
    }
    expect(observed).toBe(true);
  }
  expect(j.gate.solid.active).toBe(true);
});


test('real damage causes one death at the Fold and respawns at the prior Asht samovar without a fake win',()=>{
  const save=newSave();
  save.room='a_camp';save.saveId='a_camp';
  const j=start(save);
  j.until(()=>j.b.awake,550,'left');
  j.until(()=>j.b.introT===0,260);
  j.until(()=>j.x()*TILE<j.b.cx+TILE,400,'left');
  j.until(()=>j.p.deathT>0,3600);
  expect([j.p.hp,save.deaths,save.flags['boss:khurshed'],save.coins]).toEqual([0,1,undefined,0]);
  j.until(()=>j.p.def.id==='a_camp',120);
  expect([j.p.bossActive,j.p.lockedDoors,j.p.hp,save.room]).toEqual([null,false,5,'a_camp']);
  expect(j.recorded).toHaveLength(1);
});

test('a single ordinary held jump clears the low roll in the authored lane',()=>{
  const j=start();
  j.until(()=>j.b.awake,550,'left');
  align(j,70.4);
  j.until(()=>j.b.introT===0,260);
  j.tick(1);
  expect([j.b.facing,j.p.hp,j.p.save.abilities]).toEqual([1,5,[]]);
  j.b.begin(K.roll);
  j.until(()=>j.b.stateT>=36&&j.p.player.cx-j.b.x-j.b.w<86,80);
  const x0=j.x();
  j.tick(25,'left','jump');
  j.until(()=>j.p.player.onGround,55,'left');
  expect(j.x()).toBeLessThan(x0);
  expect(j.p.player.cx+j.p.player.body.w/2).toBeLessThan(j.b.x);
  expect(j.p.hp).toBe(5);
});
