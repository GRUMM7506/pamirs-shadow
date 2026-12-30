import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {CoinCache,SavePoint} from '../src/game/entities/items';
import {Echo} from '../src/game/entities/under';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {AdjacentCells} from '../src/gfx/adjacent-cells';
import {underHallLinked,underHallTravelReady} from '../src/story/expedition-under-hall-progress';
import {ChaykhanaMenu} from '../src/ui/chaykhana';
import {TravelView} from '../src/ui/travel';
import {drawRooms,known,MAP_DOOR,roomInfos,travelStops} from '../src/ui/worldmap';
import {previewOpenings} from '../src/world/preview-passages';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {UNDER_HALL_LAYOUT as H,UNDER_HALL_PURSE} from '../src/world/under-hall-route';
import {getRoom} from '../src/world/world';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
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
type Save=ReturnType<typeof newSave>;
const rootsDrop='pass:k_root|x_drop@y19,-345';
function run(s=newSave(),room='x_drop',entry:'save'|'start'|[number,number]=[86.5,28]){
  const input=new Input(),game={input,settings:{lang:'en',shake:false,vibrate:false},setScene:vi.fn(),fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),saved:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>saved.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,typeof entry==='string'?entry:{x:entry[0]*TILE-p.player.body.w/2,y:entry[1]*TILE-p.player.body.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const x=()=>p.player.cx/TILE,f=()=>p.player.bottom/TILE;
  const status=()=>JSON.stringify([p.def.id,x(),f(),p.hp,p.player.state,s.room,s.saveId]);
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
  };
  const walk=(target:number)=>{
    const dir=x()<target?'right':'left';
    until(()=>dir==='right'?x()>=target:x()<=target,280,dir);tick(4);
  };
  const place=(px:number,foot:number)=>{
    p.player.body.vx=p.player.body.vy=0;
    p.player.place(px*TILE-p.player.body.w/2,foot*TILE-p.player.body.h);tick(4);
    expect([f(),p.player.onGround],status()).toEqual([foot,true]);
  };
  return {s,p,saved,tick,x,f,until,walk,place};
}
type Run=ReturnType<typeof run>;

function enter(j:Run):void {
  j.until(()=>j.p.def.id==='x_hall',80,'right');j.tick(8);
  expect([j.f(),j.p.hp,j.p.player.onGround]).toEqual([11,5,true]);
}
function leave(j:Run):void {
  j.until(()=>j.p.def.id==='x_drop',180,'left');j.tick(8);
  expect([j.f(),j.p.hp,j.p.player.onGround]).toEqual([28,5,true]);
}
function bridge(p:Play):string[]{
  const matches:string[]=[];
  const c={fillStyle:'',fillRect(...args:number[]){
    if(args.join(',')==='-202,409,4,3')matches.push(this.fillStyle);
  }};
  drawRooms(c as unknown as CanvasRenderingContext2D,p,0,0,20,20,0,false);
  return matches;
}

test('plain reciprocal doorway exists but the new secret stop and map line wait for an actual crossing',()=>{
  const s=newSave();s.flags['map:under']=1;s.flags['map:secrets']=1;
  const j=run(s),drop=j.p.def,hall=getRoom('x_hall')!;
  expect(underHallLinked(hall,drop)).toBe(true);
  expect(roomInfos().get('x_drop')!.doors.map(d=>[d.to,d.side])).toEqual([['x_hall','r']]);
  expect(roomInfos().get('x_hall')!.doors.map(d=>[d.to,d.side])).toEqual([['x_drop','l'],['x_stage','r'],['x_frame','d']]);
  expect(roomInfos().get('x_hall')!.hintedSecrets).toEqual([]);
  expect(known(j.p,hall)).toBeNull();
  expect(travelStops(s.visited).map(d=>d.id)).not.toContain('x_hall');
  expect(bridge(j.p)).toEqual([]);
  j.p.travel('x_hall');expect(j.p.def.id).toBe('x_drop');
  expect(s.visited.includes('x_hall')).toBe(false);
  expect(previewOpenings(drop,hall,3,1)).toEqual([]);
  expect(previewOpenings(hall,drop,-1,0)).toEqual([]);
  expect(new AdjacentCells(drop,true,true).margin(false,['x_drop','x_hall'],()=>true,88*TILE,27*TILE)).toEqual({x:0,y:0});
  enter(j);
  expect(known(j.p,hall)).toBe('visited');
  expect(travelStops(s.visited).map(d=>d.id)).toContain('x_hall');
  expect(bridge(j.p)).toEqual([MAP_DOOR,MAP_DOOR]);
  leave(j);
  expect(s.abilities).toEqual([]);
  expect(s.flags[rootsDrop]).toBeUndefined(); // this ordinary junction is not the 138 secret receipt
},25000);

