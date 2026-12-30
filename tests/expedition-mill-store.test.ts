import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { newSave,deserialize,serialize } from '../src/game/save';
import { questsForJournal,questState } from '../src/game/quests';
import { CoinCache } from '../src/game/entities/items';
import { MillCargo } from '../src/game/entities/mill';
import { Npc,pickTalk } from '../src/game/entities/npcs';
import { Hopper } from '../src/game/entities/enemies';
import { DialogModal } from '../src/ui/dialog';
import { EXPEDITION } from '../src/world/expedition';
import { MILL_STORE_LAYOUT as a,MILL_STORE_MASK,MILL_STORE_PURSE,isAuthoredMillStore,makeMillStore } from '../src/world/expedition-mill-store';
import { previewPassages } from '../src/world/preview-passages';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { VARZOB } from '../src/world/rooms/varzob';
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
const pass=room('v_pass'),store=room('v_mill_store'),roof=room('v_roof');

function fixture(save=newSave(),origin='v_pass',px=42.5,floor=11){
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
  return {tick,stand,walk,up,drop,save,p,x,f,recorded};
}
type Fixture = ReturnType<typeof fixture>;
function enterStore(j:Fixture){
  j.tick(8);j.stand(11);j.walk(44.5);
  for(const f of [8,5,2]){j.up();j.stand(f);}
  j.up();expect(j.p.def.id).toBe('v_mill_store');
}
function reachHalim(j:Fixture){
  j.walk(14.5);
  for(let n=0;j.f()>23&&n<4;n++)j.up();
  j.stand(23);j.walk(7.4);j.stand(23);
  const halim=j.p.ents.find(e=>e instanceof Npc&&e.id==='halim') as Npc;
  expect(halim.near(j.p)).toBe(true);
}
async function talk(j:Fixture){
  j.tick(1,'up');
  await vi.waitFor(()=>expect(j.p.modal).toBeInstanceOf(DialogModal));
  return j.p.modal as DialogModal;
}
function advance(j:Fixture){
  const m=j.p.modal as DialogModal,i=m.i;
  for(let n=0;m.i===i&&n<16;n++){j.tick(10);j.tick(1,'confirm');}
  expect(m.i).toBe(i+1);
}
function finish(j:Fixture){while(j.p.modal instanceof DialogModal)advance(j);}

test('091 exact sole reciprocal d100/d103; sealed sides, no false roof, old cache identity and Classical layout',()=>{
  const frontier=makeMillStore(),{map,ents}=parseRoom(frontier);
  expect(isAuthoredMillStore(store)).toBe(true);
  const classic=VARZOB.find(r=>r.id===store.id)!;
  expect(isAuthoredMillStore(classic)).toBe(false);
  expect(checkRoomShape(store)).toEqual([]);
  expect([store.x,store.y,store.w,store.h,store.footprint]).toEqual([0,-11,1,2,MILL_STORE_MASK]);
  expect(a.passRoof).toEqual([a.pass[0]+30,a.pass[1]+30,0]);
  const holes=[];
  for(const b of boundaries(frontier))for(let t=0;t<b.length;t++){
    const x=b.x+(b.dy?t:0),y=b.y+(b.dx?t:0);
    if(map.get(x,y)!==T.SOLID)holes.push([x,y]);
  }
  expect(holes).toEqual([13,14,15,16].map(x=>[x,33]));
  expect(previewPassages(pass,store,1,-1)).toEqual([[],[],[]]);
  expect(previewPassages(store,pass,0,2)).toEqual([[],[],[]]);
  expect(previewPassages(store,roof,0,-1)).toEqual([]);
  const coin=ents.find(e=>e.type==='coins')!, archived=parseRoom(classic).ents.find(e=>e.type==='coins')!;
  expect(coin).toMatchObject({key:'coins:'+classic.id+':'+archived.x+','+archived.y,amount:35,purse:true});
  expect(ents.filter(e=>e.type==='npc').map(e=>e.id)).toEqual(['halim']);
  expect(ents.filter(e=>e.type==='millCargo').map(e=>e.display)).toEqual([true]);
  expect(ents.some(e=>['save','shrine','secret','gate','lever'].includes(e.type))).toBe(false);
  expect([map.get(coin.x,coin.y-1),map.get(coin.x,coin.y),map.get(coin.x,coin.y+1)]).toEqual([T.FAKE,T.FAKE,T.SOLID]);
});

