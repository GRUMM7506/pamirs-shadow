import './helpers/quiet-passages';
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









import {RESONANCE_LIFT_LAYOUT as A} from '../src/world/resonance-lift-route';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {T} from '../src/engine/tilemap';
import {MovingPlatform} from '../src/game/entities/mech';

function enter(j:Walker){
  j.until(()=>j.p.def.id==='k_resonance_01',300,'left');j.tick(8);
  expect([foot(j),j.p.hp],j.status()).toEqual([28,5]);
}
function lift(j:Walker):MovingPlatform {
  const p=j.p.ents.find((e):e is MovingPlatform=>e instanceof MovingPlatform);
  expect(p).toBeDefined();
  return p!;
}
function returnToMirror(j:Walker){
  j.until(()=>j.p.def.id==='k_trail_mirror',330,'right');j.tick(8);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
}

test('actual mirror collar and quiet reciprocal landing need no ability and do not alter optics receipts',()=>{
  const s=newSave(),j=fixture(s,'k_trail_mirror',32.5,10.375,false);j.tick(12);
  enter(j);
  expect([s.flags[F.aligned],s.flags[F.rim],s.flags[F.rope],s.coins,s.collected,s.abilities]).toEqual([undefined,undefined,undefined,0,[],[]]);
  returnToMirror(j);
  align(j,30.5);
  expect([foot(j),s.flags[F.aligned],s.coins,s.deaths]).toEqual([11,undefined,0,0]);
},20000);

test('Dash at either live threshold still reaches the reciprocal dry bay; it is not required',()=>{
  const s=newSave();s.abilities=['dash'];
  const j=fixture(s,'k_trail_mirror',5.5,10.375,false);j.tick(10);
  j.tick(1,'left','dash');
  enter(j);
  align(j,84.5);j.tick(1,'right','dash');
  returnToMirror(j);
  expect([s.abilities,s.collected,s.flags[F.aligned]]).toEqual([['dash'],[],undefined]);
},16000);

test('real platform boards level from both banks, reaches both strokes with a native passenger and returns to Mirror',()=>{
  const s=newSave(),j=fixture(s,'k_trail_mirror',32.5,10.375,false);j.tick(12);
  enter(j);const p=lift(j);
  align(j,51.5);expect(foot(j)).toBe(28);
  j.until(()=>p.y===28*TILE,670);
  j.until(()=>j.x()<50.5,40,'left');j.tick(8);
  j.until(()=>foot(j)>36,360);
  expect(foot(j)).toBe(p.y/TILE);
  j.until(()=>p.y===62*TILE,630);
  j.until(()=>j.x()>52.5,55,'right');j.tick(15);
  expect([foot(j),j.p.hp],j.status()).toEqual([62,5]);
  align(j,51.5);j.until(()=>p.y===62*TILE,630);
  j.until(()=>j.x()<50.5,45,'left');j.tick(8);
  j.until(()=>foot(j)<54,360);
  expect(foot(j)).toBe(p.y/TILE);
  j.until(()=>p.y===28*TILE,630);
  j.until(()=>j.x()>52.5,55,'right');j.tick(10);
  expect([foot(j),s.coins,s.collected,s.abilities],j.status()).toEqual([28,0,[],[]]);
  returnToMirror(j);
},25000);

test('the dry missed-dock catch is one ordinary jump below the lower bank',()=>{
  const s=newSave(),j=fixture(s,'k_trail_mirror',32.5,10.375,false);j.tick(12);
  enter(j);const p=lift(j);
  align(j,51.5);
  j.until(()=>p.y===28*TILE,670);
  j.until(()=>j.x()<49.5,40,'left');j.tick(8);
  j.until(()=>p.y===62*TILE&&foot(j)===62,630);
  // Actual ordinary Down+Jump through the moving one-way floor. Even
  // below a departing cabin, the whole bottom stone is recoverable.
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===63,90);
  align(j,48.5);jump(j,53.5,62);
  expect([foot(j),j.p.hp,s.deaths,s.abilities,s.collected],j.status()).toEqual([62,5,0,[],[]]);
},25000);

test('only live face matches, every owned platform/rider tile is clear, and Mirror optical refs remain unchanged',async()=>{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {boundaries,parseRoom}=await import('../src/world/room');
  const {TRAIL_MIRROR_LAYOUT,trailMirror}=await import('../src/world/expedition-trail-mirror');
  const res=EXPEDITION.find(r=>r.id==='k_resonance_01')!,mir=EXPEDITION.find(r=>r.id==='k_trail_mirror')!;
  expect([res.x,res.y,res.footprint]).toEqual([-31,14,['000','011','010','011']]);
  const {map,ents}=parseRoom(res),m=parseRoom(mir).map;
  for(const b of boundaries(res))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe(x===89&&((y>=23&&y<=27)||(y>=57&&y<=61))?T.EMPTY:T.SOLID);
  }
  for(let x=A.shaft[0];x<=A.shaft[2];x++){
    for(let y=A.shaft[1];y<=A.shaft[3];y++)expect(map.get(x,y),x+','+y).toBe(T.EMPTY);
    expect(map.get(x,A.bottom)).toBe(T.SOLID);
  }
  for(const [l,r,f] of [A.upperDock,A.lowerDock,A.archApron])for(let x=l;x<=r;x++)
    expect([map.get(x,f-2),map.get(x,f-1),map.get(x,f)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents.filter(e=>e.type==='platform')).toEqual([{type:'platform',...A.lift,liftResonance:true}]);
  expect(ents.map(e=>e.type).sort()).toEqual(['platform','sign','sign','start']);
  const [x,t,b]=TRAIL_MIRROR_LAYOUT.resonance;
  for(let y=t;y<=b;y++){
    expect(m.get(x,y)).toBe(T.EMPTY);
    for(let i=1;i<=28;i++)expect(m.get(i,y)).toBe(T.EMPTY);
  }
  for(let i=1;i<=28;i++)expect(m.get(i,11)).toBe(T.SOLID);
  expect(mir.ents).toEqual(trailMirror.ents);
  expect(m.get(89,6)).toBe(T.EMPTY);
  expect(m.get(TRAIL_MIRROR_LAYOUT.refill.x,TRAIL_MIRROR_LAYOUT.refill.y+1)).toBe(T.SOLID);
});
