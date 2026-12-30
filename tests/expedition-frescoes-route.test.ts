import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { Guardian } from '../src/game/entities/enemies';
import { FrescoModal } from '../src/game/entities/npcs';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import {RUINS_PALM_ROOM,RUINS_PALM_LAYOUT as PALM,RUINS_PALM_EXIT_GATE} from '../src/world/palm-route';
import { FRESCO_HALL_PANELS, FRESCO_HALL_ROOM as HALLS, frescoHall } from '../src/world/expedition-frescoes';
import { HALL_CACHE, hall } from '../src/world/expedition-hall';
import { market } from '../src/world/expedition-market';
import { EXPEDITION } from '../src/world/expedition';
import { previewOpenings } from '../src/world/preview-passages';
import { THRESHOLD } from '../src/world/panjakent-threshold';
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
function fixture(save=newSave(),room=hall.id,px=7.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE;
  const status=()=>p.def.id+' x='+x()+' feet='+p.player.bottom/TILE+' hp='+p.hp;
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

function walk(j:Walker,target:number,n=400){
  const dir=j.x()<target?'right':'left';
  j.until(()=>dir==='right'?j.x()>=target:j.x()<=target,n,dir);
}
function eligible(){
  const s=newSave();s.abilities.push('swim');s.flags['boss:nahang']=1;s.flags[THRESHOLD.witnessed]=1;return s;
}
function align(j:Walker,x:number){
  walk(j,x);j.tick(10);
}
function down(j:Walker,f:number){
  j.tick(2);
  j.until(()=>foot(j)===f,70,'down');
}
function hop(j:Walker,f:number){
  j.tick(20,'jump');j.tick(25);
  expect(foot(j),j.status()).toBe(f);
}
function lowerHall(j:Walker){
  align(j,22.2);
  for(const f of [17,20,23,26])down(j,f);
  align(j,18.1);down(j,29);
  align(j,14.15);down(j,32);
  align(j,11.2);down(j,35);
  align(j,8.55);down(j,38);down(j,41);
  align(j,13.9);down(j,43);
  align(j,14.65);down(j,46);down(j,49);
}
function toFrescoes(j:Walker){
  j.tick(2);
  j.until(()=>j.p.def.id===HALLS,70,'down');
  j.tick(10);
}
function read(j:Walker,which:'a'|'b'){
  align(j,FRESCO_HALL_PANELS[which].x+.5);
  j.tick(1,'up');
  expect(j.p.modal).toBeInstanceOf(FrescoModal);
  expect((j.p.modal as FrescoModal).id).toBe(FRESCO_HALL_PANELS[which].id);
  j.tick(32);j.tick(1,'confirm');j.tick(2);
  expect(j.p.modal).toBeNull();
}
function upLadder(j:Walker){
  for(const f of [20,17,14,11])hop(j,f);
}
function over(j:Walker,dir:'left'|'right'){
  if(dir==='right'){
    align(j,31.4);
    j.tick(21,'right','jump');j.tick(20);
    expect(foot(j),j.status()).toBe(10);
    walk(j,41.1);
    j.tick(32,'right','jump');j.tick(14);
  }else {
    align(j,57.5);
    j.tick(18,'left','jump');j.tick(20);
    expect(foot(j),j.status()).toBe(10);
    walk(j,46.8);
    j.tick(32,'left','jump');j.tick(14);
  }
  expect(foot(j),j.status()).toBe(10);
  // Each outer apron is a single step above the adjoining stone shoulder.
  walk(j,dir==='right'?60.4:30.95);
  j.tick(9,dir);
  j.tick(19,dir,'jump');j.tick(25);
  expect(foot(j),j.status()).toBe(11);
}

test('106 historical ungated pairs remain exact; live Palm hatch is separate and hidden, old murals/cache preserved',()=>{
  expect(checkRoomShape(frescoHall)).toEqual([]);
  expect([frescoHall.x,frescoHall.y,frescoHall.footprint]).toEqual([-21,3,['111','100']]);
  for(const openings of [previewOpenings(hall,frescoHall,0,3),previewOpenings(frescoHall,hall,0,-1),
    previewOpenings(market,frescoHall,5,1),previewOpenings(frescoHall,market,-1,0)]){
    expect(openings.length).toBeGreaterThan(0);
    expect(openings.every(o=>o.gates.length===0)).toBe(true);
  }
  const live=EXPEDITION.find(r=>r.id===HALLS)!,palm=EXPEDITION.find(r=>r.id===RUINS_PALM_ROOM)!;
  expect(palm.secret).toBe(true);
  const [hl,hr,hy]=PALM.hall,[pl,pr,py]=PALM.bottom;
  expect(live.ents?.filter(e=>e.type==='gate'&&e.flag===RUINS_PALM_EXIT_GATE)).toEqual([{type:'gate',x:hl,y:hy,w:hr-hl+1,h:1,flag:RUINS_PALM_EXIT_GATE,style:'stone'}]);
  expect(palm.ents?.filter(e=>e.type==='gate'&&e.flag===RUINS_PALM_EXIT_GATE)).toEqual([{type:'gate',x:pl,y:py,w:pr-pl+1,h:1,flag:RUINS_PALM_EXIT_GATE,style:'stone'}]);
  expect(previewOpenings(live,palm,2,-1)).toEqual([]);
  expect(previewOpenings(palm,live,0,1).map(o=>o.gates)).toEqual(Array(3).fill([RUINS_PALM_EXIT_GATE]));
  const liveMap=parseRoom(live).map;
  for(const b of boundaries(live))for(let i=0;i<b.length;i++){const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    const old=x===0&&y>=6&&y<=10||y===0&&x>=13&&x<=16;
    expect(liveMap.get(x,y),`live ${x},${y}`).toBe(old||y===hy&&x>=hl&&x<=hr?T.EMPTY:T.SOLID);
  }
  const {map,ents}=parseRoom(frescoHall);
  for(const b of boundaries(frescoHall))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    const opened=(x===0&&y>=6&&y<=10)||(y===0&&x>=13&&x<=16);
    expect(map.get(x,y),`${x},${y}`).toBe(opened?T.EMPTY:T.SOLID);
  }
  for(const x of [73,74,75,76])expect(map.get(x,0)).toBe(T.SOLID);
  for(const e of Object.values(FRESCO_HALL_PANELS)){
    expect([map.get(e.x,e.y-1),map.get(e.x,e.y),map.get(e.x,e.y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
    expect(ents).toContainEqual({type:'fresco',...e});
    expect([liveMap.get(e.x,e.y-1),liveMap.get(e.x,e.y),liveMap.get(e.x,e.y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
    expect(live.ents).toContainEqual({type:'fresco',...e});
  }
  expect(ents.filter(e=>e.type==='enemy')).toEqual([{type:'enemy',kind:'guardian',x:43,y:14}]);
  expect(live.ents?.filter(e=>e.type==='enemy')).toEqual(ents.filter(e=>e.type==='enemy'));
  const h=parseRoom(hall);
  expect(h.map.get(8,44)).toBe(T.FAKE);
  expect(h.ents).toContainEqual({type:'coins',key:'coins:'+HALL_CACHE,purse:true,x:8,y:44,amount:30});
});

test('ordinary hero from the real Column Hall checkpoint reaches both paintings, returns by Market and restores both labels',()=>{
  const s=eligible(),j=fixture(s);
  lowerHall(j);toFrescoes(j);
  expect(foot(j),j.status()).toBe(2);
  for(const f of [5,8,11])down(j,f);
  align(j,21.35);for(const f of [14,17,20,23])down(j,f);
  read(j,'a');
  expect(s.frescoes).toEqual([FRESCO_HALL_PANELS.a.id]);
  align(j,21.35);upLadder(j);
  over(j,'right');read(j,'b');
  expect(s.frescoes).toEqual([FRESCO_HALL_PANELS.a.id,FRESCO_HALL_PANELS.b.id]);
  expect(deserialize(j.recorded.at(-1)!).frescoes).toEqual(s.frescoes);
  expect(j.p.ents.find(e=>e instanceof Guardian)?.dead).toBe(false);
  over(j,'left');
  j.until(()=>j.p.def.id===market.id,600,'left');
  expect(foot(j),j.status()).toBe(28);
  expect([j.p.hp,s.deaths,s.abilities,s.coins,s.collected]).toEqual([5,0,['swim'],0,[]]);
});

test('market samovar can reach both reciprocal seams, ascend the collar and return with no Light',()=>{
  const s=eligible(),j=fixture(s,market.id);
  j.until(()=>j.p.def.id===HALLS,500,'right');
  align(j,14.65);expect(foot(j),j.status()).toBe(11);
  for(const f of [8,5,2])hop(j,f);
  j.until(()=>j.p.def.id===hall.id,65,'jump');
  j.tick(13);
  expect(foot(j),j.status()).toBe(49);
  hop(j,46);align(j,14.4);for(const f of [43,41])hop(j,f);
  align(j,8.8);for(const f of [38,35,32])hop(j,f);
  align(j,13.9);hop(j,29);
  align(j,18.2);for(const f of [26,23])hop(j,f);
  align(j,22.3);for(const f of [20,17])hop(j,f);
  align(j,23.4);j.tick(16,'right','jump');j.tick(26);
  expect(foot(j),j.status()).toBe(14);
  hop(j,11);
  expect([j.p.hp,s.deaths,s.abilities,s.collected]).toEqual([5,0,['swim'],[]]);
});

test('the two already-reached sides need no witness, Light or lamps as a second gate',()=>{
  const s=newSave();s.flags['design:discover_r_palm']=1;
  const j=fixture(s,hall.id,14.6,48.375,false);
  toFrescoes(j);
  expect(foot(j),j.status()).toBe(2);
  for(const f of [5,8,11])down(j,f);
  j.until(()=>j.p.def.id===market.id,180,'left');
  j.until(()=>j.p.def.id===HALLS,130,'right');
  expect([foot(j),s.abilities,s.flags[THRESHOLD.witnessed],s.flags['design:discover_r_palm']]).toEqual([11,[],undefined,1]);
});

test('a living guardian tells before the low-lane ram; an ordinary jump dodges it and the west steps remain a retreat',()=>{
  const s=eligible(),j=fixture(s,market.id);
  j.until(()=>j.p.def.id===HALLS,500,'right');
  align(j,34.2);
  expect(foot(j),j.status()).toBe(15);
  const guard=j.p.ents.find((e):e is Guardian=>e instanceof Guardian)!;
  j.until(()=>guard.windup>0,1000);
  expect(j.p.hp,j.status()).toBe(5);
  // Retreat onto the real west shoulder rather than jumping at the
  // guardian's feet. A regular jump clears the last three tiles of height.
  j.tick(16,'left','jump');j.tick(25);
  expect(foot(j),j.status()).toBe(12);
  expect(guard.windup).toBe(0);
  j.tick(70);
  expect(guard.cx/TILE,j.status()).toBeLessThan(36);
  expect([j.p.hp,guard.dead,s.deaths,s.coins]).toEqual([5,false,0,0]);
});

test('old legitimate painting labels stay idempotent after Continue in the new room',()=>{
  const s=eligible();s.frescoes.push(FRESCO_HALL_PANELS.a.id);
  const j=fixture(s,HALLS);
  align(j,21.35);
  for(const f of [14,17,20,23])down(j,f);
  read(j,'a');
  expect(s.frescoes).toEqual([FRESCO_HALL_PANELS.a.id]);
  expect(j.recorded).toHaveLength(0);
  expect(s.abilities).toEqual(['swim']);
});
