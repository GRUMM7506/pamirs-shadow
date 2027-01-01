import './helpers/quiet-passages';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { OLD_MINE,oldMine } from '../src/world/expedition-old-mine';
import { MINE_CACHE,MINE_HATCH_FLAG,MINE_YARD_RULE } from '../src/world/mine-hatch';
import { Gate } from '../src/game/entities/mech';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,checkRoomShape } from '../src/world/room';
import { depot } from '../src/world/expedition-metro';
import { lanterns } from '../src/world/expedition-lanterns';
import { undergroundPool,POOL_ROOM } from '../src/world/expedition-underground-pool';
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
function fixture(save=newSave(),room=OLD_MINE,px=6.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE,y=()=>p.player.cy/TILE;
  let minAir=600,wetFrames=0;
  const damage:Array<[number,number,number]>=[], hurt=p.damage.bind(p);
  vi.spyOn(p,'damage').mockImplementation((n,from,forced)=>{
    damage.push([x(),p.player.bottom/TILE,from/TILE]);
    hurt(n,from,forced);
  });
  const status=()=>p.def.id+' x='+x()+' feet='+p.player.bottom/TILE+' hp='+p.hp+' damage='+JSON.stringify(damage);
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();minAir=Math.min(minAir,p.player.air);if(p.player.inWater)wetFrames++;
    }
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  return {p,tick,x,y,until,recorded,status,minAir:()=>minAir,wetFrames:()=>wetFrames};
}
type Walker=ReturnType<typeof fixture>;

const foot=(j:Walker)=>j.p.player.bottom/TILE;

function walk(j:Walker,target:number,n=400){
  const dir=j.x()<target?'right':'left';
  j.until(()=>dir==='right'?j.x()>=target:j.x()<=target,n,dir);
}
function align(j:Walker,x:number){
  walk(j,x);j.tick(10);
}

function jump(j:Walker,to:number,floor:number,double=false){
  j.tick(2);
  const close=()=>Math.abs(j.x()-to)<.2;
  let used=false;
  for(let i=0;i<55;i++){
    if(i>0&&j.p.player.onGround&&foot(j)===floor&&close()){j.tick(5);return;}
    const steer=close()?[]:j.x()<to?['right' as const]:['left' as const];
    const keys:Action[]=[...steer];
    if(i<24&&(!double||i!==19)){keys.push('jump');}
    if(double&&i===20)used=true;
    if(double&&used&&i>=24&&i<37)keys.push('jump');
    j.tick(1,...keys);
  }
  expect([foot(j),Math.round(j.x())],j.status()).toEqual([floor,Math.round(to)]);
}

