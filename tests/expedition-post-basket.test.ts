import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import type { Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import { PostBasket,PostBasketLever } from '../src/game/entities/post-basket';
import type { Play } from '../src/game/play';
import { Player,type Ability } from '../src/game/player';
import { newSave } from '../src/game/save';
import { makePostBasket,POST_BASKET_FLAG,POST_BASKET_LAYOUT as a,POST_BASKET_MASK } from '../src/world/expedition-post-basket';
import { PAMIR_SCREE_GATE } from '../src/world/expedition-pamir-scree';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,TestHost } from './helpers';

vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});
vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn()}}));

type Wins='list'|'flag'|'none';
function setup(abilities:Ability[],wins:Wins='list',saved=false){
  const def=makePostBasket(true),{map}=parseRoom(def),player=new Player(),save=newSave();
  save.abilities=[...abilities];
  if(wins==='list')save.bosses.push('leopard');
  if(wins==='flag')save.flags['boss:leopard']=1;
  if(saved)save.flags[POST_BASKET_FLAG]=1;
  const autosave=vi.fn(),toastMsg=vi.fn(),h=new class extends TestHost{
    override anchors(){return basket.anchor?[{x:basket.cx,y:basket.cy,active:true}]:[];}
  }(map,abilities);
  const ctx={def,map,player,save,input:h.input,ents:[],game:{settings:{lang:'ru'}},autosave,toastMsg} as unknown as Play;
  const basket=new PostBasket(ctx,...a.pull),lever=new PostBasketLever(...a.lever,false);
  ctx.ents=[basket,lever];
  const tick=(frames:number,...keys:Action[])=>{
    for(let i=0;i<frames;i++){
      h.input.feed(mask(...keys));player.update(h);basket.update(ctx);lever.update(ctx);
    }
  };
  const x=()=>player.cx/TILE,f=()=>player.bottom/TILE;
  const stand=(floor:number)=>expect([f(),player.onGround,player.inWater],`x=${x()}`).toEqual([floor,true,false]);
  const walk=(to:number,tol=.22)=>{
    for(let i=0;i<48;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(70,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(8);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  const place=(px:number,floor:number)=>{player.place(px*TILE-player.body.w/2,floor*TILE-player.body.h);tick(5);};
  place(75.5,4);
  return {basket,lever,player,map,save,h,tick,x,f,stand,walk,place,autosave,toastMsg};
}
type J=ReturnType<typeof setup>;

function eastDock(j:J){
  for(const f of [7,10]){j.tick(2,'down','jump');j.tick(25);j.stand(f);}
  j.walk(62.5);j.stand(11);
}

function safeEastReturn(j:J){
  j.walk(58.2);j.stand(14);
  j.tick(36,'jump');j.tick(12);j.stand(12);
  j.tick(6,'jump');j.tick(17,'right','jump');j.tick(23);j.stand(11);
}

test('077 exact boundaries and mapped gate metadata, with no live future cut',()=>{
  for(const [scree,survey] of [[false,false],[true,false],[true,true]]){
    const def=makePostBasket(scree,survey),{map,ents}=parseRoom(def);
    expect([def.x,def.y,def.w,def.h,def.footprint]).toEqual([21,7,3,3,POST_BASKET_MASK]);
    expect(checkRoomShape(def)).toEqual([]);
    const holes=[];
    for(const b of boundaries(def))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)holes.push([x,y]);
    }
    expect(holes).toEqual([
      ...(survey?[6,7,8,9,10].map(y=>[0,y]):[]),
      ...(scree?[73,74,75,76].map(x=>[x,0]):[]),
    ]);
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual([
      ...(scree?[PAMIR_SCREE_GATE]:[]),...(survey?[POST_BASKET_FLAG]:[]),
    ]);
    expect(map.get(38,15)).toBe(T.WATER);
    expect(map.get(38,14)).toBe(T.ONEWAY);
  }
});

test.each<Wins>(['list','flag'])('real Hook, native basket ride, physical dry return and one actual saved latch (%s victory)',wins=>{
  const j=setup(['hook'],wins);
  eastDock(j);j.walk(61.3);j.stand(11);
  expect(j.player.aimAnchor(j.h)?.x).toBe(j.basket.cx);
  j.tick(1,'left','dash');
  expect(j.player.hookTarget?.x).toBe(j.basket.cx);
  for(let i=0;i<52&&j.basket.deck.x===a.basket[0]*TILE;i++)j.tick(1);
  expect(j.f()).toBe(9);
  expect(j.save.flags[POST_BASKET_FLAG]).toBeUndefined();
  const before=j.x();
  j.tick(83);
  expect(j.basket.delivered).toBe(true);
  expect(j.x()).toBeLessThan(before-10);
  j.stand(9);
  for(let i=0;i<16&&j.x()>40.6;i++)j.tick(3,'left');
  j.tick(6);j.stand(9);
  j.tick(5,'jump');j.tick(33,'left','jump');j.tick(25);j.stand(11);
  j.walk(33.5);j.tick(1,'up');j.tick(8);
  expect(j.save.flags[POST_BASKET_FLAG]).toBe(1);
  j.tick(1,'up');j.tick(8);
  expect(j.autosave).toHaveBeenCalledOnce();
  expect(j.toastMsg).toHaveBeenCalledWith(expect.stringContaining('пока камень'),'#a8dbc3');
  j.walk(42.5);j.stand(14);safeEastReturn(j);
  j.walk(75.5);j.stand(11);
  for(const f of [10,7,4]){j.tick(39,'jump');j.tick(12);j.stand(f);}
  expect(j.h.events).not.toContain('hazard');
});

test('a miss retries on a dry deck without Hook; unearned and previously saved lever cannot issue a flag again',()=>{
  const j=setup([]);eastDock(j);
  j.walk(48.5);j.stand(14);
  expect(j.player.aimAnchor(j.h)).toBeNull();
  expect(j.basket.delivered).toBe(false);
  safeEastReturn(j);
  const unearned=setup(['hook'],'list');
  unearned.place(33.5,11);unearned.tick(1,'up');
  expect(unearned.save.flags[POST_BASKET_FLAG]).toBeUndefined();
  expect(unearned.autosave).not.toHaveBeenCalled();
  const saved=setup(['hook'],'flag',true);
  saved.place(33.5,11);saved.tick(1,'up');saved.tick(12);
  expect(saved.save.flags[POST_BASKET_FLAG]).toBe(1);
  expect(saved.autosave).not.toHaveBeenCalled();
  expect(saved.basket.delivered).toBe(false);
});

test('Hook contact alone cannot start the postal run without a genuine Leopard victory',()=>{
  const j=setup(['hook'],'none');
  eastDock(j);j.walk(61.3);j.stand(11);
  j.tick(1,'left','dash');j.tick(60);
  expect(j.h.events).toContain('hook');
  expect(j.basket.deck.x).toBe(a.basket[0]*TILE);
  expect(j.basket.delivered).toBe(false);
  expect(j.save.flags[POST_BASKET_FLAG]).toBeUndefined();
  expect(j.autosave).not.toHaveBeenCalled();
});

test('the validator verifies real carry from the reachable deck, not just a reachable lever',async()=>{
  const {validateWorld}=await import('../src/world/validator');
  const r=makePostBasket();
  // Isolate the same authored room geometry: the upstream proof sources
  // stand beside the true starting dock in this room-only validator fixture.
  const tiny=(boss:boolean,moveRing=false)=>({...r,ents:[
    ...r.ents!.map(e=>moveRing&&e.type==='postBasket'?{...e,x:70,y:5}:e),
    {type:'shrine',x:80,y:10,ability:'hook'},
    ...(boss?[{type:'lever',x:81,y:10,flag:'boss:leopard'}]:[]),
  ]});
  const yes=validateWorld([tiny(true)]);
  expect(yes.errors).toEqual([]);
  expect(yes.order).toContain('flag:design:post (t_basket)');
  for(const variant of [tiny(false),tiny(true,true)]){
    const no=validateWorld([variant]);
    expect(no.reachableRooms).toBe(1);
    expect(no.order).not.toContain('flag:design:post (t_basket)');
    expect(no.errors).toContain('Ключ недостижим: flag:design:post в t_basket');
  }
});
