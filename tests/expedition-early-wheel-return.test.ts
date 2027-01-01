import './helpers/quiet-passages';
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
function fixture(save=newSave(),room:string="v_roof",px=6.5,py=10.375,checkpoint=true){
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
function jump(j:Walker,to:number,targetFloor:number){
  j.tick(2);
  const close=()=>Math.abs(j.x()-to)<.22;
  for(let i=0;i<65;i++){
    if(i>0&&j.p.player.onGround&&foot(j)===targetFloor&&close()){j.tick(5);return;}
    const keys:Action[]=close()?[]:j.x()<to?['right']:['left'];
    if(i<24)keys.push('jump');
    j.tick(1,...keys);
  }
  expect([foot(j),Math.round(j.x())],j.status()).toEqual([targetFloor,Math.round(to)]);
}

function floor(j:Walker,f:number){
  expect([foot(j),j.p.hp,j.p.player.onGround],j.status()).toEqual([f,5,true]);
}

test('east Wheel is not an independent trap before net, drive or Double',()=>{
  const s=newSave();s.flags.v_upper_lantern=1;s.abilities=['wall','dash','pogo','swim'];
  const j=fixture(s,'v_roof',6.5,10.375,false);
  j.tick(30);floor(j,11);
  j.until(()=>j.p.def.id==='l_wheel',120,'left');j.tick(24);floor(j,11);
  align(j,104.5);floor(j,11);
  j.until(()=>j.p.def.id==='v_roof',500,'right');j.tick(27);floor(j,11);
  expect([s.flags['design:net'],s.flags['design:mill'],s.deaths,j.p.player.inWater]).toEqual([undefined,undefined,0,false]);
},85000);

test('deeper Wheel rough tie can also return to Roof without Double or either actuator',()=>{
  const s=newSave();s.flags.v_upper_lantern=1;s.abilities=['wall','dash','pogo','swim'];
  const j=fixture(s,'v_roof',6.5,10.375,false);
  j.tick(30);j.until(()=>j.p.def.id==='l_wheel',120,'left');j.tick(24);
  align(j,86.5);floor(j,16);
  jump(j,86.5,13);
  jump(j,90.1,11);
  j.until(()=>j.p.def.id==='v_roof',620,'right');j.tick(27);floor(j,11);
  expect([s.flags['design:net'],s.flags['design:mill'],s.deaths,j.p.player.inWater]).toEqual([undefined,undefined,0,false]);
},85000);
