import { expect,test,vi } from 'vitest';
import {TILE} from '../src/config';
import {Input,ACTIONS,BIT,type Action} from '../src/engine/input';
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
import { Tigran } from '../src/game/entities/tigran';
import { Gate } from '../src/game/entities/mech';

function enter(j:Walker){
  j.until(()=>j.p.def.id==='x_stage',180,'right');j.tick(6);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,j.p.maxHearts]);
}

function stage(save=newSave()) {
  save.room=save.saveId='x_hall';
  save.visited=['x_drop','x_hall'];
  const j=fixture(save,'x_hall',105.5,10.375,false);
  j.tick(8);
  enter(j);
  const b=j.p.ents.find((e):e is Tigran=>e instanceof Tigran);
  const gate=j.p.ents.find((e):e is Gate=>e instanceof Gate&&e.flag==='boss:tigran')!;
  expect(gate.solid.active).toBe(false);
  return {...j,b,gate};
}
function accept(j:ReturnType<typeof stage>){
  const b=j.b!;
  align(j,34.45);
  expect(foot(j)).toBe(15);
  j.tick(1,'up');j.tick(2);
  expect([b.awake,j.gate.solid.active,j.p.bossActive]).toEqual([true,true,b]);
  expect(j.p.save.flags['boss:tigran']).toBeUndefined();
  return b;
}

import { BossBot } from '../src/bot';
type ObservedTigran=Omit<Tigran,'encore'|'mt'|'talkS'|'stance'|'gone'|'ax'|'ay'|'bx'|'by'|'low'|'floor'|'pass'|'restT'|'t0'|'t1'|'hi'|'hist'> & {
  encore:boolean;mt:number;talkS:number;stance:number;gone:boolean;ax:number;ay:number;bx:number;by:number;low:boolean;floor:number;
  pass:number;restT:number;t0:number;t1:number;hi:number;hist:Float32Array;
};
type Hazard=Play['ents'][number]&{
  vx?:number;vy?:number;dir?:number;eta?:number;burn?:number;life?:number;
  tell?:number;markX?:number;vertical?:boolean;friendly?:boolean;floor?:number;
};
type FightGoal='curtain'|'final';

/**
 * Player position, current visible attack, collision-space and projectile
 * observations are read-only. No boss or hero mutations: replay input only.
 */
