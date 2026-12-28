import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import type {Solid} from '../../engine/tilemap';
import {TUGAI_FIND_WORDS,TUGAI_REWORK_WORDS} from '../../story/tugai-rework';
import {DialogModal} from '../../ui/dialog';
import {EDGE_DEN,LOOKOUT_CHIMNEY,NEST_CELLAR,POPLAR_ROOTWAY,REED_LOFT,TUGAI_FIND_COINS,TUGAI_STUMP_FLAG,
  WILLOW_POOL,tugaiFindAt,tugaiFindFlag,tugaiReworkPart,type TugaiReworkPart,type Tread} from '../../world/tugai-rework';
import * as art from '../../gfx/tugai-rework';
import {Entity,type HitKind} from '../entity';
import type {Play} from '../play';
import {Anchor,prompt} from './items';
import {TugaiNestBoar} from './tugai-nest';

const HONEY='#d9c08a';
const box=(x:number,y:number,w:number,h=8,oneWay=true):Solid=>({x,y,w,h,active:true,oneWay,dx:0,dy:0});
/** Настоящая опора: герой стоит на верхней грани, а не пролетает мимо. */
function rides(p:Play,s:Solid):boolean{
  const q=p.player;
  return s.active&&q.state!=='dead'&&q.body.vy>=0&&q.bottom===s.y&&q.x<s.x+s.w&&q.x+q.body.w>s.x;
}
const say=(p:Play)=>TUGAI_REWORK_WORDS[p.game.settings.lang];
export const tugaiFindDone=(p:Pick<Play,'save'>,part:TugaiReworkPart):boolean=>p.save.flags[tugaiFindFlag(part)]===1;

/** Общая часть: находка осматривается с твёрдой опоры и платит один раз. */
export abstract class TugaiRework extends Entity{
  protected constructor(readonly part:TugaiReworkPart,find:readonly [number,number]){
    super();this.x=find[0]*TILE;this.y=find[1]*TILE;
  }
  get found():(p:Pick<Play,'save'>)=>boolean{return p=>tugaiFindDone(p,this.part);}
  protected atFind(p:Play):boolean{
    const q=p.player;
    return q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===this.y+TILE&&Math.abs(q.cx-this.cx)<20;
  }
  /** Можно ли сейчас рассмотреть находку. */
  protected ready(_p:Play):boolean{return true;}
  protected refuse(_p:Play):void{}
  protected claimed(_p:Play):void{}
  protected abstract step(p:Play):void;
  override update(p:Play):void{
    if(p.modal)return;
    this.step(p);
    if(p.deathT>0||p.respawnT>0||!this.atFind(p)||!p.input.pressed('up'))return;
    p.input.consume();
    if(!this.ready(p)){this.refuse(p);return;}
    const w=TUGAI_FIND_WORDS[this.part][p.game.settings.lang];
    if(!tugaiFindDone(p,this.part)){
      p.save.flags[tugaiFindFlag(this.part)]=1;
      p.save.coins+=TUGAI_FIND_COINS[this.part];
      this.claimed(p);
      if(!p.disposablePreview)p.autosave();
      p.ring(this.cx,this.cy,34,'#ffd46b',22);
      sound.sfx('chest');p.toastMsg(w.paid,HONEY);
    }
    p.modal=new DialogModal(w.story.map(text=>({who:'hero',speakerName:w.title,text,silent:true})));
  }
  protected label(p:Play,x:number,y:number):void{
    if(!p.modal&&this.atFind(p)&&this.ready(p))prompt(p,x+TILE/2,y-20,TUGAI_FIND_WORDS[this.part][p.game.settings.lang].look);
  }
  override lights(p:Play):void{
    if(!tugaiFindDone(p,this.part)&&Math.hypot(p.player.cx-this.cx,p.player.cy-this.cy)<150)p.lightLayer.add(this.cx,this.cy,24,'#ffd46b',.28,.2);
  }
}

/** Верёвка или корень, которые герой оставляет после находки: дорога назад без риска. */
function walkway(p:Play,[l,r,y]:Tread):Solid{
  const s=box(l*TILE,y*TILE,(r-l+1)*TILE);p.map.solids.push(s);return s;
}

