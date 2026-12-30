import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { newSave,deserialize,serialize } from '../src/game/save';
import { Gate } from '../src/game/entities/mech';
import { MillHoist,MillTray } from '../src/game/entities/mill';
import { EXPEDITION } from '../src/world/expedition';
import { MILL_STORE_ROOM } from '../src/world/expedition-mill-store';
import { MILL_SLUICE_GATE,MILL_SLUICE_ROOM,MILL_SLUICE_LAYOUT as a,makeMillSluice } from '../src/world/expedition-mill-sluice';
import { previewPassages } from '../src/world/preview-passages';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask } from './helpers';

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

const room=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
const store=room(MILL_STORE_ROOM),sluice=room(MILL_SLUICE_ROOM);

function fixture(save=newSave(),origin=MILL_STORE_ROOM,px=14.5,floor=23){
  const input=new Input(), settings={shake:false,vibrate:false,lang:'ru'};
  const game={input,settings,fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(origin,{x:px*TILE-p.player.body.w/2,y:floor*TILE-p.player.body.h});
  const tick=(frames:number,...actions:Action[])=>{
    for(let i=0;i<frames;i++){input.feed(mask(...actions));p.update();}
  };
  const x=()=>p.player.cx/TILE,f=()=>p.player.bottom/TILE;
  const stand=(feet:number)=>expect([f(),p.player.onGround,p.player.inWater],x()+'/'+p.def.id).toEqual([feet,true,false]);
  const walk=(to:number,tol=.4)=>{
    for(let i=0;i<145;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(64,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(9);
    }
    throw Error('walk '+to+' from '+x()+'/'+f());
  };
  const up=()=>{tick(32,'jump');tick(15);};
  const drop=()=>{tick(1,'down','jump');tick(25);};
  const until=(done:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!done();i++)tick(1,...keys);
    expect(done(),p.def.id+' x='+x()+' f='+f()+' vy='+p.player.body.vy).toBe(true);
  };
  return {tick,stand,walk,up,drop,until,save,p,x,f};
}
type Fixture=ReturnType<typeof fixture>;
const xCenter=14.5;
function riseStore(j:Fixture){
  const hoist=j.p.ents.find(e=>e instanceof MillHoist)!;
  expect(hoist).toBeDefined();
  j.tick(8);j.stand(23);j.walk(xCenter);
  j.up();j.stand(20);
  j.until(()=>j.p.player.onGround&&Math.abs(j.p.player.bottom-hoist.y)<1,265);
  j.until(()=>j.f()<=6.95&&j.p.player.onGround,140);
  j.up();j.stand(4);
}
function useDouble(j:Fixture,...direction:Action[]){
  j.tick(14,'jump',...direction);
  j.tick(1,...direction);
  j.tick(25,'jump',...direction);
  j.tick(24);
}
function pressRoof(j:Fixture){expect(j.f()).toBe(4);useDouble(j);}

test('092 sole matching Double Jump seam at atlas midpoints; no other live rooms or collectible',()=>{
  expect(checkRoomShape(sluice)).toEqual([]);
  expect([sluice.x,sluice.y,sluice.w,sluice.h,sluice.footprint]).toEqual([-1,-14,2,3,['11','11','11']]);
  const frontier=makeMillSluice(),{map,ents}=parseRoom(frontier),holes=[];
  for(const b of boundaries(frontier))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    if(map.get(x,y)!==T.SOLID)holes.push([x,y]);
  }
  expect(holes).toEqual([43,44,45,46].map(x=>[x,50]));
  expect(previewPassages(store,sluice,0,-1)).toEqual([[MILL_SLUICE_GATE],[MILL_SLUICE_GATE],[MILL_SLUICE_GATE]]);
  expect(previewPassages(sluice,store,1,3)).toEqual([[MILL_SLUICE_GATE],[MILL_SLUICE_GATE],[MILL_SLUICE_GATE]]);
  expect(ents.every(e=>['start','gate','platform','sign','hint'].includes(e.type))).toBe(true);
  expect(ents.filter(e=>e.type==='platform')).toEqual([{type:'platform',...a.tray,millTray:true}]);
});

