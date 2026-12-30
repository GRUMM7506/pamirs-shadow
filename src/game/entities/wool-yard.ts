import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {YARN_COMPARE,YARN_COPY,YARN_TWIST,yarnActive,yarnCanCompare,yarnMatch,yarnNeedsTwist} from '../../story/expedition-yarn-quest';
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
function sampleMounted(p:Play,[x,y]:readonly [number,number]):boolean{
  return [-1,0,1].every(dx=>p.map.get(x+dx,y-1)===T.EMPTY&&base(p,[x+dx,y]));
}
function reach(p:Play,where:readonly [number,number]):boolean{
  const [x,y]=where,q=p.player;
  return q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===(y+1)*TILE&&
    base(p,where)&&Math.abs(q.cx-center(x))<=18;
}

export class WoolYard extends Entity {
  /** The room, not the save or inventory, holds loose skeins until weaving. */
  picked=0;
  /** The player must inspect the reference on this visit; a preview cannot carry it into a save. */
  sampleRead=false;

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
    if(p.hp<=0||p.deathT>0||p.respawnT>0){this.sampleRead=false;return;}
    if(p.modal)return;
    this.wind(p);
    if(!p.input.pressed('up'))return;
    const words=WOOL_WORDS[p.game.settings.lang];
    const done=woolCanopyDone(p.save);
    const pending=!p.rush&&yarnNeedsTwist(p.save)&&[L.loom,...YARN_COMPARE.samples].every(where=>sampleMounted(p,where)),
      compare=pending&&yarnCanCompare(p.save),copy=YARN_COPY[p.game.settings.lang];
    if(reach(p,L.loom)){
      p.input.consume();
      if(compare&&Math.abs(p.player.body.vx)<=.72){
        this.sampleRead=true;p.toastMsg(copy.reference,cream);return;
      }
      if(done){p.toastMsg(words.already,cream);return;}
      if(this.picked!==ALL){p.toastMsg(pending?copy.folded:words.loose,cream);return;}
      // A malformed imported receipt must not turn into a match by repairing the older canopy.
      if(!p.rush&&yarnActive(p.save))Reflect.deleteProperty(p.save.flags,YARN_TWIST);
      p.save.flags[WOOL_CANOPY]=1;
      p.autosave();
      sound.sfx('lever',.8,1);
      p.toastMsg(words.done,cream);
      return;
    }
    if(reach(p,L.stake)){
      p.input.consume();p.toastMsg(words.stake,cream);return;
    }
    if(pending&&Math.abs(p.player.body.vx)<=.72){
      const sample=YARN_COMPARE.samples.findIndex(where=>reach(p,where));
      if(sample>=0){
        p.input.consume();
        if(!compare){p.toastMsg(copy.folded,cream);return;}
        if(!this.sampleRead){p.toastMsg(copy.firstLook,cream);return;}
        if(!yarnMatch(p.save,sample)){p.toastMsg(copy.wrong,cream);return;}
        if(!p.disposablePreview&&p.slot>=0)p.autosave();
        sound.sfx('clink',.75,1);
        p.toastMsg(copy.matched,cream);
        return;
      }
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
    const pending=!p.rush&&yarnNeedsTwist(p.save)&&[L.loom,...YARN_COMPARE.samples].every(where=>sampleMounted(p,where)),
      compare=pending&&yarnCanCompare(p.save),copy=YARN_COPY[p.game.settings.lang];
    if(pending){
      // All three swatches have identical shape, scale and palette. Only stitch
      // direction varies; the two pale 9px lines remain legible on Low.
      const plate=(px:number,dir:1|-1,folded:boolean)=>{
        rect(c,dark,px-12,y-27,24,19);
        rect(c,'#997151',px-11,y-26,22,17);
        rect(c,ochre,px-10,y-24,20,13);
        if(folded){
          // Cloth is pinched diagonally by the crooked frame; no readable sample yet.
          for(let i=0;i<9;i++){
            const sy=y-25+i;
            rect(c,'#765342',px-9+i,sy,10,3);
            rect(c,wool,px-8+i,sy+1,8,1);
          }
          rect(c,dark,px-12,y-26,4,18);
          for(let i=0;i<7;i++)rect(c,dark,px+7+Math.floor(i/3),y-26+i*2,4,2);
        }else{
          for(const start of [-8,-2])for(let i=0;i<9;i++){
            const dx=dir*(start+i);
            rect(c,cream,px+dx,y-14-i,2,2);
          }
        }
      };
      plate(loom,1,!done);
      for(const [i,where] of YARN_COMPARE.samples.entries()){
        const sx=local(where[0]);plate(sx,i===YARN_COMPARE.match?1:-1,false);
        if(reach(p,where))prompt(p,sx,y-34,copy.sample);
      }
    }
    if(reach(p,L.loom))prompt(p,loom,pending?y-34:y-18,compare?copy.inspect:done?words.already:this.picked===ALL?words.weave:pending?copy.inspect:words.loom);
    if(reach(p,L.stake))prompt(p,local(L.stake[0]),(L.stake[1]+1)*TILE-top-24,words.stakeAction);
  }
}
