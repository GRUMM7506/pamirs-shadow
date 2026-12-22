import type {Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Khurshed} from '../../src/game/entities/bosses3';
import {BIT} from '../../src/engine/input';
import {victory} from './asht-fold-native';

type W=Window&{__game:Game};
type AuthoredFold=Khurshed&{readonly foldDeck?:readonly [number,number]};
type Sample={tick:number;phase:number;state:number;t:number;hp:number;bossHp:number;x:number;bossX:number};

/**
 * Reads the native actor and projectile positions like a player reads the
 * visible fight. Only ordinary movement, sword, and normal earned-light healing may enter the live scene.
 * No ability, state, invulnerability, RNG, save or collision edits.
 */
export async function playFoldSwordOnly(page:Page){
  return page.evaluate(({bit,win})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,b=p.bossActive as AuthoredFold|null;
    if(!b||b.bossId!=='khurshed'||!b.foldDeck)throw Error('Expected the actual authored Khurshed encounter');
    if(p.save.difficulty!=='normal'||p.save.abilities.length!==0)throw Error('Expected unmodified Normal and no abilities');
    const [l,r]=b.foldDeck,pl=p.player;
    const oldInput=g.input.playback,oldIndex=g.input.playIndex;
    const hits:Sample[]=[],wounds:Sample[]=[],moves=new Set<number>(),phases=new Set<number>();
    const faults:Sample[]=[];
    const start=b.hp,initialHp=p.hp,allowed=bit.left|bit.right|bit.jump|bit.attack|bit.heal;
    let n=0,jump=0,lockedDir=0,previous=0,attackAgo=-99,enteredPhase=0,attacks=0;
    let lastMove=-1,flopSide=0,heals=0,healFrames=0,retreat=0;
    const sample=()=>({tick:n,phase:b.phase,state:b.state,t:b.stateT,hp:p.hp,bossHp:b.hp,x:pl.cx/16,bossX:b.cx/16});
    try{
      for(;n<22000&&p.save.deaths===0&&!(p.save.flags[win]>0);n++){
        const dx=b.cx-pl.cx,side=dx>=0?1:-1;
        const gap=Math.abs(dx)-b.w/2,toward=side>0?bit.right:bit.left,away=side>0?bit.left:bit.right;
        const margin=side>0?pl.cx-l:r-pl.cx;
        const movingAtPlayer=Math.sign(pl.cx-b.cx)===b.facing;
        const wasBossHp=b.hp,wasHp=p.hp;
        if(b.phase!==enteredPhase){phases.add(b.phase);enteredPhase=b.phase;}
        if(b.windup>0)moves.add(b.state);
        let m=0;
        if(b.introT===0&&b.dyingT===0&&pl.state!=='dead'){
          // The danger follows the actual visible attack. Standing distance is
          // measured to the side of his coat, not to the middle of his sprite.
          if(b.state!==lastMove){flopSide=0;lastMove=b.state;}
          const low=p.ents.some(e=>{
            if(e===b||e.dead||e.touchDamage<=0)return false;
            const d=e.cx-pl.cx;
            const vx='vx'in e&&typeof e.vx==='number'?e.vx:0;
            return Math.abs(d)<47&&Math.abs(e.cy-pl.cy)<19&&(Math.abs(d)<17||vx===0||vx*d<0);
          });
          let attack=true;
          const back=(threshold:number)=>{
            attack=false;
            if(gap<threshold&&margin>9)m=away;
          };
          if(b.retortT>0) back(56);
          else if(b.state===4){
            attack=false;
            if(jump===0&&pl.onGround&&movingAtPlayer&&b.stateT>=31&&gap<67&&gap>-5&&!(previous&bit.jump)){
              jump=25;lockedDir=toward;
            }
            if(jump===0&&gap<95&&margin>20&&movingAtPlayer)m=away;
            if(jump===0&&b.stateT<30&&gap>100&&margin<110&&!movingAtPlayer)m=toward;
          }else if(b.state===1&&b.stateT>=28){
            attack=false;
            if(!flopSide||b.stateT===30)flopSide=margin>105?away:toward;
            if((flopSide===bit.left?pl.cx-l:r-pl.cx)<9)flopSide=flopSide===bit.left?bit.right:bit.left;
            m=flopSide;
          }else if(b.state===2&&[28,62,96].slice(0,b.phase).some(t=>b.stateT>=t-13&&b.stateT<t+7)){
            back(58);
          }else if(b.state===8&&b.stateT<28){
            back(56);
          }else if(b.state===0&&b.stateT>=47-b.phase*7&&gap<40){
            back(52);
          }else if(b.windup>0&&b.state!==9&&b.state!==3&&gap<13){
            back(19);
          }else if(gap>25)m=toward;
          else if(gap<10)m=away;
          else if(pl.facing!==side)m=toward;
          if(p.hp<=3&&p.light>=1&&p.focusT===0&&jump===0){
            const hazard=p.ents.some(e=>e!==b&&!e.dead&&e.touchDamage>0&&Math.abs(e.cx-pl.cx)<165&&Math.abs(e.cy-pl.cy)<66);
            const canHeal=b.state===0||b.state===5||b.state===6||b.state===9;
            if(pl.onGround&&gap>99&&!hazard&&canHeal&&b.windup===0&&b.retortT===0)m=bit.heal;
            else if(!low&&b.state!==4&&b.state!==1&&margin>20&&gap<147){
              if(retreat!==away)retreat=away;
              m=retreat;
              attack=false;
            }
          }
          if(p.focusT>0&&!low&&gap>47)m=bit.heal;
          if(low&&pl.onGround&&jump===0&&!(previous&bit.jump)){
            jump=18;lockedDir=0;
          }
          if(jump>0){
            m|=bit.jump;
            if(lockedDir)m=(m&~(bit.left|bit.right))|lockedDir;
            jump--;
          }else lockedDir=0;
          if(attack&&gap<29&&gap>4&&pl.cy>b.y-8&&pl.cy<b.y+b.h+8&&
            pl.facing===side&&pl.attackLock===0&&pl.state==='normal'&&n-attackAgo>17&&!(previous&bit.attack)){
            m|=bit.attack;attackAgo=n;attacks++;
          }
        }
        if(m&~allowed)throw Error('Only ordinary left/right/jump/attack/heal input is permitted');
        if(m&bit.heal)healFrames++;
        g.input.playback=[m];g.input.playIndex=0;
        g.update();previous=m;
        if(b.hp<wasBossHp)hits.push(sample());
        if(p.hp<wasHp)wounds.push(sample());
        if(p.hp>wasHp)heals++;
        if((b.x<l||b.x+b.w>r)&&faults.length<12)faults.push(sample());
      }
    }finally{g.input.playback=oldInput;g.input.playIndex=oldIndex;}
    return {ticks:n,start,initialHp,bossHp:b.hp,hp:p.hp,coins:p.save.coins,deaths:p.save.deaths,won:p.save.flags[win]??0,
      bosses:p.save.bosses,locked:p.lockedDoors,phases:[...phases],moves:[...moves],faults,wounds,hitCount:hits.length,
      attacks,heals,healFrames,light:p.light,firstHits:hits.slice(0,5),lastHits:hits.slice(-12),position:sample()};
  },{bit:BIT,win:victory});
}
