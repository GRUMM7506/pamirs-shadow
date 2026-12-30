import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { BossBot } from '../src/bot';
import { BossShot,DarkHeart } from '../src/game/entities/bosses';
import { BIT,Input,type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { newSave,serialize } from '../src/game/save';
import { GLOW_ROOM } from '../src/world/expedition-glow';
import { FANN_ECHO_FLAG } from '../src/world/fann-echo';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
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
function fixture(save=newSave(),room='k_shrine',px=6.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE,y=()=>p.player.cy/TILE;
  let minAir=600,wetFrames=0;
  const damage:Array<[number,number,number]>=[], hurt=p.damage.bind(p);
  vi.spyOn(p,'damage').mockImplementation((n,from,forced)=>{
    damage.push([x(),p.player.bottom/TILE,from/TILE]);
    hurt(n,from,forced);
  });
  const status=()=>p.def.id+' x='+x()+' feet='+p.player.bottom/TILE+' hp='+p.hp+' damage='+JSON.stringify(damage);
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();minAir=Math.min(minAir,p.player.air);if(p.player.inWater)wetFrames++;
    }
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  const feed=(bits:number)=>{input.feed(bits);p.update();};
  return {p,feed,tick,x,y,until,recorded,status,minAir:()=>minAir,wetFrames:()=>wetFrames};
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

function jump(j:Walker,to:number,floor:number,double=false){
  j.tick(2);
  const close=()=>Math.abs(j.x()-to)<.2;
  let used=false;
  for(let i=0;i<55;i++){
    if(i>0&&j.p.player.onGround&&foot(j)===floor&&close()){j.tick(5);return;}
    const steer=close()?[]:j.x()<to?['right' as const]:['left' as const];
    const keys:Action[]=[...steer];
    if(i<24&&(!double||i!==19)){keys.push('jump');}
    if(double&&i===20)used=true;
    if(double&&used&&i>=24&&i<37)keys.push('jump');
    j.tick(1,...keys);
  }
  expect([foot(j),Math.round(j.x())],j.status()).toEqual([floor,Math.round(to)]);
}


function drop(j:Walker,floor:number) {
  j.tick(2);
  j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===floor,50);
}