function playNativeStage(j:ReturnType<typeof stage>,goal:FightGoal,limit=44000){
    const bit=BIT,p=j.p;
    const b=p.bossActive as unknown as ObservedTigran|null;
    if(!b||p.def.id!=='x_stage'||b.bossId!=='tigran'||!b.awake)
      throw Error('Expected actual normal no-ability authored Stage combat');
    const pl=p.player;
    // Stage shutters and the rock-backed fighting floor, not the full map width.
    const [l,r]=b.battleDeck!.x;
    const stock=new BossBot([l,r]);
    const incoming:Hazard[]=[];
    const phases=new Set<number>(),moves=new Set<number>();
    const events:{at:number;move:number;beat:number;hp:number;bossHp:number;x:number;bossX:number;light:number}[]=[];
    const began={coins:p.save.coins,hp:p.hp,bossHp:b.hp,deaths:p.save.deaths};
    const horizontal=bit.left|bit.right,owned=p.save.abilities.length>0,allowed=horizontal|bit.up|bit.down|bit.jump|bit.attack|bit.heal|(owned?bit.dash|bit.cast:0);
    let n=0,swing=0,jump=0,prev=0,parry=0,parried=0,heals=0,lastMove=-1,lastLagX=0,stageLagMoves=0;
    let hits=0,firstLag:unknown=null,lastCast=-120;
    const input=(m:number)=>{
      if(m&~allowed)throw Error('Prohibited action mask in normal no-ability encounter');
      j.tick(1,...ACTIONS.filter(a=>(m&BIT[a])!==0));prev=m;
    };
    const sample=()=>({at:n,move:b.state,beat:b.mt,hp:p.hp,bossHp:b.hp,x:pl.cx/16,bossX:b.cx/16,light:p.light});
    {
      for(;n<limit&&p.save.deaths===began.deaths&&p.save.flags['boss:tigran']!==1;n++){
        if(goal==='curtain'&&b.state===14||p.modal)break;
        const wasHp=p.hp,wasBoss=b.hp;
        const dx=b.cx-pl.cx,dy=b.cy-pl.cy,d=Math.abs(dx),side=dx>0?1:-1;
        const towards=side>0?bit.right:bit.left,away=side>0?bit.left:bit.right;
        const margin=side>0?pl.cx-l:r-pl.cx;
        const hostility=p.ents.filter((e):e is Hazard=>e!==b&&!e.dead&&(!('friendly'in e)||e.friendly!==true));
        const oldFriendly=p.ents.filter(e=>!e.dead&&'friendly'in e&&e.friendly===true).length;
        phases.add(b.phase);
        if(b.windup>0)moves.add(b.state);
        if(b.state!==lastMove&&b.state===10){lastLagX=pl.cx;stageLagMoves++;}
        lastMove=b.state;
          let m=stock.step(p)&allowed;
          incoming.length=0;
          for(const e of hostility){
            if(e.touchDamage<=0)continue;
            if(Math.abs(e.cx-pl.cx)<115&&Math.abs(e.cy-pl.cy)<90)incoming.push(e);
          }
          if(b.introT<=0&&b.dyingT===0&&b.state!==14&&pl.state!=='dead'){
            // Faster, visible vicinity reactions rather than holding the Jump button through moves.
            if(b.state===0&&Math.abs(dy)<19&&b.retortT===0){
              m=(m&~(horizontal|bit.jump|bit.up))|(d>29?towards:d<17?away:pl.facing!==side?towards:0);
              if(d<=37&&d>=13&&pl.facing===side&&pl.attackLock===0&&!(prev&bit.attack))m|=bit.attack;
            }
            if(b.state===4&&b.mt>=8&&b.mt<=34&&d<65){
              let dir=away;
              if(margin<14)dir=towards;
              m=(m&~(horizontal|bit.jump|bit.attack|bit.up|bit.heal))|dir;
            }
            if(b.state===3||b.state===8){
              const planned=Math.sign(b.ax-b.cx)||b.facing;
              const headsTowards=Math.sign(pl.cx-b.cx)===planned;
              const ground=b.cy>b.floor-38&&b.cy<b.floor;
              const eta=Math.max(0,b.windup)+Math.max(0,d-12)/8;
              m&=~(bit.jump|bit.up|bit.attack|bit.heal);
              if(ground&&headsTowards){
                m=(m&~horizontal)|(margin>28&&d<125?away:0);
                if(pl.onGround&&eta<=12&&jump===0&&!(prev&bit.jump))jump=23;
                if(jump>0&&pl.bottom<b.floor-32&&Math.sign(pl.cx-b.cx)===planned)m=(m&~horizontal)|towards;
              }else if(!ground&&b.pass===2&&b.mt>26&&d<80){
                m=(m&~horizontal)|(margin>55?away:towards);
              }
            }
            const shade=incoming.find(e=>e.w===14&&e.h===28&&e.cy>b.floor-38&&e.cy<b.floor&&
              Math.sign(e.cx-pl.cx)*(e.vx??0)<0&&Math.abs(e.cx-pl.cx)<85);
            if(shade&&pl.onGround&&jump===0&&!(prev&bit.jump))jump=22;
            if(b.state===13&&b.mt>=20&&b.mt<94&&d<84){
              m=(m&~(horizontal|bit.attack|bit.up|bit.heal))|away;
            }
            const slash=incoming.find(e=>e.w>=70&&e.h>=14&&e.h<=32&&Math.abs(e.cx-pl.cx)<e.w/2+7);
            if(pl.onGround&&slash&&slash.y>=pl.bottom-26&&!(prev&bit.jump))jump=16;
            if(slash&&slash.y+slash.h<pl.bottom-23&&jump===0)m&=~bit.jump;
            const threat=incoming.filter(e=>e.hittable&&'friendly'in e&&e.friendly===false)
              .map(e=>({e,d:e.cx-pl.cx,dy:e.cy-pl.cy}))
              .filter(e=>Math.abs(e.d)<=38&&Math.abs(e.dy)<=22&&(Math.sign(e.d)*(e.e.vx??0)<0||Math.abs(e.d)<19))
              .sort((a,c)=>Math.abs(a.d)-Math.abs(c.d))[0];
            if(threat&&pl.attackLock===0&&!(prev&bit.attack)){
              const f=threat.d>=0?bit.right:bit.left;
              m=(m&~(horizontal|bit.heal|bit.up|bit.down))|f|bit.attack;
              if(threat.dy<-13&&Math.abs(threat.d)<14)m|=bit.up;
              parry++;
            }
            if(goal==='final'&&b.state===19&&(b.pass===1||b.pass===2)){
              const slope=(pl.cy-b.ay)/((b.by-b.ay)||1);
              const crossing=slope>=-.2&&slope<=1.2?b.ax+(b.bx-b.ax)*slope:b.bx;
              const protectedPoint=Math.abs(crossing-pl.cx)<Math.abs(b.bx-pl.cx)?crossing:b.bx;
              const dir=pl.cx<protectedPoint?bit.left:bit.right;
              const available=dir===bit.left?pl.cx-l:r-pl.cx;
              m&=~(horizontal|bit.attack|bit.heal|bit.up|bit.jump);
              if(Math.abs(protectedPoint-pl.cx)<66)m|=available>33?dir:dir^horizontal;
              jump=0;
            }
            if(goal==='final'&&b.state===16){
              const mark=hostility.filter(e=>typeof e.markX==='number'&&e.markX>=0&&Math.abs(e.markX-pl.cx)<37)[0]?.markX;
              if(mark!==undefined){
                const dir=pl.cx<mark?bit.left:bit.right;
                if(dir===bit.left?pl.cx-l>31:r-pl.cx>31)m=(m&~(horizontal|bit.attack|bit.heal))|dir;
              }
            }
            if(goal==='final'&&b.state===18&&b.pass===1&&b.windup>0){
              m&=~bit.jump;
              if(b.low&&d<110&&pl.onGround&&b.windup+Math.max(0,d-15)/5.4<=13&&jump===0&&!(prev&bit.jump))jump=22;
            }
            if(jump>0){m|=bit.jump;jump--;}
            // No gapless chase when visibly opening the existing windup retort.
            if(b.retortT>0&&d<75&&margin>12)m=(m&~(horizontal|bit.attack|bit.up|bit.heal))|away;
            const danger=incoming.some(e=>{
              const vx=e.vx??(e.dir??0)*3,vy=e.vy??0;
              for(let f=0;f<=22;f+=3){
                if(Math.abs(e.cx+vx*f-pl.cx)<e.w/2+7&&Math.abs(e.cy+vy*f-pl.cy)<e.h/2+10)return true;
              }
              return false;
            });
            const recovering=p.hp<=(owned?6:4)&&p.light>=1;
            const rush=b.state===3||b.state===8||b.state===4||b.state===17||b.state===13;
            if(goal==='final'&&p.focusT>0){
              const imminent=incoming.some(e=>Math.abs(e.cx-pl.cx)<e.w/2+10&&Math.abs(e.cy-pl.cy)<e.h/2+13);
              if(!imminent&&(d>27||Math.abs(dy)>30))m=bit.heal;
            }else if(p.focusT>0&&!danger&&(!rush||d>115))m=bit.heal;
            else if(recovering&&!danger&&!rush&&p.focusT===0){
              if(pl.onGround&&d>(goal==='final'?55:78)&&(goal==='final'||b.windup===0))m=bit.heal;
              else if(margin>48&&d<155&&p.hp<=(owned?5:3))m=(m&~(horizontal|bit.attack|bit.up|bit.heal|bit.jump))|away;
            }
            if(owned && p.light>=4&&p.hp>=6&&d>54&&d<205&&Math.abs(dy)<16&&side===pl.facing&&
                n-lastCast>=25&&!(m&(bit.heal|bit.attack|bit.dash))&&b.retortT===0){m|=bit.cast;lastCast=n;}
            if(goal==='final'&&owned&&pl.state==='normal'&&pl.dashCd<=0&&pl.dashAvail&&!(prev&bit.dash)){
              const escape=margin<42&&d<55&&p.hp<=4&&p.light>=1&&Math.abs(dy)<26&&p.focusT===0;
              const melee=(b.state===3||b.state===8||b.state===17)&&b.windup<=4&&d<31&&Math.abs(dy)<36;
              const projectile=incoming.some(e=>Math.abs(e.cx-pl.cx)<23&&Math.abs(e.cy-pl.cy)<17&&(e.vx??0)*(e.cx-pl.cx)<0);
              if(escape||melee||projectile){
                const dodge=escape||melee?towards:(margin>75?away:towards);
                m=(m&~(horizontal|bit.up|bit.down|bit.attack|bit.jump|bit.heal|bit.cast))|bit.dash|dodge;
              }
            }
            if(m&bit.attack)swing++;
          }
          input(m);
        if(b.hp<wasBoss)hits++;
        if(p.hp>wasHp)heals++;
        if(p.hp<wasHp&&events.length<30)events.push(sample());
        if(p.ents.filter(e=>!e.dead&&'friendly'in e&&e.friendly===true).length>oldFriendly)parried++;
        if(b.state===10&&b.mt>=36&&b.mt<=37&&firstLag===null)
          firstLag={shown:[b.ax,b.ay],before:lastLagX,after:pl.cx,p:sample()};
      }
    }
    return {ticks:n,goal,began,ends:sample(),phases:[...phases],moves:[...moves],events,parry,parried,swing,heals,hits,stageLagMoves,firstLag,
      death:p.save.deaths,victory:p.save.flags['boss:tigran']??0,heard:p.save.flags['seen:overtime']??0,
      locked:p.lockedDoors,overtime:b.encore,fake:b.state===14,room:p.def.id,coins:p.save.coins};

}

