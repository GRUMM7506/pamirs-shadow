import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {ASH_POTTER_MARK,ASH_WORDS,ashReturnKnown,ashStampKnown} from '../../story/expedition-ash';
import {clayImprintKnown} from '../../story/expedition-clay';
import {DialogModal} from '../../ui/dialog';
import {ASH_LAYOUT as A} from '../../world/ash-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

const PAPER='#e4c69d', ASH='#9a8c79';
type Anchor=readonly [number,number];

function paint(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}

function atSample(p:Play,[x,y]:Anchor):boolean{
  const q=p.player,floor=(y+1)*TILE,tx=(x+.5)*TILE;
  if(q.state!=='normal'||q.inWater||q.wading||!q.onGround||!q.body.onGround(p.map)||q.bottom!==floor||
     Math.abs(q.cx-tx)>22||p.map.get(x,y)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return false;
  const dx=tx-q.cx,dy=floor-17-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)));
  for(let i=0;i<=n;i++){
    const t=i/n;
    if(p.map.solidRect(q.cx+dx*t,q.cy+dy*t,1,1))return false;
  }
  return true;
}

function table(c:CanvasRenderingContext2D,x:number,y:number):void{
  paint(c,'#3e3433',x-10,y-4,3,4);paint(c,'#3e3433',x+7,y-4,3,4);
  paint(c,'#665044',x-12,y-8,24,4);paint(c,'#99785c',x-11,y-8,22,1);
}

function groovedSherd(c:CanvasRenderingContext2D,x:number,y:number,marked:boolean):void{
  paint(c,'#544f49',x-7,y-4,15,4);
  paint(c,'#9e9586',x-5,y-8,11,5);
  paint(c,'#bdb19c',x-3,y-9,7,2);
  // The groove is a tactile U, not a color-only answer.
  paint(c,'#615a52',x-4,y-7,1,3);paint(c,'#615a52',x+4,y-7,1,3);
  paint(c,'#615a52',x-3,y-4,7,1);
  if(marked){
    paint(c,PAPER,x-1,y-7,3,3);paint(c,'#756356',x,y-6,1,1);
    paint(c,PAPER,x-2,y-5,1,2);paint(c,PAPER,x+2,y-5,1,2);
  }
}

function charredTie(c:CanvasRenderingContext2D,x:number,y:number,fading:number):void{
  paint(c,'#463b38',x-8,y-2,16,2);
  paint(c,'#63544a',x-6,y-5,13,3);
  for(const [i,h] of [[-5,3],[-3,2],[0,4],[3,2],[5,3]] as const){
    paint(c,ASH,x+i,y-5-h,1,h);
  }
  if(fading>0){
    const dt=19-fading;
    for(let i=0;i<6;i++)paint(c,'#807669',x+(i-2.5)*2+(i%2?-1:1)*dt*.22,y-7-((i*9+dt*2)%13),1,1);
  }
}

export class AshSamples extends Entity {
  rejected=0;

  constructor(){
    super();
    const [tx,ty]=A.charred;
    this.x=(tx+.5)*TILE-14;this.y=(ty+1)*TILE-19;this.w=28;this.h=19;
  }

  override update(p:Play):void{
    if(this.rejected>0)this.rejected--;
    if(p.modal||p.deathT>0||p.respawnT>0||!p.input.pressed('up'))return;
    const burnt=atSample(p,A.charred),sherd=atSample(p,A.shard);
    if(!burnt&&!sherd)return;
    p.input.consume();
    const words=ASH_WORDS[p.game.settings.lang];
    if(burnt){
      this.rejected=19;p.toastMsg(words.wrong,ASH);sound.sfx('step',.55,.52);return;
    }
    if(ashStampKnown(p.save)){p.toastMsg(words.saved,PAPER);return;}
    p.save.flags[ASH_POTTER_MARK]=1;
    p.autosave();
    p.toastMsg(words.marked,PAPER);
    sound.sfx('clink',.72,.71);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const left=x+this.w/2,fy=y+this.h,rx=left+(A.shard[0]-A.charred[0])*TILE;
    table(c,left,fy);table(c,rx,fy);
    charredTie(c,left,fy-8,this.rejected);
    groovedSherd(c,rx,fy-8,ashStampKnown(p.save));
    if(p.modal)return;
    const words=ASH_WORDS[p.game.settings.lang];
    if(atSample(p,A.charred))prompt(p,left,fy-22,words.stamp);
    else if(atSample(p,A.shard))prompt(p,rx,fy-22,words.stamp);
  }
}

export class AshWorkbench extends Entity {
  constructor(){
    super();
    const [tx,ty]=A.gloss;
    this.x=(tx+.5)*TILE-14;this.y=(ty+1)*TILE-18;this.w=28;this.h=18;
  }

  override update(p:Play):void{
    if(p.modal||p.deathT>0||p.respawnT>0||!p.input.pressed('up')||!ashReturnKnown(p.save)||!atSample(p,A.gloss))return;
    p.input.consume();
    const words=ASH_WORDS[p.game.settings.lang];
    p.modal=new DialogModal([{who:'hero',speakerName:words.name,text:clayImprintKnown(p.save)?words.hands:words.cord,silent:true}]);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!ashReturnKnown(p.save))return;
    const cx=x+this.w/2,fy=y+this.h;
    table(c,cx,fy);groovedSherd(c,cx,fy-8,true);
    if(!p.modal&&atSample(p,A.gloss))prompt(p,cx,fy-23,ASH_WORDS[p.game.settings.lang].read);
  }
}
