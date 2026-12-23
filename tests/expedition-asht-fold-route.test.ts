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





import {ASHT_FOLD_LAYOUT as A,ASHT_FOLD_HEART} from '../src/world/asht-fold-route';
import {ASHT_ORCHARD_PURSES} from '../src/world/asht-orchard-route';
import {T} from '../src/engine/tilemap';
import {Khurshed} from '../src/game/entities/bosses3';
import {Gate} from '../src/game/entities/mech';
import {makeAshtFold} from '../src/world/expedition-asht-fold';
import {WOOL_FOLD_GATE,WOOL_LAYOUT} from '../src/world/wool-route';

function enter(j:Walker){
  align(j,20.5);jump(j,17.5,13);jump(j,16.5,10);
  jump(j,13.5,8);
  j.until(()=>j.p.def.id==='a_fold',220,'left');j.tick(6);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
}
function drop(j:Walker,f:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===f,75);
}
function retreat(j:Walker){
  align(j,95.5);jump(j,97.5,13);jump(j,101.5,11);
  j.until(()=>j.p.def.id==='a_orchard',220,'right');j.tick(8);
  expect(foot(j),j.status()).toBe(11);
  align(j,6.5);jump(j,10.5,8);walk(j,16.5);j.tick(12);
  expect(foot(j),j.status()).toBe(10);
  drop(j,13);align(j,21.5);
  expect([foot(j),j.p.hp,j.p.save.abilities,j.p.save.collected.includes(ASHT_ORCHARD_PURSES[1].key)],j.status()).toEqual([14,5,[],false]);
}
test('actual Orchard apron passes over the old cache, reaches quiet Fold and returns before the challenge',()=>{
  const s=newSave(),j=fixture(s,'a_orchard',23.5,13.375,false);j.tick(10);
  enter(j);
  const b=j.p.ents.find((e):e is Khurshed=>e instanceof Khurshed)!;
  expect(b.awake).toBe(false);
  align(j,97.5);expect(foot(j),j.status()).toBe(13);
  align(j,94.5);expect(foot(j),j.status()).toBe(15);
  j.tick(45);
  expect([j.p.lockedDoors,b.awake,j.p.hp,s.coins,s.abilities,s.collected]).toEqual([false,false,5,0,[],[]]);
  retreat(j);
},20000);

test('an old winner can leave the actual Fold nook without taking the old Orchard purse',()=>{
  const s=newSave();s.flags['boss:khurshed']=1;
  const j=fixture(s,'a_orchard',23.5,13.375,false);j.tick(10);
  enter(j);align(j,94.5);expect(foot(j)).toBe(15);
  retreat(j);
},20000);

test.each([0,1])('post-win dry cache and separately accessible sheep ledge with water proof %i',water=>{
  const s=newSave();s.flags['boss:khurshed']=1;s.collected=[ASHT_FOLD_HEART];s.flags['lamb:fold']=1;
  if(water)s.flags[WOOL_FOLD_GATE]=water;
  const j=fixture(s,'a_orchard',23.5,13.375,false);j.tick(10);enter(j);
  align(j,78.5);align(j,18.5);expect(foot(j),j.status()).toBe(15);
  // Cross the new open load hatch on its ordinary dry ledge, never drop into Wool.
  jump(j,15.5,14);align(j,14.25);jump(j,12.5,15);align(j,11.5);
  expect(j.p.map.get(Math.floor(j.x()),14),j.status()).toBe(T.FAKE);
  align(j,12.5);jump(j,14.5,14);align(j,16.5);jump(j,18.5,15);align(j,20.5);jump(j,24.5,12);
  expect([foot(j),j.p.hp,s.abilities,s.collected],j.status()).toEqual([12,5,[],[ASHT_FOLD_HEART]]);
  walk(j,32.5);j.tick(12);
  expect([foot(j),j.p.hp],j.status()).toEqual([15,5]);
},20000);

test('the closed builder preserves the Orchard seam, old gate volumes, tea and hidden reward placement',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {boundaries,parseRoom}=await import('../src/world/room');
  const f=makeAshtFold(true),o=parseRoom(EXPEDITION.find(r=>r.id==='a_orchard')!).map;
  const {map,ents}=parseRoom(f);
  expect([f.x,f.y,f.footprint,f.secret]).toEqual([-26,-14,['1111','0001'],true]);
  for(const b of boundaries(f))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe(x===119&&y>=6&&y<=10?T.EMPTY:T.SOLID);
    if(x===119&&y>=6&&y<=10)expect(o.get(0,y)).toBe(T.EMPTY);
  }
  for(let x=13;x<=16;x++)expect(map.get(x,16)).toBe(T.SOLID);
  for(const [x,t,b] of [A.retreat,A.vaultGate]){
    expect([map.get(x,t-1),map.get(x,b+1)]).toEqual([T.SOLID,T.SOLID]);
    for(let y=t;y<=b;y++)expect(map.get(x,y)).toBe(T.EMPTY);
  }
  for(const [x,y] of [A.start,A.tea,A.boss])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect([map.get(A.lamb[0],A.lamb[1]),map.get(A.lamb[0],A.lamb[1]+1)]).toEqual([T.EMPTY,T.ONEWAY]);
  expect([map.get(A.heart[0],A.heart[1]-1),map.get(A.heart[0],A.heart[1]),map.get(A.heart[0],A.heart[1]+1)]).toEqual([T.FAKE,T.FAKE,T.SOLID]);
  expect(ents.filter(e=>e.type==='heart').map(e=>[e.key,e.concealed])).toEqual([[ASHT_FOLD_HEART,true]]);
  expect(ents.some(e=>e.type==='save'||e.type==='secret'||e.type==='whisper')).toBe(false);
});