const lowerRoute=[
  [23,76],[22,73],[22,70],[22,67],[22,64],[22,61],[22,58],[22,55],[22,52],[22,49],
  [26,46],[32,43],[38,40],[43,37],[46,34],[46,31],[44.5,28],
] as const;
const upperRoute=[[43,26],[44.5,24],[46,21],[46,18],[46,15],[46,12]] as const;
const yard=lanterns.find(r=>r.id==='c_lamplighters_yard')!;
function fromPool(s=newSave()){
  const j=fixture(s,POOL_ROOM,172.5,10.375,false);
  j.until(()=>j.p.def.id===OLD_MINE,140,'right');
  expect([foot(j),j.wetFrames()],j.status()).toEqual([79,0]);
  return j;
}
function upMine(j:Walker,route:ReadonlyArray<readonly[number,number]>){
  for(const [x,y] of route)jump(j,x,y);
}
test('109 only three authored seams match exact atlas directions and positive canonical face gates',()=>{
  expect(checkRoomShape(oldMine)).toEqual([]);
  expect([oldMine.x,oldMine.y,oldMine.footprint]).toEqual([0,7,['01','01','11','10','11']]);
  const passages=[
    [oldMine,undergroundPool,-1,4,4,undefined,false],
    [undergroundPool,oldMine,6,0,4,undefined,false],
    [oldMine,depot,1,-1,3,MINE_HATCH_FLAG,true],
    [depot,oldMine,0,1,3,MINE_HATCH_FLAG,true],
    [oldMine,yard,2,1,4,MINE_YARD_RULE,false],
    [yard,oldMine,-1,0,4,MINE_YARD_RULE,false],
  ] as const;
  for(const [a,b,i,k,n,gate,v] of passages){
    const seams=previewOpenings(a,b,i,k);
    expect(seams,a.id+' → '+b.id).toHaveLength(n);
    expect(seams.every(s=>s.verticalTravel===v&&JSON.stringify(s.gates)===JSON.stringify(gate?[gate]:[]))).toBe(true);
  }
  for(const b of boundaries(oldMine))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    const open=x===0&&y>=74&&y<=78||x===59&&y>=23&&y<=27||y===0&&x>=43&&x<=46;
    expect(oldMine.rows[y][x],x+','+y).toBe(open?'.':'#');
  }
});
test('from Pool, a true Double Jump and the native handle open a real climb into Depot and reciprocal drop',()=>{
  const s=newSave();s.abilities=['double'];
  const j=fromPool(s);
  align(j,23);expect(foot(j),j.status()).toBe(79);
  upMine(j,[...lowerRoute,...upperRoute]);
  j.tick(25,'jump');j.tick(30);
  expect([foot(j),s.flags[MINE_HATCH_FLAG]],j.status()).toEqual([12,undefined]);
  jump(j,44.5,6,true);
  j.tick(1,'up');j.tick(32);
  expect(s.flags[MINE_HATCH_FLAG]).toBe(1);
  expect(deserialize(j.recorded.at(-1)!).flags[MINE_HATCH_FLAG]).toBe(1);
  jump(j,44.5,3);
  j.tick(2);
  j.until(()=>j.p.def.id==='c_depot',34,'jump');
  j.tick(22);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
  align(j,14.8);
  j.tick(14,'down');
  j.until(()=>j.p.def.id===OLD_MINE,48);
  j.tick(16);
  expect([foot(j),s.flags[MINE_HATCH_FLAG],s.deaths],j.status()).toEqual([3,1,0]);
});
test('closed Depot gate catches the real drop at safe recoverable depth without sealing the old mail floor',()=>{
  const s=newSave();const j=fixture(s,'c_depot',14.7,10.375,false);
  j.tick(9);j.tick(18,'down');j.tick(18);
  expect([j.p.def.id,foot(j),s.flags[MINE_HATCH_FLAG]],j.status()).toEqual(['c_depot',13,undefined]);
  jump(j,14.7,11);
  align(j,19.0);
  expect([j.p.def.id,foot(j)],j.status()).toEqual(['c_depot',11]);
});
test('Yard grille checks each proof from its actual old floor, all three allow return without abilities',()=>{
  const proofs=['boss:dark',MINE_HATCH_FLAG,'c_rating_wheel'];
  for(const missing of proofs){
    const s=newSave();for(const flag of proofs)if(flag!==missing)s.flags[flag]=1;
    const j=fixture(s,yard.id,5.5,10.375,false);
    j.tick(85,'left');
    expect([j.p.def.id,j.p.ents.some(e=>e instanceof Gate&&e.flag===MINE_YARD_RULE&&e.solid.active)],j.status()).toEqual([yard.id,true]);
    const mine=fixture(s,OLD_MINE,55.5,27.375,false);
    mine.tick(85,'right');
    expect([mine.p.def.id,mine.p.ents.some(e=>e instanceof Gate&&e.flag===MINE_YARD_RULE&&e.solid.active)],mine.status()).toEqual([OLD_MINE,true]);
  }
  const s=newSave();for(const flag of proofs)s.flags[flag]=1;
  const j=fixture(s,yard.id,5.5,10.375,false);
  j.until(()=>j.p.def.id===OLD_MINE,85,'left');
  expect([foot(j),j.p.player.onGround],j.status()).toEqual([28,true]);
  align(j,48);
  expect(foot(j),j.status()).toBe(28);
  j.until(()=>j.p.def.id===yard.id,125,'right');
  expect([foot(j),s.abilities,j.p.hp,s.deaths],j.status()).toEqual([11,[],5,0]);
});
test('ordinary Mine return and intentionally walking inside the inherited false face grant no automatic rewards',()=>{
  const s=newSave();
  const j=fromPool(s);
  align(j,31.5);j.tick(17,'right','jump');j.tick(24);
  align(j,49.4);expect(foot(j),j.status()).toBe(76);
  j.tick(16,'down');j.tick(24);
  align(j,51.0);
  expect([foot(j),s.collected,s.coins],j.status()).toEqual([81,[],0]);
  align(j,55);
  expect(s.flags['qi:let_spelunker']).toBe(1);
  j.tick(1,'attack');j.tick(28);
  expect([s.coins,s.collected.includes(MINE_CACHE.purse.key),s.collected.includes(MINE_CACHE.zone.key)],j.status()).toEqual([15,true,true]);
  align(j,38.1);jump(j,34.5,79);
  j.until(()=>j.p.def.id===POOL_ROOM,380,'left');
  expect([foot(j),j.wetFrames(),j.p.hp,s.deaths],j.status()).toEqual([11,0,5,0]);
  expect(deserialize(j.recorded.at(-1)!).collected).toContain(MINE_CACHE.purse.key);
});
function lower(j:Walker,to:number,floor:number){
  const close=()=>Math.abs(j.x()-to)<.35;
  const landed=()=>j.p.player.onGround&&foot(j)===floor;
  j.tick(2);
  for(let i=0;i<42;i++){
    if(i>0&&landed()){j.tick(3);return;}
    const keys:Action[]=close()?[]:j.x()<to?['right']:['left'];
    if(i===0)keys.push('down','jump');
    j.tick(1,...keys);
  }
  expect(landed(),j.status()+" target "+to+"/"+floor).toBe(true);
}
test('from an already-open Depot hatch, the old dry lower route is a real no-Double way back to Pool',()=>{
  const s=newSave();s.flags[MINE_HATCH_FLAG]=1;
  const j=fixture(s,'c_depot',14.7,10.375,false);
  j.tick(5);j.tick(19,'down');
  j.until(()=>j.p.def.id===OLD_MINE,55);
  j.tick(16);expect(foot(j),j.status()).toBe(3);
  align(j,44.5);
  for(const [x,y] of [[44.5,6],[46,12],[46,15],[46,18],[46,21],[44.5,24],[43,26],[44.5,28],
    [46,31],[46,34],[43,37],[38,40]])lower(j,x,y);
  align(j,36.5);expect(foot(j),j.status()).toBe(40);
  lower(j,36.5,43);
  align(j,31);expect(foot(j),j.status()).toBe(43);
  lower(j,31,46);
  align(j,25);expect(foot(j),j.status()).toBe(46);
  for(const [x,y] of [[25,49],[22,52],[22,55],[22,58],
    [22,61],[22,64],[22,67],[22,70],[22,73],[22,76],[22,79]])lower(j,x,y);
  j.until(()=>j.p.def.id===POOL_ROOM,200,'left');
  expect([foot(j),j.wetFrames(),j.p.hp,s.deaths,s.collected,s.abilities],j.status()).toEqual([11,0,5,0,[],[]]);
});
