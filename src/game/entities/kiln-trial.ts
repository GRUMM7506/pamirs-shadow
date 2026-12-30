import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {KILN_STAMP,KILN_WORDS,kilnStampKnown} from '../../story/expedition-kiln';
import {KILN_LAYOUT as L,isAuthoredKiln} from '../../world/kiln-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {Crawler,CrystalBug} from './enemies';
import {prompt,Shot} from './items';

const [LEFT,RIGHT,FLOOR]=L.arena;
const floor=FLOOR*TILE;
const arenaL=LEFT*TILE,arenaR=(RIGHT+1)*TILE;
const leaveEast=82*TILE;
const lamps=[35,59] as const;
const clay='#684732', brass='#b77e46', dark='#211c25', cream='#ead1a4';
const shadowCue='#e7af69', lightCue='#c1e4d1';
const center=(tx:number)=>(tx+.5)*TILE;

export const KILN_TIMING={crawlTell:28,crawlRun:25,crawlRecover:36,intermission:55,boltTell:32,boltRecover:53} as const;

function paint(ctx:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void{
  ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);
}
function groundedAt(p:Play,[tx,ty]:readonly [number,number],radius=22):boolean{
  const q=p.player;
  return q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===(ty+1)*TILE&&
    p.map.get(tx,ty)===T.EMPTY&&p.map.get(tx,ty+1)===T.SOLID&&Math.abs(q.cx-center(tx))<radius;
}
function dryBase(p:Play,tx:number):boolean{
  return p.map.get(tx,FLOOR-1)===T.EMPTY&&p.map.get(tx,FLOOR)===T.SOLID;
}
function inArena(p:Play):boolean{
  const q=p.player;
  return q.state==='normal'&&q.cx>=arenaL&&q.cx<arenaR&&q.bottom>=floor-6*TILE&&q.bottom<=floor+1;
}
function boundedX(x:number,w:number,vx:number):number{
  return Math.max(arenaL-x,Math.min(arenaR-x-w,vx));
}
function tell(ctx:CanvasRenderingContext2D,x:number,y:number,dir:number,color:string):void{
  // Fixed outline plus one broad low lead mark: shape/placement read without flicker.
  paint(ctx,dark,x-8,y-12,16,8);
  paint(ctx,color,x-5,y-10,10,2);
  paint(ctx,color,x-1,y-7,2,2);
  const trail=x+dir*12;
  paint(ctx,dark,trail-5,y-1,10,4);
  paint(ctx,color,trail-3,y,6,2);
}

export class KilnCrawler extends Crawler {
  private elapsed=0;
  private silent=false;

  constructor(p:Play,tx:number,private readonly trial:KilnTrial,readonly delay:number){
    super(p,tx,FLOOR-1);
    this.challengeOnly=true;
    this.touchDamage=0;
  }

  override move(p:Play,vx:number,vy:number):[boolean,boolean]{
    return super.move(p,boundedX(this.x,this.w,vx),vy);
  }
  protected override get mobWhite():boolean{return !this.silent&&super.mobWhite;}

  override update(p:Play):void{
    this.touchDamage=0;
    this.silent=p.game.settings.flashes===false;
    if(!this.trial.running('shadow'))return;
    if(!this.base(p)||this.dead){
      if(this.state===1||this.state===2)this.recover();
      return;
    }
    const dx=p.player.cx-this.cx, target=inArena(p);
    if(this.state===1){
      if(!target)this.recover();
      else if(--this.elapsed===0){this.setState(2);this.elapsed=KILN_TIMING.crawlRun;}
    }else if(this.state===2){
      if(!target||this.edgeAhead(p,this.facing)||this.wallAhead(p,this.facing)||--this.elapsed<=0)this.recover();
      else {
        this.touchDamage=1;
        const [wall]=this.move(p,this.facing*3.25,0);
        if(wall)this.recover();
      }
    }else if(this.state===3){
      if(this.stateT>=KILN_TIMING.crawlRecover)this.setState(0);
    }else if(target&&this.t>this.delay){
      this.facing=dx<0?-1:1;
      if(Math.abs(dx)<=78&&this.onGround(p)){
        if(this.trial.reserveCrawler(this)){
          this.setState(1);this.elapsed=this.windup=KILN_TIMING.crawlTell;
          sound.sfx('windup',.8,.65);
        }
      }else if(!this.edgeAhead(p,this.facing))this.move(p,this.facing*.95,0);
    }
    this.gravity(p);
  }

  private recover():void{
    this.setState(3);this.windup=0;this.touchDamage=0;this.trial.releaseCrawler(this);
  }

  override renderEmit(ctx:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(this.state!==1||!this.silent)super.renderEmit(ctx,p,x,y);
    if(this.state===1&&!this.dead&&!this.offscreen(x,y))
      tell(ctx,x+this.w/2,y-4,this.facing,shadowCue);
  }
}

