import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Gate } from '../src/game/entities/mech';
import { MillCargo } from '../src/game/entities/mill';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { applyGift,pickTalk } from '../src/game/entities/npcs';
import { EXPEDITION } from '../src/world/expedition';
import { MILL_COUNTERWEIGHT_CLUTCH as clutch } from '../src/world/expedition-mill-counterweight';
import { MILL_DRIVE_ROOM as driveId,MILL_DRIVE_BRAKE as brake,MILL_DRIVE_RETURN as linkage,MILL_DRIVE_DRYING_GATE as gate } from '../src/world/expedition-mill-drive';
import { MILL_DRYING_ROOM as galleryId,MILL_DRYING_LAYOUT as a,millDryingLinked } from '../src/world/expedition-mill-drying';
import {VARZOB_LINEN_ENTRY_GATE} from '../src/world/linen-route';
import {BRAKE_DRYING_GATE} from '../src/world/brake-route';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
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

const drive=EXPEDITION.find(r=>r.id===driveId)!,gallery=EXPEDITION.find(r=>r.id===galleryId)!;
const sack='qi:mill_flour',order='q:mill_flour';

function fixture(save=newSave(),room=driveId,px=113.5,floor=11){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,{x:px*TILE-p.player.body.w/2,y:floor*TILE-p.player.body.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const x=()=>p.player.cx/TILE,f=()=>p.player.bottom/TILE;
  const status=()=>p.def.id+' x='+x()+' feet='+f()+' vy='+p.player.body.vy;
  const stand=(id:string,feet:number)=>{
    for(let i=0;i<12&&!p.player.onGround;i++)tick(1);
    expect([p.def.id,f(),p.player.onGround,p.player.inWater,p.hp],status()).toEqual([id,feet,true,false,5]);
  };
  const walk=(to:number,tol=.3)=>{
    for(let i=0;i<35;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(64,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(9);
    }
    throw Error('walk '+to+' from '+status());
  };
  const hop=(from:number,to:number,feet:number)=>{
    walk(from);tick(15,'jump');
    for(let i=0;i<28&&Math.abs(to-x())>.3;i++)tick(1,'jump',to>x()?'right':'left');
    tick(35);stand(galleryId,feet);
  };
  const seam=(dest:string,dir:'left'|'right',n=110)=>{
    for(let i=0;i<n&&p.def.id!==dest;i++)tick(1,dir);
    expect(p.def.id,status()).toBe(dest);tick(7);
  };
  tick(8);
  return {p,tick,x,f,walk,stand,hop,seam,recorded};
}
type J=ReturnType<typeof fixture>;

function upperRack(j:J,uncollected=false){
  j.seam(galleryId,'right');j.stand(galleryId,28);
  if(uncollected)expect(j.p.save.flags[sack]).toBeUndefined();
  j.walk(19.4);j.stand(galleryId,43);
  if(uncollected)expect(j.p.save.flags[sack]).toBeUndefined();
  // Horizontal takeoff keeps the courier under the low atlas corner.
  // Leave a dry landing and a fresh input edge before each next tread.
  for(let i=0;i<65&&j.x()<76.0;i++){
    j.tick(14,'right','jump');j.tick(29);
  }
  expect(j.x()).toBeGreaterThanOrEqual(76.0);
  j.stand(galleryId,10);
}
function backToDrive(j:J){
  j.walk(19.45);j.stand(galleryId,43);
  for(const [from,to,f] of [[18.8,17.3,40],[16.85,15.3,37],[14.9,13.3,34],[12.8,11.2,31],[9.8,7.6,28]])j.hop(from,to,f);
  j.seam(driveId,'left');j.stand(driveId,11);
}

test('095 authored gallery retains west sack route and exact installed east/secret roof mouths',()=>{
  expect(millDryingLinked(drive,gallery)).toBe(true);
  expect(checkRoomShape(gallery)).toEqual([]);
  expect([gallery.x,gallery.y,gallery.w,gallery.h,gallery.footprint]).toEqual([4,-19,3,3,['001','111','100']]);
  expect(previewOpenings(drive,gallery,4,0).map(o=>o.gates)).toEqual(Array.from({length:4},()=>[gate]));
  expect(previewOpenings(gallery,drive,-1,1).map(o=>o.gates)).toEqual(Array.from({length:4},()=>[gate]));
  const {map,ents}=parseRoom(gallery),holes=[];
  for(const b of boundaries(gallery))for(let i=0;i<b.length;i++){
    const x=b.x+Number(Boolean(b.dy))*i,y=b.y+Number(Boolean(b.dx))*i;
    if(map.get(x,y)!==T.SOLID)holes.push([x,y]);
  }
  expect(holes.sort()).toEqual([...Array.from({length:5},(_,i)=>[89,6+i]),...Array.from({length:5},(_,i)=>[0,23+i]),...Array.from({length:4},(_,i)=>[13+i,17])].sort());
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w??1,e.h,e.flag])).toEqual([[0,23,1,5,gate],[89,6,1,5,BRAKE_DRYING_GATE],[13,17,4,1,VARZOB_LINEN_ENTRY_GATE]]);
  expect(ents.filter(e=>e.type==='millCargo')).toEqual([{type:'millCargo',x:a.cargo[0],y:a.cargo[1],authoredDrying:true}]);
  expect(map.get(a.cargo[0],a.cargo[1]+1)).toBe(T.SOLID);
  expect(ents.some(e=>['save','shrine','coins','hint','platform','secret','enemy'].includes(e.type))).toBe(false);
  const open=new Set(gallery.rows.flatMap((row,y)=>Array.from(row,(ch,x)=>ch==='.'||ch==='='?y*90+x:-1).filter(n=>n>=0)));
  const queue=[23*90];
  for(let i=0;i<queue.length;i++){
    const n=queue[i]!;if(open.delete(n))queue.push(n-1,n+1,n-90,n+90);
  }
  expect(open.size,'no sealed false chambers').toBe(0);
});

