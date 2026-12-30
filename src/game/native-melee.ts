import type {AttackState,Play} from './play';
import type {Player} from './player';
import type {Input} from '../engine/input';
import type {Entity} from './entity';
import {overlapXYWH} from '../engine/math';
/** Native formulas shared by Play and deterministic optional arena replay. */
export function nativeAttackBox(p:Player,a:AttackState,reach=0):{x:number;y:number;w:number;h:number}{
    const big = a.kind === 'heavy' ? 1 : 0;
    if (a.kind === 'thrust') {
      const w = 40 + reach;
      return { x: a.facing > 0 ? p.cx : p.cx - w, y: p.y + 2, w, h: 16 };
    }
    if (a.dir === 'up') return { x: p.cx - 14 - big * 6, y: p.y - 22 - reach - big * 8, w: 28 + big * 12, h: 26 + reach + big * 8 };
    if (a.dir === 'down') return { x: p.cx - 12 - big * 6, y: p.bottom - 4, w: 24 + big * 12, h: 24 + reach + big * 8 };
    const w = 30 + reach + (a.combo === 2 ? 6 : 0) + big * 10;
    return { x: a.facing > 0 ? p.cx + 2 : p.cx - 2 - w, y: p.y - 4 - big * 5, w, h: 26 + big * 10 };
}
export function nativeStartMelee(p:Player,inp:Input,comboN:number):AttackState{
 let dir:AttackState['dir']='side';if(inp.down('up'))dir='up';else if(inp.down('down')&&!p.onGround)dir='down';
 const combo=dir==='side'?comboN%3:0;
 return {t:0,dir,combo,facing:p.facing,hit:new Set(),pogoDone:false,kind:'normal'};
}
export function nativeMeleeWindow(a:AttackState):boolean{return a.dir==='down'?a.t<=13:a.t>=2&&a.t<=9;}
export function nativeMeleeHit(p:Play,a:AttackState,e:Entity,box:{x:number;y:number;w:number;h:number},blade=false):boolean|undefined{
 if(!e.hittable||e.dead||a.hit.has(e)||!overlapXYWH(box.x,box.y,box.w,box.h,e.x,e.y,e.w,e.h))return;
 a.hit.add(e);const dmg=(a.kind==='heavy'?3:a.kind==='thrust'||a.combo===2?2:1)+(blade?1:0),dir=a.dir==='side'?a.facing:0;
 return e.onHit(p,dmg,dir,a.dir==='down'?'pogo':'melee');
}