const shrine='k_shrine',dark='k_boss';
function enterGrotto(j:Walker){
  align(j,22.8);jump(j,25.8,9);align(j,27.75);jump(j,33.2,9);
  j.until(()=>j.p.def.id===GLOW_ROOM,680,'right');j.tick(10);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
}
function toGate(j:Walker){
  align(j,13.6);
  for(const f of [14,17,20,23])drop(j,f);
  align(j,20.1);
  for(const f of [26,29,32,35])drop(j,f);
  align(j,14.4);
  for(const f of [38,41,44,47])drop(j,f);
}
test('native east approach from Shrine wins actual Normal Dark and pays 40 once',()=>{
  const s=newSave();s.flags[SOGD_PUBLIC]=1;s.flags[FANN_ECHO_FLAG]=1;
  s.bosses=['dev','nahang','bronze'];s.abilities=['dash','pogo','wall','swim','light','double'];
  s.coins=72;s.room=s.saveId='k_shrine';
  const j=fixture(s,shrine),p=j.p;enterGrotto(j);toGate(j);
  j.tick(2);j.tick(1,'down','jump');j.until(()=>p.def.id===dark,60);j.tick(24);
  align(j,104.4);
  for(const f of [5,8,11])drop(j,f);
  align(j,90.55);jump(j,86.25,9);
  align(j,63.4);
  expect([p.hp,p.lockedDoors,p.save.difficulty,p.save.flags['boss:dark']],j.status()).toEqual([5,false,'normal',undefined]);
  j.until(()=>p.lockedDoors,140,'left');
  const b=p.bossActive;
  expect(b).toBeInstanceOf(DarkHeart);
  if(!(b instanceof DarkHeart))return;
  expect(j.x()).toBeGreaterThan(55);
  j.tick(12,'left','dash');
  // Continuous authorized movement toward the center during the real intro;
  // no position, timers, RNG, stats, flags or attacks are directly changed.
  j.until(()=>j.x()<43.5,90,'left');j.tick(8);
  expect(b.introT).toBeGreaterThan(0);
  const opened=j.recorded.length;
  const bot=new BossBot([21*TILE,61*TILE]);
  const bit=BIT,darkKey='boss:dark';
  const start=b.hp;
  let previous=start,ticks=0,attacks=0,lightFrames=0,dashFrames=0,lastMask=0,parryFrames=0,escapeFrames=0;
  let recenter=false,lastHp=p.hp,healing=false,recoverSide=0,healFrames=0,castFrames=0;
  const hits:{tick:number;hp:number;x:number;bx:number;state:number}[]=[];
  const phases=new Set<number>(),moves=new Set<number>();
  while(ticks<23000&&p.save.deaths===0&&!p.save.flags[darkKey]){
    let mask=bot.step(p);
    const pl=p.player,x=pl.cx/16;
    recenter=(recenter&&Math.abs(x-41)>5)||x<25||x>56;
    if(recenter&&b.introT===0&&b.dyingT===0&&p.focusT===0){
      const heading=x<41?bit.right:bit.left;
      mask=(mask&~(bit.left|bit.right|bit.attack|bit.heal|bit.dash))|heading;
      if(pl.dashCd===0&&pl.dashAvail&&Math.abs(b.cx-pl.cx)<62)mask|=bit.dash;
    }
    const dx=b.cx-pl.cx,dy=b.cy-pl.cy,gap=Math.hypot(dx,dy);
    healing=b.hp>3&&((healing&&p.hp<4&&(p.light>=1||p.focusT>0))||p.hp<=3&&p.light>=1);
    if(healing&&b.introT===0&&b.dyingT===0){
      if(!recoverSide)recoverSide=x<b.cx/16?-1:1;
      const imminent=b.tentacles.some(t=>t.t>22&&t.t<71&&Math.abs(pl.cx-t.x)<18)||
        p.ents.some(e=>e!==b&&!e.dead&&e.touchDamage>0&&Math.abs(e.cx-pl.cx)<48&&Math.abs(e.cy-pl.cy)<42);
      if(p.focusT>0&&!imminent||pl.onGround&&gap>112&&!imminent&&b.windup===0){
        mask=bit.heal;
      }else{
        if((x<23&&recoverSide<0||x>59&&recoverSide>0)&&gap<115)recoverSide=-recoverSide;
        const toward=recoverSide<0?bit.left:bit.right;
        mask=toward;
        if(pl.dashAvail&&pl.dashCd===0&&(imminent||gap<85))mask|=bit.dash;
      }
    }else{
      recoverSide=0;
      if((p.hp>=4&&p.light>=1.9||b.hp<=3&&p.light>=1)&&p.castCd===0&&b.introT===0&&b.dyingT===0&&
        Math.abs(dy)<14&&Math.abs(dx)>45&&Math.abs(dx)<155&&pl.facing===Math.sign(dx)&&ticks%2===0&&!(mask&bit.dash)){
        mask=(mask&~bit.attack)|bit.cast;
      }
    }
    if(b.introT===0&&b.dyingT===0&&p.focusT===0&&pl.state!=='hurt'&&pl.state!=='dash'){
      // Input-only response to visible projectiles and body contact. The
      // authored shutters give enough floor to escape, not through walls.
      const bullets=p.ents.filter((e):e is BossShot=>e instanceof BossShot&&!e.dead&&!e.friendly);
      const threat=bullets.find(e=>{
        for(const f of [0,3,6]){
          if(Math.abs(e.cx+e.vx*f-(pl.cx+pl.body.vx*f))<14&&
             Math.abs(e.cy+e.vy*f-(pl.cy+pl.body.vy*f))<15)return true;
        }
        return false;
      });
      const parry=threat&&Math.abs(threat.cx-pl.cx)>=9&&Math.abs(threat.cx-pl.cx)<34&&Math.abs(threat.cy-pl.cy)<11&&pl.attackLock<=0;
      const touch=b.touchDamage>0&&Math.abs(dx)<34&&Math.abs(dy)<29&&Math.abs(pl.body.vy)>0.4;
      if(parry){
        const dir=threat.cx>pl.cx?bit.right:bit.left;
        mask=(mask&(bit.light|bit.jump))|dir|(lastMask&bit.attack?0:bit.attack);
        parryFrames++;
      }else if((threat||touch)&&pl.dashAvail&&pl.dashCd===0&&!(lastMask&bit.dash)){
        const contact=threat?.cx??b.cx;
        let dir=pl.cx<contact?bit.left:bit.right;
        if(x<25&&dir===bit.left||x>57&&dir===bit.right)dir=dir===bit.left?bit.right:bit.left;
        mask=(mask&bit.light)|dir|bit.dash;
        escapeFrames++;
      }
    }
    lastMask=mask;
    if(mask&bit.heal)healFrames++;
    if(mask&bit.cast)castFrames++;
    if(mask&bit.light)lightFrames++;
    if(mask&bit.dash)dashFrames++;
    j.feed(mask);ticks++;
    if(b.hp<previous){attacks++;previous=b.hp;}
    if(p.hp!==lastHp){hits.push({tick:ticks,hp:p.hp,x:pl.cx/16,bx:b.cx/16,state:b.state});lastHp=p.hp;}
    phases.add(b.phase);
    if(b.windup>0)moves.add(b.state);
  }
  const payload={start,ticks,bossHp:b.hp,playerHp:p.hp,won:p.save.flags[darkKey]??0,deaths:p.save.deaths,coins:p.save.coins,
    locked:p.lockedDoors,phaseList:[...phases],moves:[...moves],attacks,lightFrames,dashFrames,
    x:p.player.cx/16,bossX:b.cx/16,bossY:b.cy/16,light:p.light,victory:p.victory?.title,hits,healFrames,castFrames,parryFrames,escapeFrames,writes:j.recorded.length-opened};
  console.log(JSON.stringify(payload));
  expect(payload).toMatchObject({bossHp:0,won:1,deaths:0,coins:112,locked:false,phaseList:[1,2,3],writes:1});
},90_000);
