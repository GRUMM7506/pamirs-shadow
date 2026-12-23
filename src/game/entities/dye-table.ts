import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {DYE_LINING_COPY,DYE_WORDS,dyeCopyKnown} from '../../story/expedition-dye';
import {dyeAllows,dyeLinked} from '../../story/expedition-dye-route';
import {DialogModal} from '../../ui/dialog';
import {DYE_LAYOUT as D,DYE_ROOM} from '../../world/dye-route';
import {getRoom} from '../../world/world';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt,Sign} from './items';

const LINEN='#edcc9c', WATER='#87bdb7';
type Anchor=readonly [number,number];
type Contact='basin'|'front'|'rear'|'read';

function chip(ctx:CanvasRenderingContext2D,ink:string,x:number,y:number,w:number,h:number):void{
  ctx.fillStyle=ink;ctx.fillRect(Math.round(x),Math.round(y),w,h);
}

/** Up works at working height, never from a passing jump, the wrong side of a wall or shallow water. */
function standsAt(p:Play,[x,y]:Anchor,range:number):boolean{
  const q=p.player,tx=(x+.5)*TILE,floor=(y+1)*TILE;
  if(q.state!=='normal'||q.inWater||q.wading||!q.onGround||!q.body.onGround(p.map)||
    q.bottom!==floor||Math.abs(q.cx-tx)>range||p.map.get(x,y)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return false;
  const dx=tx-q.cx,dy=floor-17-q.cy,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)));
  for(let i=0;i<=steps;i++){
    const t=i/steps;
    if(p.map.solidRect(q.cx+dx*t,q.cy+dy*t,1,1))return false;
  }
  return true;
}

export class DyeTable extends Entity {
  damp=false;
  private drip=0;

  constructor(){
    super();
    this.x=(D.frame[0]+.5)*TILE;
    this.y=(D.frame[1]+1)*TILE;
  }

  private contact(p:Play):Contact|null{
    if(dyeCopyKnown(p.save))return standsAt(p,D.copy,26)?'read':null;
    if(standsAt(p,D.basin,24))return 'basin';
    if(!standsAt(p,D.frame,41))return null;
    const q=p.player;
    return q.x+q.body.w<=this.x-8?'front':q.x>=this.x+8?'rear':null;
  }

  override update(p:Play):void{
    if(this.drip>0)this.drip--;
    if(p.modal||p.deathT>0||p.respawnT>0||!p.input.pressed('up'))return;
    const at=this.contact(p);
    if(!at)return;
    p.input.consume();
    const words=DYE_WORDS[p.game.settings.lang];
    if(at==='basin'){
      this.damp=true;
      this.drip=22;
      p.toastMsg(words.damp,WATER);
      sound.sfx('splash',.38,1.25);
    }else if(at==='front'||at==='rear'&&!this.damp){
      p.toastMsg(at==='front'?words.smooth:words.dry,LINEN);
      sound.sfx('step',.4,.82);
    }else if(at==='read'){
      p.modal=new DialogModal([{who:'hero',speakerName:words.name,text:words.seam,silent:true}]);
    }else{
      this.damp=false;
      p.save.flags[DYE_LINING_COPY]=1;
      p.autosave();
      p.toastMsg(words.made,LINEN);
      sound.sfx('clink',.55,.92);
    }
  }

  override render(ctx:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const basin=x+(D.basin[0]-D.frame[0])*TILE, rack=x+(D.copy[0]-D.frame[0])*TILE;
    const known=dyeCopyKnown(p.save);
    // The architectural layer paints the basin; this layer paints the working cloth and drip.
    if(!this.damp&&!known){
      chip(ctx,'#caad89',basin+10,y-10,9,5);
      chip(ctx,'#eee0b9',basin+11,y-10,7,1);
    }
    if(this.drip>0)chip(ctx,WATER,basin+3,y-20+((22-this.drip)%8),1,2);
    // The original stays on the frame: muted linen face and two raised rear pegs.
    chip(ctx,'#ad8c6d',x-8,y-29,14,18);
    chip(ctx,'#bba17e',x-7,y-28,9,15);
    chip(ctx,'#665349',x+4,y-27,2,14);
    [y-25,y-17].forEach(py=>{
      chip(ctx,'#68483b',x+5,py,7,3);
      chip(ctx,'#c7a47b',x+8,py,4,1);
    });
    if(known){
      chip(ctx,'#b7a987',rack-8,y-25,16,15);
      chip(ctx,LINEN,rack-7,y-25,14,11);
      chip(ctx,'#7b5544',rack-5,y-19,10,1);
      chip(ctx,'#7b5544',rack-5,y-16,10,1);
      chip(ctx,'#ad916c',rack-7,y-12,14,2);
    }else if(this.damp){
      const px=x+p.player.cx-this.x+p.player.facing*10,py=y+p.player.cy-this.y+4;
      chip(ctx,'#587a76',px-3,py,7,5);
      chip(ctx,'#9db5a0',px-2,py,5,1);
    }
    if(p.modal)return;
    const at=this.contact(p),words=DYE_WORDS[p.game.settings.lang];
    if(at==='basin')prompt(p,basin,y-25,words.dampen);
    else if(at==='read')prompt(p,rack,y-37,words.read);
    else if(at)prompt(p,x,y-38,words.press);
  }
}

export class DyeWestNotice extends Entity {
  private readonly opened:Sign;
  private readonly closed:Sign;

  constructor(x:number,y:number,p:Play){
    super();
    const words=DYE_WORDS[p.game.settings.lang];
    this.opened=new Sign(x,y,words.westOpen,true);
    this.closed=new Sign(x,y,words.westClosed,true);
    this.x=this.closed.x;this.y=this.closed.y;this.w=this.closed.w;this.h=this.closed.h;
  }

  activeSign(p:Play):Sign{
    return dyeAllows(p.save)&&dyeLinked(getRoom(DYE_ROOM),p.def,'inside')?this.opened:this.closed;
  }

  override update(p:Play):void{this.activeSign(p).update(p);}
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{this.activeSign(p).render(c,p,x,y);}
}
