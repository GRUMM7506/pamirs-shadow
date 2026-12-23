import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {fillKeys} from '../../engine/input';
import {T} from '../../engine/tilemap';
import {VAULT_EXPOSURE,VAULT_WORDS,VAULT_WORKSHOP_OPEN,vaultWorkshopOpened} from '../../story/expedition-vault';
import {vaultWorkshopMounted} from '../../story/expedition-vault-route';
import {DialogModal} from '../../ui/dialog';
import {promptLabel} from '../../ui/labels';
import {VAULT_LAYOUT as V} from '../../world/vault-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {routeGuidanceMode} from '../route-guidance';
import {prompt} from './items';

const C=V.challenge;
const TAN='#d7b68b', INK='#5e5146';
const RESET_AFTER=300;
type Anchor=readonly [number,number];

function chip(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}

function sight(p:Play,x:number,y:number):boolean{
  const q=p.player,dx=x-q.cx,dy=y-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)));
  for(let i=0;i<=n;i++){
    const f=i/n;
    if(p.map.solidRect(q.cx+dx*f,q.cy+dy*f,1,1))return false;
  }
  return true;
}

function stands(p:Play,[x,y]:Anchor):boolean{
  const q=p.player,f=(y+1)*TILE;
  if(q.state!=='normal'||q.bottom!==f||!q.onGround||!q.body.onGround(p.map)||q.inWater||q.wading||
     p.map.get(x,y)!==T.EMPTY||Math.abs(q.cx-(x+.5)*TILE)>21)return false;
  for(let i=Math.floor(q.x/TILE);i<=Math.floor((q.x+q.body.w-1)/TILE);i++)
    if(p.map.get(i,y+1)!==T.SOLID)return false;
  return sight(p,(x+.5)*TILE,f-10);
}

/** The player engine must already have reported a real Wall contact, and
 * the reported side must touch the fixed masonry of this exact vault. */
function grip(p:Play):number{
  const q=p.player,ty=Math.floor(q.cy/TILE);
  const [left,right]=C.shaft,[top,bottom]=C.touch;
  if(!p.has('wall')||q.state!=='normal'||q.onGround||q.body.onGround(p.map)||q.inWater||q.wading||
    ty<top||ty>bottom)return 0;
  if(q.wallDir===-1&&p.map.get(left,ty)===T.SOLID){
    const gap=q.x-(left+1)*TILE;
    if(gap>=0&&gap<=2)return 1;
  }
  if(q.wallDir===1&&p.map.get(right,ty)===T.SOLID){
    const gap=right*TILE-(q.x+q.body.w);
    if(gap>=0&&gap<=2)return 2;
  }
  return 0;
}

export class VaultWorkshop extends Entity {
  gripMask=0;
  exposure=0;
  private expires=-Infinity;
  private lastExposure=-Infinity;
  private previousGrip=0;

  constructor(){
    super();this.w=24;this.h=20;
    this.x=(C.aim[0]+.5)*TILE-this.w/2;
    this.y=(C.aim[1]+1)*TILE-this.h;
  }

  get armed():boolean{return this.gripMask===3;}

  private clearCharge():void{this.exposure=0;this.lastExposure=-Infinity;}
  private clearSequence():void{
    this.gripMask=0;this.previousGrip=0;this.expires=-Infinity;this.clearCharge();
  }

  private validBeam(p:Play):boolean{
    const [x,y]=C.target;
    return this.armed&&p.has('wall')&&stands(p,C.aim)&&p.player.facing===-1&&p.has('light')&&
      p.input.down('light')&&p.lighting&&p.light>0&&sight(p,(x+.5)*TILE,(y+.5)*TILE);
  }

  override update(p:Play):void{
    if(!vaultWorkshopMounted(p.def))return;
    if(p.deathT>0||p.respawnT>0){this.clearSequence();return;}
    if(p.modal){this.clearCharge();return;}
    const words=VAULT_WORDS[p.game.settings.lang];
    if(vaultWorkshopOpened(p.save)){
      this.clearSequence();
      if(p.input.pressed('up')&&stands(p,C.workshop)){
        p.input.consume();
        p.modal=new DialogModal([{who:'hero',speakerName:words.name,text:words.tool,silent:true}]);
      }
      return;
    }
    const q=p.player,[left,right]=C.shaft,[, ,catchFloor]=C.catch;
    const overShaft=q.cx>=(left+1)*TILE&&q.cx<right*TILE;
    if(q.cx<left*TILE||q.cx>(C.aim[0]+3)*TILE||
      (overShaft&&q.onGround&&q.bottom===catchFloor*TILE)||!p.has('wall')||
      this.gripMask!==0&&p.time>this.expires)this.clearSequence();

    const contact=grip(p);
    if(contact&&contact!==this.previousGrip&&!(this.gripMask&contact)){
      this.gripMask|=contact;
      this.expires=p.time+RESET_AFTER;
      sound.sfx('step',.55,contact===1?.96:.79);
      if(this.armed)p.toastMsg(words.paired,TAN);
    }
    this.previousGrip=contact;

    if(!this.validBeam(p)){this.clearCharge();return;}
    if(this.lastExposure===p.time)return;
    if(this.lastExposure!==p.time-1)this.exposure=0;
    this.lastExposure=p.time;
    if(++this.exposure<VAULT_EXPOSURE)return;
    p.save.flags[VAULT_WORKSHOP_OPEN]=1;
    this.clearSequence();
    p.autosave();
    p.toastMsg(words.open,TAN);
    sound.sfx('clink',.66,.85);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!vaultWorkshopMounted(p.def)||p.modal)return;
    const words=VAULT_WORDS[p.game.settings.lang],cx=x+this.w/2,fy=y+this.h;
    if(vaultWorkshopOpened(p.save)){
      if(stands(p,C.workshop))prompt(p,cx+(C.workshop[0]-C.aim[0])*TILE,fy-24,words.read);
      return;
    }
    if(this.gripMask)for(const [bit,dx] of [[1,-5],[2,3]] as const)
      chip(c,this.gripMask&bit?TAN:INK,cx+dx,fy-13,3,1);
    if(this.exposure>0&&this.validBeam(p)){
      const camX=this.x-x,camY=this.y-y;
      const [tx,ty]=C.target,wx=(tx+.5)*TILE-camX,wy=(ty+.5)*TILE-camY;
      const px=p.player.cx-camX,py=p.player.cy-camY,len=Math.ceil(Math.hypot(wx-px,wy-py)/8);
      for(let i=1;i<len;i++){
        const f=i/len;
        chip(c,TAN,px+(wx-px)*f,py+(wy-py)*f,1,1);
      }
      chip(c,TAN,wx-1,wy,3,1);
    }
    if(!stands(p,C.aim))return;
    const guide=routeGuidanceMode(p.save.routeGuidance);
    if(guide==='explore')return;
    const cue=this.armed?(p.has('light')?fillKeys(words.hold,p.input):words.unlit):
      guide==='help'&&p.has('wall')?words.help:words.marks;
    promptLabel(p,cx,fy-25,cue,null);
  }
}
