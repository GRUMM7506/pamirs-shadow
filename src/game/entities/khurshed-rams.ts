import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {PK} from '../../gfx/particles';
import {drawKhurshedAshtRam} from '../../gfx/khurshed-asht';
import {ASHT_FOLD_LAYOUT} from '../../world/asht-fold-route';
import type {Difficulty} from '../difficulty';
import type {Entity} from '../entity';
import type {Play} from '../play';
import {Ram} from './flock';

type Tier={
  minimum:2|3;phaseTwo:0|1|2;phaseThree:1|2;call:number;stagger:number;
  hoof:number;speed:number;run:number;recover:number;settle:number;hp:number;
};
const easy={minimum:3,phaseTwo:0,phaseThree:1,call:68,stagger:74,hoof:18,speed:2.85,run:132,recover:42,settle:50,hp:3} as const;
const normal={minimum:2,phaseTwo:1,phaseThree:2,call:60,stagger:74,hoof:16,speed:3.3,run:146,recover:38,settle:44,hp:3} as const;
const hard={minimum:2,phaseTwo:2,phaseThree:2,call:52,stagger:62,hoof:13,speed:3.68,run:148,recover:34,settle:36,hp:4} as const;
export const KHURSHED_RAM_TIERS:Readonly<Record<Difficulty,Tier>>={easy,normal,hard,hardcore:hard};

export type RamMouth={readonly x:number;readonly direction:1|-1;readonly delay:number};
export type RamSummonView={
  readonly phase:'call'|'release'|'recovery';readonly elapsed:number;
  readonly duration:number;readonly mouths:readonly RamMouth[];
};

const [laneLeft,laneRight,floorRow]=ASHT_FOLD_LAYOUT.lane;
const LEFT=laneLeft*TILE,RIGHT=(laneRight+1)*TILE,FLOOR=floorRow*TILE;

export function khurshedRamMouths(tier:Tier,phase:number,heroX:number):readonly RamMouth[]{
  const n=phase===2?tier.phaseTwo:phase===3?tier.phaseThree:0;
  if(phase<tier.minimum||n===0)return [];
  const left={x:42.5*TILE,direction:1} as const;
  const right={x:81.5*TILE,direction:-1} as const;
  const first=heroX<(left.x+right.x)/2?right:left;
  const later=first===left?right:left;
  return [{...first,delay:tier.call},...(n===2?[{...later,delay:tier.call+tier.stagger}]:[])];
}

export function khurshedRamPad(p:Play,wx:number):boolean{
  return wx-11>=LEFT&&wx+11<=RIGHT&&!p.map.solidRect(wx-11,FLOOR-14,22,14)&&
    [wx-10,wx,wx+10].every(x=>p.map.at(x,FLOOR)===T.SOLID&&p.map.at(x,FLOOR-2)===T.EMPTY);
}

type Caller=Entity&{awake:boolean;dyingT:number};

/** Real, melee-hittable ram. One grounded charge, then a vulnerable withdrawal.
 * It never competes with the old roaming, rewarding pasture Ram definition. */
export class KhurshedRam extends Ram {
  age=0;
  readonly maxAge:number;

  constructor(p:Play,readonly owner:Caller,readonly mouth:RamMouth,private readonly tier:Tier){
    super(p,Math.floor(mouth.x/TILE),floorRow-1);
    this.challengeOnly=true;
    this.hp=this.maxHp=tier.hp;
    this.coins=0;
    this.facing=mouth.direction;
    this.setState(1);
    this.windup=tier.hoof;
    this.touchDamage=0;
    this.maxAge=tier.hoof+tier.run+tier.recover+2;
    this.px=this.x;this.py=this.y;
  }

  override render(c:CanvasRenderingContext2D,_p:Play,x:number,y:number):void{
    drawKhurshedAshtRam(c,x+this.w/2,y+this.h,this.facing,
      this.state===1?'hoof':this.state===2?'charge':'recover',this.animT,this.flashT>0);
  }

  // Do not inherit the pasture ram's red light at the old muzzle coordinates.
  override renderEmit():void {}

  retire():void{
    this.dead=true;
    this.hittable=false;
    this.touchDamage=0;
  }

  override move(p:Play,vx:number,vy:number):[boolean,boolean]{
    const wanted=this.x+vx;
    const safe=Math.max(LEFT,Math.min(RIGHT-this.w,wanted));
    const [hx,hy]=super.move(p,safe-this.x,vy);
    // Keep temporary knockback inside the locked battle deck too.
    this.x=Math.max(LEFT,Math.min(RIGHT-this.w,this.x));
    return [hx||safe!==wanted,hy];
  }

  override update(p:Play):void{
    this.touchDamage=0;
    if(++this.age>this.maxAge||p.hp<=0||p.deathT>0||p.bossActive!==this.owner||
        !this.owner.awake||this.owner.dead||this.owner.dyingT>0){this.retire();return;}
    if(!this.base(p)||this.dead)return;
    if(this.state===1){
      if(this.stateT%7===0)p.parts.spawn(this.cx-this.facing*8,FLOOR,this.facing*-.8,-.8,14,'#c8a878',1,.08,PK.SQUARE);
      if(this.stateT>=this.tier.hoof){
        this.setState(2);
        sound.sfx('bleat',.62,.74);
      }
    }else if(this.state===2){
      const x0=this.x;
      const [hx]=this.move(p,this.facing*this.tier.speed,0);
      if(hx||this.x===x0||this.stateT>=this.tier.run)this.setState(4);
      else{
        if(p.player.bottom<=FLOOR+1)this.touchDamage=1;
        if(this.stateT%7===0)p.parts.spawn(this.cx-this.facing*8,FLOOR,this.facing*-.6,-.35,13,'#b7996b',1,.08,PK.SQUARE);
      }
    }else if(this.stateT>=this.tier.recover){
      this.retire();
      return;
    }
    this.gravity(p);
  }
}
