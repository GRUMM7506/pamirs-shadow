import {T} from '../src/engine/tilemap';
import {makeGallery} from '../src/world/expedition-gallery';
import {makeSharifArch} from '../src/world/expedition-sharif-arch';
import {makeSill} from '../src/world/expedition-sill';
import {boundaries,parseRoom} from '../src/world/room';
import {SILL_ARCH_GATE,SILL_GALLERY_GATE,SILL_LAYOUT as S,SILL_ROOM,SILL_PURSE,SILL_WATERMARK,isAuthoredSill} from '../src/world/sill-route';
import {getRoom} from '../src/world/world';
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
function fixture(save=newSave(),room='k_sharif_arch',px=6.5,py=10.375,checkpoint=true){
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



function drop(j:Walker,f:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===f,75);
}
function arch(s:ReturnType<typeof newSave>){
  const j=fixture(s,'k_sharif_arch',131.5,27.375,false);j.tick(10);
  j.until(()=>j.p.def.id===SILL_ROOM,230,'right');j.tick(8);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);return j;
}
function lower(j:Walker){
  align(j,6.5);
  for(const f of [...S.treads.slice(1),S.floor])drop(j,f);
  expect([foot(j),j.p.hp],j.status()).toEqual([37,5]);
}
function climb(j:Walker){
  align(j,6.5);
  for(const f of [...S.treads].reverse())jump(j,6.5,f);
}

test('actual reciprocal Arch route uses both kit pieces, and the lower chamber returns dry without solving',()=>{
  const s=newSave();s.abilities=['double','dash'];const j=arch(s);
  lower(j);align(j,3.5);expect(foot(j)).toBe(37);
  expect([s.coins,s.flags[SILL_WATERMARK],s.abilities]).toEqual([0,undefined,['double','dash']]);
  climb(j);
  j.until(()=>j.p.def.id==='k_sharif_arch',160,'left');j.tick(8);
  expect([foot(j),j.p.hp,s.deaths],j.status()).toEqual([28,5,0]);
},23000);

test('the new Gallery spur is a physical round trip from the old keeper landing without Dash or a solved gauge',()=>{
  const s=newSave();s.abilities=['double','light'];
  const j=fixture(s,'k_fann_gallery',39.5,42.375,false);j.tick(10);
  align(j,14.5);expect(foot(j),j.status()).toBe(43);
  drop(j,46);drop(j,49);
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id===SILL_ROOM,65);j.tick(8);
  expect([foot(j),j.p.hp],j.status()).toEqual([2,5]);
  drop(j,5);drop(j,8);drop(j,11);
  jump(j,14.5,8);jump(j,14.5,5);jump(j,14.5,2);
  j.until(()=>j.p.def.id==='k_fann_gallery',45,'jump');j.tick(10);
  expect([j.p.hp,s.deaths],j.status()).toEqual([5,0]);
  // The upward seam provides initial clearance, but ordinary ledges finish
  // the trip to the exact old Keeper floor rather than a room warp.
  if(foot(j)===49)jump(j,14.5,46);
  if(foot(j)===46)jump(j,14.5,43);
  align(j,39.5);
  expect([foot(j),j.p.hp,s.flags[SILL_WATERMARK],s.coins],j.status()).toEqual([43,5,undefined,0]);
},23000);

function launch(j:Walker,dash:number,stop:()=>boolean,n=100){
  for(let i=0;i<n&&!stop();i++){
    const keys:Action[]=['right'];
    if(i<=20||(i>=22&&i<dash))keys.push('jump');
    if(i===dash)keys.push('dash');
    j.tick(1,...keys);
  }
}

