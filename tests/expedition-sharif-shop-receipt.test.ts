import { expect,test,vi } from 'vitest';
import { MOVE,TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { Gate } from '../src/game/entities/mech';
import { deserialize,newSave,serialize } from '../src/game/save';
import { SHARIF_SHOP_OPEN,sharifShopCrossedBranch,sharifShopOpened,sharifShopPairLinked } from '../src/story/expedition-sharif-shop-receipt';
import { SHARIF_ARCH_ROOM } from '../src/world/sharif-arch-route';
import { SHARIF_SHOP_LAYOUT as L,SHARIF_SHOP_ROOM } from '../src/world/sharif-shop-route';
import { getRoom } from '../src/world/world';
import { previewOpenings } from '../src/world/preview-passages';
import { FANN_TRAIL as F } from '../src/world/fann-trail';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

const arch=SHARIF_ARCH_ROOM,shop=SHARIF_SHOP_ROOM;
const bodyAt=(x:number,floor:number)=>({x:x*TILE-MOVE.hitboxW/2,y:floor*TILE-MOVE.hitboxH});
const opened=(s:ReturnType<typeof newSave>)=>sharifShopOpened(s.flags);
function play(save=newSave(), room=arch,position:ReturnType<typeof bodyAt>|'save'=bodyAt(126.5,28)){
  const input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  save.flags[SOGD_PUBLIC]=1;save.flags[F.quest]=1;save.flags[F.chalk]=1;save.flags[F.rim]=1;
  const p=new Play(game,save,-1),vault:{state:string; where:string}[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>vault.push({state:serialize(save),where:p.def.id}),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,position);
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const status=()=>[p.def.id,x(),feet(),p.hp,p.player.state].join(' / ');
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}
  };
  const until=(done:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!done();i++)tick(1,...keys);
    expect(done(),status()).toBe(true);
  };
  const receiptWrites=()=>vault.filter(({state})=>opened(deserialize(state))).map(({state,where})=>({save:deserialize(state),where}));
  const gate=(flag:string)=>{
    const ent=p.ents.find(e=>e instanceof Gate&&e.flag===flag);
    expect(ent).toBeInstanceOf(Gate);
    return ent as Gate;
  };
  const walk=(target:number)=>{
    const right=x()<target;
    until(()=>right?x()>=target:x()<=target,420,right?'right':'left');
  };
  return {p,save,tick,until,x,feet,status,receiptWrites,gate,walk};
}
function noOtherWork(s:ReturnType<typeof newSave>){
  for(const key of ['fj_sharif_map','fj_sharif_fixed','fj_sharif_call','fj_sharif_tested'])
    expect(s.flags[key],key).toBeUndefined();
  expect([s.coins,s.deaths]).toEqual([0,0]);
}

test('literal native east threshold records after actual arrival, preserves owner checkpoint, and returns east without a repeat write',()=>{
  const save=newSave();save.abilities=['double'];save.room=save.saveId=arch;
  const j=play(save);
  expect(j.gate('ab:double').solid.active).toBe(false);
  expect(j.gate(SHARIF_SHOP_OPEN).solid.active).toBe(true);
  j.walk(121.5);
  expect(j.p.def.id).toBe(arch);
  expect(save.flags[SHARIF_SHOP_OPEN]).toBeUndefined();
  j.until(()=>j.p.def.id===shop,40,'left');
  j.tick(10);
  expect([j.feet(),j.p.hp]).toEqual([11,5]);
  expect(j.receiptWrites()).toHaveLength(1);
  expect(j.receiptWrites()[0]).toMatchObject({where:shop,save:{room:arch,saveId:arch,flags:{[SHARIF_SHOP_OPEN]:1}}});
  j.until(()=>!j.gate(SHARIF_SHOP_OPEN).solid.active,40);
  j.until(()=>j.p.def.id===arch,45,'right');
  j.tick(12);
  expect([j.feet(),j.p.hp,j.x()>120]).toEqual([28,5,true]);
  j.until(()=>j.p.def.id===shop,60,'left');j.tick(12);
  expect(j.receiptWrites()).toHaveLength(1);
  noOtherWork(save);
});

test('east remains physically gated without true Double even after opening west and with forged ability flags',()=>{
  const s=newSave();s.abilities=['dash','wall','pogo','hook','light','swim'];
  s.flags['ab:double']=1;s.flags[SHARIF_SHOP_OPEN]=4;
  const outside=play(s);
  expect(outside.gate('ab:double').solid.active).toBe(true);
  outside.tick(130,'left');
  expect([outside.p.def.id,outside.feet(),outside.p.hp,s.flags[SHARIF_SHOP_OPEN]]).toEqual([arch,28,5,4]);
  const inside=play(s,shop,bodyAt(83.5,11));
  expect(inside.gate('ab:double').solid.active).toBe(true);
  inside.tick(130,'right');
  expect([inside.p.def.id,inside.feet(),inside.p.hp,s.flags[SHARIF_SHOP_OPEN]]).toEqual([shop,11,5,4]);
});

