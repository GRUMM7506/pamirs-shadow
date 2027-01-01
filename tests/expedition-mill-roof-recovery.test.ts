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
function fixture(save=newSave(),room:string='v_roof',px=6.5,py=10.375,checkpoint=true){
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
import {Player,WIND_ANCHOR,WIND_LULL,WIND_PEAK} from '../src/game/player';
import {makeMillRoof} from '../src/world/expedition-mill-roof';
import {parseRoom} from '../src/world/room';
import {TestHost} from './helpers';

const recovered=(p:Player)=>p.onGround&&p.bottom===8*TILE&&p.cx>71*TILE;
function wallReturn(p:Player,step:(...keys:Action[])=>void){
  for(let i=0;i<90&&p.cx<70.6*TILE;i++)step('right');
  for(let i=0;i<250&&!recovered(p)&&p.cx<72*TILE;i++){
    if(i%12===11)step('right');
    else step('right','jump');
  }
  for(let i=0;i<68&&!recovered(p);i++)step();
}
const keyset=['dash','wall','swim','pogo'] as const;

test('every Roof catch tile has an actual Wall-only escape to the idle gearbox in all three fixed wind modes',()=>{
  const room=makeMillRoof(true,true);
  for(const g of [WIND_PEAK,WIND_LULL,WIND_LULL*WIND_ANCHOR]){
    for(let col=61;col<=70;col++){
      const {map}=parseRoom(room),p=new Player(),h=new TestHost(map,[...keyset]);
      h.wind=()=>g*(room.wind??0);
      p.place((col+.5)*TILE-p.body.w/2,16*TILE-p.body.h);
      wallReturn(p,(...keys)=>{
        h.input.feed(mask(...keys));p.update(h);
        expect(map.solidRect(p.x,p.y,p.body.w,p.body.h)).toBe(false);
      });
      expect(recovered(p),`column ${col}, wind ${g}: at ${p.cx/TILE}/${p.bottom/TILE}`).toBe(true);
      expect(h.events.filter(e=>['hazard','drown','deep'].includes(e))).toEqual([]);
    }
  }
});

test('the actual reported Roof catch can reach Wheel without net, return and regain the original Ribs',()=>{
  const s=newSave();s.abilities=[...keyset];s.flags.v_upper_lantern=1;
  const j=fixture(s,'v_roof',67.5,15.375,false);j.tick(12);floor(j,16);
  align(j,62.1);jump(j,62.1,13);
  j.tick(8,'jump');j.tick(20,'left','jump');j.tick(40);floor(j,11);
  j.until(()=>j.p.def.id==='l_wheel',590,'left');j.tick(16);floor(j,11);
  align(j,119);floor(j,11);
  j.until(()=>j.p.def.id==='v_roof',300,'right');j.tick(12);floor(j,11);
  align(j,67.5);floor(j,16);
  wallReturn(j.p.player,(...keys)=>j.tick(1,...keys));
  expect(recovered(j.p.player),j.status()).toBe(true);
  align(j,76.8);
  j.tick(31,'right','jump');j.tick(35);floor(j,10);
  j.until(()=>j.p.def.id==='v_ribs',740,'right');j.tick(12);floor(j,28);
  expect([j.p.hp,s.deaths,s.abilities,s.flags['design:net'],s.flags['design:mill']]).toEqual([5,0,[...keyset],undefined,undefined]);
},90000);
