import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { T } from '../../engine/tilemap';
import { FLUME_WORDS,flumeDriveKnown } from '../../story/expedition-flume';
import { flumeLinked } from '../../story/expedition-flume-pairs';
import { FLUME_DRIVE_FLAG,FLUME_ROOM } from '../../world/flume-route';
import { getRoom } from '../../world/world';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const COPPER='#c18e61';
const STEADY='#acbeb1';
const paint=(c:CanvasRenderingContext2D,ink:string,x:number,y:number,w:number,h:number)=>{
  c.fillStyle=ink;c.fillRect(Math.round(x),Math.round(y),w,h);
};

export class FlumeDrive extends Entity {
  constructor(x:number,y:number){
    super();this.x=x*TILE;this.y=y*TILE;
  }

  running(p:Play):boolean {return flumeDriveKnown(p.save.flags);}

  reachable(p:Play):boolean {
    const pl=p.player,b=pl.body,row=this.y/TILE+1;
    if(pl.state!=='normal'||!pl.onGround||pl.inWater||pl.wading||pl.bottom!==row*TILE||
      Math.abs(pl.cx-this.cx)>25||!b.onGround(p.map)||p.map.get(this.x/TILE,row)!==T.SOLID)return false;
    for(let tx=Math.floor(b.x/TILE);tx<=Math.floor((b.x+b.w-1)/TILE);tx++)
      if(p.map.get(tx,row)!==T.SOLID)return false;
    for(let x=Math.min(pl.cx,this.cx);x<=Math.max(pl.cx,this.cx);x++)
      if(p.map.solidRect(x,this.y+6,1,1))return false;
    return true;
  }

  override update(p:Play):void{
    if(p.modal||this.running(p)||!p.input.pressed('up')||!this.reachable(p)||
      !flumeLinked(getRoom(FLUME_ROOM),p.def,'wheel'))return;
    p.input.consume();
    const words=FLUME_WORDS[p.game.settings.lang];
    if(!p.has('swim')){
      p.toastMsg(words.needSwim,COPPER);
      sound.sfx('deny',0.92,0.30);
      return;
    }
    p.save.flags[FLUME_DRIVE_FLAG]=1;
    p.autosave();
    p.toastMsg(words.started,STEADY);
    sound.sfx('lever',0.85,0.6);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const running=this.running(p);
    paint(c,'#3c343b',x-3,y+12,22,4);
    paint(c,'#6e5548',x,y+10,16,3);
    paint(c,'#624c4b',x+4,y+2,8,10);
    paint(c,'#81727a',x+6,y+1,4,9);
    paint(c,COPPER,x+6,y+14,2,1);
    paint(c,COPPER,x+13,y+14,2,1);
    paint(c,running?STEADY:COPPER,x+(running?9:2),y+(running?-1:1),6,3);
    if(running){
      const k=Math.floor(this.t/4)%7;
      paint(c,'#94a297',x+2+k,y+9,2,1);
    }else if(this.reachable(p)&&flumeLinked(getRoom(FLUME_ROOM),p.def,'wheel')){
      prompt(p,x+8,y-19,FLUME_WORDS[p.game.settings.lang].use);
    }
  }
}

/** A local driven shaft on the fork's inner pier. It cannot move the
 * old cage, clutch, ratchet, tray or quest. */
export class FlumeLowerShaft extends Entity {
  constructor(x:number,y:number){
    super();this.x=x*TILE;this.y=y*TILE;
  }

  running(p:Play):boolean{return flumeDriveKnown(p.save.flags);}

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const moving=this.running(p),phase=moving?Math.floor(this.t/4)%5:0;
    paint(c,'#44383b',x-8,y+12,32,4);
    paint(c,'#7b6354',x-6,y+12,28,2);
    paint(c,'#625053',x-3,y+2,4,10);
    paint(c,'#625053',x+15,y+2,4,10);
    paint(c,'#45404a',x-6,y+5,28,7);
    paint(c,'#806557',x-4,y+6,24,4);
    paint(c,moving?STEADY:'#8f7a73',x-3,y+6,22,1);
    for(let i=0;i<4;i++)paint(c,'#b09277',x-3+i*5+phase,y+7,1,3);
    paint(c,COPPER,x-4,y+12,2,2);paint(c,COPPER,x+17,y+12,2,2);
  }
}
