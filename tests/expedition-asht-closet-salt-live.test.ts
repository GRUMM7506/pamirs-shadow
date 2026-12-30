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
function fixture(save=newSave(),room='t_poplars',px=6.5,py=10.375,checkpoint=true){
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

import {Wolf} from '../src/game/entities/enemies';

test('204 protected west shaft from real Closet roof to old bank and back, unchanged live wolf and no abilities',()=>{
 const s=newSave();s.flags['design:discover_a_closet']=1;s.visited=['a_closet','a_salt'];
 const j=fixture(s,'a_closet',14.5,2.375,false);
 const f=()=>j.p.player.bottom/TILE,ground=()=>j.p.player.onGround;
 const fine=(x:number,floor:number)=>{for(let i=0;i<420;i++){if(Math.abs(j.x()-x)<.125&&ground()&&f()===floor){j.tick(4);return;}j.tick(1,...Math.abs(j.x()-x)<.125?[]:[j.x()<x?'right' as const:'left' as const]);}throw Error('fine '+j.status());};
 const jump=(x:number,floor:number)=>{j.tick(2);for(let i=0;i<100;i++){if(i>0&&ground()&&f()===floor&&Math.abs(j.x()-x)<.26){j.tick(5);return;}const keys:Action[]=Math.abs(j.x()-x)<.2?[]:[j.x()<x?'right':'left'];if(i<24)keys.push('jump');j.tick(1,...keys);}throw Error('jump '+j.status());};
 const drop=(floor:number)=>{j.tick(2);j.tick(1,'down','jump');j.until(()=>ground()&&f()===floor,100);};
 j.tick(4);j.until(()=>j.p.def.id==='a_salt',100,'jump');j.tick(70);expect([f(),j.p.hp]).toEqual([49,5]);const w=j.p.ents.find(e=>e instanceof Wolf)!;expect(w.hp).toBe(5);
 fine(18.5,49);fine(5.5,49);for(const h of [46,43,40,37,34,31])jump(5.5,h);fine(8.5,31);
 expect(j.p.hp).toBe(5);expect(w.hp).toBe(5);expect(w.dead).toBe(false);expect(s.collected).toEqual([]);expect(s.flags['lamb:salt']).toBeUndefined();console.info('actual protected bank',j.status(),w.cx/TILE,w.y/TILE);
 jump(13.5,31);fine(17.5,31);jump(22.5,31);fine(21.5,31);jump(25.5,28);
 for(const [x,to] of [[27.5,32.5],[37.5,43.5],[48.5,54.5],[60.5,65.5]]){fine(x,28);jump(to,28);}
 fine(83.5,28);expect(s.flags['lamb:salt']).toBeUndefined();expect(j.p.hp).toBe(5);
 for(const [x,to] of [[65.5,60.5],[54.5,48.5],[43.5,37.5],[31.5,27.5]]){fine(x,28);jump(to,28);}
 j.until(()=>j.x()<=22.5,70,'left');j.until(()=>ground()&&f()===31,90);fine(22.5,31);jump(17.5,31);fine(13.5,31);jump(8.5,31);
 expect(s.flags['lamb:salt']).toBeUndefined();expect(j.p.hp).toBe(5);
 fine(5.5,31);for(const h of [34,37,40,43,46,49])drop(h);fine(14.5,49);
 j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id==='a_closet',90);j.tick(70);
 expect([f(),j.p.hp,s.deaths,s.coins,s.collected,s.abilities]).toEqual([3,5,0,0,[],[]]);
 console.info('actual native wolf-safe return',j.status());
});
