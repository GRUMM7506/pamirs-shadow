import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {deserialize,newSave,serialize} from '../src/game/save';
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
function fixture(save=newSave(),room='p_watch_saddle',px=6.5,py=10.375,checkpoint=true){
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

function walk(j:Walker,target:number,n=400){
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


import {Eagle,Wolf} from '../src/game/entities/enemies';
import {WatchSaddle,WatchSaddleBasket} from '../src/game/entities/watch-saddle';
import {PAMIR_RETURN as PR} from '../src/world/pamir-return';
import {WATCH_SADDLE_BAG,WATCH_SADDLE_DONE} from '../src/world/watch-saddle-route';

const ready=()=>{
  const s=newSave();
  s.abilities=['dash','pogo','wall','swim','light','double','hook'];
  s.flags={p_watch_route_ready:1,pamir_rope_set:1,pamir_relief_done:1,[PR.sent]:1};
  s.bosses=['dark','leopard'];
  return s;
};
function go(j:Walker,id:string,dir:Action,n=600){
  j.until(()=>j.p.def.id===id,n,dir);j.tick(8);
}
const actors=(j:Walker)=>j.p.ents.filter(e=>e instanceof Wolf||e instanceof Eagle);
function begin(j:Walker){
  align(j,14.5);j.tick(1,'up');j.tick(3);
  expect(actors(j).filter(a=>a instanceof Wolf&&!a.dead),j.status()+' onGround='+j.p.player.onGround+' '+JSON.stringify(j.p.ents.filter(e=>e instanceof WatchSaddle).map(e=>({x:e.x,y:e.y,authored:e.authored})))).toHaveLength(2);
}
function drop(j:Walker,floor:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===floor,60);
}

test('real dry Vane merges into an enemy-free dock; once opted in the west stays open and returning resets the attempt',()=>{
  const s=ready();s.flags[PR.sent]=0;
  const j=fixture(s,'p_return_vane',39.5,8.375,false);j.tick(9);
  go(j,'p_watch_saddle','right');
  expect([foot(j),j.p.hp,actors(j).length],j.status()).toEqual([28,5,0]);
  align(j,14.5);j.tick(120);
  expect(actors(j)).toHaveLength(0);
  begin(j);
  go(j,'p_return_vane','left');expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
  expect([s.flags[WATCH_SADDLE_DONE],s.coins]).toEqual([undefined,0]);
  go(j,'p_watch_saddle','right');expect(actors(j)).toHaveLength(0);
  begin(j);expect(s.flags[WATCH_SADDLE_DONE]).toBeUndefined();
},30000);

test('a real non-kit opt-in or premature latch yields no waves, basket, or rewards',()=>{
  const s=ready();s.abilities=s.abilities.filter(a=>a!=='hook');
  s.flags['ab:hook']=1;
  const j=fixture(s,'p_watch_saddle',14.5,27.375,false);j.tick(8);
  j.tick(1,'up');j.tick(50);
  expect(actors(j)).toHaveLength(0);
  align(j,19.5);j.tick(1,'up');j.tick(8);
  expect(j.p.ents.some(e=>e instanceof WatchSaddleBasket)).toBe(true);
  expect([s.flags[WATCH_SADDLE_BAG],s.flags[WATCH_SADDLE_DONE],s.coins]).toEqual([undefined,undefined,0]);
},20000);

test('native latch requires sent report and saved completion, gates both sides until release and never pays again',()=>{
  for(const omitted of ['report','done','release','none'] as const){
    const s=ready();
    if(omitted==='report')s.flags[PR.sent]=-1;
    if(omitted!=='done')s.flags[WATCH_SADDLE_DONE]=1;
    if(omitted==='report'||omitted==='done')s.flags[WATCH_SADDLE_BAG]=1;
    const j=fixture(s,'p_watch_saddle',19.5,27.375,false);j.tick(8);
    if(omitted!=='release'){j.tick(1,'up');j.tick(12);}
    expect(s.flags[WATCH_SADDLE_BAG]).toBe(omitted==='release'?undefined:1);
    expect(s.coins).toBe(0);
    align(j,14.5);drop(j,31);
    j.tick(2);j.tick(1,'down','jump');
    if(omitted==='none'){
      j.until(()=>j.p.def.id==='p_turn',60);j.tick(25);
      expect([foot(j),j.p.hp],j.status()).toEqual([2,5]);
      go(j,'p_watch_saddle','jump');
      expect(j.p.hp).toBe(5);
    }else{
      j.tick(55);expect(j.p.def.id).toBe('p_watch_saddle');
      const turn=fixture(deserialize(serialize(s)),'p_turn',74.5,4.375,false);turn.tick(8);turn.tick(50,'jump');
      expect(turn.p.def.id).toBe('p_turn');
    }
  }
},35000);

test('old completed arena does not replay; an actually released alternate retains safe Turn recovery',()=>{
  const s=newSave();
  s.flags={[PR.sent]:1,[WATCH_SADDLE_DONE]:1,[WATCH_SADDLE_BAG]:1};
  s.coins=139;
  for(const [id,f] of [['p_watch_saddle',28],['p_turn',5]] as const){
    s.room=s.saveId=id;
    const j=fixture(deserialize(serialize(s)),id);j.tick(8);
    expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual([id,f,5]);
    expect(j.p.save).toMatchObject({coins:139,flags:s.flags,abilities:[]});
    if(id==='p_watch_saddle'){
      align(j,14.5);j.tick(1,'up');j.tick(65);expect(actors(j)).toHaveLength(0);
    }
  }
},25000);

test('real wolves and eagles can be beaten with native strikes and a genuine ring pull',()=>{
  const s=ready();
  const j=fixture(s,'p_watch_saddle',14.5,27.375,false);j.tick(12);begin(j);
  align(j,20.5);
  let warnings=0;
  const fight=(kind:'wolf'|'eagle',budget=1000)=>{
    for(let i=0;i<budget;i++){
      const living=actors(j).filter(e=>!e.dead&&(kind==='wolf'?e instanceof Wolf:e instanceof Eagle));
      if(living.length===0)return;
      const p=j.p.player;
      const target=living.sort((a,b)=>Math.hypot(a.cx-p.cx,a.cy-p.cy)-Math.hypot(b.cx-p.cx,b.cy-p.cy))[0]!;
      warnings+=+(target.windup>0);
      const dx=target.cx-p.cx,dy=target.cy-p.cy;
      const side:Action=dx<0?'left':'right';
      const keys:Action[]=[];
      if(Math.abs(dx)>22||p.facing!==(dx<0?-1:1)&&Math.abs(dx)>7)keys.push(side);
      if(kind==='wolf'&&Math.abs(dx)<47&&Math.abs(dy)<27&&i%2===0)keys.push('attack');
      if(kind==='eagle'){
        if((dy < -20 && dy > -97)&&p.onGround&&Math.abs(dx)<48)keys.push('jump');
        if(Math.abs(dx)<29&&dy < -10)keys.push('up');
        if(Math.abs(dx)<32&&Math.abs(dy)<40&&i%2===0)keys.push('attack');
        if(Math.abs(dx)<80&&Math.abs(dy)<10&&i%23===0)keys.push('cast');
      }
      j.tick(1,...keys);
      expect(j.p.hp,j.status()).toBeGreaterThan(0);
    }
    throw Error(kind+' not defeated '+j.status()+' remaining '+actors(j).map(e=>[e.constructor.name,e.cx/TILE,e.cy/TILE,e.hp,e.windup]));
  };
  fight('wolf');j.tick(20);
  expect(s.flags[WATCH_SADDLE_DONE]).toBeUndefined();
  expect(actors(j).some(e=>e instanceof Eagle)).toBe(false);
  align(j,24.5);jump(j,25.5,25);align(j,26.3);
  j.tick(1,'right','up','dash');
  j.until(()=>j.p.player.hookTarget?.x===28.5*TILE,20,'right','up');
  j.until(()=>actors(j).some(e=>e instanceof Eagle),75,'right','up');
  j.tick(14,'right');
  fight('eagle');j.tick(24);
  expect([s.flags[WATCH_SADDLE_DONE],s.coins],j.status()).toEqual([1,20]);
  expect(warnings).toBeGreaterThan(0);
  expect(s.flags[WATCH_SADDLE_BAG]).toBeUndefined();
  align(j,19.5);j.tick(1,'up');j.tick(16);
  expect([s.flags[WATCH_SADDLE_BAG],s.coins]).toEqual([1,20]);
},45000);

test('death from live wolves restores the safe Vane checkpoint with no payout or persistent wave',()=>{
  const s=ready();s.room=s.saveId='p_return_vane';
  const j=fixture(s,'p_watch_saddle',14.5,27.375,false);j.tick(9);begin(j);
  align(j,24.5);
  j.until(()=>j.p.deathT>0,1600);
  expect(j.p.hp,j.status()).toBe(0);
  j.until(()=>j.p.deathT===0,100);
  expect([j.p.def.id,foot(j),j.p.hp],j.status()).toEqual(['p_return_vane',11,5]);
  expect([s.deaths,s.coins,s.flags[WATCH_SADDLE_DONE],s.flags[WATCH_SADDLE_BAG]]).toEqual([1,0,undefined,undefined]);
  expect(actors(j)).toHaveLength(0);
},35000);

test('authored Saddle is the exact two atlas seams, only the lower reciprocal hatch is gated',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {T}=await import('../src/engine/tilemap');
  const {boundaries,checkRoomShape,parseRoom}=await import('../src/world/room');
  const {previewOpenings}=await import('../src/world/preview-passages');
  const {WATCH_SADDLE_BAG_GATE}=await import('../src/world/watch-saddle-route');
  const get=(id:string)=>EXPEDITION.find(r=>r.id===id)!;
  const d=get('p_watch_saddle'),v=get('p_return_vane'),r=get('p_turn'),{map,ents}=parseRoom(d);
  expect([d.x,d.y,d.footprint]).toEqual([23,-8,['11','11']]);
  expect(checkRoomShape(d)).toEqual([]);
  expect(ents.filter(e=>e.type==='anchor')).toMatchObject([{x:28,y:18}]);
  expect(ents.some(e=>['coins','enemy','save','heart','secret','vessel'].includes(e.type))).toBe(false);
  for(const b of boundaries(d))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    const active=(x===0&&y>=23&&y<=27)||(y===33&&x>=13&&x<=16);
    expect(map.get(x,y),`${x},${y}`).toBe(active?T.EMPTY:T.SOLID);
  }
  for(const [from,to,i,j,count,need] of [
    [v,d,4,0,4,null],[d,v,-1,1,4,null],
    [d,r,0,2,3,WATCH_SADDLE_BAG_GATE],[r,d,2,-1,3,WATCH_SADDLE_BAG_GATE],
  ] as const){
    const openings=previewOpenings(from,to,i,j);
    expect(openings).toHaveLength(count);
    expect(openings.every(o=>o.verticalTravel===!!need&&o.gates.join(',')===(need??''))).toBe(true);
  }
});

test('normal north Turn landing can reach the new dry hatch through the existing shape',()=>{
  const s=ready();
  s.flags[WATCH_SADDLE_BAG]=1;s.flags[WATCH_SADDLE_DONE]=1;
  const j=fixture(s,'p_turn',165.5,4.375,false);j.tick(9);
  for(const [x,f] of [[154.5,8],[133.5,11],[83.5,13]] as const){
    align(j,x);
    expect(foot(j),j.status()).toBe(f);
  }
  align(j,82.72);
  expect(j.x(),j.status()).toBeGreaterThan(82.05);
  expect(j.x(),j.status()).toBeLessThan(82.6);
  for(let i=0;i<55;i++){
    const keys:Action[]=[];
    if(Math.abs(j.x()-76)>.2)keys.push(j.x()>76?'left':'right');
    if(i<23||i>=24&&i<41)keys.push('jump');
    j.tick(1,...keys);
  }
  expect([foot(j),j.p.player.onGround],j.status()).toEqual([8,true]);
  align(j,74.5);
  jump(j,74.5,5);
  jump(j,74.5,2);
  go(j,'p_watch_saddle','jump');
  expect(j.p.hp).toBe(5);
},30000);