test('the late burst hits real spikes and resets to the takeoff; a timed Double and Dash and reverse both stay dry',()=>{
  const s=newSave();s.abilities=['double','dash'];const j=arch(s);lower(j);
  align(j,11.125);
  const start=j.x();
  expect(start).toBeGreaterThan(11.25);expect(start).toBeLessThan(11.75);
  launch(j,60,()=>j.p.respawnT>0);
  expect([j.p.hp,s.deaths],j.status()).toEqual([4,0]);
  j.until(()=>j.p.respawnT===0&&j.p.player.state==='normal',100);j.tick(8);
  expect([j.p.def.id,j.x(),foot(j)],j.status()).toEqual([SILL_ROOM,start,37]);
  launch(j,45,()=>foot(j)===32&&j.p.player.onGround);
  expect([foot(j),j.p.hp,s.coins,s.flags[SILL_WATERMARK]],j.status()).toEqual([32,4,0,undefined]);
  expect(j.x()).toBeGreaterThan(21);
  align(j,22);
  for(let i=0;i<90&&!(j.p.player.onGround&&foot(j)===37&&j.x()<=11.5);i++){
    const keys:Action[]=j.x()>10.75?['left']:[];
    if(i<23)keys.push('jump');
    if(i===22)keys.push('dash');
    j.tick(1,...keys);
  }
  expect([foot(j),j.p.hp,s.deaths],j.status()).toEqual([37,4,0]);
},23000);

test('only actual openings match; two direction pairs, dry gauge and legacy purse are physically founded',()=>{
  const room=getRoom(SILL_ROOM)!;
  const g=parseRoom(makeGallery(true)),old=parseRoom(makeGallery()),a=parseRoom(makeSharifArch(true,true,true));
  expect(parseRoom(makeSill()).ents.filter(e=>e.flag===SILL_ARCH_GATE||e.flag===SILL_GALLERY_GATE)).toEqual([]);
  const {map,ents}=parseRoom(room);expect(isAuthoredSill(room)).toBe(true);
  expect([room.x,room.y,room.footprint]).toEqual([-23,18,['1','1','1']]);
  for(const b of boundaries(room))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    const open=x===0&&y>=6&&y<=10||y===0&&x>=13&&x<=16;
    expect(map.get(x,y),x+','+y).toBe(open?T.EMPTY:T.SOLID);
  }
  for(let x=13;x<=16;x++){
    expect([g.map.get(x,50),old.map.get(x,50),map.get(x,0)]).toEqual([T.EMPTY,T.SOLID,T.EMPTY]);
    for(const f of [43,46,49])expect(g.map.get(x,f)).toBe(T.ONEWAY);
    for(const f of [2,5,8])expect(map.get(x,f)).toBe(T.ONEWAY);
  }
  for(let x=135;x<=149;x++){
    expect(a.map.get(x,28)).toBe(T.SOLID);
    for(let y=23;y<=27;y++)expect(a.map.get(x,y)).toBe(T.EMPTY);
  }
  expect(ents.filter(e=>e.type==='gate')).toEqual([
    {type:'gate',x:24,y:26,w:1,h:6,flag:SILL_WATERMARK,style:'bars'},
    {type:'gate',x:0,y:6,w:1,h:5,flag:SILL_ARCH_GATE,style:'shutter'},
    {type:'gate',x:13,y:0,w:4,h:1,flag:SILL_GALLERY_GATE,style:'shutter'},
  ]);
  expect(ents.filter(e=>e.type==='sillEchoes')).toEqual([{type:'sillEchoes',x:6,y:36}]);
  expect(ents.filter(e=>e.type==='coins')).toEqual([{type:'coins',x:27,y:31,key:SILL_PURSE,amount:32,purse:true,concealed:true}]);
  for(const [x,y] of [...S.echoes,S.cache,S.start,S.ledger,S.inscription])
    expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect([map.get(24,25),map.get(24,32)]).toEqual([T.SOLID,T.SOLID]);
  for(let x=S.spikes[0];x<=S.spikes[1];x++)expect([map.get(x,41),map.get(x,42)]).toEqual([T.SPIKE,T.SOLID]);
});
