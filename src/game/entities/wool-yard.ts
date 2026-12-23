import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {WOOL_CANOPY,WOOL_WORDS,woolCanopyDone} from '../../story/expedition-wool';
import {WOOL_LAYOUT as L,isAuthoredWool} from '../../world/wool-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

const ALL=(1<<L.yarn.length)-1;
const PERIOD=144,STRONG=54;
const center=(x:number)=>(x+.5)*TILE;
const cream='#e3c89b', dark='#443143', wool='#ceaa85', ochre='#a65f55';

function rect(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function base(p:Play,[x,y]:readonly [number,number]):boolean{
  return p.map.get(x,y)===T.EMPTY&&p.map.get(x,y+1)===T.SOLID;
}
function reach(p:Play,where:readonly [number,number]):boolean{
  const [x,y]=where,q=p.player;
  return q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===(y+1)*TILE&&
    base(p,where)&&Math.abs(q.cx-center(x))<=18;
}

export class WoolYard extends Entity {
  /** The room, not the save or inventory, holds loose skeins until weaving. */
  picked=0;

  constructor(){
    super();
    this.x=center(L.loom[0]);this.y=(L.loom[1]+1)*TILE;
  }

  get strongGust():boolean{return this.t%PERIOD<STRONG;}

  private wind(p:Play):void{
    if(!this.strongGust)return;
    const [l,t,r,b]=L.gust,q=p.player;
    // A gentle local push above the dry yard, never at an exit or when
    // standing on the caught yarn. No shared weather state is mutated.
    if(q.state!=='normal'||q.onGround||q.inWater||q.cx<l*TILE||q.cx>=(r+1)*TILE||
        q.cy<t*TILE||q.cy>=(b+1)*TILE)return;
    if(q.body.vx<2.45)q.body.vx=Math.min(2.45,q.body.vx+.21);
  }

  override update(p:Play):void{
    if(!isAuthoredWool(p.def)||!base(p,L.loom))return;
    if(p.hp<=0||p.deathT>0)return;
    if(p.modal||p.respawnT>0)return;
    this.wind(p);
    if(!p.input.pressed('up'))return;
    const words=WOOL_WORDS[p.game.settings.lang];
    const done=woolCanopyDone(p.save);
    if(reach(p,L.loom)){
      p.input.consume();
      if(done){p.toastMsg(words.already,cream);return;}
      if(this.picked!==ALL){p.toastMsg(words.loose,cream);return;}
      p.save.flags[WOOL_CANOPY]=1;
      p.autosave();sound.sfx('lever',.8,1);
      p.toastMsg(words.done,cream);
      return;
    }
    if(reach(p,L.stake)){
      p.input.consume();p.toastMsg(words.stake,cream);return;
    }
    if(done)return;
    for(const [i,where] of L.yarn.entries()){
      if(this.picked&(1<<i)||!reach(p,where))continue;
      p.input.consume();
      if(i===1&&this.strongGust){p.toastMsg(words.wait,cream);return;}
      this.picked|=1<<i;
      sound.sfx('clink',.75,1);
      const count=L.yarn.length-L.yarn.filter((_,j)=>!(this.picked&(1<<j))).length;
      p.toastMsg(this.picked===ALL?words.gathered:words.collected+' '+count+'/'+L.yarn.length,cream);
      return;
    }
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!isAuthoredWool(p.def)||!base(p,L.loom))return;
    const left=this.x-x,top=this.y-y,local=(tx:number)=>center(tx)-left;
    const words=WOOL_WORDS[p.game.settings.lang],done=woolCanopyDone(p.save);
    const loom=local(L.loom[0]);
    // Only the active room shows live fabric, yarn and the gust. Adjacent
    // previews use the fixed masonry/posts, never an optional receipt.
    for(let i=0;i<13;i++){
      if(!done&&i>2&&i<11)continue;
      const sag=done?Math.round(5*Math.sin(i*Math.PI/12)):i<3?i*2:(12-i)*2;
      const cy=8*TILE-top+3+sag,cx=43*TILE-left+i*8;
      rect(c,dark,cx,cy-1,8,8);
      rect(c,i%3===0?ochre:wool,cx,cy,8,5);
      if(done)rect(c,'#f0cd9b',cx,cy+2,8,1);
    }
    rect(c,dark,loom-13,y-9,26,9);rect(c,'#997151',loom-12,y-10,24,3);
    if(this.strongGust){
      const [l,gt,r]=L.gust;
      for(let i=0;i<4;i++){
        const sx=l*TILE-left+(this.t*2.05+i*47)%((r-l)*TILE);
        const sy=(gt+1)*TILE-top+11+i*9;
        rect(c,i%2===0?'#c5ad91':'#a78871',sx,sy,10,1);
        rect(c,'#ddc3a3',sx+10,sy,4,2);
      }
    }
    if(!done)for(const [i,where] of L.yarn.entries()){
      if(this.picked&(1<<i)||!base(p,where))continue;
      const [tx,ty]=where,sx=local(tx),sy=(ty+1)*TILE-top;
      const drag=i===1&&this.strongGust?3:0;
      rect(c,dark,sx-7,sy-6,14,6);rect(c,ochre,sx-5,sy-7,10,5);
      rect(c,cream,sx-3,sy-7,2,5);rect(c,wool,sx+2,sy-7,2,5);
      rect(c,cream,sx+5,sy-5,5+drag,1);
      if(reach(p,where))prompt(p,sx,sy-13,i===1&&this.strongGust?words.wait:words.take);
    }
    if(reach(p,L.loom))prompt(p,loom,y-18,done?words.already:this.picked===ALL?words.weave:words.loom);
    if(reach(p,L.stake))prompt(p,local(L.stake[0]),(L.stake[1]+1)*TILE-top-24,words.stakeAction);
  }
}