test('real Easy Stage win on a legal pre-Stage earned kit, with one saved payment',async()=>{
  const save=newSave();
  // Ten physically authored shard keys, five vessels, and the three
  // published merchants' three ordinary slot upgrades. No Stage proof.
    save.difficulty='easy';
    save.abilities=['dash','pogo','wall','swim','light','double','hook'];
    save.maxHp=10;save.heartShards=10;save.lightMax=8;
    save.slotsMax=6;save.flags['shop:slot0']=save.flags['shop:slot1']=save.flags['shop:slot3']=1;
    save.collected=['heart:k_pool:27,9','heart:k_fann_return:8,12','heart:p_glacier:36,8',
      'heart:p_star:4,14','heart:t_swamp:16,15','heart:t_den:3,14','vessel:k_root:39,8',
      'vessel:c_night_yard:15,2','vessel:c_metro:57,9','vessel:r_watch:14,2','vessel:a_salt:15,15',
      'heart:c_tower:24,6','heart:c_laundry_walkways:2,2','heart:v_falls:15,5','heart:v_top:13,7'];
    save.bosses=['leopard','boar'];
    save.amulets=['blade','quick','long','pomegranate'];save.equipped=[...save.amulets];

  const j=stage(save);
  const b=accept(j);
  await vi.dynamicImportSettled();
  const opening=playNativeStage(j,'curtain');
  console.log('Stage real opening',JSON.stringify({ticks:opening.ticks,hits:opening.hits,parried:opening.parried,
    hp:opening.ends.hp,phases:opening.phases}));
  expect(opening).toMatchObject({fake:true,victory:0,death:0,locked:true,coins:0,phases:[1,2,3],began:{bossHp:90,hp:11}});
  j.until(()=>!!j.p.modal,450,'heal');
  expect(j.p.hp).toBeGreaterThan(opening.ends.hp);
  expect([j.p.lockedDoors,j.p.save.coins,j.p.save.flags['boss:tigran']]).toEqual([true,0,undefined]);
  for(let i=0;j.p.modal&&i<60;i++){
    j.tick(13);
    j.tick(1,'confirm');
  }
  expect(j.p.modal).toBeNull();
  expect(j.p.save.flags['seen:overtime']).toBe(1);
  j.until(()=>b.state===0&&b.hittable,150);
  const overtime=playNativeStage(j,'final');
  console.log('Stage real overtime',JSON.stringify({ticks:overtime.ticks,hits:overtime.hits,parried:overtime.parried,
    hp:overtime.began.hp,coins:overtime.coins,moves:overtime.moves}));
  expect(overtime).toMatchObject({victory:1,death:0,locked:false,coins:40,heard:1,overtime:true,room:'x_stage',began:{bossHp:68}});
  expect(overtime.moves.some(move=>move>=15)).toBe(true);
  expect(overtime.hits).toBeGreaterThan(15);
  const paid=j.recorded.map(raw=>deserialize(raw)).filter(saved=>saved.flags['boss:tigran']===1);
  expect(paid).toHaveLength(1);
  expect(paid[0]!.coins).toBe(40);
  expect(paid[0]!.bosses.filter(id=>id==='tigran')).toEqual(['tigran']);
});
