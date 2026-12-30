import {T} from '../src/engine/tilemap';
import {MovingPlatform} from '../src/game/entities/mech';
import {makeOpticsShaft} from '../src/world/expedition-optics-shaft';
import {LENS_LAYOUT as L,LENS_ROOM as ROOM,LENS_GATE,isAuthoredLens} from '../src/world/lens-route';
import {STAR_LENS_TREADS} from '../src/world/expedition-observatory';
import {boundaries,parseRoom} from '../src/world/room';
import {getRoom} from '../src/world/world';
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
function fixture(save=newSave(),room:string=ROOM,px=6.5,py=10.375,checkpoint=true){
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

function drop(j:Walker,f:number,n=90){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===f,n);
}
function dropThrough(j:Walker,room:string){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id===room,90);j.tick(10);
}
function floor(j:Walker,f:number){
  expect([foot(j),j.p.hp,j.p.player.onGround],j.status()).toEqual([f,5,true]);
}
function ride(j:Walker,layout:{x:number}){
  const p=j.p.ents.find((e):e is MovingPlatform=>e instanceof MovingPlatform&&e.ox/TILE===layout.x);
  expect(p).toBeDefined();return p!;
}

function boardFromCatch(j:Walker,c:MovingPlatform,low:number,f:number){
  const riders=()=>j.p.player.onGround&&foot(j)===c.y/TILE;
  if(riders())return;
  j.until(()=>riders()||j.p.player.onGround&&foot(j)===f&&c.y/TILE>low-1,710);
  if(!riders()){
    j.tick(29,'jump');j.until(riders,80);
  }
}
const completedLensSave=()=>{
  const s=newSave();s.flags['boss:leopard']=1;s.flags[LENS_GATE]=1;return s;
};

function fromWhistle(j:Walker){
  align(j,11.3);floor(j,6);drop(j,10);
  align(j,10.5);
  for(const f of [13,19,25,28])drop(j,f);
  j.until(()=>j.p.def.id===ROOM,90,'left');j.tick(12);floor(j,11);
}

function backToWhistle(j:Walker){
  j.until(()=>j.p.def.id==='p_whistle',180,'right');j.tick(12);floor(j,28);
  align(j,10.5);jump(j,10.5,25);
  for(const [x,f] of [[12.7,22],[10.8,19],[12.7,16],[10.8,13],[11.7,10]] as const)jump(j,x,f);
  align(j,20.5);floor(j,10);
}

function descendExterior(j:Walker){
  align(j,47.1);floor(j,11);
  for(const f of [32,53,74,95])drop(j,f,170);
  align(j,50.5);floor(j,95); // Real settled lower shutter station.
}

function downToStar(j:Walker){
  align(j,44.5);floor(j,95);drop(j,97);drop(j,99);
  dropThrough(j,'p_star');floor(j,20);
  for(const f of STAR_LENS_TREADS.slice(1))drop(j,f);
  align(j,49.4);floor(j,42);
}

function fromStar(j:Walker){
  align(j,44.5);floor(j,43);
  for(const f of [...STAR_LENS_TREADS].reverse())jump(j,44.5,f);
  j.until(()=>j.p.def.id===ROOM,60,'jump');
  j.until(()=>j.p.player.onGround&&[95,96,97,99].includes(foot(j)),65);
  expect(j.p.hp,j.status()).toBe(5);
  if(foot(j)===96)return; // The room's safe east-offset is on the cradle dock.
  for(const f of [97,95])if(foot(j)>f)jump(j,44.5,f);
  floor(j,95);
}

function ascendService(j:Walker){
  align(j,40.6);floor(j,96);
  const c=ride(j,L.cabin);boardFromCatch(j,c,95,96);
  j.until(()=>c.y===14*TILE&&foot(j)===14,830);
  jump(j,40.5,11);floor(j,11);
}

test('old Whistle ledge leads through the real exterior frame into Observatory and returns by the service cradle',()=>{
  const s=completedLensSave(),j=fixture(s,'p_whistle',14.5,5.375,false);j.tick(12);
  fromWhistle(j);descendExterior(j);downToStar(j);
  fromStar(j);ascendService(j);backToWhistle(j);
  expect([j.p.hp,s.abilities,s.deaths,s.coins,s.collected]).toEqual([5,[],0,0,[]]);
},150000);

test('bare missing or invalid historical proof blocks the native shaft even when physically reached',()=>{
  const incomplete=[{win:1,lens:0},{win:0,lens:1},{win:1,lens:-1}];
  for(const state of incomplete){
    const s=newSave();
    s.flags['boss:leopard']=state.win;s.flags[LENS_GATE]=state.lens;
    const j=fixture(s,ROOM,44.5,98.375,false);j.tick(12);floor(j,99);
    drop(j,101);
    const b=j.p.player.body;
    expect([j.p.def.id,j.p.map.solidRect(b.x,b.y,b.w,b.h)],j.status()).toEqual([ROOM,false]);
    for(const f of [99,97,95])jump(j,44.5,f);
    floor(j,95);
    expect(j.p.save.flags[LENS_GATE]).toBe(state.lens);
  }
},95000);

test('only paired optic seams open, actual rider envelope has two tiles of clearance, and all actors stand on dry rock',()=>{
  const def=getRoom(ROOM)!;expect(isAuthoredLens(def)).toBe(true);
  const {map,ents}=parseRoom(def),closed=parseRoom(makeOpticsShaft()).map;
  const open=(x:number,y:number)=>x===59&&y>=6&&y<=10||y===101&&x>=43&&x<=46;
  for(const b of boundaries(def))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe(open(x,y)?T.EMPTY:T.SOLID);
    expect(closed.get(x,y)).toBe(T.SOLID);
  }
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([
    [59,6,1,5,LENS_GATE],[43,101,4,1,LENS_GATE],
  ]);
  expect(ents.filter(e=>e.type==='platform')).toEqual([{type:'platform',...L.cabin,suspended:true}]);
  const c=L.cabin;
  for(let x=c.x;x<c.x+c.w;x++){
    for(let y=c.y+c.dy-2;y<=c.y;y++)expect(map.get(x,y),x+','+y).toBe(T.EMPTY);
    expect(map.get(x,L.cabinCatch)).toBe(T.SOLID);
  }
  for(const [x,y] of [L.start,L.signal,L.shutter])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  for(const [l,r,f] of [...L.frame.boards,...L.starTreads])for(let x=l;x<=r;x++)expect(map.get(x,f)).toBe(T.ONEWAY);
  expect([...map.data].some(t=>t===T.SPIKE||t===T.WATER||t===T.LAVA||t===T.FAKE||t===T.BREAK)).toBe(false);
});