test('092 genuine Store hoist and double-jump through both real gates, dry return and no state granted',()=>{
  const save=newSave();save.abilities=['double'];
  const j=fixture(save),hp=j.p.hp;
  riseStore(j);
  expect(j.p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===MILL_SLUICE_GATE)?.isOpen(j.p)).toBe(true);
  pressRoof(j);
  expect(j.p.def.id).toBe(MILL_SLUICE_ROOM);
  j.stand(48);
  expect(j.p.ents.find(e=>e instanceof Gate)?.isOpen(j.p)).toBe(true);
  j.walk(44.5);j.drop();
  expect(j.p.def.id).toBe(MILL_STORE_ROOM);
  j.until(()=>j.p.player.onGround,30);j.stand(4);
  expect(j.p.hp).toBe(hp);expect(save.flags['qi:mill_flour']).toBeUndefined();
  expect(save.flags.mill_return).toBeUndefined();expect(save.coins).toBe(0);
  expect(save.abilities).toEqual(['double']);
});

test('092 roof gates reject all substitutes and unsupported old Continue preserves progression at Store',()=>{
  const save=newSave();save.abilities=['pogo','wall','swim','dash','hook'];save.coins=42;
  Object.assign(save.flags,{mill_return:1,mill_clutch:1,mill_brake:1,'qi:mill_flour':1,'q:mill_flour':1,'ab:double':1});
  const j=fixture(save);riseStore(j);pressRoof(j);
  expect(j.p.def.id).toBe(MILL_STORE_ROOM);
  expect(j.p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===MILL_SLUICE_GATE)?.isOpen(j.p)).toBe(false);
  const k=fixture(save,MILL_SLUICE_ROOM,44.5,48);
  expect(k.p.ents.find(e=>e instanceof Gate)?.isOpen(k.p)).toBe(false);
  k.tick(8);k.drop();expect(k.p.def.id).toBe(MILL_SLUICE_ROOM);
  const prev=deserialize(serialize(save));prev.room=MILL_SLUICE_ROOM;prev.saveId='old-sl';
  const old=fixture(prev);old.p.loadRoom(MILL_SLUICE_ROOM,'save');
  expect([old.p.def.id,prev.room,prev.saveId]).toEqual([MILL_STORE_ROOM,MILL_STORE_ROOM,'']);
  old.tick(8);old.stand(32);expect(prev.coins).toBe(42);expect(prev.flags['qi:mill_flour']).toBe(1);
  const valid=deserialize(serialize(save));valid.room=MILL_SLUICE_ROOM;valid.abilities.push('double');
  const keep=fixture(valid);keep.p.loadRoom(MILL_SLUICE_ROOM,'save');keep.tick(8);
  expect(keep.p.def.id).toBe(MILL_SLUICE_ROOM);keep.stand(48);
});

test('092 moving native tray carries courier across the bay; failed timing safely dries and the brake shelf returns',()=>{
  const save=newSave();save.abilities=['double'];
  const j=fixture(save);riseStore(j);pressRoof(j);j.stand(48);
  const tray=j.p.ents.find(e=>e instanceof MillTray)!;
  expect(tray).toBeDefined();
  j.walk(41);j.up();j.stand(46);
  j.until(()=>tray.x/TILE<29,230);
  j.up();j.stand(46);
  expect(j.p.hp).toBe(5);
  j.until(()=>tray.t%a.tray.period<5,230);
  j.tick(17,'jump','left');j.tick(18,'jump');
  expect(j.p.player.bottom).toBe(tray.y);
  j.until(()=>tray.x/TILE<23&&j.p.player.bottom===tray.y,105);
  expect(j.x()).toBeLessThan(29);
  useDouble(j,'left');j.stand(39);
  j.walk(19.6);j.stand(39);
  j.tick(50,'right');j.tick(36);
  expect(j.p.hp).toBe(5);
  j.walk(44.5);j.stand(48);j.drop();
  expect(j.p.def.id).toBe(MILL_STORE_ROOM);
});

test('092 actual Wall grip catches the brake shoulder independently of acquiring a second jump on that frame',()=>{
  const save=newSave();save.abilities=['double','wall'];
  const j=fixture(save,MILL_SLUICE_ROOM,23.25,43);
  const tray=j.p.ents.find(e=>e instanceof MillTray)!;
  expect(tray.x/TILE).toBe(37);
  j.until(()=>j.p.player.wallDir===-1&&j.p.player.body.vy>0,30,'left');
  const at=j.f();
  j.tick(1,'left','jump');
  expect(j.p.player.body.vy).toBeLessThan(-4);
  expect(j.p.player.wallLock).toBeGreaterThan(0);
  j.tick(14,'left','jump');
  expect(j.f()).toBeLessThan(at);
});
