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
function fixture(save=newSave(),room='a_orchard',px=23.5,py=13.375,checkpoint=false){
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





import {ASHT_FOLD_LAYOUT as A} from '../src/world/asht-fold-route';
import {Crook,K,Khurshed,KhurshedNpc,StampedeSheep,TossedSheep} from '../src/game/entities/bosses3';
import {KHURSHED_RAM_TIERS,KhurshedRam,khurshedRamMouths} from '../src/game/entities/khurshed-rams';
import {KHURSHED_STAND_TIERS,KhurshedStandSweep,standFlight} from '../src/game/entities/khurshed-last-stand';
import {Shockwave} from '../src/game/entities/bosses';
import {Gate} from '../src/game/entities/mech';

function enter(j:Walker){
  align(j,20.5);jump(j,17.5,13);jump(j,16.5,10);
  jump(j,13.5,8);
  j.until(()=>j.p.def.id==='a_fold',220,'left');j.tick(6);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
}

function start(save = newSave()) {
  const j = fixture(save);
  j.tick(10);
  enter(j);
  const b = j.p.ents.find((e):e is Khurshed=>e instanceof Khurshed)!;
  const gate = j.p.ents.find((e):e is Gate=>e instanceof Gate && e.flag==='boss:khurshed')!;
  expect([b.awake,gate.solid.active,j.p.hp]).toEqual([false,false,5]);
  return {...j,b,gate};
}

test('grounded commitment at the marked Fold line wakes Khurshed and locks the real retreat gate, not the porch or landing',()=>{
  const j=start();
  align(j,97.5);
  expect(foot(j)).toBe(13);
  align(j,94.5);
  expect(foot(j)).toBe(15);
  j.tick(75);
  expect([j.b.awake,j.b.touchDamage,j.gate.solid.active,j.p.hp]).toEqual([false,0,false,5]);
  j.tick(30,'left','jump');
  expect([j.b.awake,j.gate.solid.active,j.p.hp]).toEqual([false,false,5]);
  j.until(()=>j.b.awake,80,'left');
  expect(j.x()).toBeLessThanOrEqual(A.wake);
  expect(foot(j)).toBe(A.lane[2]);
  j.tick(2);
  expect([j.p.bossActive,j.gate.solid.active,j.b.touchDamage,j.p.hp]).toEqual([j.b,true,0,5]);
  j.tick(75,'right');
  expect(j.x()).toBeLessThan(A.retreat[0]);
  expect([j.p.def.id,j.p.hp,j.p.save.flags['boss:khurshed']]).toEqual(['a_fold',5,undefined]);
  expect(j.p.save.abilities).toEqual([]);
});

test('authored-only minions and slam are born and expire within the real Fold combat lane',()=>{
  const j=start();
  j.until(()=>j.b.awake,520,'left');
  j.until(()=>j.b.introT===0,260);
  const [l,r]=j.b.foldDeck!;
  const check=(e:{x:number;w:number;dead:boolean})=>{
    if(!e.dead) expect([e.x>=l,e.x+e.w<=r]).toEqual([true,true]);
  };
  // Exercise individual attacks deterministically, independently of selecting them in a genuine fight.
  for(const [attack,Type,ticks] of [[K.whistle,StampedeSheep,220],[K.crook,Crook,170],[K.toss,TossedSheep,140],[K.flop,Shockwave,140]] as const){
    let observed=false;
    j.b.begin(attack);
    for(let i=0;i<ticks;i++){
      j.tick(1);
      for(const e of j.p.ents)if(e instanceof Type){observed=true;check(e);}
      check(j.b);
    }
    expect(observed).toBe(true);
  }
  expect(j.gate.solid.active).toBe(true);
});


test('real damage causes one death at the Fold and respawns at the prior Asht samovar without a fake win',()=>{
  const save=newSave();
  save.room='a_camp';save.saveId='a_camp';
  const j=start(save);
  j.until(()=>j.b.awake,550,'left');
  j.until(()=>j.b.introT===0,260);
  j.until(()=>j.x()*TILE<j.b.cx+TILE,400,'left');
  j.until(()=>j.p.deathT>0,3600);
  expect([j.p.hp,save.deaths,save.flags['boss:khurshed'],save.coins]).toEqual([0,1,undefined,0]);
  j.until(()=>j.p.def.id==='a_camp',120);
  expect([j.p.bossActive,j.p.lockedDoors,j.p.hp,save.room]).toEqual([null,false,5,'a_camp']);
  expect(j.recorded).toHaveLength(1);
});

test('a single ordinary held jump clears the low roll in the authored lane',()=>{
  const j=start();
  j.until(()=>j.b.awake,550,'left');
  align(j,70.4);
  j.until(()=>j.b.introT===0,260);
  j.tick(1);
  expect([j.b.facing,j.p.hp,j.p.save.abilities]).toEqual([1,5,[]]);
  j.b.begin(K.roll);
  j.until(()=>j.b.stateT>=36&&j.p.player.cx-j.b.x-j.b.w<86,80);
  const x0=j.x();
  j.tick(25,'left','jump');
  j.until(()=>j.p.player.onGround,55,'left');
  expect(j.x()).toBeLessThan(x0);
  expect(j.p.player.cx+j.p.player.body.w/2).toBeLessThan(j.b.x);
  expect(j.p.hp).toBe(5);
});

const deploy= (j:ReturnType<typeof start>,phase:2|3)=>{
  const fraction=phase===2?.49:.23;
  const damage=j.b.hp-Math.floor(j.b.maxHp*fraction);
  expect(j.b.onHit(j.p,damage,1,'light'),j.status()).toBe(true);
  j.until(()=>j.b.phase===phase,120);
  j.until(()=>j.b.state===K.summon&&j.b.ramSummon!==null,720);
  return j.b.ramSummon!;
};
const liveRams=(j:Walker)=>j.p.ents.filter((e):e is KhurshedRam=>e instanceof KhurshedRam&&!e.dead);
const beginArena=(save=newSave())=>{
  const j=start(save);
  j.until(()=>j.b.awake,550,'left');
  j.until(()=>j.b.introT===0,260);
  return j;
};

test('the scoped ram plan opens later and leaves more time on Easy, not extra boss HP or mandatory kill gates',()=>{
  const p=KHURSHED_RAM_TIERS,at=62*TILE;
  for(const tier of Object.values(p))expect(khurshedRamMouths(tier,1,at)).toEqual([]);
  expect(khurshedRamMouths(p.easy,2,at)).toEqual([]);
  expect(khurshedRamMouths(p.easy,3,at).map(m=>m.delay)).toEqual([68]);
  expect(khurshedRamMouths(p.normal,2,at).map(m=>m.delay)).toEqual([60]);
  expect(khurshedRamMouths(p.normal,3,at).map(m=>[m.x/TILE,m.direction,m.delay]))
    .toEqual([[42.5,1,60],[81.5,-1,134]]);
  expect(khurshedRamMouths(p.hard,2,at).map(m=>m.delay)).toEqual([52,114]);
  expect([p.easy.hoof,p.normal.hoof,p.hard.hoof]).toEqual([18,16,13]);
  expect(p.hardcore).toBe(p.hard);
});

test('actual Normal call and lowered horns warn before one ordinary jump clears the grounded ram and it withdraws unharmed',()=>{
  const j=beginArena();
  const maxHp=j.b.maxHp;
  const cue=deploy(j,2);
  expect([cue.phase,cue.mouths.length,liveRams(j).length,j.b.touchDamage]).toEqual(['call',1,0,0]);
  const mouth=cue.mouths[0]!;
  const old=j.p.save;
  const target=mouth.x/TILE+mouth.direction*10;
  // Controlled distance on the real dry deck; jump and charging hitbox are genuine.
  j.p.player.place(target*TILE-j.p.player.body.w/2,15*TILE-j.p.player.body.h);
  j.until(()=>j.b.ramSummon!.elapsed===cue.duration-1,90);
  expect(liveRams(j)).toHaveLength(0);
  j.until(()=>liveRams(j).length===1,8);
  const ram=liveRams(j)[0]!;
  expect([ram.state,ram.touchDamage,ram.facing,ram.challengeOnly]).toEqual([1,0,mouth.direction,true]);
  j.until(()=>ram.state===2&&Math.abs(ram.cx-j.p.player.cx)<53,100);
  j.tick(25,'jump');
  j.until(()=>j.p.player.onGround,55);
  expect([j.p.hp,old.abilities,j.b.maxHp]).toEqual([5,[],maxHp]);
  expect((ram.cx-j.p.player.cx)*mouth.direction).toBeGreaterThan(0);
  j.until(()=>ram.dead,230);
  expect([ram.hp,ram.touchDamage,old.coins,old.flags['boss:khurshed']]).toEqual([3,0,0,undefined]);
  j.until(()=>j.b.ramSummon?.phase==='recovery',10);
},85000);

test('a phase shift clears the older ram, later horns alternate without multiplying, and the same-frame boss hit retires all without drops',()=>{
  const j=beginArena(),save=j.p.save,old={...save.flags};
  deploy(j,2);j.until(()=>liveRams(j).length===1,95);
  const first=liveRams(j)[0]!;
  const next=deploy(j,3);
  expect([first.dead,first.touchDamage,next.mouths.length]).toEqual([true,0,2]);
  j.until(()=>liveRams(j).length===1,95);
  const a=liveRams(j)[0]!;
  expect([a.age<5,a.cx/TILE]).toEqual([true,next.mouths[0]!.x/TILE]);
  j.until(()=>liveRams(j).length===2,125);
  const b=liveRams(j)[1]!;
  expect(b.mouth.direction).toBe(-a.mouth.direction);
  for(const ram of [a,b])expect([ram.owner===j.b,ram.x>=j.b.foldDeck![0],ram.x+ram.w<=j.b.foldDeck![1]]).toEqual([true,true,true]);
  // Use the real Enemy.onHit and Boss.onHit without advancing the shared frame between the kills.
  expect(a.onHit(j.p,a.hp,a.facing,'melee')).toBe(true);
  expect(j.b.onHit(j.p,j.b.hp,1,'light')).toBe(true);
  expect([a.dead,a.hp,b.dead,b.hp,b.touchDamage,j.b.ramSummon]).toEqual([true,0,true,3,0,null]);
  expect([save.flags,save.coins]).toEqual([old,0]);
  j.until(()=>j.b.dead,410);
  expect([save.flags['boss:khurshed'],save.bosses.filter(v=>v==='khurshed').length,liveRams(j).length]).toEqual([1,1,0]);
  expect(j.p.ents.some(e=>e instanceof KhurshedNpc)).toBe(true);
},85000);

test('player death after a genuine ram call leaves no ram, win, or extra loot in the restored Fold',()=>{
  const save=newSave();save.saveId=save.room='a_camp';
  const j=beginArena(save);
  deploy(j,2);j.until(()=>liveRams(j).length===1,95);
  j.p.damage(99,j.p.player.cx,true);
  j.until(()=>j.p.def.id==='a_camp',140);
  expect([save.deaths,save.coins,save.flags['boss:khurshed'],liveRams(j).length,j.p.bossActive]).toEqual([1,0,undefined,0,null]);
  const later=start(save);
  expect([later.b.awake,later.b.ramSummon,liveRams(later).length,later.gate.solid.active]).toEqual([false,null,0,false]);
},85000);

test('ignoring the actual warned charge on the dry floor costs one heart, not a phantom hit during the call',()=>{
  const j=beginArena();
  const tell=deploy(j,2),mouth=tell.mouths[0]!;
  const target=mouth.x/TILE+mouth.direction*7;
  j.p.player.place(target*TILE-j.p.player.body.w/2,15*TILE-j.p.player.body.h);
  j.until(()=>liveRams(j).length===1,95);
  const ram=liveRams(j)[0]!;
  j.until(()=>ram.state===2,35);
  expect([j.p.hp,j.p.hitsTaken,j.b.touchDamage]).toEqual([5,0,0]);
  j.until(()=>j.p.hp<5,105);
  expect([j.p.hp,j.p.hitsTaken,ram.state,ram.touchDamage]).toEqual([4,1,2,1]);
  expect(j.p.save.flags['boss:khurshed']).toBeUndefined();
},85000);

const finalArena=()=>{
  const j=beginArena();
  const tier=KHURSHED_STAND_TIERS.normal;
  const hp=Math.floor(j.b.maxHp*tier.threshold)-1;
  // Controlled phase setup using the real boss hit API, not damage flags.
  expect(j.b.onHit(j.p,j.b.hp-hp,1,'light')).toBe(true);
  j.until(()=>j.b.encounterPhase===4,140);
  expect([j.b.phase,j.b.state,j.b.touchDamage,j.p.save.abilities]).toEqual([3,K.finalStand,0,[]]);
  return j;
};
const activeStand=(j:ReturnType<typeof finalArena>)=>
  j.p.ents.filter(e=>!e.dead&&(e instanceof KhurshedStandSweep||e instanceof KhurshedRam));
function standAt(j:Walker,pixels:number){
  j.p.player.place(pixels-j.p.player.body.w/2,15*TILE-j.p.player.body.h);
  j.tick(3);
}
function hitOpenWithSword(j:ReturnType<typeof finalArena>){
  standAt(j,j.b.cx+j.b.w/2+13);
  for(let k=0;k<7&&j.b.standTell?.phase==='open'&&j.b.dyingT===0;k++){
    j.p.player.facing=-1;
    j.tick(1,'attack');j.tick(17);
  }
}

test('authored final stand has actual low/high/staged ram, quiet gaps and safe ability-free responses without stacking',()=>{
  const j=finalArena(),tier=KHURSHED_STAND_TIERS.normal;
  const low=j.b.standTell!;
  expect([low.beat,low.phase,low.duration,low.count,activeStand(j).length]).toEqual(['low','tell',42,3,0]);
  expect([low.flight?.y,low.floor]).toEqual([15*TILE-10,15*TILE]);
  standAt(j,j.b.cx+j.b.w/2+13);
  const hp=j.b.hp;j.p.player.facing=-1;
  j.tick(1,'attack');j.tick(18);
  expect(j.b.hp).toBe(hp); // real Sword against the braced tell, before danger
  standAt(j,low.x+low.direction*115);
  j.until(()=>j.b.standTell?.phase==='active',60);
  const staff=activeStand(j).find(e=>e instanceof KhurshedStandSweep);
  if(!staff)throw new Error('missing real low sweep');
  expect([staff.lane,staff.cy,staff.direction]).toEqual(['low',low.flight?.y,low.direction]);
  j.until(()=>Math.abs(staff.cx-j.p.player.cx)<52,35);
  j.tick(25,'jump');j.until(()=>j.p.player.onGround,60);
  expect(j.p.hp).toBe(5);
  j.until(()=>j.b.standTell?.phase==='gap',115);
  expect([j.b.standTell?.duration,activeStand(j).length]).toEqual([tier.gap,0]);

  j.until(()=>j.b.standTell?.beat==='high'&&j.b.standTell.phase==='tell',40);
  const high=j.b.standTell!;
  standAt(j,high.x+high.direction*115);
  j.until(()=>j.b.standTell?.phase==='active',60);
  const overhead=activeStand(j).find(e=>e instanceof KhurshedStandSweep);
  if(!overhead)throw new Error('missing real high sweep');
  expect([overhead.lane,overhead.cy,overhead.direction]).toEqual(['high',high.floor-46,high.direction]);
  j.until(()=>Math.abs(overhead.cx-j.p.player.cx)<12,42);
  expect([j.p.hp,j.p.player.onGround]).toEqual([5,true]);
  j.until(()=>j.b.standTell?.beat==='ram'&&j.b.standTell.phase==='tell',120);
  const cue=j.b.standTell!;
  expect([cue.duration,cue.mouth!==undefined,activeStand(j).length]).toEqual([56,true,0]);
  standAt(j,cue.mouth!+cue.direction*10*TILE);
  j.until(()=>liveRams(j).length===1,75);
  const ram=liveRams(j)[0]!;
  expect([activeStand(j).length,ram.state,ram.touchDamage,ram.facing]).toEqual([1,1,0,cue.direction]);
  j.until(()=>ram.state===2&&Math.abs(ram.cx-j.p.player.cx)<53,105);
  j.tick(25,'jump');j.until(()=>j.p.player.onGround,60);
  j.until(()=>j.b.standTell?.phase==='open',250);
  expect([j.b.standTell?.duration,j.p.hp,j.p.save.abilities,activeStand(j).length]).toEqual([104,5,[],0]);
  hitOpenWithSword(j);
  expect(j.b.hp).toBeLessThan(hp);
  expect(j.p.save.flags['boss:khurshed']).toBeUndefined();
},85000);

test('the final low lane deals real damage if missed; guarded repeat rotates, remains bounded and can be finished with the basic Sword',()=>{
  const j=finalArena(),initial=j.b.hp,tell=j.b.standTell!;
  standAt(j,tell.x+tell.direction*115);
  j.until(()=>j.p.hp<5,130);
  expect([j.p.hp,j.b.encounterPhase,j.p.hitsTaken]).toEqual([4,4,1]);
  // Keep moving out behind the far side of the actual phase deck is a safe
  // fallback; stage directly there to test the repeat and punish windows.
  standAt(j,32.5*TILE);
  j.until(()=>j.b.standTell?.phase==='open',680);
  expect([j.b.standTell?.round,activeStand(j).length,j.b.hp]).toEqual([0,0,initial]);
  j.until(()=>j.b.standTell?.round===1&&j.b.standTell.phase==='tell',130);
  expect([j.b.standTell?.beat,j.b.standTell?.step]).toEqual(['high',0]);
  const hits=j.p.hitsTaken;
  for(let round=0;round<4&&j.b.dyingT===0;round++){
    standAt(j,32.5*TILE);
    j.until(()=>j.b.standTell?.phase==='open',750);
    hitOpenWithSword(j);
  }
  expect(j.b.dyingT).toBeGreaterThan(0);
  expect([j.b.standTell,j.p.hitsTaken,activeStand(j).length,j.p.save.abilities]).toEqual([null,hits,0,[]]);
  j.until(()=>j.b.dead,425);
  expect([j.p.save.flags['boss:khurshed'],j.p.save.bosses.filter(id=>id==='khurshed').length])
    .toEqual([1,1]);
  expect(j.p.ents.filter(e=>e instanceof KhurshedNpc)).toHaveLength(1);
},85000);

test('the scoped endurance profile is distinct per difficulty and the two staff trajectories are real bounded lanes',()=>{
  const t=KHURSHED_STAND_TIERS;
  expect(t.easy.sequence).toEqual(['low','high']);
  expect(t.normal.sequence).toEqual(['low','high','ram']);
  expect(t.hard.sequence).toEqual(['high','low','ram','low']);
  expect([t.easy.open,t.normal.open,t.hard.open]).toEqual([128,104,89]);
  expect(t.hardcore).toBe(t.hard);
  const a=standFlight(62.5*TILE,'low',1,t.normal.reach);
  const b=standFlight(32*TILE,'high',-1,t.normal.reach);
  expect([a.from-62.5*TILE,a.to-a.from,a.y,b.from,b.to,b.y]).toEqual([42,352,230,31*TILE+12,31*TILE+12,194]);
});
