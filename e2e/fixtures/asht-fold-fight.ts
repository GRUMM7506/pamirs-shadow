import type {Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Khurshed} from '../../src/game/entities/bosses3';
import type {Coin} from '../../src/game/entities/items';
import type {KhurshedStandSweep} from '../../src/game/entities/khurshed-last-stand';
import type {KhurshedRam} from '../../src/game/entities/khurshed-rams';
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
    const rams=new Map<KhurshedRam,{phase:number;firstHarm:number;warning:number;warnDamage:boolean;passes:number;minHp:number;killed:boolean;outside:boolean}>();
    const calls=new Map<number,{lead:number;mouths:number;interval:number}>();
    const standBeats=new Map<string,{beat:string;round:number;step:number;duration:number;at:number}>();
    const evaded={low:0,high:0};
    let standOpenHits=0,bracedHits=0,bracedDamage=0,simultaneous=0,standAt=0;
    const guardAttacks=new Set<NonNullable<Play['attack']>>();
    const pictures:{kind:string;png:string}[]=[];
    const take=(kind:string,x:number,y:number)=>{
      if(pictures.some(f=>f.kind===kind))return;
      const c=p.cam;
      if(x<c.x+12||x>c.x+c.viewW-12||y<c.y+12||y>c.y+c.viewH-12)return;
      g.render(1);
      pictures.push({kind,png:g.canvas.toDataURL('image/png')});
    };
    const isRam=(e:Play['ents'][number]):e is KhurshedRam=>'mouth' in e&&'owner' in e&&e.owner===b&&'age' in e;
    const isSweep=(e:Play['ents'][number]):e is KhurshedStandSweep=>'lane' in e&&'distance' in e&&'owner' in e&&e.owner===b;
    // Coin's runtime class name is minified in the shipped preview. Observe its
    // unique live pickup fields/body instead of a development-only constructor name.
    const isCoin=(e:Play['ents'][number]):e is Coin=>e.w===6&&e.h===6&&
      'value'in e&&typeof e.value==='number'&&Number.isInteger(e.value)&&e.value>0&&
      'back'in e&&typeof e.back==='boolean'&&'life'in e&&typeof e.life==='number'&&
      'vx'in e&&typeof e.vx==='number'&&'vy'in e&&typeof e.vy==='number';
    const start=b.hp,initialHp=p.hp,initialCoins=p.save.coins,allowed=bit.left|bit.right|bit.jump|bit.attack|bit.heal;
    let n=0,jump=0,lockedDir=0,previous=0,attackAgo=-99,enteredPhase=0,attacks=0;
    let lastMove=-1,flopSide=0,heals=0,healFrames=0,retreat=0,ramAttack=-99;
    let prematureCoins=0;
    const sample=()=>({tick:n,phase:b.encounterPhase,state:b.state,t:b.stateT,hp:p.hp,bossHp:b.hp,x:pl.cx/16,bossX:b.cx/16});
    try{
      for(;n<22000&&p.save.deaths===0&&!(p.save.flags[win]>0);n++){
        const dx=b.cx-pl.cx,side=dx>=0?1:-1;
        const gap=Math.abs(dx)-b.w/2,toward=side>0?bit.right:bit.left,away=side>0?bit.left:bit.right;
        const margin=side>0?pl.cx-l:r-pl.cx;
        const movingAtPlayer=Math.sign(pl.cx-b.cx)===b.facing;
        const wasBossHp=b.hp,wasHp=p.hp,prevSwing=p.attack,prevSwingHit=p.attack?.hit.has(b);
        const summon=b.ramSummon,stand=b.standTell;
        const sweeps=p.ents.filter(isSweep).filter(z=>!z.dead);
        const crossing=sweeps.map(z=>({z,was:(pl.cx-z.cx)*z.direction}));
        if(stand){
          if(!standAt)standAt=n;
          const k=stand.round+'-'+stand.step+'-'+stand.beat+'-'+stand.phase;
          if((stand.phase==='tell'||stand.phase==='open')&&!standBeats.has(k)){
            standBeats.set(k,{beat:stand.beat,round:stand.round,step:stand.step,duration:stand.duration,at:n});
          }
          if(stand.round<=1&&(stand.phase==='tell'||stand.phase==='open')){
            take('final-'+stand.beat,b.cx,b.cy);
          }
        }
        const livingRams=p.ents.filter(isRam).filter(z=>!z.dead);
        if(stand)simultaneous=Math.max(simultaneous,sweeps.length+livingRams.filter(z=>z.touchDamage>0).length);
        const previousRams=livingRams.map(z=>({z,side:Math.sign(z.cx-pl.cx),hp:z.hp}));
        if(summon?.phase==='call'&&!calls.has(b.phase)){
          calls.set(b.phase,{lead:summon.duration,mouths:summon.mouths.length,
            interval:(summon.mouths[1]?.delay??summon.duration)-summon.duration});
        }
        if(summon?.phase==='call'&&n%3===0)take('phase-'+b.phase+'-call',b.cx,b.cy);
        for(const z of livingRams){
          const row=rams.get(z)??{phase:b.encounterPhase,firstHarm:0,warning:0,warnDamage:false,passes:0,minHp:z.hp,killed:false,outside:false};
          if(z.state===1){row.warning++;row.warnDamage||=z.touchDamage>0;take('phase-'+row.phase+'-horns',z.cx,z.cy);}
          if(z.touchDamage>0&&row.firstHarm===0)row.firstHarm=z.age;
          row.outside||=z.x<l||z.x+z.w>r;
          rams.set(z,row);
        }
        if(b.encounterPhase!==enteredPhase){phases.add(b.encounterPhase);enteredPhase=b.encounterPhase;}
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
          if(summon){
            attack=false;
            // Give the summons time to play through even on a strong punish.
            // A ram's grounded run crosses a normal jump. Its breath afterward
            // is a separate sword window, not a damage trade with the boss.
            const hazard=livingRams.filter(z=>z.state===2&&z.facing*(pl.cx-z.cx)>0)
              .sort((a,b)=>Math.abs(a.cx-pl.cx)-Math.abs(b.cx-pl.cx))[0];
            const ram=livingRams.filter(z=>z.state===4||
              (z.state===2&&z.facing*(pl.cx-z.cx)<0))
              .sort((a,b)=>Math.abs(a.cx-pl.cx)-Math.abs(b.cx-pl.cx))[0];
            // A held basic sword winds up a charged strike while the visible
            // call is running. Release from the rear or against a resting ram.
            m=bit.attack;
            if(hazard&&Math.abs(hazard.cx-pl.cx)<51){
              if(jump===0&&pl.onGround&&!(previous&bit.jump)){jump=24;lockedDir=0;}
            }else if(ram&&p.focusT===0){
              const side=Math.sign(ram.cx-pl.cx),close=Math.abs(ram.cx-pl.cx);
              const go=side>0?bit.right:bit.left;
              if(close>20||pl.facing!==side)m|=go;
              if(close>4&&close<=32&&pl.facing===side&&pl.bottom>=ram.y+6&&pl.attackLock===0&&
                p.chargeT>=36&&(previous&bit.attack)){m&=~bit.attack;ramAttack=n;}
              else if(n-ramAttack<3)m&=~bit.attack;
            }else if(summon.phase==='recovery'&&p.hp<5&&p.light>=1&&pl.onGround){
              m=bit.heal;
            }
          }
          if(stand){
            // The stone-footed staff has one real horizontal pass. Low staff
            // is jumped; high staff is crossed on the ground. Only open
            // recovery is a boss damage window.
            const launched=sweeps[0];
            const target=stand.flight
              ?stand.flight.from+(stand.flight.to-stand.flight.from)*.30
              :Math.max(l+31,Math.min(r-31,stand.x+stand.direction*112));
            const staffGap=launched?(pl.cx-launched.cx)*launched.direction:Number.POSITIVE_INFINITY;
            m=0;attack=false;
            if(stand.phase==='open'){
              attack=true;
              if(gap>25||pl.facing!==side)m=toward;
              else if(gap<11)m=away;
              if(p.focusT>0||(p.hp<=2&&stand.elapsed<25&&pl.onGround&&p.light>=1))m=bit.heal;
            }else if((stand.beat==='low'||stand.beat==='high')&&stand.phase==='tell'){
              if(bracedHits===0&&stand.elapsed<29){
                // Deliberately touch the actual guard with one close-range
                // swing, before retreating to read the safe staffed lane.
                attack=true;
                if(gap>17||pl.facing!==side)m=toward;
                if(gap<8)m=away;
              }else if(Math.abs(pl.cx-target)>12)m=pl.cx<target?bit.right:bit.left;
            }else if(launched?.lane==='low'&&staffGap>=0&&staffGap<57&&pl.onGround&&jump===0&&
              !(previous&bit.jump)){
              jump=25;lockedDir=0;
            }else if(stand.beat==='ram'){
              const advancing=livingRams.find(z=>z.state===2&&z.facing*(pl.cx-z.cx)>0&&Math.abs(z.cx-pl.cx)<49);
              const flank=livingRams.find(z=>z.state===4||z.state===2&&z.facing*(pl.cx-z.cx)<0);
              m=bit.attack;
              if(advancing&&pl.onGround&&jump===0&&!(previous&bit.jump)){jump=25;lockedDir=0;}
              else if(!advancing&&flank){
                const ramDx=flank.cx-pl.cx,close=Math.abs(ramDx),ramDir=Math.sign(ramDx);
                if(close>20||pl.facing!==ramDir)m|=ramDx>0?bit.right:bit.left;
                if(close>4&&close<=32&&pl.facing===ramDir&&pl.bottom>=flank.y+6&&pl.attackLock===0&&
                  p.chargeT>=36&&(previous&bit.attack)){m&=~bit.attack;ramAttack=n;}
                else if(n-ramAttack<3)m&=~bit.attack;
              }
            }
          }
          if(!stand&&!summon&&low&&pl.onGround&&jump===0&&!(previous&bit.jump)){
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
        for(const {z,was} of crossing){
          if(was>0&&(pl.cx-z.cx)*z.direction<=0&&p.hp===wasHp&&!z.dead){
            if(z.lane==='low'&&pl.bottom<z.y)evaded.low++;
            if(z.lane==='high'&&pl.onGround&&pl.y>z.y+z.h)evaded.high++;
            take('final-'+z.lane+'-evaded',z.cx,z.cy);
          }
        }
        if(stand){
          if(stand.phase==='open'&&b.hp<wasBossHp)standOpenHits++;
          if(stand.phase!=='open'&&p.attack?.hit.has(b)&&(!prevSwingHit||p.attack!==prevSwing)&&!guardAttacks.has(p.attack)){
            guardAttacks.add(p.attack);bracedHits++;
            if(b.hp<wasBossHp)bracedDamage++;
          }
        }
        if(!p.save.flags[win])prematureCoins=Math.max(prematureCoins,p.save.coins-initialCoins);
        for(const {z,side:before,hp} of previousRams){
          const row=rams.get(z)!;
          row.minHp=Math.min(row.minHp,z.hp);
          if(z.hp<hp&&z.hp<=0&&z.dead)row.killed=true;
          if(z.state===2&&z.touchDamage>0&&Math.sign(z.cx-pl.cx)!==before&&
            pl.bottom<z.y&&p.hp===wasHp){row.passes++;take('phase-'+row.phase+'-jump-over',z.cx,z.cy);}
        }
        if(b.hp<wasBossHp)hits.push(sample());
        if(p.hp<wasHp)wounds.push(sample());
        if(p.hp>wasHp)heals++;
        if((b.x<l||b.x+b.w>r)&&faults.length<12)faults.push(sample());
      }
    }finally{g.input.playback=oldInput;g.input.playIndex=oldIndex;}
    return {ticks:n,start,initialHp,bossHp:b.hp,hp:p.hp,coins:p.save.coins,deaths:p.save.deaths,won:p.save.flags[win]??0,
      bosses:p.save.bosses,locked:p.lockedDoors,phases:[...phases],moves:[...moves],faults,wounds,hitCount:hits.length,
      attacks,heals,healFrames,light:p.light,prematureCoins,
      victoryCash:p.save.coins-initialCoins+p.ents.filter(isCoin).filter(e=>!e.dead)
        .reduce((total,e)=>total+e.value,0),calls:[...calls].map(([phase,details])=>({phase,...details})),
      rams:[...rams.values()],standAt,standBeats:[...standBeats.values()],evaded,standOpenHits,bracedHits,bracedDamage,simultaneous,
      remainingSweeps:p.ents.filter(isSweep).filter(z=>!z.dead).length,remainingRams:p.ents.filter(isRam).filter(z=>!z.dead).length,pictures,firstHits:hits.slice(0,5),lastHits:hits.slice(-12),position:sample()};
  },{bit:BIT,win:victory});
}