test('native Up rests ten pixels left, preserves a safe Continue, and revisiting by a known tea stop actually saves',async()=>{
  const s=newSave();s.flags[SOGD_PUBLIC]=1;s.visited=['k_root'];
  const j=run(s);enter(j);j.walk(20.5);
  const sp=j.p.ents.filter((e):e is SavePoint=>e instanceof SavePoint);
  expect(sp.map(e=>[e.saveId,e.cx/TILE,(e.y+e.h)/TILE])).toEqual([['x_hall',20.5,11]]);
  expect(j.p.map.get(H.save[0]-1,H.save[1]+1)).toBe(T.SOLID);
  j.p.hp=1;j.p.light=0;
  j.tick(1,'up');
  await vi.waitFor(()=>expect(j.p.modal).toBeInstanceOf(ChaykhanaMenu));
  expect([j.p.player.cx,sp[0]!.cx-10,j.p.player.state,j.p.hp,j.p.light,j.f()]).toEqual([318,318,'sit',5,s.lightMax,11]);
  expect([s.room,s.saveId,j.saved.at(-1)?.room,j.saved.at(-1)?.saveId]).toEqual(['x_hall','x_hall','x_hall','x_hall']);
  const bytes=serialize(j.saved.at(-1)!);
  const resumed=run(deserialize(bytes),'x_hall','save');resumed.tick(14);
  expect([resumed.x(),resumed.f(),resumed.p.hp,resumed.p.player.state,resumed.p.player.onGround]).toEqual([20.5,11,5,'normal',true]);
  j.tick(12);j.tick(1,'back');j.tick(4);
  expect(j.p.modal).toBeNull();leave(j);
  const menu=new TravelView(j.p,()=>{});
  const stops=travelStops(j.s.visited,j.s.flags,j.s.bosses);
  menu.sel=stops.findIndex(d=>d.id==='x_hall');expect(menu.sel).toBeGreaterThanOrEqual(0);
  j.p.modal=menu;j.tick(12);j.tick(1,'confirm');
  expect([j.p.def.id,j.s.room,j.s.saveId,j.p.hp,j.x(),j.f()]).toEqual(['x_hall','x_hall','x_hall',5,20.5,11]);
},25000);

test('death from the real Echo returns to the samovar the same player actually used',async()=>{
  const s=newSave(),j=run(s);
  enter(j);j.walk(20.5);j.tick(1,'up');
  await vi.waitFor(()=>expect(j.p.modal).toBeInstanceOf(ChaykhanaMenu));
  j.tick(12);j.tick(1,'back');j.tick(4);
  expect([s.room,s.saveId,j.p.modal]).toEqual(['x_hall','x_hall',null]);
  expect(j.p.ents.filter(e=>e instanceof Echo)).toHaveLength(1);
  j.place(59.5,11);j.p.hp=1;
  j.until(()=>j.p.deathT>0,440);
  expect(s.deaths).toBe(1);
  j.until(()=>j.p.deathT===0&&j.x()===20.5,180);
  j.tick(30);
  expect([j.p.def.id,j.f(),j.p.hp,j.p.player.onGround,s.saveId]).toEqual(['x_hall',11,5,true,'x_hall']);
},25000);

test('Continue rejects a raw Hall address and any imagined Stage proof; preserves the exact old +15 receipt',()=>{
  const s=newSave();s.room=s.saveId='x_hall';s.flags[rootsDrop]=1;s.flags['boss:tigran']=1;s.abilities=['double','light'];
  const bare=run(deserialize(serialize(s)),'x_hall','save');bare.tick(8);
  expect([bare.p.def.id,bare.f(),bare.s.visited.includes('x_hall'),bare.s.coins]).toEqual(['x_drop',23,false,0]);
  expect(travelStops(bare.s.visited,bare.s.flags).map(d=>d.id)).not.toContain('x_hall');
  s.coins=41;s.collected=[UNDER_HALL_PURSE];
  const archived=run(deserialize(serialize(s)),'x_hall','save');archived.tick(8);
  expect([archived.p.def.id,archived.x(),archived.f(),archived.s.coins,archived.s.collected]).toEqual(['x_hall',20.5,11,41,[UNDER_HALL_PURSE]]);
  expect(archived.p.ents.some(e=>e instanceof CoinCache&&e.key===UNDER_HALL_PURSE)).toBe(false);
  expect(archived.s.visited.includes('x_stage')).toBe(false);
  expect(roomInfos().get('x_hall')!.doors.filter(d=>d.to==='x_frame').map(d=>[d.side,d.edge])).toEqual([['d',2]]);
  expect(archived.s.visited.includes('x_frame')).toBe(false);
  const hall=getRoom('x_hall')!,drop=getRoom('x_drop')!,rows=[...hall.rows],start=H.drop[1];
  rows[start]='#'+rows[start]!.slice(1);
  expect(underHallLinked({...hall,rows},drop)).toBe(false);
  const brokenSeat=[...hall.rows],leftSeat=H.save[0]-1,seatFloor=H.save[1]+1;
  brokenSeat[seatFloor]=brokenSeat[seatFloor]!.slice(0,leftSeat)+'.'+brokenSeat[seatFloor]!.slice(leftSeat+1);
  expect(underHallLinked({...hall,rows:brokenSeat},drop)).toBe(true);
  expect(underHallTravelReady(['x_hall'],{...hall,rows:brokenSeat},drop)).toBe(false);
},25000);