export class KilnBolt extends Shot {
  constructor(x:number,y:number,dir:number,private readonly trial:KilnTrial){
    super(x,y,dir*2.05,0,0,'#b0ebd2');
    this.px=this.x;this.py=this.y;
  }
  override update(p:Play):void{
    // The same bound applies after a real melee deflection as before it.
    if(!this.trial.running('lit')||this.life>=108||this.cx+this.vx<arenaL||this.cx+this.vx>=arenaR){
      this.dead=true;this.touchDamage=0;return;
    }
    super.update(p);
  }
}

export class KilnBeetle extends CrystalBug {
  private elapsed=0;
  private silent=false;

  constructor(p:Play,private readonly trial:KilnTrial){
    super(p,50,FLOOR-1);
    this.challengeOnly=true;
    this.touchDamage=0;
  }
  override move(p:Play,vx:number,vy:number):[boolean,boolean]{
    return super.move(p,boundedX(this.x,this.w,vx),vy);
  }
  protected override get mobWhite():boolean{return !this.silent&&super.mobWhite;}

  private clearLane(p:Play):boolean{
    const dx=p.player.cx-this.cx,dy=Math.abs(p.player.bottom-floor);
    if(!inArena(p)||Math.abs(dx)>173||dy>6*TILE)return false;
    // The bolt travels along a predictable horizontal lane, not toward a
    // mid-jump position. A solid between the beetle and target stops the tell.
    for(let i=8;i<Math.abs(dx);i+=4)
      if(p.map.solidRect(this.cx+Math.sign(dx)*i,floor-8,2,2))return false;
    return true;
  }

  override update(p:Play):void{
    this.touchDamage=0;
    this.silent=p.game.settings.flashes===false;
    if(!this.trial.running('lit'))return;
    if(!this.base(p)||this.dead){
      if(this.state===1){this.setState(3);this.windup=0;}
      return;
    }
    const dx=p.player.cx-this.cx;
    if(this.state===1){
      if(--this.elapsed<=0){
        if(this.clearLane(p)&&!this.trial.bolts.some(b=>!b.dead)){
          this.trial.launchBolt(p,this.cx+this.facing*7,floor-8,this.facing);
          sound.sfx('shoot',.75,.5);
        }
        this.setState(3);this.windup=0;
      }
    }else if(this.state===3){
      if(this.stateT>=KILN_TIMING.boltRecover)this.setState(0);
    }else if(this.stateT>=24&&this.clearLane(p)&&!this.trial.bolts.some(b=>!b.dead)){
      this.facing=dx<0?-1:1;
      this.setState(1);this.elapsed=this.windup=KILN_TIMING.boltTell;
      sound.sfx('windup',.82,.65);
    }
    this.gravity(p);
  }
  override renderEmit(ctx:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(this.state!==1||!this.silent)super.renderEmit(ctx,p,x,y);
    if(this.state===1&&!this.dead&&!this.offscreen(x,y))
      tell(ctx,x+this.w/2,y-3,this.facing,lightCue);
  }
}

type Phase='idle'|'shadow'|'intermission'|'lit'|'earned';

export class KilnTrial extends Entity {
  phase:Phase='idle';
  wave:(KilnCrawler|KilnBeetle)[]=[];
  bolts:KilnBolt[]=[];
  wait=0;
  private crawler:KilnCrawler|undefined;

  constructor(){
    super();
    this.x=center(L.gong[0]);this.y=floor;
    this.w=112;this.h=12;
  }

  running(phase:'shadow'|'lit'):boolean{return this.phase===phase;}

  stopOnDeath():void{
    this.cleanup();
    this.phase='idle';
  }

  reserveCrawler(actor:KilnCrawler):boolean{
    if(this.crawler&&!this.crawler.dead)return false;
    this.crawler=actor;return true;
  }
  releaseCrawler(actor:KilnCrawler):void{
    if(this.crawler===actor)this.crawler=undefined;
  }

  launchBolt(p:Play,x:number,y:number,dir:number):void{
    const bolt=new KilnBolt(x,y,dir,this);
    this.bolts=[...this.bolts.filter(b=>!b.dead),bolt];
    p.ents.push(bolt);
  }

  private cleanup():void{
    for(const e of [...this.wave,...this.bolts]){e.touchDamage=0;e.dead=true;}
    this.wave=[];this.bolts=[];this.crawler=undefined;this.wait=0;
  }

  private cancel(p:Play,announce:boolean):void{
    this.cleanup();this.phase='idle';
    if(announce)p.toastMsg(KILN_WORDS[p.game.settings.lang].abort,cream);
  }

  private spawn(p:Play,actors:(KilnCrawler|KilnBeetle)[]):void{
    this.wave=actors;
    for(const e of actors){e.px=e.x;e.py=e.y;p.ents.push(e);}
  }

