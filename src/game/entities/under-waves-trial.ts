import {MOVE,TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {UNDER_WAVES_COMPLETED,UNDER_WAVES_TIMING as C,UNDER_WAVES_WORDS,underWavesCompleted} from '../../story/expedition-under-waves';
import {UNDER_WAVES_LAYOUT as L,isAuthoredUnderWaves} from '../../world/under-waves-route';
import {Entity,type HitKind} from '../entity';
import type {Play} from '../play';
import {Enemy} from './enemies';
import {prompt} from './items';
type Phase='idle'|'warning'|'live';
type Motion='approach'|'tell'|'lunge'|'replay'|'recover';
type Takeoff={due:number;dir:1|-1;vx:number;vy:number};
const [left,right,ft]=L.combat,floor=ft*TILE,lo=left*TILE,hi=(right+1)*TILE;
const center=(x:number)=>(x+.5)*TILE,cream='#e7d3b4';
function rect(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function inCombat(p:Play):boolean{
  const q=p.player;return q.cx>=lo&&q.cx<=hi&&q.bottom>=floor-4*TILE&&q.bottom<=floor+1&&!q.inWater;
}
function supported(p:Play,x:number,y:number):boolean{
  return p.map.get(x,y)===T.EMPTY&&p.map.get(x,y-1)===T.EMPTY&&p.map.get(x,y+1)===T.SOLID;
}
function clapperReach(p:Play):boolean{
  const q=p.player,[x,y]=L.clapper;
  if(!supported(p,x,y)||q.state!=='normal'||!q.onGround||q.inWater||q.bottom!==floor||Math.abs(q.cx-center(x))>18||
    Math.abs(q.body.vx)>.72||p.map.get(Math.floor(q.cx/TILE),ft)!==T.SOLID)return false;
  const dx=center(x)-q.cx,dy=floor-15-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
  for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
  return true;
}
export class UnderWavesShadow extends Enemy{
  motion:Motion='approach';
  timer=0;
  pending:Takeoff|undefined;
  replayed=0;
  private airborne=false;
  private wentDown=false;
  get defeated():boolean{return this.wentDown;}
  constructor(p:Play,x:number,readonly trial:UnderWavesTrial,readonly index:number){
    super(p,x,ft-1,15,24,3);
    this.challengeOnly=true;this.coins=0;this.touchDamage=0;this.facing=-1;
    this.hp=this.maxHp=Math.ceil(this.maxHp*p.rules.enemyHp);
  }
  override move(p:Play,vx:number,vy:number):[boolean,boolean]{
    const remaining=vx<0?Math.min(0,lo-this.x):Math.max(0,hi-this.x-this.w);
    return super.move(p,vx<0?Math.max(vx,remaining):Math.min(vx,remaining),vy);
  }
  record(due:number,dir:1|-1,vx:number,vy:number):void{
    if(this.dead||this.pending)return;
    this.pending={due,dir,vx,vy};
    // This stored, real player takeoff pauses the next charge. Already
    // airborne shadows finish their actual arc; no impossible midair takeoff.
    if(this.motion!=='replay'){
      this.motion='tell';this.touchDamage=0;this.timer=0;
    }
  }
  override onHit(p:Play,dmg:number,dir:number,kind:HitKind):boolean{
    if(this.trial.phase!=='live'||!inCombat(p)||this.dead||!Number.isFinite(this.hp)||this.hp<=0||!Number.isFinite(dmg)||dmg<=0)return false;
    const accepted=super.onHit(p,dmg,dir,kind);
    if(accepted&&this.dead&&Number.isFinite(this.hp)&&this.hp<=0)this.wentDown=true;
    return accepted;
  }
  override die(p:Play):void{
    this.touchDamage=0;this.pending=undefined;super.die(p);
  }
  private recover():void{this.motion='recover';this.timer=C.recover;this.touchDamage=0;}
  override update(p:Play):void{
    this.touchDamage=0;
    if(this.trial.phase!=='live'||p.hp<=0||p.deathT>0){this.dead=true;return;}
    if(!this.base(p)||this.dead)return;
    const target=inCombat(p),dx=p.player.cx-this.cx;
    if(this.pending&&this.motion!=='replay'&&this.onGround(p)){
      const a=this.pending;
      this.motion='tell';this.facing=a.dir;
      if(this.trial.clock>=a.due){
        this.pending=undefined;this.motion='replay';this.replayed++;this.airborne=false;this.vy=a.vy;this.vx=a.vx;
      }
    }
    if(this.motion==='replay'){
      if(target)this.touchDamage=1;
      this.move(p,this.vx,0);
      this.gravity(p);
      if(!this.onGround(p))this.airborne=true;
      if(this.airborne&&this.onGround(p)){this.vx=0;this.recover();}
      return;
    }
    if(this.pending){this.gravity(p);return;}
    if(this.motion==='tell'){
      if(--this.timer<=0){this.motion='lunge';this.timer=C.lungeTicks;}
    }else if(this.motion==='lunge'){
      if(target)this.touchDamage=1;
      const [wall]=this.move(p,this.facing*2.7,0);
      if(--this.timer<=0||wall||this.x<=lo||this.x+this.w>=hi)this.recover();
    }else if(this.motion==='recover'){
      if(--this.timer<=0)this.motion='approach';
    }else if(target){
      this.facing=dx>=0?1:-1;
      if(Math.abs(dx)<=45){this.motion='tell';this.timer=C.lungeTell;}
      else this.move(p,this.facing*(1.0+this.index*.12),0);
    }
    this.gravity(p);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(this.offscreen(x,y))return;
    const u=x+this.w/2,b=y+this.h,air=this.motion==='replay',tell=this.motion==='tell',hurt=this.flashT>0;
    const body=hurt&&p.game.settings.flashes!==false?'#dfd0d8':'#252033';
    const edge=hurt?'#d1a38a':'#9b84af',mask='#d4bacd',d=this.facing;
    const crouch=tell?3:0,step=this.motion==='lunge'?Math.round(Math.sin(this.animT*.45)*3):0,head=b-23+crouch;
    const poly=(color:string,points:readonly (readonly[number,number])[])=>{
      c.fillStyle=color;c.beginPath();
      for(let i=0;i<points.length;i++){
        const [a,z]=points[i]!,px=Math.round(u+d*a),py=Math.round(head+z);
        if(i===0)c.moveTo(px,py);else c.lineTo(px,py);
      }
      c.closePath();c.fill();
    };
    // Torn theatre cloak, one pale half-mask and a distinctly lifted knee.
    // The reflection follows the native 15x24 body, not an extra hitbox.
    const ground=floor-(this.y-y);
    rect(c,'#211b2a',u-6,ground-2,12,2);
    poly('#503d60',[[-2,-1],[3,-1],[6,3],[5,8],[8,12],[8,17],[5,16],[2,20],[-1,18],[-5,20],[-5,15],[-8,17],[-7,10],[-5,7],[-5,2]]);
    poly(body,[[-2,0],[3,0],[5,3],[3,8],[6,12],[6,16],[2,18],[0,16],[-4,18],[-3,13],[-6,15],[-5,9],[-3,6],[-4,2]]);
    poly(edge,[[-5,2],[-2,-1],[3,-1],[4,0],[-2,0],[-4,3],[-4,6],[-3,8],[-6,12],[-7,10],[-5,7]]);
    poly(mask,[[0,2],[5,3],[5,5],[3,8],[0,7],[-1,5]]);
    rect(c,'#473749',u+d*3-1,head+4,2,1);
    rect(c,'#bca5bc',u+d*4-1,head+6,2,1);
    const legY=air?b-8:b-4;
    rect(c,'#352b43',u-4,b-8,3,air?4:7);rect(c,edge,u-5+step,legY,5,2);
    rect(c,'#392e47',u+1,b-8,3,air?3:7);rect(c,edge,u+step,b-2-(air?6:0),5,2);
    if(tell){
      rect(c,'#d8a56d',u-9,ground-2,18,2);
      // The pending jump cue is distinct from the low charge cue, even
      // without flashing effects or audio. It stays during the full tell.
      if(this.pending){rect(c,'#d8a56d',u-7,head-6,14,1);rect(c,'#e3c28c',u-1,head-9,2,4);}
      else rect(c,'#d8a56d',u+d*8-1,b-7,3,5);
    }
  }

}
export class UnderWavesTrial extends Entity{
  phase:Phase='idle';
  round:0|1|2=0;
  warning=0;
  clock=0;
  recordedJumps=0;
  wave:UnderWavesShadow[]=[];
  constructor(){
    super();this.x=center(L.clapper[0]);this.y=floor;this.w=16;this.h=16;
  }
  private mounted(p:Play):boolean{
    return isAuthoredUnderWaves(p.def)&&!!p.def.secret&&supported(p,L.clapper[0],L.clapper[1])&&
      L.spawn.every(x=>supported(p,x,ft-1));
  }
  stopOnDeath():void{
    for(const e of this.wave){e.touchDamage=0;e.pending=undefined;e.dead=true;}
    this.phase='idle';this.round=0;this.warning=0;this.clock=0;this.recordedJumps=0;this.wave=[];
  }
  private cancel(p:Play):void{
    this.stopOnDeath();p.toastMsg(UNDER_WAVES_WORDS[p.game.settings.lang].abort,cream);
  }
  private warn(p:Play,n:0|1|2):void{
    this.round=n;this.warning=C.warning;this.phase='warning';this.clock=0;
    p.toastMsg(UNDER_WAVES_WORDS[p.game.settings.lang][(['first','second','third'] as const)[n]],cream);
  }
  private launch(p:Play):void{
    const spawns=this.round===0?[L.spawn[0]]:this.round===1?[L.spawn[0],L.spawn[2]]:[...L.spawn];
    this.wave=spawns.map((x,i)=>new UnderWavesShadow(p,x,this,i));
    for(const q of this.wave){q.px=q.x;q.py=q.y;p.ents.push(q);}
    this.clock=0;this.phase='live';
  }
  recordTakeoff(p:Play,x:number,y:number):void{
    const q=p.player;
    if(this.phase!=='live'||!this.mounted(p)||p.modal||p.hp<=0||!inCombat(p)||y!==floor||q.inWater||
      !q.onGround||q.body.vy>=0||q.state!=='normal')return;
    if(p.map.get(Math.floor(x/TILE),ft)!==T.SOLID)return;
    this.recordedJumps++;
    const dir=q.body.vx<-.1?-1:q.body.vx>.1?1:q.facing<0?-1:1;
    const vx=Math.min(2,Math.abs(q.body.vx))*dir,vy=Math.max(-MOVE.jumpVel,Math.min(-3,q.body.vy));
    for(const shadow of this.wave)shadow.record(this.clock+C.replay[shadow.index]!,dir,vx,vy);
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.player.state==='dead'||!this.mounted(p)){this.stopOnDeath();return;}
    if(p.modal||p.respawnT>0)return;
    const up=p.input.pressed('up'),words=UNDER_WAVES_WORDS[p.game.settings.lang];
    if(this.phase==='idle'){
      if(up&&clapperReach(p)){p.input.consume();this.recordedJumps=0;this.warn(p,0);}
      return;
    }
    const q=p.player,stop=up&&clapperReach(p);
    // Clapper and the side retreat cancel before the last death can grant
    // a receipt. The quiet upper portion of the shaft remains untouched.
    if(stop||q.cx<L.leftRetreat*TILE||q.bottom>floor+1||q.bottom<floor-5*TILE){
      if(stop)p.input.consume();this.cancel(p);return;
    }
    if(this.phase==='warning'){
      if(--this.warning<=0)this.launch(p);
      return;
    }
    this.clock++;
    if(this.wave.some(e=>e.dead&&(!e.defeated||!(e.hp<=0)||!Number.isFinite(e.hp)))){this.cancel(p);return;}
    if(!this.wave.length||!this.wave.every(e=>e.defeated&&e.dead&&Number.isFinite(e.hp)&&e.hp<=0))return;
    this.wave=[];
    if(this.round<2){this.warn(p,(this.round+1) as 1|2);return;}
    this.stopOnDeath();
    if(!underWavesCompleted(p.save)&&Array.isArray(p.save.visited)&&p.save.visited.includes(p.def.id)){
      p.save.flags[UNDER_WAVES_COMPLETED]=1;p.autosave();
    }
    p.toastMsg(words.done,cream);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.mounted(p))return;
    const active=this.phase!=='idle',cam=this.x-x;
    rect(c,'#584654',x-10,y-18,20,4);rect(c,'#b19a81',x-10,y-19,20,2);
    if(active){rect(c,'#bfa88f',x-10,y-22,20,4);rect(c,'#e4c6a0',x-7,y-22,3,2);rect(c,'#e4c6a0',x+2,y-22,3,2);}
    else for(let i=0;i<5;i++)rect(c,'#bfa88f',x-10+i*4,y-32+i*3,5,4);
    rect(c,'#e1c1a1',x+9,y-19,2,3);
    if(this.phase==='warning'){
      const spawns=this.round===0?[L.spawn[0]]:this.round===1?[L.spawn[0],L.spawn[2]]:[...L.spawn];
      for(const tx of spawns){const q=center(tx)-cam;rect(c,'#b29178',q-8,y-2,16,2);rect(c,'#d8a56d',q-5,y-9,10,1);rect(c,'#d8a56d',q-1,y-13,2,4);}
    }
    if(clapperReach(p))prompt(p,x,y-42,active?UNDER_WAVES_WORDS[p.game.settings.lang].cancel:
      underWavesCompleted(p.save)?UNDER_WAVES_WORDS[p.game.settings.lang].again:UNDER_WAVES_WORDS[p.game.settings.lang].start);
  }
}
