/** Native feedback controller: supplies only ordinary game input to live Tigran. */
import type {Page} from '@playwright/test';
import type {BossBot} from '../../src/bot';
import {BIT} from '../../src/engine/input';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {ObservedTigran} from './under-stage-native';

type W=Window&{__game:Game;__BossBot:typeof BossBot};
type Hazard=Play['ents'][number]&{
  vx?:number;vy?:number;dir?:number;eta?:number;burn?:number;life?:number;
  tell?:number;vertical?:boolean;friendly?:boolean;floor?:number;speed?:number;grav?:number;markX?:number;
};
export type FightGoal='curtain'|'final'|'await-lethal-attack'|'lag-start';

/**
 * Player position, current visible attack, collision-space and projectile
 * observations are read-only. No boss or hero mutations: replay input only.
 */
export async function playNativeStage(page:Page,goal:FightGoal,limit=24000,profile:{difficulty:'easy'|'normal';kit:boolean}={difficulty:'normal',kit:false}){
  return page.evaluate(({goal,limit,bit,profile})=>{
    const w=(window as unknown as W),g=w.__game,p=g.scene as Play;
    const b=p.bossActive as ObservedTigran|null;
    if(!b||p.def.id!=='x_stage'||b.bossId!=='tigran'||!b.awake||p.save.difficulty!==profile.difficulty||!!p.save.abilities.length!==profile.kit)
      throw Error('Expected the declared legal profile at an actual authored Stage fight');
    const pl=p.player;
    // Stage shutters and the rock-backed fighting floor, not the full map width.
    const [l,r]=b.battleDeck?.x??[30*16,89*16];
    const stock=new w.__BossBot([l,r]);
    const incoming:Hazard[]=[];
    const phases=new Set<number>(),moves=new Set<number>();
    const events:{at:number;move:number;beat:number;hp:number;bossHp:number;x:number;bossX:number;light:number}[]=[];
    const began={coins:p.save.coins,hp:p.hp,bossHp:b.hp,deaths:p.save.deaths};
    const initialPlayback=g.input.playback,initialIndex=g.input.playIndex;
    const horizontal=bit.left|bit.right,owned=p.save.abilities.length>0,allowed=horizontal|bit.up|bit.down|bit.jump|bit.attack|bit.heal|(owned?bit.dash|bit.cast:0);
    let n=0,swing=0,jump=0,prev=0,parry=0,parried=0,heals=0,lastMove=-1,lastLagX=0,stageLagMoves=0;
    let hits=0,firstLag:unknown=null,lastCast=-120;
    const input=(m:number)=>{
      if(m&~allowed)throw Error('Prohibited action mask in native encounter');
      g.input.playback=[m];g.input.playIndex=0;g.update();prev=m;
    };
    const sample=()=>({at:n,move:b.state,beat:b.mt,hp:p.hp,bossHp:b.hp,x:pl.cx/16,bossX:b.cx/16,light:p.light});
    try{
      for(;n<limit&&p.save.deaths===began.deaths&&p.save.flags['boss:tigran']!==1;n++){
        if(goal==='curtain'&&b.state===14||goal==='lag-start'&&!!b.lagDestination||p.modal)break;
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
        if(goal==='await-lethal-attack'){
          // Deliberately remain in a real danger lane without changing HP.
          const approach=d>21?towards:0;
          input(b.introT>0?0:approach);
        }else{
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
        }
        if(b.hp<wasBoss)hits++;
        if(p.hp>wasHp)heals++;
        if(p.hp<wasHp&&events.length<30)events.push(sample());
        if(p.ents.filter(e=>!e.dead&&'friendly'in e&&e.friendly===true).length>oldFriendly)parried++;
        if(b.state===10&&b.mt>=36&&b.mt<=37&&firstLag===null)
          firstLag={shown:[b.ax,b.ay],before:lastLagX,after:pl.cx,p:sample()};
      }
    }finally{g.input.playback=initialPlayback;g.input.playIndex=initialIndex;}
    return {difficulty:p.save.difficulty,owned:[...p.save.abilities],ticks:n,goal,began,ends:sample(),phases:[...phases],moves:[...moves],events,parry,parried,swing,heals,hits,stageLagMoves,firstLag,
      death:p.save.deaths,victory:p.save.flags['boss:tigran']??0,heard:p.save.flags['seen:overtime']??0,
      locked:p.lockedDoors,overtime:b.encore,fake:b.state===14,room:p.def.id,coins:p.save.coins};
  },{goal,limit,bit:BIT,profile});
}