export type RootState='whole'|'cracking'|'fallen';
export class EdgeDen extends TugaiRework{
  readonly roots:{solid:Solid;state:RootState;time:number}[];
  private readonly rope:Solid;
  constructor(p:Play){
    super('edge',EDGE_DEN.find);
    this.roots=EDGE_DEN.roots.map(([x,y,w])=>({solid:box(x*TILE,y*TILE,w),state:'whole' as RootState,time:0}));
    p.map.solids.push(...this.roots.map(r=>r.solid));
    this.rope=walkway(p,EDGE_DEN.rope);this.rope.active=tugaiFindDone(p,'edge');
  }
  get roped(){return this.rope.active;}
  protected override claimed():void{this.rope.active=true;}
  protected step(p:Play):void{
    for(const r of this.roots){
      if(r.state==='whole'){
        if(rides(p,r.solid)){r.state='cracking';r.time=0;sound.sfx('step',.62,.5);}
      }else if(r.state==='cracking'){
        if(++r.time%5===0)p.parts.spawn(r.solid.x+p.rng.range(2,r.solid.w-2),r.solid.y+7,0,.4,24,'#8a6f4c',1,.08);
        if(r.time>=EDGE_DEN.hold){r.state='fallen';r.time=0;r.solid.active=false;sound.sfx('break',1.3,.4);}
      }else{
        const q=p.player,s=r.solid;
        // Новый побег не вырастает сквозь героя.
        if(++r.time>=EDGE_DEN.regrow&&!(q.x<s.x+s.w&&q.x+q.body.w>s.x&&q.bottom>s.y&&q.y<s.y+s.h)){r.state='whole';r.time=0;s.active=true;}
      }
    }
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const ox=x-this.x,oy=y-this.y;
    art.edgeDen(c,ox,oy,this.roots,EDGE_DEN.hold,this.roped,this.t);
    this.label(p,x,y);
  }
  renderEmit(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{art.edgePlug(c,x-this.x,y-this.y,p.map);}
}

export type LimbState='rest'|'bend'|'snapped';
/** Живая ветка гнётся под стоящим. Прыжок в нужный миг отдаёт накопленный изгиб. */
export class ReedLoft extends TugaiRework{
  readonly limbs:{solid:Solid;top:number;state:LimbState;time:number;rode:boolean}[];
  lastLaunch=0;
  constructor(p:Play){
    super('reeds',REED_LOFT.find);
    this.limbs=REED_LOFT.limbs.map(([x,w,y])=>({solid:box(x*TILE,y*TILE,w*TILE),top:y*TILE,state:'rest' as LimbState,time:0,rode:false}));
    p.map.solids.push(...this.limbs.map(l=>l.solid));
  }
  protected step(p:Play):void{
    const q=p.player;
    for(const l of this.limbs){
      const s=l.solid,on=rides(p,s);
      if(l.rode&&!on&&l.state==='bend'&&q.state==='normal'&&q.body.vy<-4&&q.bottom<=s.y){
        // Изгиб только добавляет к обычному прыжку: ранний толчок равен простому.
        const k=Math.min(1,l.time/REED_LOFT.ripe),power=5.7+3.75*k*k;
        if(-q.body.vy<power)q.body.vy=-power;
        this.lastLaunch=power;l.state='rest';l.time=0;l.rode=false;
        sound.sfx(k===1?'boing':'jump',k===1?.9:1.2,.45);
        continue;
      }
      if(l.state==='snapped'){
        s.active=false;
        if(++l.time>=REED_LOFT.rest&&!(q.x<s.x+s.w&&q.x+q.body.w>s.x&&q.bottom>l.top&&q.y<l.top+12)){l.state='rest';l.time=0;s.y=l.top;s.active=true;}
        l.rode=false;continue;
      }
      if(on){
        l.state='bend';l.time++;
        if(l.time===REED_LOFT.ripe)sound.sfx('clink',.7,.35);
        if(l.time>=REED_LOFT.crack){l.state='snapped';l.time=0;s.active=false;l.rode=false;sound.sfx('break',1.4,.35);continue;}
      }else if(l.state==='bend'&&--l.time<=0){l.state='rest';l.time=0;}
      const target=l.top+Math.round(Math.min(l.time,REED_LOFT.ripe)/REED_LOFT.ripe*9),dy=target-s.y;
      if(dy>0||!(q.x<s.x+s.w&&q.x+q.body.w>s.x&&q.bottom>target&&q.y<s.y)||on){s.y=target;s.dy=dy;if(on&&dy)q.body.moveY(p.map,dy);}
      l.rode=on;
    }
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const ox=x-this.x,oy=y-this.y;
    art.reedLoft(c,ox,oy,this.limbs,REED_LOFT.ripe,REED_LOFT.crack,tugaiFindDone(p,'reeds'),this.t);
    this.label(p,x,y);
  }
}

/** Кольцо на раскачивающемся корне. Крюк летит туда, где кольцо было в миг броска. */
export class TugaiSwingRoot extends Anchor{
  constructor(private readonly index:number){super(...POPLAR_ROOTWAY.swings[index]!.slice(0,2) as [number,number]);this.place(0);}
  get pivot():readonly [number,number]{const [x,y]=POPLAR_ROOTWAY.swings[this.index]!;return [(x+.5)*TILE,y*TILE];}
  private place(time:number):void{
    const [,,len,amp,phase]=POPLAR_ROOTWAY.swings[this.index]!,[px,py]=this.pivot;
    const dx=Math.sin((time/POPLAR_ROOTWAY.period+phase)*Math.PI*2)*amp*TILE,l=len*TILE;
    this.x=Math.round(px+dx-this.w/2);this.y=Math.round(py+Math.sqrt(l*l-dx*dx)-this.h/2);
  }
  private spent=0;
  override update(p:Play):void{
    this.place(this.t);
    // Пойманный корень на миг уходит из прицела: цепочка летит к следующему, а не топчется на этом.
    const q=p.player,to=q.state==='hook'?q.hookTarget:null;
    if(to&&Math.hypot(to.x-this.cx,to.y-this.cy)<26)this.spent=36;
    else if(this.spent>0)this.spent--;
    this.anchor=this.spent===0;
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const [px,py]=this.pivot;
    art.hangingRoot(c,px+x-this.x,py+y-this.y,x+4,y+4);
    super.render(c,p,x,y);
  }
}
export class PoplarRootway extends TugaiRework{
  private readonly bridge:Solid;
  constructor(p:Play){
    super('poplars',POPLAR_ROOTWAY.find);
    this.bridge=walkway(p,POPLAR_ROOTWAY.bridge);this.bridge.active=tugaiFindDone(p,'poplars');
  }
  get lowered(){return this.bridge.active;}
  protected override claimed():void{this.bridge.active=true;}
  /** Качающиеся корни висят в воздухе и принадлежат этому ходу, поэтому в данных комнаты их нет. */
  private hung=false;
  protected step(p:Play):void{
    if(this.hung)return;
    this.hung=true;POPLAR_ROOTWAY.swings.forEach((_,i)=>p.ents.push(new TugaiSwingRoot(i)));
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    art.poplarRootway(c,x-this.x,y-this.y,this.lowered,this.t);this.label(p,x,y);
  }
}

/** Пень держит вход в подпол. Сабле он не по силам, а разогнавшемуся кабану — да. */
export class NestCellar extends TugaiRework{
  readonly stump:Solid;
  blows=0;private face:NestStumpFace|null=null;private wasCharging=false;private shake=0;private told=0;
  constructor(p:Play){
    super('nest',NEST_CELLAR.find);
    const [l,r,t,b]=NEST_CELLAR.stump;
    this.stump=box(l*TILE,t*TILE,(r-l+1)*TILE,(b-t+1)*TILE,false);
    this.stump.active=p.save.flags[TUGAI_STUMP_FLAG]!==1&&!tugaiFindDone(p,'nest');
    p.map.solids.push(this.stump);
  }
  get opened(){return !this.stump.active;}
  protected step(p:Play):void{
    if(this.shake>0)this.shake--;
    if(this.told>0)this.told--;
    if(this.opened)return;
    if(!this.face){this.face=new NestStumpFace(this);p.ents.push(this.face);}
    const boar=p.ents.find((e):e is TugaiNestBoar=>e instanceof TugaiNestBoar);
    const charging=boar?.phase==='charge',hit=this.wasCharging&&boar?.phase==='recovery'&&boar.x<=this.stump.x+this.stump.w+2;
    this.wasCharging=charging;
    if(!hit)return;
    this.blows++;this.shake=16;p.shake(3,9);sound.sfx('slam',.8,.6);
    p.parts.burst(this.stump.x+this.stump.w,this.stump.y+20,9,'#8d7656',2.2,p.rng,30,.14,2);
    if(this.blows<NEST_CELLAR.blows){p.toastMsg(say(p).crack,HONEY);return;}
    this.stump.active=false;p.save.flags[TUGAI_STUMP_FLAG]=1;
    if(!p.disposablePreview)p.autosave();
    sound.sfx('break');p.toastMsg(say(p).open,HONEY);
  }
  /** Удар героя лишь подсказывает, что нужна другая сила. */
  struck(p:Play):boolean{
    if(this.opened)return false;
    if(!this.told){this.told=150;p.toastMsg(say(p).stump,HONEY);}
    this.shake=5;sound.sfx('clink',.7,.5);return true;
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    art.nestCellar(c,x-this.x,y-this.y,this.stump,this.blows,this.shake,tugaiFindDone(p,'nest'),this.t);this.label(p,x,y);
  }
}
/** Отдельное тело для удара: сама находка лежит далеко под полом. */
export class NestStumpFace extends Entity{
  constructor(private readonly cellar:NestCellar){
    super();const s=cellar.stump;this.x=s.x;this.y=s.y;this.w=s.w;this.h=s.h-TILE;this.hittable=!cellar.opened;this.solidHit=true;
  }
  override update():void{if(this.cellar.opened)this.dead=true;}
  override onHit(p:Play,_d:number,_dir:number,_k:HitKind):boolean{return this.cellar.struck(p);}
}

export type PoolPhase='slack'|'warn'|'surge';
/** Дыхание омута: затишье, предупреждение, напор. За корнем с нижней стороны струи не несёт. */
export class WillowPool extends TugaiRework{
  constructor(){super('willow',WILLOW_POOL.find);}
  private get cycle(){return WILLOW_POOL.slack+WILLOW_POOL.warn+WILLOW_POOL.surge;}
  get phase():PoolPhase{
    const t=this.t%this.cycle;
    return t<WILLOW_POOL.slack?'slack':t<WILLOW_POOL.slack+WILLOW_POOL.warn?'warn':'surge';
  }
  exposed(x:number,y:number):boolean{
    const tx=x/TILE,ty=y/TILE,[l,t,r,b]=WILLOW_POOL.flow;
    if(tx<l||tx>=r+1||ty<t||ty>=b+1)return false;
    if(WILLOW_POOL.lee.some(([a,u,c,d])=>tx>=a&&tx<c&&ty>=u&&ty<d))return false;
    return !WILLOW_POOL.domes.some(([a,,c])=>tx>=a&&tx<c+1&&ty<39);
  }
  protected step(p:Play):void{
    const q=p.player,wet=q.swimming&&this.exposed(q.cx,q.cy),k=this.t%this.cycle;
    const near=q.inWater&&q.cy>33*TILE;
    if(near&&k===WILLOW_POOL.slack){
      sound.sfx('splash',.55,.4);
      if(!tugaiFindDone(p,'willow'))p.hintOnce('hint:tugai_pool',say(p).surge,'#9ed8c8');
    }
    if(this.phase!=='surge'||!wet)return;
    const into=(k-WILLOW_POOL.slack-WILLOW_POOL.warn)/WILLOW_POOL.surge;
    q.pullX-=WILLOW_POOL.pull*Math.min(1,into*8,(1-into)*6);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    art.willowPool(c,x-this.x,y-this.y,tugaiFindDone(p,'willow'),this.t);this.label(p,x,y);
  }
  renderEmit(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    art.willowKnot(c,x-this.x,y-this.y,p.map);
    art.willowFlow(c,x-this.x,y-this.y,this.phase,this.t,(tx,ty)=>this.exposed(tx*TILE,ty*TILE),p.map);
  }
}

/** Зимородок показывает крепкие ветки, пока внизу тихо. */
export class LookoutChimney extends TugaiRework{
  readonly perches:{solid:Solid;firm:boolean;level:number;time:number;state:RootState}[]=[];
  /** Где птица: номер пары, 5 — гнездо, -1 — улетела. */
  bird=0;private dwell=0;away=0;private flight=0;private from:readonly [number,number]=[0,0];
  constructor(p:Play){
    super('lookout',LOOKOUT_CHIMNEY.find);
    LOOKOUT_CHIMNEY.pairs.forEach((pair,level)=>pair.forEach(([x,y],side)=>{
      const solid=box(x*TILE,y*TILE,LOOKOUT_CHIMNEY.width*TILE);
      p.map.solids.push(solid);this.perches.push({solid,firm:LOOKOUT_CHIMNEY.firm[level]===side,level,time:0,state:'whole'});
    }));
    this.from=this.spot(0);
  }
  private spot(at:number):readonly [number,number]{
    const pair=LOOKOUT_CHIMNEY.pairs[at];
    if(!pair){const [x,y]=LOOKOUT_CHIMNEY.perch;return [(x+.5)*TILE,(y+1)*TILE];}
    const [x,y]=pair[LOOKOUT_CHIMNEY.firm[at]!]!;return [(x+LOOKOUT_CHIMNEY.width/2)*TILE,y*TILE];
  }
  private inside(p:Play):boolean{const q=p.player;return q.cy<LOOKOUT_CHIMNEY.quietBelow*TILE&&q.cx>43*TILE&&q.cx<63*TILE;}
  private move(to:number):void{this.from=this.spot(Math.max(0,this.bird));this.bird=to;this.dwell=0;this.flight=14;}
  protected override ready(p:Play):boolean{return tugaiFindDone(p,'lookout')||this.bird===5&&this.away===0;}
  protected override refuse(p:Play):void{p.toastMsg(say(p).empty,HONEY);}
  protected step(p:Play):void{
    const q=p.player,done=tugaiFindDone(p,'lookout'),inside=this.inside(p);
    if(this.flight>0)this.flight--;
    for(const r of this.perches){
      const firm=r.firm||done;
      if(r.state==='whole'){if(!firm&&rides(p,r.solid)){r.state='cracking';r.time=0;sound.sfx('step',.6,.5);}}
      else if(r.state==='cracking'){if(++r.time>=9){r.state='fallen';r.time=0;r.solid.active=false;sound.sfx('break',1.4,.3);}}
      else if(++r.time>=90&&!(q.x<r.solid.x+r.solid.w&&q.x+q.body.w>r.solid.x&&q.bottom>r.solid.y&&q.y<r.solid.y+8)){r.state='whole';r.time=0;r.solid.active=true;}
    }
    if(done){this.bird=5;this.away=0;return;}
    if(this.away>0){
      // Птица возвращается, только когда в стволе никого нет.
      if(inside)this.away=Math.max(this.away,60);
      else if(--this.away===0){this.bird=0;this.dwell=0;}
      return;
    }
    // Скрежет по стене, рывок и взмах сабли слышны в узком стволе.
    const scrape=!q.onGround&&q.wallDir!==0&&q.body.vy>0&&p.input.axisX()===q.wallDir;
    if(inside&&(scrape||q.wallLock>0||q.state==='dash'||q.state==='hook'||p.input.pressed('attack'))){
      this.away=150;this.bird=-1;p.toastMsg(say(p).scared,HONEY);sound.sfx('whistle',1.5,.35);return;
    }
    this.dwell++;
    if(!inside){
      // Пока герой смотрит снизу, птица раз за разом проходит весь путь.
      if(this.dwell>=(this.bird===5?80:44))this.move(this.bird===5?0:this.bird+1);
      return;
    }
    // Внутри она ждёт на следующей ветке и отлетает выше, как только герой подошёл.
    const level=this.perches.reduce((m,r)=>rides(p,r.solid)&&r.firm?Math.max(m,r.level):m,-1);
    const want=q.onGround&&level>=0?Math.min(5,level+1):q.onGround&&q.bottom===(LOOKOUT_CHIMNEY.find[1]+1)*TILE?5:this.bird;
    if(want!==this.bird&&this.dwell>=8)this.move(want);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const ox=x-this.x,oy=y-this.y,k=this.flight/14,[bx,by]=this.spot(Math.max(0,this.bird));
    const pose=this.away>0||this.bird<0?null:{x:ox+bx+(this.from[0]-bx)*k,y:oy+by+(this.from[1]-by)*k-Math.sin(k*Math.PI)*8,
      fly:this.flight>0,flip:this.flight>0?this.from[0]>bx:this.bird===5||this.bird%2===0};
    art.lookoutChimney(c,ox,oy,this.perches,pose,this.t,tugaiFindDone(p,'lookout'));this.label(p,x,y);
  }
}

export function spawnTugaiRework(p:Play,part:unknown,x:number,y:number):Entity|null{
  const authored=tugaiReworkPart(p.def);
  if(!authored||authored!==part||p.def.ents?.filter(e=>e.type==='tugaiRework').length!==1)return null;
  // Constructors create dynamic solids. Reject a moved editor object before any side effect.
  const [tx,ty]=tugaiFindAt(authored);
  if(x!==tx||y!==ty)return null;
  const made=part==='edge'?new EdgeDen(p):part==='reeds'?new ReedLoft(p):part==='poplars'?new PoplarRootway(p)
    :part==='nest'?new NestCellar(p):part==='willow'?new WillowPool():part==='lookout'?new LookoutChimney(p):null;
  if(!made||made.x!==x*TILE||made.y!==y*TILE)return null;
  return made;
}