  override update(p:Play):void{
    if(!isAuthoredKiln(p.def))return;
    if(p.hp<=0||p.deathT>0||p.player.state==='dead'){
      if(this.phase!=='idle')this.stopOnDeath();
      return;
    }
    if(p.modal||p.respawnT>0)return;
    const words=KILN_WORDS[p.game.settings.lang], up=p.input.pressed('up');
    if(this.phase==='idle'||this.phase==='earned'){
      if(up&&(this.phase==='earned'||kilnStampKnown(p.save))&&groundedAt(p,L.stamp,17)){
        p.input.consume();
        if(!kilnStampKnown(p.save)){
          p.save.flags[KILN_STAMP]=1;p.autosave();
          sound.sfx('upgrade',.68,.9);
        }
        this.phase='idle';
        p.toastMsg(words.read,cream);
        return;
      }
      if(this.phase==='earned'||!up||!groundedAt(p,L.gong))return;
      if(!dryBase(p,31)||!dryBase(p,42)||!dryBase(p,50))return;
      p.input.consume();this.phase='shadow';
      this.spawn(p,[new KilnCrawler(p,31,this,12),new KilnCrawler(p,42,this,39)]);
      sound.sfx('lever',.78,.7);p.toastMsg(words.first,cream);
      return;
    }

    // A stop action or dry retreat wins over the last hit on this tick.
    const stop=up&&groundedAt(p,L.cancel,17);
    if(stop||p.player.cx>=leaveEast||p.player.cx<arenaL-2*TILE||p.player.bottom>floor+TILE){
      if(stop){p.input.consume();sound.sfx('lever',.72,.55);}
      this.cancel(p,true);return;
    }
    if(this.phase==='intermission'){
      if(--this.wait<=0){
        this.phase='lit';this.spawn(p,[new KilnBeetle(p,this)]);
        sound.sfx('lever',.74,1.08);p.toastMsg(words.second,lightCue);
      }
      return;
    }
    if(this.wave.some(e=>e.dead&&(!Number.isFinite(e.hp)||e.hp>0))){
      this.cancel(p,true);return;
    }
    if(!this.wave.length||!this.wave.every(e=>e.dead&&Number.isFinite(e.hp)&&e.hp<=0))return;
    this.cleanup();
    if(this.phase==='shadow'){
      this.phase='intermission';this.wait=KILN_TIMING.intermission;p.toastMsg(words.intermission,cream);
      return;
    }
    this.phase='earned';
    p.toastMsg(words.earned,cream);
  }

  override lights(p:Play):void{
    if(this.phase!=='lit'||!isAuthoredKiln(p.def))return;
    for(const tx of lamps)if(dryBase(p,tx))p.lightLayer.add(center(tx),floor-18,102,'#dc9c5b',.75);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!isAuthoredKiln(p.def))return;
    const camX=this.x-x, local=(tx:number)=>center(tx)-camX;
    const cg=local(L.gong[0]),lever=local(L.cancel[0]),stamp=local(L.stamp[0]);
    const active=this.phase==='shadow'||this.phase==='intermission'||this.phase==='lit';

    paint(c,clay,cg-12,y-27,4,27);paint(c,clay,cg+8,y-27,4,27);
    paint(c,clay,cg-12,y-29,24,4);paint(c,brass,cg-7,y-22,14,12);
    paint(c,'#cd9a58',cg-5,y-22,10,2);paint(c,'#715147',cg-2,y-19,4,5);
    paint(c,clay,lever-5,y-17,10,17);paint(c,dark,lever-2,y-19,4,8);
    paint(c,cream,lever+(active?-1:2),y-(active?26:23),3,11);
    paint(c,'#7a3331',lever+(active?-3:1),y-(active?28:25),7,4);
    for(const tx of lamps)if(dryBase(p,tx)){
      const ax=local(tx);
      paint(c,clay,ax-3,y-13,6,13);
      paint(c,'#98745b',ax-7,y-16,14,5);
      paint(c,dark,ax-5,y-17,10,2);
      if(this.phase==='lit'){
        paint(c,'#bd7841',ax-4,y-22,8,6);
        paint(c,'#f2bd71',ax-2,y-23,4,6);
      }
    }
    if(this.phase==='earned'||kilnStampKnown(p.save)){
      paint(c,clay,stamp-8,y-9,16,9);
      paint(c,'#b16f50',stamp-6,y-13,12,6);
      paint(c,cream,stamp-4,y-12,8,1);
      paint(c,cream,stamp-3,y-10,6,1);
    }
    const words=KILN_WORDS[p.game.settings.lang];
    if(this.phase==='idle'&&groundedAt(p,L.gong))prompt(p,cg,y-32,words.gong);
    if(active&&groundedAt(p,L.cancel,17))prompt(p,lever,y-32,words.cancel);
    if((this.phase==='earned'||kilnStampKnown(p.save))&&groundedAt(p,L.stamp,17))prompt(p,stamp,y-21,words.stamp);
  }
}