test('a genuine archived west receipt works both directions without abilities; negatives and partial repair do not',()=>{
  const s=newSave();s.flags[SHARIF_SHOP_OPEN]=-1;s.flags.fj_sharif_fixed=1;
  s.flags.fj_sharif_heard=1;s.flags.fj_sharif_tested=1;
  const outside=play(s,arch,bodyAt(25.5,28));
  expect(outside.gate(SHARIF_SHOP_OPEN).solid.active).toBe(true);
  outside.tick(135,'right');
  expect([outside.p.def.id,outside.feet(),s.flags[SHARIF_SHOP_OPEN]]).toEqual([arch,28,-1]);
  const inside=play(s,shop,bodyAt(6.5,11));
  expect(inside.gate(SHARIF_SHOP_OPEN).solid.active).toBe(true);
  inside.tick(130,'left');
  expect([inside.p.def.id,inside.feet(),s.flags[SHARIF_SHOP_OPEN]]).toEqual([shop,11,-1]);
  const positive=deserialize(JSON.stringify({...s,flags:{[SHARIF_SHOP_OPEN]:true}}));
  const j=play(positive,arch,bodyAt(25.5,28));
  j.until(()=>!j.gate(SHARIF_SHOP_OPEN).solid.active,40);
  j.until(()=>j.p.def.id===shop,135,'right');j.tick(9);
  expect([j.feet(),j.p.hp]).toEqual([11,5]);
  j.until(()=>j.p.def.id===arch,65,'left');j.tick(12);
  expect([j.feet(),j.p.hp,positive.flags[SHARIF_SHOP_OPEN]]).toEqual([28,5,true]);
  expect(j.receiptWrites()).toHaveLength(0);
});

test('room restore, direct coordinates/keep-velocity, preview and stale visited never write a first entrance',()=>{
  const s=newSave();
  s.abilities=['double'];
  s.flags.fj_sharif_heard=1;s.flags.fj_sharif_fixed=1;s.flags.fj_sharif_tested=1;
  s.room=s.saveId=shop;
  s.visited=[arch,shop];
  const j=play(s,shop,'save');
  expect(opened(s)).toBe(false);
  j.p.loadRoom(shop,bodyAt(88.5,11),true);
  j.tick(10);
  expect(j.gate(SHARIF_SHOP_OPEN).solid.active).toBe(true);
  const a=getRoom(arch)!,b=getRoom(shop)!;
  const east=previewOpenings(a,b,3,1),west=previewOpenings(a,b,1,1);
  expect(east).toHaveLength(4);
  expect(west).toHaveLength(4);
  expect(east.every(m=>m.gates.length===1&&m.gates[0]==='ab:double')).toBe(true);
  expect(west.every(m=>m.gates.length===1&&m.gates[0]===SHARIF_SHOP_OPEN)).toBe(true);
  expect([s.flags[SHARIF_SHOP_OPEN],j.receiptWrites().length]).toEqual([undefined,0]);
});

test('authored planes are exact, full alignment and floor/gate checks reject a mutated half-seam',()=>{
  const a=getRoom(arch)!,b=getRoom(shop)!;
  const go=(room:typeof a,other:typeof b,x:number,px:number,y:number)=>
    sharifShopCrossedBranch(room,other,'l',x*TILE,px*TILE,y*TILE);
  expect(sharifShopPairLinked(a,b,'east')).toBe(true);
  expect(sharifShopPairLinked(a,b,'west')).toBe(true);
  expect(go(a,b,120.1,119.9,27.375)).toBe('east');
  expect(go(a,b,119.8,119.7,27.375)).toBeNull();
  expect(go(a,b,120.1,119.9,22.9)).toBeNull();
  expect(go(a,b,120.1,120.1,27.375)).toBeNull();
  expect(sharifShopPairLinked({...a,id:'spoof'},b,'east')).toBe(false);
  const [x,t]=L.east.shop;
  const rows=[...b.rows];
  rows[t]=rows[t]!.slice(0,x)+'#'+rows[t]!.slice(x+1);
  expect(go(a,{...b,rows},120.1,119.9,27.375)).toBeNull();
  expect(sharifShopPairLinked(a,{...b,ents:b.ents?.filter(e=>e.x!==x||e.y!==t)},'east')).toBe(false);
  for(const fake of [-1,false,0,null,'2',Infinity])expect(sharifShopOpened({[SHARIF_SHOP_OPEN]:fake})).toBe(false);
});
