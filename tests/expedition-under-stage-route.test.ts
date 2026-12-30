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








import {RETAKE_LAYOUT as R,RETAKE_STAGE_GATE,RETAKE_STAGE_NEED} from '../src/world/retake-route';
import {makeUnderStage} from '../src/world/expedition-under-stage';
import {UNDER_STAGE_LAYOUT as A} from '../src/world/under-stage-route';
import {T} from '../src/engine/tilemap';
import {Tigran} from '../src/game/entities/tigran';

function enter(j:Walker){
  j.until(()=>j.p.def.id==='x_stage',180,'right');j.tick(6);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
}
function withdraw(j:Walker){
  align(j,26.5);jump(j,23.5,13);jump(j,19.5,11);
  j.until(()=>j.p.def.id==='x_hall',240,'left');j.tick(10);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
}
test('real Hall crossing, settled porch, low caught landing and ordinary retreat without engaging',()=>{
  const s=newSave(),j=fixture(s,'x_hall',105.5,10.375,false);j.tick(8);
  enter(j);
  align(j,20.5);expect(foot(j),j.status()).toBe(11);
  align(j,23.5);expect(foot(j),j.status()).toBe(13);
  align(j,27.5);expect(foot(j),j.status()).toBe(15);
  j.tick(62);
  const b=j.p.ents.find((e):e is Tigran=>e instanceof Tigran)!;
  expect([j.p.lockedDoors,b.awake,j.p.hp,s.abilities,s.collected]).toEqual([false,false,5,[],[]]);
  withdraw(j);
  expect([s.flags['boss:tigran'],s.bosses,s.collected]).toEqual([undefined,[],[]]);
},25000);

test('walking beyond the pad without accepting never starts or locks the arena',()=>{
  const s=newSave(),j=fixture(s,'x_hall',105.5,10.375,false);j.tick(8);enter(j);
  align(j,46.5);j.tick(85);
  const b=j.p.ents.find((e):e is Tigran=>e instanceof Tigran)!;
  expect([j.p.lockedDoors,b.awake,j.p.hp,s.flags['boss:tigran']]).toEqual([false,false,5,undefined]);
  withdraw(j);
},25000);

test('a canonical old win can walk across the entire true deck and retreat before entering Retake',()=>{
  const s=newSave();s.flags['boss:tigran']=1;
  const j=fixture(s,'x_hall',105.5,10.375,false);j.tick(8);enter(j);
  align(j,28.5);align(j,78.5);
  align(j,87.5);j.tick(8);
  expect([j.p.def.id,foot(j),j.p.hp,s.coins,s.collected]).toEqual(['x_stage',15,5,0,[]]);
  expect(j.x()).toBeGreaterThan(87);
  expect(s.visited.includes('x_retake')).toBe(false);
  align(j,40.5);
  withdraw(j);
},25000);

test('matching Hall edges, mounted Retake victory gate and rooted native gate over the unchanged battle lane',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {boundaries,parseRoom}=await import('../src/world/room');
  const stage=EXPEDITION.find(r=>r.id==='x_stage')!,hall=parseRoom(EXPEDITION.find(r=>r.id==='x_hall')!).map;
  expect([stage.x,stage.y,stage.footprint,stage.secret]).toEqual([-6,20,['1111','0001'],true]);
  const {map,ents}=parseRoom(stage);
  for(const b of boundaries(stage))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe(x===0&&y>=6&&y<=10||y===33&&x>=103&&x<=106?T.EMPTY:T.SOLID);
    if(x===0&&y>=6&&y<=10)expect(hall.get(119,y)).toBe(T.EMPTY);
  }
  const [gx,top,bottom]=A.retreat;
  expect([map.get(gx,top-1),map.get(gx,bottom+1)]).toEqual([T.SOLID,T.SOLID]);
  for(let y=top;y<=bottom;y++)expect(map.get(gx,y)).toBe(T.EMPTY);
  const [l,r,f]=A.lane;
  for(let x=l;x<=r;x++){
    expect(map.get(x,f)).toBe(T.SOLID);
    for(let y=4;y<f;y++)expect(map.get(x,y)).toBe(T.EMPTY);
  }
  for(const [x,y] of [A.start,A.boss])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents.map(e=>e.type).sort()).toEqual(['boss','gate','gate','gate','start']);
  for(const [x,y,w,h] of [[R.stage[0],R.stage[2],4,1],[R.curtain[0],R.curtain[1],1,7]])
    expect(ents.find(e=>e.type==='gate'&&e.x===x&&e.y===y)).toMatchObject({flag:RETAKE_STAGE_GATE,need:RETAKE_STAGE_NEED,w,h});
  const sealed=makeUnderStage(true);
  expect(sealed.rows[33]!.slice(103,107)).toBe('####');expect(sealed.rows[10]![89]).toBe('#');
  expect(ents.find(e=>e.type==='gate')).toMatchObject({flag:'boss:tigran',x:gx,y:top,h:bottom-top+1});
});