test('the authored Fold hatch changes only the intended opening and collar; all old reward and encounter anchors remain',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {parseRoom}=await import('../src/world/room');
  const active=EXPEDITION.find(r=>r.id==='a_fold')!;
  const before=makeAshtFold(true),{map,ents}=parseRoom(active);
  expect(active).toEqual(makeAshtFold(true,true));
  expect(ents.filter(e=>!('flag' in e&&(
    e.flag===WOOL_FOLD_GATE||A.woolCollar.jambs.some(([x,y])=>e.x===x&&e.y===y)
  )))).toEqual(before.ents);
  const [left,right,row]=A.wool;
  expect(active.rows.slice(row-1,row+1).map(r=>r.slice(left,right+1))).toEqual(['....','....']);
  const [dl,dr,dy]=A.woolCollar.deck;
  for(let x=dl;x<=dr;x++)expect([map.get(x,dy-2),map.get(x,dy-1),map.get(x,dy)])
    .toEqual([T.EMPTY,T.EMPTY,T.ONEWAY]);
  for(let y=A.blind[1];y<=A.blind[3];y++)for(let x=A.blind[0];x<=A.blind[2];x++){
    expect(map.get(x,y),x+','+y).toBe(T.FAKE);
  }
  for(let y=0;y<active.rows.length;y++)for(let x=0;x<active.rows[y].length;x++){
    if(x>=left&&x<=right&&y>=row-1&&y<=row||x>=dl&&x<=dr&&y===dy||
       x>=A.woolCollar.cap[0]&&x<=A.woolCollar.cap[1]&&y===A.woolCollar.cap[2])continue;
    expect(active.rows[y][x],x+','+y).toBe(before.rows[y][x]);
  }
});

test('each Wool roof column enters the dry Fold collar before victory and returns by actual input',()=>{
  const [left,right]=WOOL_LAYOUT.fold.wool;
  for(let x=left;x<=right;x++){
    const s=newSave();
    s.flags[WOOL_FOLD_GATE]=1;
    const j=fixture(s,'a_wool',x+.5,3-.625,false);
    j.tick(5);
    expect(foot(j),j.status()).toBe(3);
    j.tick(1,x%2?'left':'right');j.tick(2);
    expect(Math.floor(j.x()),j.status()).toBe(x);
    j.until(()=>j.p.def.id==='a_fold',35,'jump');
    j.tick(15);
    const boss=j.p.ents.find((e):e is Khurshed=>e instanceof Khurshed)!;
    const gates=j.p.ents.filter((e):e is Gate=>e instanceof Gate);
    for(const [gx,gy] of A.woolCollar.jambs)
      expect(gates.find(g=>g.x/TILE===gx&&g.y/TILE===gy)?.solid.active).toBe(true);
    expect([foot(j),j.p.player.onGround,boss.awake,j.p.lockedDoors],j.status()).toEqual([14,true,false,false]);
    for(const action of ['left','right'] as const){
      j.tick(45,action);j.tick(24,action,'jump');j.tick(20);
      expect(j.p.def.id,j.status()).toBe('a_fold');
      expect(j.p.player.x>=15*TILE&&j.p.player.x+j.p.player.body.w<=17*TILE,j.status()).toBe(true);
      expect([foot(j),boss.awake,j.p.lockedDoors],j.status()).toEqual([14,false,false]);
    }
    j.tick(1,'down','jump');
    j.until(()=>j.p.def.id==='a_wool',60);
    expect([j.p.hp,j.p.save.coins,j.p.save.collected,j.p.save.bosses,s.flags['lamb:fold'],s.flags['boss:khurshed']],j.status())
      .toEqual([5,0,[],[],undefined,undefined]);
    expect(j.p.save.abilities).toEqual([]);
  }
},20000);

test('only the actual water proof opens the outside hatch, and historical Khurshed enables only the internal shutters',()=>{
  const s=newSave();s.bosses.push('khurshed');
  const j=fixture(s,'a_fold',15.5,14-.625,false);
  const gates=j.p.ents.filter((e):e is Gate=>e instanceof Gate);
  const external=gates.find(g=>g.flag===WOOL_FOLD_GATE)!;
  expect(external.solid.active).toBe(true);
  const jambs=A.woolCollar.jambs.map(([x,y])=>gates.find(g=>g.x/TILE===x&&g.y/TILE===y)!);
  expect(jambs.every(g=>g.flag==='all:boss:khurshed'&&!g.solid.active)).toBe(true);
  expect(j.p.ents.some(e=>e instanceof Khurshed)).toBe(false);
  j.tick(5);
  j.tick(1,'down','jump');
  j.tick(35);
  expect(j.p.def.id,j.status()).toBe('a_fold');
  expect([j.p.hp,s.flags[WOOL_FOLD_GATE],s.flags['boss:khurshed'],s.collected]).toEqual([5,undefined,undefined,[]]);
},20000);
