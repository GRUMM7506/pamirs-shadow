import {TILE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {fannWavesLamp,fannWavesFloor,fannWavesEnemy} from '../../gfx/fann-waves-trial';
import {FANN_WAVES_ENGRAVING,FANN_WAVES_TIMING as C,FANN_WAVES_WORDS,fannWavesEngraved} from '../../story/expedition-fann-waves';
import {FANN_WAVES_LAYOUT as L,isAuthoredFannWaves} from '../../world/fann-waves';
import {Entity,type HitKind} from '../entity';
import type {Play} from '../play';
import {Enemy} from './enemies';
import {LightBolt,prompt} from './items';

type Pos=readonly[number,number];
export type FannWavesPhase='idle'|'warning'|'live'|'won';
export type FannFloorPhase='solid'|'warning'|'open';
type Motion='approach'|'tell'|'lunge'|'recover';
const [arenaL,arenaR,ft]=L.arena,floor=ft*TILE,lo=L.combat[0]*TILE,hi=(L.combat[1]+1)*TILE;
const [bridgeL,bridgeR,bridgeFloor]=L.platform;
const [lampL,lampR,lampRail]=L.lamp;
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const cream='#e7d3b4';
function inCombat(p:Play):boolean{
  const q=p.player;
  return q.cx>=lo&&q.cx<hi&&q.bottom>=floor-5*TILE&&q.bottom<=L.catch[2]*TILE+1&&!q.inWater;
}
function overlap(a:{x:number;y:number;w:number;h:number},b:{x:number;y:number;w:number;h:number}):boolean{
  return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
}
function groundedMount(p:Play,[x,y]:Pos):boolean{
  return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;
}
function ray(p:Play,x:number,y:number):boolean{
  const q=p.player,dx=x-q.cx,dy=y-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
  for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
  return true;
}
function reaches(p:Play,[x,y]:Pos):boolean{
  const q=p.player;
  return groundedMount(p,[x,y])&&q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===feet(y)&&
    Math.abs(q.cx-center(x))<=14&&Math.abs(q.body.vx)<=.72&&
    p.map.get(Math.floor(q.cx/TILE),y+1)===T.SOLID&&ray(p,center(x),feet(y)-16);
}

export class FannWaveShade extends Enemy{
  motion:Motion='approach';
  timer=0;
  private killed=false;
  private bank:[number,number];
  get defeated():boolean{return this.killed;}
  constructor(p:Play,tx:number,readonly trial:FannWavesTrial,readonly round:number){
    super(p,tx,ft-1,15,23,round===0?2:3);
    this.challengeOnly=true;this.coins=0;this.touchDamage=0;
    this.hp=this.maxHp=Math.max(1,Math.ceil(this.maxHp*p.rules.enemyHp));
    // Real solid banks only. A live disappearing bridge affects the hero
    // crossing the two groups; foes never become lost below its catch.
    this.bank=tx<bridgeL?[lo,bridgeL*TILE]:[(bridgeR+1)*TILE,hi];
    this.facing=tx<bridgeL?1:-1;
  }
  override move(p:Play,vx:number,vy:number):[boolean,boolean]{
    const [l,r]=this.bank;
    return super.move(p,Math.max(l-this.x,Math.min(r-this.x-this.w,vx)),vy);
  }
  override onHit(p:Play,dmg:number,dir:number,kind:HitKind):boolean{
    if(this.trial.phase!=='live'||!this.trial.wave.includes(this)||this.dead||!Number.isFinite(this.hp)||this.hp<=0||!Number.isFinite(dmg)||dmg<=0)return false;
    // Genuine combat callback only. A forged dead/hp value, unowned
    // actor or external onHit without the actual swing cannot earn it.
    const swing=p.attack;
    const melee=kind!=='light'&&inCombat(p)&&!!swing&&swing.hit.has(this)&&
      overlap(p.attackBox(swing),this)&&(kind==='pogo'?swing.dir==='down':swing.dir!=='down');
    const bolt=kind==='light'&&p.ents.some(e=>e instanceof LightBolt&&!e.dead&&overlap(e,this));
    if(!melee&&!bolt)return false;
    const hit=super.onHit(p,dmg,dir,kind);
    if(hit&&this.dead&&Number.isFinite(this.hp)&&this.hp<=0)this.killed=true;
    return hit;
  }
  override die(p:Play):void{this.touchDamage=0;super.die(p);}
  private recover():void{this.motion='recover';this.timer=C.recover;this.touchDamage=0;}
  override update(p:Play):void{
    this.touchDamage=0;
    if(this.trial.phase!=='live'||p.hp<=0||p.deathT>0){this.dead=true;return;}
    if(!this.base(p)||this.dead){if(this.motion==='lunge'||this.motion==='tell')this.recover();return;}
    const q=p.player,dx=q.cx-this.cx,target=inCombat(p)&&q.cx>=this.bank[0]-10&&q.cx<=this.bank[1]+10&&Math.abs(q.bottom-floor)<=3*TILE;
    if(this.motion==='tell'){
      if(!target)this.recover();
      else if(--this.timer<=0){this.motion='lunge';this.timer=C.lunge;}
    }else if(this.motion==='lunge'){
      if(target)this.touchDamage=1;
      const before=this.x,[wall]=this.move(p,this.facing*2.65,0);
      if(--this.timer<=0||wall||this.x===before)this.recover();
    }else if(this.motion==='recover'){
      if(--this.timer<=0)this.motion='approach';
    }else if(target){
      this.facing=dx>=0?1:-1;
      if(Math.abs(dx)<=52&&this.onGround(p)){this.motion='tell';this.timer=C.tell;}
      else this.move(p,this.facing*(this.round===0?.9:1.12),0);
    }
    this.gravity(p);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(this.offscreen(x,y))return;
    fannWavesEnemy(c,x,y,this.w,this.h,this.motion,this.facing<0?-1:1,this.animT,this.flashT>0&&p.game.settings.flashes!==false);
  }
}

export function fannWavesMountValid(p:Play):boolean{
  if(!isAuthoredFannWaves(p.def)||!groundedMount(p,L.control)||!groundedMount(p,L.read)||
    !L.spawns.every(x=>groundedMount(p,[x,ft-1])))return false;
  for(let x=bridgeL;x<=bridgeR;x++)if(p.map.raw(x,bridgeFloor)!==T.EMPTY||p.map.raw(x,L.catch[2])!==T.SOLID)return false;
  for(let x=lampL;x<=lampR;x++)for(let y=lampRail;y<=lampRail+2;y++)if(p.map.raw(x,y)!==T.EMPTY)return false;
  return true;
}

export class FannWavesTrial extends Entity{
  phase:FannWavesPhase='idle';
  round:0|1=0;
  warning=0;
  clock=0;
  wave:FannWaveShade[]=[];
  floorPhase:FannFloorPhase='solid';
  floorProgress=0;
  lampX=center(lampL);
  readonly lampY=lampRail*TILE+24;
  private lampDir:1|-1=1;
  readonly platform:Solid;
  get lampDocked():boolean{return this.lampX===center(lampL);}
  constructor(p:Play){
    super();this.x=center(L.control[0]);this.y=floor;this.w=16;this.h=16;
    this.platform={x:bridgeL*TILE,y:bridgeFloor*TILE,w:(bridgeR-bridgeL+1)*TILE,h:5,active:true,oneWay:true,dx:0,dy:0};
    p.map.solids.push(this.platform);
  }
  private mounted(p:Play):boolean{
    return fannWavesMountValid(p)&&p.map.solids.includes(this.platform);
  }
  private setFloor(phase:FannFloorPhase,progress=0):void{
    this.floorPhase=phase;this.floorProgress=progress;this.platform.active=phase!=='open';
  }
  private updateFloor():void{
    if(this.phase!=='live'){this.setFloor('solid');return;}
    const t=this.clock%(C.solid+C.fade+C.open);
    if(t<C.solid)this.setFloor('solid');
    else if(t<C.solid+C.fade)this.setFloor('warning',(t-C.solid)/C.fade);
    else this.setFloor('open');
  }
  private moveLamp():void{
    if(this.phase==='warning'||this.phase==='live'){
      this.lampX+=this.lampDir*C.lampSpeed;
      if(this.lampX>=center(lampR)){this.lampX=center(lampR);this.lampDir=-1;}
      if(this.lampX<=center(lampL)){this.lampX=center(lampL);this.lampDir=1;}
    }else{
      this.lampX=Math.max(center(lampL),this.lampX-C.returnSpeed);this.lampDir=1;
    }
  }
  nameVisible(p:Play):boolean{
    return (this.phase==='idle'||this.phase==='won')&&this.lampDocked&&fannWavesEngraved(p.save)&&
      this.mounted(p)&&reaches(p,L.read)&&ray(p,this.lampX,this.lampY);
  }
  private clearFoes():void{
    for(const e of this.wave){e.touchDamage=0;e.hittable=false;e.dead=true;}
    this.wave=[];this.warning=0;this.clock=0;this.round=0;this.setFloor('solid');
  }
  stopOnDeath():void{
    this.clearFoes();this.phase='idle';this.lampX=center(lampL);this.lampDir=1;
  }
  private cancel(p:Play):void{
    this.clearFoes();this.phase='idle';p.toastMsg(FANN_WAVES_WORDS[p.game.settings.lang].abort,cream);
  }
  /** A real fresh local cancellation may arrive during hit-stop, while
   * a genuine projectile kill is waiting for this actor's next update. */
  tryCancelInput(p:Play):boolean{
    if((this.phase!=='warning'&&this.phase!=='live')||p.hp<=0||p.deathT>0||p.respawnT>0||p.modal||
      !this.mounted(p)||!p.input.pressed('up')||!reaches(p,L.control))return false;
    p.input.consume();this.cancel(p);return true;
  }
  private warn(p:Play,round:0|1):void{
    this.round=round;this.phase='warning';this.warning=C.warning;this.clock=0;this.setFloor('solid');
    p.toastMsg(FANN_WAVES_WORDS[p.game.settings.lang][round===0?'first':'second'],cream);
  }
  private launch(p:Play):void{
    const spawns=this.round===0?L.spawns.slice(0,2):L.spawns.slice(2);
    this.wave=spawns.map(x=>new FannWaveShade(p,x,this,this.round));
    for(const e of this.wave){e.px=e.x;e.py=e.y;p.ents.push(e);}
    this.phase='live';this.clock=0;this.setFloor('solid');
  }
  override update(p:Play):void{
    if(!this.mounted(p)){this.stopOnDeath();this.platform.active=false;return;}
    if(p.hp<=0||p.deathT>0||p.respawnT>0){this.stopOnDeath();return;}
    if(p.modal)return;
    const q=p.player,up=p.input.pressed('up'),words=FANN_WAVES_WORDS[p.game.settings.lang];
    if(this.phase==='idle'||this.phase==='won'){
      this.moveLamp();
      if(up&&reaches(p,L.read)){
        p.input.consume();p.toastMsg(this.nameVisible(p)?words.name:words.closed,cream);return;
      }
      if(up&&reaches(p,L.control)){
        p.input.consume();this.warn(p,0);
      }
      return;
    }
    // Cancellation wins even if a genuine last enemy was killed this
    // tick by combat before this actor updated. Retreat up the stairs
    // also restores the bridge and cancels without engraving.
    if(this.tryCancelInput(p))return;
    if(q.cx<arenaL*TILE||q.cx>=(arenaR+1)*TILE||q.bottom<floor-5*TILE){
      this.cancel(p);return;
    }
    this.moveLamp();
    if(this.phase==='warning'){
      if(--this.warning<=0)this.launch(p);
      return;
    }
    this.clock++;this.updateFloor();
    if(this.wave.some(e=>e.dead&&(!e.defeated||!Number.isFinite(e.hp)||e.hp>0))){this.cancel(p);return;}
    if(!this.wave.length||!this.wave.every(e=>e.defeated&&e.dead&&Number.isFinite(e.hp)&&e.hp<=0))return;
    this.wave=[];
    if(this.round===0){this.warn(p,1);return;}
    this.clearFoes();this.phase='won';
    if(!fannWavesEngraved(p.save)&&Array.isArray(p.save.visited)&&p.save.visited.includes(p.def.id)){
      p.save.flags[FANN_WAVES_ENGRAVING]=1;p.autosave();
    }
    p.toastMsg(words.done,cream);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.mounted(p))return;
    const camX=this.x-x,camY=this.y-y;
    fannWavesFloor(c,this.platform.x-camX,this.platform.x+this.platform.w-camX,this.platform.y-camY,this.floorPhase,this.floorProgress);
    fannWavesLamp(c,this.lampX-camX,lampRail*TILE-camY,this.phase,this.lampDocked&&fannWavesEngraved(p.save));
    if(this.phase==='warning'){
      // Stable copper marks on the actual solid banks warn of each
      // arriving opponent, not generic damage or a fake floor.
      const spawns=this.round===0?L.spawns.slice(0,2):L.spawns.slice(2);
      for(const tx of spawns){
        const sx=Math.round(center(tx)-camX),sy=Math.round(floor-camY);
        c.fillStyle='#392b2a';c.fillRect(sx-9,sy-5,18,4);
        c.fillStyle='#c79459';c.fillRect(sx-6,sy-4,12,2);c.fillRect(sx-1,sy-10,2,5);
        c.fillStyle='#e3c28c';c.fillRect(sx-2,sy-13,4,2);
      }
    }
    const words=FANN_WAVES_WORDS[p.game.settings.lang],active=this.phase==='warning'||this.phase==='live';
    if(reaches(p,L.control))prompt(p,x,y-48,active?words.cancel:fannWavesEngraved(p.save)?words.again:words.start);
    else if(!active&&reaches(p,L.read))prompt(p,center(L.read[0])-camX,y-42,words.read);
  }
  override lights(p:Play):void{
    if(this.mounted(p))p.lightLayer.add(this.lampX,this.lampY,92,'#ffcb80',.64,0,true);
  }
}