test('091 actual Play/Input crosses both ways with no abilities, no pickup or quest and a live Hopper in the Pass',()=>{
  const j=fixture();
  expect(j.p.ents.some(e=>e instanceof Hopper)).toBe(true);
  const hp=j.p.hp;
  enterStore(j);reachHalim(j);
  expect(j.save.abilities).toEqual([]);
  expect(j.save.flags['q:mill_flour']).toBeUndefined();
  expect(j.save.flags['qi:mill_flour']).toBeUndefined();
  expect(j.save.collected).not.toContain(MILL_STORE_PURSE);
  expect(j.p.ents.filter(e=>e instanceof MillCargo&&e.display)).toHaveLength(1);
  j.walk(14.5);
  for(const f of [26,29,32]){j.drop();j.stand(f);}
  j.drop();expect(j.p.def.id).toBe('v_pass');j.stand(2);
  expect(j.p.hp).toBe(hp);
});

test('091 Halim starts only at the final line; incomplete legacy return can resume and awards +70 once',async()=>{
  const j=fixture();enterStore(j);reachHalim(j);
  const order=await talk(j);
  expect(order.script.some(line=>line.text.includes('завален')||/лоток|лотком/i.test(line.text))).toBe(true);
  advance(j);expect(j.save.flags['q:mill_flour']).toBeUndefined();
  finish(j);expect(j.save.flags['q:mill_flour']).toBe(1);
  expect(j.save.flags['qi:mill_flour']).toBeUndefined();
  const q=questsForJournal().find(q=>q.id==='mill_flour')!;
  expect(questState(j.save,q)).toBe('active');expect(q.hint(j.save)).toMatch(/лоток|лотка|Шахта противовеса/i);
  const save=deserialize(serialize(j.save));
  save.flags['qi:mill_flour']=1;save.flags['talk:q_mill_return']=1;save.coins=11;
  const k=fixture(save,'v_mill_store',7.4,23);k.tick(10);
  const got=await talk(k);expect(got.script.some(line=>line.text.includes('Юсуф'))).toBe(true);
  advance(k);expect(k.save.coins).toBe(11);expect(questState(k.save,q)).toBe('active');
  finish(k);expect(k.save.coins).toBe(81);
  expect(questState(k.save,q)).toBe('done');
  expect(deserialize(k.recorded.at(-1)!).coins).toBe(81);
  expect(pickTalk(k.p,'halim').key).toBe('talk:q_mill_after');
  k.tick(12);await talk(k);finish(k);
  expect(k.save.coins).toBe(81);
});

test('091 the covered repair niche is optional, preserves +35 once and has an ordinary return',()=>{
  const j=fixture();
  enterStore(j);reachHalim(j);j.walk(19);
  j.tick(22,'jump','right');j.tick(24);
  j.walk(23.5);j.stand(20);
  j.up();j.stand(17);j.walk(24.3);
  expect(j.p.fakeAlpha).toBe(1);expect(j.save.collected).not.toContain(MILL_STORE_PURSE);
  j.walk(27.5);j.stand(17);
  expect(j.p.fakeAlpha).toBeLessThan(.9);
  expect(j.save.coins).toBe(35);expect(j.save.collected).toContain(MILL_STORE_PURSE);
  expect(deserialize(j.recorded.at(-1)!).coins).toBe(35);
  j.walk(23.3);j.walk(20.2);j.walk(14.5);j.stand(23);
  j.p.loadRoom('v_mill_store','start');
  expect(j.p.ents.some(e=>e instanceof CoinCache)).toBe(false);
  expect(j.save.coins).toBe(35);
});
