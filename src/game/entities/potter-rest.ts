import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {REST_WORDS,restReading} from '../../story/expedition-rest';
import {STONE,STONE_WORDS,stoneNameReady} from '../../story/expedition-stone';
import {DialogModal} from '../../ui/dialog';
import {REST_LAYOUT as R,isAuthoredRest} from '../../world/rest-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

function occupied(p:Play,left:number,bottom:number):boolean{
  const q=p.player,row=bottom/TILE;
  if(p.map.solidRect(left,bottom-q.body.h,q.body.w,q.body.h))return false;
  for(let x=Math.floor(left/TILE);x<=Math.floor((left+q.body.w-1)/TILE);x++)
    if(p.map.get(x,row)!==T.SOLID)return false;
  return true;
}

export class PotterRestDialog extends DialogModal {
  constructor(p:Play,readonly stand:(p:Play)=>void){
    // Имя записывается только дочитанным. Встать раньше можно, надпись останется на месте.
    super(restReading(p.save,p.game.settings.lang),host=>{
      stand(host);
      if(!stoneNameReady(host.save))return;
      host.save.flags[STONE.name]=1;
      host.autosave();
      host.toastMsg(STONE_WORDS.named(),'#a0d7c2');
    });
  }

  override update(p:Play):void{
    const input=p.input;
    if(input.pressed('back')||input.pressed('pause')||input.pressed('down')){
      this.done=true;
      input.consume();
      this.stand(p);
      return;
    }
    super.update(p);
  }
}

/** A quiet physical seat, not a samovar, quest giver, or a save point. */
export class PotterRest extends Entity {
  private reading:PotterRestDialog|null=null;

  constructor(){
    super();
    this.w=22;this.h=18;
    this.x=(R.bench[0]+.5)*TILE-this.w/2;
    this.y=(R.bench[1]+1)*TILE-this.h;
  }

  private near(p:Play):boolean{
    const q=p.player,bottom=this.y+this.h;
    if(!isAuthoredRest(p.def)||q.state!=='normal'||!q.onGround||!q.body.onGround(p.map)||
      q.inWater||q.wading||q.bottom!==bottom||Math.abs(q.cx-this.cx)>20||
      !occupied(p,q.x,bottom)||!occupied(p,this.cx-6-q.body.w/2,bottom))return false;
    const dx=this.cx-q.cx,n=Math.max(1,Math.ceil(Math.abs(dx)));
    for(let i=0;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,bottom-10,1,1))return false;
    return true;
  }

  private leave(p:Play):void{
    this.reading=null;
    if(p.player.state==='sit'){
      p.player.state='normal';
      p.player.anim='hero_idle';
      p.player.animT=0;
    }
  }

  override update(p:Play):void{
    if(this.reading&&p.modal!==this.reading)this.leave(p);
    if(p.modal||p.deathT>0||p.respawnT>0||!p.input.pressed('up')||!this.near(p))return;
    p.input.consume();
    const q=p.player;
    q.state='sit';q.anim='hero_sit';q.animT=0;q.facing=1;
    q.body.vx=q.body.vy=0;q.body.rx=q.body.ry=0;
    q.body.x=Math.round(this.cx-6-q.body.w/2);
    this.reading=new PotterRestDialog(p,host=>this.leave(host));
    p.modal=this.reading;
  }

  override render(_ctx:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!p.modal&&this.near(p))prompt(p,x+this.w/2,y-12,REST_WORDS[p.game.settings.lang].seat);
  }
}
