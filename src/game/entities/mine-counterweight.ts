import {TILE} from '../../config';
import {sound} from '../../audio/sound';
import {Entity} from '../entity';
import type {Play} from '../play';
import type {Solid} from '../../engine/tilemap';
import {MINE_COUNTERWEIGHT as A,mineCounterweightEnabled,mineCounterweightUpperMouth} from '../../world/mine-hatch';
import {Gate} from './mech';
import {expedition,atlas} from '../../world/expedition-mode';
import {promptLabel} from '../../ui/labels';

const nativeReady=(p:Play):boolean=>expedition&&!atlas&&!p.rush&&mineCounterweightEnabled(p.def,p.save.flags);

/** A real one-way cage. When the old hatch releases the counterweight, the
 * local handles call it or send an actual rider. No motion or save timers. */
export class MineCounterweight extends Entity {
  readonly solid:Solid;
  target:number=A.high*TILE;
  constructor(p:Play){
    super();this.x=A.hoist.x*TILE;this.y=this.py=A.high*TILE;this.w=A.hoist.w*TILE;this.h=8;this.z=-1;
    this.solid={x:this.x,y:this.y,w:this.w,h:this.h,active:this.enabled(p),oneWay:true,dx:0,dy:0};
    p.map.solids.push(this.solid);
  }
  private enabled(p:Play):boolean{return nativeReady(p);}
  riding(p:Play):boolean{
    const q=p.player;
    return this.solid.active&&q.bottom===this.y&&q.x+q.body.w>this.x&&q.x<this.x+this.w&&q.body.vy>=0;
  }
  private canRide(p:Play):boolean{
    const q=p.player;return this.riding(p)&&q.onGround&&!q.inWater&&q.state==='normal'&&!p.modal&&
      q.x>=this.x&&q.x+q.body.w<=this.x+this.w;
  }
  /** A local grounded handle, not the ordinary stair well at x22. */
  localDock(p:Play):number|null{
    const q=p.player;if(!q.onGround||q.inWater||q.state!=='normal'||p.modal)return null;
    return [A.high,A.low].find(f=>q.bottom===f*TILE&&Math.abs(q.cx-A.callX*TILE)<=10)??null;
  }
  override update(p:Play):void{
    this.solid.active=this.enabled(p);this.solid.dy=0;
    if(!this.solid.active)return;
    const rider=this.riding(p);
    if(this.target===this.y&&p.input.pressed('up')){
      const dock=this.localDock(p);
      if(this.canRide(p)&&[A.high*TILE,A.low*TILE].includes(this.y)){
        this.target=this.y===A.high*TILE?A.low*TILE:A.high*TILE;
        p.input.consume();sound.sfx('lever',.65);
      }else if(dock!==null&&this.y!==dock*TILE){
        this.target=dock*TILE;p.input.consume();sound.sfx('lever',.65);
      }
    }
    const dy=Math.sign(this.target-this.y)*Math.min(A.speed,Math.abs(this.target-this.y));
    this.y+=dy;this.solid.y=this.y;this.solid.dy=dy;
    // Clear swept space, supported by the native one-way collision. Do not snap
    // across any other dock lips. Even a rider stepping off falls onto dry f79.
    if(rider&&dy)p.player.body.moveY(p.map,dy,true);
    if(dy&&this.y===this.target&&Math.abs(p.player.cy-this.y)<12*TILE)sound.sfx('clink',.6);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const roomY=y-this.y,top=roomY+45*TILE,weightX=x-20;
    // Fixed timber rail and reversing counterweight. Only the suspended bed
    // has collision; the weight cannot be mistaken for a standing surface.
    c.fillStyle='#40332f';c.fillRect(weightX-3,top,x+this.w-weightX+6,5);
    c.fillStyle='#a88b69';c.fillRect(weightX-2,top+1,x+this.w-weightX+3,1);
    for(const u of [x+5,x+this.w-5]){
      c.fillStyle='#8d785f';c.fillRect(u,top+5,1,Math.max(0,y-top-5));
    }
    if(this.solid.active){
      const weightY=top+9+(A.low*TILE-this.y);
      c.fillStyle='#938068';c.fillRect(weightX,top+5,1,weightY-top-5);
      c.fillStyle='#574c43';c.fillRect(weightX-5,weightY,11,14);
      c.fillStyle='#908678';c.fillRect(weightX-3,weightY+2,7,2);
      c.fillStyle='#302520';c.fillRect(x,y,this.w,8);c.fillStyle='#c6a074';c.fillRect(x,y,this.w,2);
      c.fillStyle='#806043';c.fillRect(x+2,y+2,this.w-4,4);
      for(let i=1;i<A.hoist.w;i++){c.fillStyle='#40352d';c.fillRect(x+i*TILE-1,y+1,1,5);}
    }
    for(const f of [A.high,A.low]){
      const u=x+(A.callX-A.hoist.x)*TILE,v=roomY+f*TILE-16;
      c.fillStyle='#322921';c.fillRect(u-4,v,8,13);
      c.fillStyle=this.solid.active&&this.y===f*TILE?'#b6c5a4':'#95775c';c.fillRect(u-2,v+2,4,4);
      c.fillStyle='#8c7357';c.fillRect(u-1,v+7,2,5);
    }
    if(!this.solid.active||this.target!==this.y)return;
    const dock=this.localDock(p),rider=this.canRide(p);
    if(!rider&&(dock===null||this.y===dock*TILE))return;
    const lang=p.game.settings.lang,caption=rider?(lang==='tg'?'Рафтан':lang==='en'?'Ride':'Ехать'):(lang==='tg'?'Қафасро ҷеғ зан':lang==='en'?'Call cage':'Позвать клеть');
    promptLabel(p,p.player.cx-this.x+x,p.player.y-this.y+y-8,caption,p.game.input.device==='touch'?null:'↑',1,true);
  }
}

/** The inner grille alone has the cage's strict readiness; legacy Depot and
 * Yard gates keep the original generic Gate rules. Construct at the authored
 * face even as a closed safety grille when its optional mount is invalid. */
export class MineCounterweightGate extends Gate {
  constructor(p:Play){super(p,A.hatch.x,A.hatch.y,A.hatch.h,A.hatch.flag,A.hatch.style,A.hatch.w);}
  override isOpen(p:Play):boolean{
    return nativeReady(p);
  }
}

/** Called after native authored entities spawn. Missing or damaged optional
 * descriptors cannot leave an already-carved upper exit accidentally open. */
export function ensureMineCounterweightGate(p:Play):void{
  if(expedition&&!atlas&&!p.rush&&mineCounterweightUpperMouth(p.def)&&!p.ents.some(e=>e instanceof MineCounterweightGate))
    p.ents.push(new MineCounterweightGate(p));
}
