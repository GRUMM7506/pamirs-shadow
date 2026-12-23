import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {SATCHEL_FREED,SATCHEL_WORDS,satchelFreed} from '../../story/expedition-satchel';
import {SATCHEL_LAYOUT as S,isAuthoredSatchel} from '../../world/satchel-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

const CUT_SLIDE=18;
const cream='#ead3a6', iron='#3c2c34', leather='#8b5442', seam='#cda976', stitch='#9aa9b7';
const center=(tile:number)=>(tile+.5)*TILE;

export class ShepherdSatchel extends Entity {
  slide=0;
  readonly shelf=(S.bagShelf[0]+S.bagShelf[1]-1)/2;

  constructor(){
    super();
    this.x=center(S.bag[0]);this.y=(S.bag[1]+1)*TILE;
    this.w=16;this.h=16;
  }

  private mounted(p:Play):boolean{
    const [tx,ty]=S.bag;
    const [l,r,f]=S.strap;
    if(!isAuthoredSatchel(p.def)||p.map.get(tx,ty)!==T.EMPTY||p.map.get(tx,ty+1)!==T.SOLID||
      p.map.get(this.shelf,ty)!==T.EMPTY||p.map.get(this.shelf,ty+1)!==T.SOLID)return false;
    for(let x=l;x<=r;x++)if(p.map.get(x,f-1)!==T.EMPTY||p.map.get(x,f)!==T.ONEWAY)return false;
    return true;
  }

  private reach(p:Play,read:boolean):boolean{
    const q=p.player,tx=Math.floor(q.cx/TILE),[l,r,f]=read?S.bagShelf:S.strap;
    const target=read?center(this.shelf):this.x,inside=read?T.SOLID:T.ONEWAY;
    if(q.state!=='normal'||!q.onGround||q.inWater||q.bottom!==f*TILE||Math.abs(q.body.vx)>.72||
       tx<l||tx>r||p.map.get(tx,f)!==inside||Math.abs(q.cx-target)>(read?23:54))return false;
    const y=this.y-9,dx=target-q.cx,dy=y-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }

  override update(p:Play):void{
    if(!this.mounted(p)||p.hp<=0||p.deathT>0||p.respawnT>0||p.modal)return;
    if(this.slide>0)this.slide--;
    if(!p.input.pressed('up'))return;
    const done=satchelFreed(p.save),words=SATCHEL_WORDS[p.game.settings.lang];
    if(!this.reach(p,done)||this.slide>0)return;
    p.input.consume();
    if(done){p.toastMsg(words.note,cream);return;}
    p.save.flags[SATCHEL_FREED]=1;
    this.slide=CUT_SLIDE;
    p.autosave();
    sound.sfx('lever',.68,.85);
    p.toastMsg(words.freed,cream);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.mounted(p))return;
    const done=satchelFreed(p.save),t=done?1-this.slide/CUT_SLIDE:0;
    const dx=(center(this.shelf)-this.x)*t;
    const ax=Math.round(x+dx),ay=Math.round(y-3*Math.sin(Math.PI*t));
    const pnt=(color:string,dx:number,dy:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(ax+dx,ay+dy,w,h);
    };
    if(!done){
      pnt(iron,3,-16,10,2);pnt(seam,4,-15,8,1);
      pnt(iron,11,-14,3,7);pnt(seam,11,-13,1,5);
    }
    pnt(iron,-7,-10,14,10);pnt(iron,-5,-13,10,3);
    pnt(leather,-6,-9,12,7);pnt('#a87455',-5,-12,10,4);
    pnt(seam,-3,-7,6,1);pnt(seam,-1,-6,2,2);
    pnt(stitch,3,-11,1,2);pnt(stitch,5,-9,1,2);
    if(this.slide===0&&this.reach(p,done)){
      const words=SATCHEL_WORDS[p.game.settings.lang];
      prompt(p,ax,ay-20,done?words.inspect:words.free);
    }
  }
}
