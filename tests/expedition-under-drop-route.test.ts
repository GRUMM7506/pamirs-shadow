import {createHash} from 'node:crypto';
import {makeUnderDrop} from '../src/world/expedition-under-drop';
import {checkRoomShape,ownsCell,parseRoom} from '../src/world/room';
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






import {ROOTS_DROP_FACE,UNDER_DROP_LAYOUT as A,UNDER_DROP_MASK,UNDER_DROP_LEGACY_MASK,isAuthoredUnderDrop} from '../src/world/under-drop-route';
import {ROOTS_PURSE,ROOTS_SECRET} from '../src/world/fann-roots';
import {T} from '../src/engine/tilemap';

function drop(j:Walker,f:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===f,75);
}
function enter(j:Walker){
  align(j,134.5);expect(foot(j),j.status()).toBe(48);
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.def.id==='x_drop',70);j.tick(12);
  expect([foot(j),j.p.hp],j.status()).toEqual([2,5]);
}

test('ordinary Roots walk crosses the concealed transfer floor without disclosure; deliberate native descent and ordinary return',()=>{
  const s=newSave(),j=fixture(s,'k_root',130.5,47.375,false);j.tick(10);
  align(j,136.5);align(j,132.5);
  expect([j.p.def.id,foot(j),j.p.hp,s.visited.includes('x_drop'),s.collected],j.status()).toEqual(['k_root',48,5,false,[]]);
  enter(j);
  for(const f of [5,8,11,14,17,20,23])drop(j,f);
  align(j,47.5);expect([foot(j),j.p.hp,s.coins,s.abilities,s.collected],j.status()).toEqual([23,5,0,[],[]]);
  align(j,44.5);
  for(const f of [20,17,14,11,8,5,2])jump(j,44.5,f);
  j.tick(2);j.until(()=>j.p.def.id==='k_root',60,'jump');j.tick(22);
  expect([foot(j),j.p.hp,s.abilities,s.collected,s.deaths],j.status()).toEqual([46,5,[],[],0]);
  // The return boost leads to the earlier board, not into the old +30.
  // A separate normal hop still reaches the old wall pocket afterwards.
  align(j,134.5);jump(j,138.5,45);
  j.until(()=>s.collected.includes(ROOTS_PURSE),125,'right');
  expect([s.coins,s.collected,s.deaths],j.status()).toEqual([30,[ROOTS_SECRET,ROOTS_PURSE],0]);
},25000);

test('all four Drop builder variants preserve exact a207e5e geometry, safe roof and canonical archive',()=>{
  const variants=[];
  for(let bits=0;bits<4;bits++){
    const room=makeUnderDrop(!!(bits&2),!!(bits&1));
    expect(room.footprint).toEqual(UNDER_DROP_MASK);
    expect(checkRoomShape(room)).toEqual([]);
    const {map}=parseRoom(room);
    for(const [i,j] of [[0,0],[1,2],[2,2]]){
      expect(ownsCell(room,i,j)).toBe(false);
      for(let y=j*17;y<(j+1)*17;y++)for(let x=i*30;x<(i+1)*30;x++)expect(map.get(x,y)).toBe(T.SOLID);
    }
    // Complete solid roof is genuine physical clearance above these 19 air tiles.
    expect(ownsCell(room,2,0)).toBe(true);
    for(let x=60;x<=78;x++)expect([map.get(x,16),map.get(x,17)]).toEqual([T.SOLID,T.EMPTY]);
    expect(isAuthoredUnderDrop(room)).toBe(true);
    expect(isAuthoredUnderDrop({...room,footprint:[...UNDER_DROP_LEGACY_MASK]})).toBe(true);
    expect(isAuthoredUnderDrop({...room,zone:'city'})).toBe(false);
    expect(isAuthoredUnderDrop({...room,x:room.x+1})).toBe(false);
    expect(isAuthoredUnderDrop({...room,footprint:['010','011','000']})).toBe(false);
    const record={...room};delete record.footprint;variants.push(record);
  }
  expect(createHash('sha256').update(JSON.stringify(variants)).digest('hex')).toBe('579b3e64585e149352e6592298cdbc40db1bef3faaf3c6a1eff848d72c791278');
});

test('real Drop perimeters and both fake seam spans match while old Roots rewards and Old Bolt do not change',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {boundaries,parseRoom}=await import('../src/world/room');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const root=EXPEDITION.find(r=>r.id==='k_root')!,o=EXPEDITION.find(r=>r.id==='x_drop')!,hall=parseRoom(EXPEDITION.find(r=>r.id==='x_hall')!).map;
  expect([o.x,o.y,o.footprint,o.secret]).toEqual([-13,19,UNDER_DROP_MASK,true]);
  const {map,ents}=parseRoom(o),r=parseRoom(root);
  for(const b of boundaries(o))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe(y===0&&x>=43&&x<=46?T.FAKE:x===89&&y>=23&&y<=27?T.EMPTY:T.SOLID);
    if(x===89&&y>=23&&y<=27)expect(hall.get(0,y-17)).toBe(T.EMPTY);
  }
  const [xl,xr,y]=ROOTS_DROP_FACE;
  for(let x=xl;x<=xr;x++)
    expect([r.map.get(x,y-2),r.map.get(x,y-1),r.map.get(x,y),map.get(x-90,0)]).toEqual([T.ONEWAY,T.EMPTY,T.FAKE,T.FAKE]);
  expect(previewOpenings(root,o,4,3)).toEqual([]);expect(previewOpenings(o,root,1,-1)).toEqual([]);
  expect(r.ents.find(e=>e.key===ROOTS_SECRET)).toMatchObject({x:139,y:43,w:5,h:2});
  expect(r.ents.find(e=>e.key===ROOTS_PURSE)).toMatchObject({x:141,y:44,amount:30});
  expect(r.ents.find(e=>e.x===13&&e.type==='gate')).toMatchObject({y:49,w:4,flag:'k_fann_drain_latch'});
  expect(ents.filter(e=>e.type==='enemy').map(e=>[e.kind,e.x,e.y])).toEqual([['static',...A.still],['pixel',...A.pixel]]);
  expect(ents.some(e=>['whisper','secret','coins','heart','gate','save'].includes(e.type))).toBe(false);
  expect(map.get(A.sign[0],A.sign[1]+1)).toBe(T.SOLID);
  expect(map.get(A.still[0],A.still[1]+1)).toBe(T.SOLID);
});
