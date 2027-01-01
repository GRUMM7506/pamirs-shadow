import './helpers/quiet-passages';
import {WILLOW_ROOM as ROOM} from '../src/world/willow-route';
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


function slide(j:Walker,f:number){
  j.tick(3);j.until(()=>j.p.player.onGround&&foot(j)===f,80,'down');
}

test('pre-Albasty dry Oxbow, Willow and the actual Nest perch connect in both directions',()=>{
  const s=newSave();s.abilities=['double'];
  const j=fixture(s,'t_oxbow',104.5,45.375,false);j.tick(11);
  floor(j,46);slide(j,48);
  j.tick(3);j.until(()=>j.p.def.id===ROOM,100,'down');
  j.until(()=>j.p.player.onGround&&foot(j)===3,90);
  for(const f of [6,8,10])slide(j,f);
  align(j,61);j.tick(18);floor(j,13);
  jump(j,64,11);
  j.until(()=>j.p.def.id==='t_nest',250,'right');
  j.tick(20);floor(j,11);align(j,21.5);floor(j,11);
  j.until(()=>j.p.def.id===ROOM,230,'left');
  j.tick(20);floor(j,11);
  align(j,47);j.tick(20);floor(j,13);
  jump(j,42.1,11);align(j,28);jump(j,24.5,10);
  align(j,14.5);
  for(const f of [8,6,3])jump(j,14.5,f);
  j.until(()=>j.p.def.id==='t_oxbow',70,'jump');
  j.until(()=>j.p.player.onGround&&[46,48].includes(foot(j)),100);
  if(foot(j)===48)jump(j,104.5,46);
  floor(j,46);
  expect([j.p.hp,s.abilities,s.flags['boss:albasty'],s.deaths,s.coins,s.collected]).toEqual([5,['double'],undefined,0,0,[]]);
},100000);
