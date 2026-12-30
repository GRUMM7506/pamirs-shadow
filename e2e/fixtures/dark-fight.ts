/** Use only the built-in controller's input masks on a genuine Normal fight. */
import type {Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {BossShot,DarkHeart} from '../../src/game/entities/bosses';
import type {BossBot} from '../../src/bot';
import {BIT} from '../../src/engine/input';

type W=Window&{__game:Game;__BossBot:typeof BossBot};
export async function playActualNormalDark(page:Page,east=false){
  const dark='boss:dark';
  return page.evaluate(({dark,bit,east})=>{
    const w=window as unknown as W,g=w.__game,p=g.scene as Play;
    const bot=new w.__BossBot(east?[21*16,61*16]:undefined);
    const b=p.bossActive as DarkHeart;
    const oldInput=g.input.playback,oldIndex=g.input.playIndex;
    const start=b.hp;
    let previous=start, ticks=0, attacks=0, lightFrames=0, dashFrames=0, lastMask=0, parryFrames=0, escapeFrames=0;
    let recenter=false, lastHp=p.hp, healing=false, recoverSide=0, healFrames=0, castFrames=0;
    const hits:{tick:number;hp:number;x:number;bx:number;state:number}[]=[];
    const phases=new Set<number>(),moves=new Set<number>();
    try{
      while(ticks<23000&&p.save.deaths===0&&!p.save.flags[dark]){
        // This existing controller supplies input bits only to the actual
        // Normal encounter; no developer boss command or health mutation.
        let mask=bot.step(p);
        const pl=p.player,x=pl.cx/16;
        // The general controller only knows about the outer room boundary.
        // In this arena a player also backs away from the two closer shutters.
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
          // A horizontal cast is only useful on an actual aligned target,
          // and reserve enough Light for the native one-heart heal.
          if((p.hp>=4&&p.light>=1.9||b.hp<=3&&p.light>=1)&&p.castCd===0&&b.introT===0&&b.dyingT===0&&
            Math.abs(dy)<14&&Math.abs(dx)>45&&Math.abs(dx)<155&&pl.facing===Math.sign(dx)&&ticks%2===0&&!(mask&bit.dash)){
            mask=(mask&~bit.attack)|bit.cast;
          }
        }
        if(east&&b.introT===0&&b.dyingT===0&&p.focusT===0&&pl.state!=='hurt'&&pl.state!=='dash'){
          // Same legitimate, visible cues as the independent native run:
          // respect the actual stone jambs, parry a close bolt, or dodge.
          const bullets=p.ents.filter((e):e is BossShot=>!e.dead&&'horizontalBounds'in e&&!!e.horizontalBounds&&
            'homing'in e&&'friendly'in e&&!e.friendly&&'vx'in e&&'vy'in e);
          const threat=bullets.find(e=>[0,3,6].some(f=>
            Math.abs(e.cx+e.vx*f-(pl.cx+pl.body.vx*f))<14&&
            Math.abs(e.cy+e.vy*f-(pl.cy+pl.body.vy*f))<15));
          const parry=threat&&Math.abs(threat.cx-pl.cx)>=9&&Math.abs(threat.cx-pl.cx)<34&&
            Math.abs(threat.cy-pl.cy)<11&&pl.attackLock<=0;
          const touch=b.touchDamage>0&&Math.abs(dx)<34&&Math.abs(dy)<29&&Math.abs(pl.body.vy)>.4;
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
        g.input.playback=[mask];g.input.playIndex=0;
        g.update();ticks++;
        if(b.hp<previous){attacks++;previous=b.hp;}
        if(p.hp!==lastHp){hits.push({tick:ticks,hp:p.hp,x:pl.cx/16,bx:b.cx/16,state:b.state});lastHp=p.hp;}
        phases.add(b.phase);
        if(b.windup>0)moves.add(b.state);
      }
    }finally{g.input.playback=oldInput;g.input.playIndex=oldIndex;}
    return {ticks,start,bossHp:b.hp,playerHp:p.hp,won:p.save.flags[dark]??0,deaths:p.save.deaths,coins:p.save.coins,
      locked:p.lockedDoors,phaseList:[...phases],moves:[...moves],attacks,lightFrames,dashFrames,
      x:p.player.cx/16,bossX:b.cx/16,bossY:b.cy/16,light:p.light,victory:p.victory?.title,hits,healFrames,castFrames,parryFrames,escapeFrames};
  },{dark,bit:BIT,east});
}