test('095 each real saved flag required on both gate faces; linkage or a fake compound flag is insufficient',()=>{
  for(const flags of [{},{[clutch]:1},{[brake]:1},{[clutch]:-1,[brake]:1},{[clutch]:1,[brake]:-1}]){
    const s=newSave();s.abilities=['double','dash'];
    Object.assign(s.flags,flags,{[linkage]:1,[gate]:1});
    const j=fixture(s);
    const door=j.p.ents.find(e=>e instanceof Gate)!;
    expect(door.isOpen(j.p)).toBe(false);
    j.tick(90,'right','dash');j.stand(driveId,11);
    expect(j.x()).toBeLessThan(119);
    const k=fixture(s,galleryId,3.5,28);
    expect(k.p.ents.find(e=>e instanceof Gate)?.isOpen(k.p)).toBe(false);
    k.tick(90,'left','dash');k.stand(galleryId,28);expect(k.x()).toBeGreaterThan(1);
    expect(s.flags[sack]).toBeUndefined();
  }
});

test('095 real traversal reaches the rack, returns to Drive, and the old Halim gift consumes the authentic sack once',()=>{
  const s=newSave();s.abilities=['double'];s.coins=19;s.flags={[clutch]:1,[brake]:1,[order]:1};
  const closed=newSave();closed.flags={[clutch]:1,[brake]:1};
  const cold=fixture(closed,galleryId,84.5,10);
  expect(cold.p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag===BRAKE_DRYING_GATE)?.isOpen(cold.p)).toBe(false);
  cold.tick(75,'right');expect(cold.p.def.id).toBe(galleryId);expect(cold.x()).toBeLessThan(89);
  const j=fixture(s);upperRack(j,true);
  j.walk(79.8);j.stand(galleryId,10);
  expect(s.flags[sack]).toBe(1);expect(j.p.toast?.text).toContain('Привод, Шахта, Лоток, Склад');
  expect([s.coins,s.collected]).toEqual([19,[]]);
  expect(j.recorded.filter(r=>deserialize(r).flags[sack]===1)).toHaveLength(1);
  j.walk(83.5);j.seam('v_brake','right');j.stand('v_brake',28);
  j.seam(galleryId,'left');j.stand(galleryId,11);j.hop(86.5,83.5,10);
  backToDrive(j);expect([s.flags[linkage],s.deaths]).toEqual([undefined,0]);

  // The real Halim completion callback is only available once. The
  // separate browser journey verifies the real dialogue on the Store side.
  const halim=fixture(s,'v_mill_store',7.4,23);
  const gift=pickTalk(halim.p,'halim').gift;
  expect(gift).toMatchObject({done:'mill_flour',coins:70});
  applyGift(halim.p,gift,halim.p.player.cx,halim.p.player.cy);
  expect([s.flags[sack],s.flags[order],s.coins]).toEqual([undefined,2,89]);
  expect(pickTalk(halim.p,'halim').key).toBe('talk:q_mill_after');
  expect(pickTalk(halim.p,'halim').gift?.coins).toBeUndefined();
  const k=fixture(deserialize(serialize(s)));upperRack(k);
  const cargo=k.p.ents.find(e=>e instanceof MillCargo)!;expect(cargo.authoredDrying).toBe(true);
  k.walk(79.8);k.stand(galleryId,10);
  const add=vi.spyOn(k.p.lightLayer,'add');cargo.lights(k.p);expect(add).not.toHaveBeenCalled();
  const draw={fillStyle:'',fillRect:vi.fn(),save:vi.fn(),restore:vi.fn(),translate:vi.fn()} as unknown as CanvasRenderingContext2D;
  cargo.render(draw,k.p,0,0);expect(draw.fillRect).not.toHaveBeenCalled();
  expect([k.p.save.flags[sack],k.p.save.flags[order],k.p.save.coins]).toEqual([undefined,2,89]);
  expect(k.recorded).toEqual([]);
});

test('095 a legacy Gallery address cannot trap old slots or discard a genuine sack',()=>{
  for(const [double,ready,expected] of [[false,true,'v_mill_store'],[true,false,driveId],[true,true,galleryId]] as const){
    const s=newSave();s.room=galleryId;s.saveId='old';s.coins=50;s.abilities=double?['double']:[];
    s.flags={[clutch]:1,[brake]:Number(ready),[sack]:1,[order]:1,[linkage]:1};
    const j=fixture(s);
    j.p.loadRoom(galleryId,'save');j.tick(12);
    expect(j.p.def.id).toBe(expected);
    expect(s.flags).toMatchObject({[sack]:1,[order]:1,[linkage]:1,[brake]:Number(ready)});
    expect(s.coins).toBe(50);
  }
  // A completed legacy slot may still carry qi as inert history. Loading
  // does not normalize it away or write an unrelated save.
  const done=newSave();done.abilities=['double'];done.coins=70;
  done.room=galleryId;done.saveId=galleryId;
  done.flags={[clutch]:1,[brake]:1,[sack]:1,[order]:2};
  const old=fixture(done);
  old.p.loadRoom(galleryId,'save');old.tick(12);
  expect(old.p.def.id).toBe(galleryId);
  expect(old.p.save.flags).toMatchObject({[sack]:1,[order]:2});
  expect(old.recorded).toEqual([]);
});
