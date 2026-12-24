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







import {UNDER_HALL_PURSE,UNDER_HALL_LAYOUT as A} from '../src/world/under-hall-route';
import {T} from '../src/engine/tilemap';
import {SavePoint} from '../src/game/entities/items';

function enter(j:Walker){
  j.until(()=>j.p.def.id==='x_hall',125,'right');j.tick(6);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
}
function drop(j:Walker,f:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===f,75);
}

test('actual ordinary Drop entrance, no-kit rest and physical reverse both settle on real floors',()=>{
  const s=newSave(),j=fixture(s,'x_drop',77.5,26.375,false);j.tick(10);
  enter(j);
  align(j,20.5);j.tick(1,'up');
  const save=j.p.ents.find((e):e is SavePoint=>e instanceof SavePoint)!;
  expect(save.sitting).toBe(true);
  expect([j.x(),foot(j),s.room,s.saveId,s.abilities,s.collected],j.status()).toEqual([19.875,11,'x_hall','x_hall',[],[]]);
  expect(j.p.map.solidRect(j.p.player.x,j.p.player.y,j.p.player.body.w,j.p.player.body.h)).toBe(false);
  j.until(()=>j.p.def.id==='x_drop',210,'left');j.tick(9);
  expect([foot(j),j.p.hp],j.status()).toEqual([28,5]);
  align(j,80.5);jump(j,77.5,27);
  expect([foot(j),s.deaths,s.collected],j.status()).toEqual([27,0,[]]);
},25000);

test('short first landing and upper bank have true no-ability catches and reverse',()=>{
  const s=newSave(),j=fixture(s,'x_drop',77.5,26.375,false);j.tick(10);enter(j);
  align(j,28.5);expect(foot(j),j.status()).toBe(14);
  align(j,29.5);jump(j,33.5,11);
  align(j,38.5);expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
  align(j,27.5);expect(foot(j),j.status()).toBe(14);
  align(j,26.5);jump(j,23.5,11);
  j.until(()=>j.p.def.id==='x_drop',255,'left');j.tick(8);
  expect([foot(j),j.p.hp,s.abilities,s.collected],j.status()).toEqual([28,5,[],[]]);
},25000);

test('both shores of the separate dry cache shaft have ordinary body return and unmerged exact reward placement',()=>{
  const s=newSave();s.collected=[UNDER_HALL_PURSE];
  const j=fixture(s,'x_drop',77.5,26.375,false);j.tick(10);enter(j);
  align(j,13.5);
  for(const f of [14,17,20,23])drop(j,f);
  align(j,9.5);
  expect(j.p.map.get(Math.floor(j.x()),22)).toBe(T.FAKE);
  align(j,13.5);
  for(const f of [20,17,14,11])jump(j,13.5,f);
  expect([foot(j),j.p.hp,s.coins,s.collected],j.status()).toEqual([11,5,0,[UNDER_HALL_PURSE]]);
},25000);

test('the far work bank and intermediate shelf are ordinary two-way terrain to the Stage apron',()=>{
  const s=newSave(),j=fixture(s,'x_hall',82.5,10.375,false);j.tick(12);
  align(j,94.5);expect(foot(j),j.status()).toBe(13);
  align(j,95.5);jump(j,99.5,11);
  j.until(()=>j.p.def.id==='x_stage',210,'right');j.tick(8);
  expect([foot(j),j.p.hp,s.abilities],j.status()).toEqual([11,5,[]]);
  j.until(()=>j.p.def.id==='x_hall',90,'left');j.tick(8);
  align(j,89.5);expect(foot(j),j.status()).toBe(13);
  align(j,87.5);jump(j,84.5,11);
  expect([foot(j),j.p.hp,s.collected],j.status()).toEqual([11,5,[]]);
},15000);

test('three reciprocal Hall seams are real while other future faces stay solid',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {boundaries,parseRoom}=await import('../src/world/room');
  const hall=EXPEDITION.find(r=>r.id==='x_hall')!,drop=parseRoom(EXPEDITION.find(r=>r.id==='x_drop')!).map,stage=parseRoom(EXPEDITION.find(r=>r.id==='x_stage')!).map;
  expect([hall.x,hall.y,hall.footprint,hall.secret]).toEqual([-10,20,['1111','1001'],true]);
  const {map,ents}=parseRoom(hall),frame=parseRoom(EXPEDITION.find(r=>r.id==='x_frame')!).map;
  for(const b of boundaries(hall))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe((x===0||x===119)&&y>=6&&y<=10||x>=13&&x<=16&&y===33?T.EMPTY:T.SOLID);
    if(x===0&&y>=6&&y<=10)expect(drop.get(89,y+17)).toBe(T.EMPTY);
    if(x===119&&y>=6&&y<=10)expect(stage.get(0,y)).toBe(T.EMPTY);
    if(x>=13&&x<=16&&y===33)expect(frame.get(x+60,0)).toBe(T.EMPTY);
  }
  expect([map.get(19,11),map.get(20,11)]).toEqual([T.SOLID,T.SOLID]);
  expect(ents.filter(e=>e.type==='enemy').map(e=>[e.kind,e.x,e.y])).toEqual([['echo',...A.echo]]);
  expect(ents.filter(e=>e.type==='coins').map(e=>[e.key,e.amount,e.concealed])).toEqual([[UNDER_HALL_PURSE,15,true]]);
  expect(ents.some(e=>['whisper','secret','heart'].includes(e.type))).toBe(false);
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([[13,33,4,1,'ab:double']]);
});
