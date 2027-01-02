import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {MINE_HATCH_COPY} from '../../story/expedition-old-mine';
import {promptLabel} from '../../ui/labels';
import {isAuthoredMine,MINE_HATCH,MINE_HATCH_FLAG} from '../../world/mine-hatch';
import {Entity} from '../entity';
import type {Play} from '../play';

const RAISED='#a8d7bb';

export class MineHatchLever extends Entity {
  constructor() {
    super();
    this.x=MINE_HATCH.x*TILE+3;
    this.y=MINE_HATCH.y*TILE+2;
    this.w=10;this.h=14;
  }

  private near(p:Play):boolean {
    const hero=p.player;
    if(p.modal||!isAuthoredMine(p.def)||p.rush||hero.state!=='normal'||!hero.onGround||hero.inWater||
       Math.abs(hero.bottom-(MINE_HATCH.y+1)*TILE)>2||Math.abs(hero.cx-this.cx)>26)return false;
    const dx=this.cx-hero.cx,dy=this.cy-hero.cy;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)));
    for(let i=1;i<=steps;i++)if(p.map.solidRect(hero.cx+dx*i/steps,hero.cy+dy*i/steps,1,1))return false;
    return true;
  }

  override update(p:Play):void {
    if((p.save.flags[MINE_HATCH_FLAG]??0)>0||!this.near(p)||!p.input.pressed('up'))return;
    p.input.consume();
    const copy=MINE_HATCH_COPY[p.game.settings.lang];
    if(!p.has('double')){
      p.toastMsg(copy.noDouble,'#d9bd91');
      return;
    }
    p.save.flags[MINE_HATCH_FLAG]=1;
    sound.sfx('lever',.8);
    p.ring(this.cx,this.cy,23,RAISED,14);
    p.toastMsg(copy.raised,RAISED);
    p.autosave();
  }

  override render(ctx:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const raised=(p.save.flags[MINE_HATCH_FLAG]??0)>0;
    const rect=(color:string,dx:number,dy:number,w:number,h:number)=>{
      ctx.fillStyle=color;ctx.fillRect(Math.round(x+dx),Math.round(y+dy),w,h);
    };
    // Cast base, cable shoe and a hand lever with physically distinct stops.
    rect('#3a373c',-4,9,18,5);rect('#96754e',-4,9,18,1);
    rect('#454553',1,-16,8,25);rect('#777075',2,-15,1,23);
    rect('#b5a082',4,-18,2,24);rect('#3b383c',1,4,9,6);
    rect('#af8a62',3,5,4,4);
    const d=raised?1:-1;
    for(let i=0;i<6;i++)rect(i===5?'#edc787':'#ba9167',4+d*i,6-i,2,2);
    rect(raised?RAISED:'#b99777',3,-13,4,2);
    if(!raised&&this.near(p))promptLabel(p,x+5,y-26,MINE_HATCH_COPY[p.game.settings.lang].use,
      p.game.input.device==='touch'?null:'↑',1,true);
  }
}
