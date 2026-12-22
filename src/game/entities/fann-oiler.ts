import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { T } from '../../engine/tilemap';
import { OILER_REPAIR,OILER_WORDS,oilerRepaired } from '../../story/expedition-oiler';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const BRASS='#d6aa70';
const LIGHT='#b9d6c6';
const OILING_TICKS=18;

/** The pin, wrapped strip and oil cup are one physical fixture. Only a
 * completed oiling action survives replacing its room instance. */
export class FannOiler extends Entity {
  unwound=false;
  oilTicks=0;

  constructor(x:number,y:number){
    super();
    this.x=x*TILE;this.y=y*TILE;
  }

  stance(p:Play): -1|0|1 {
    const pl=p.player,b=pl.body,dx=pl.cx-this.cx,floor=this.y+TILE;
    if(pl.state!=='normal'||!pl.onGround||pl.inWater||pl.wading||pl.bottom!==floor||
      Math.abs(dx)<6||Math.abs(dx)>29||!b.onGround(p.map))return 0;
    // A character through the shelf or under the axle cannot operate it.
    const ty=floor/TILE;
    if(p.map.get(Math.floor(this.cx/TILE),ty)!==T.SOLID)return 0;
    for(let tx=Math.floor(b.x/TILE);tx<=Math.floor((b.x+b.w-1)/TILE);tx++)
      if(p.map.get(tx,ty)!==T.SOLID)return 0;
    for(let x=Math.min(this.cx,pl.cx);x<=Math.max(this.cx,pl.cx);x++)
      if(p.map.solidRect(x,this.y+7,1,1))return 0;
    return dx<0?-1:1;
  }

  override update(p:Play):void {
    if(oilerRepaired(p.save.flags))return;
    const side=this.stance(p),words=OILER_WORDS[p.game.settings.lang];
    if(this.oilTicks){
      if(!side){this.oilTicks=0;return;}
      if(--this.oilTicks===0){
        p.save.flags[OILER_REPAIR]=1;
        p.autosave();
        sound.sfx('clink',0.68,0.30);
        p.toastMsg(words.repaired,LIGHT);
      }
      return;
    }
    if(!side||p.modal||!p.input.pressed('up'))return;
    p.input.consume();
    if(!this.unwound&&side>0){
      sound.sfx('cut',0.74,0.2);
      p.toastMsg(words.wrong,BRASS);
    }else if(!this.unwound){
      this.unwound=true;
      sound.sfx('cut',1.14,0.35);
      p.toastMsg(words.freed,BRASS);
    }else{
      this.oilTicks=OILING_TICKS;
      sound.sfx('splash',1.38,0.15);
    }
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const repaired=oilerRepaired(p.save.flags),cx=x+8;
    const rect=(color:string,dx:number,dy:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(cx+dx,y+dy,w,h);
    };
    // A square bearing shoe bolts down at f16; the ridge above it is the
    // screw thread. The strip's single loose tail hangs out to the left.
    rect('#292731',-8,3,16,13);rect('#535060',-6,5,12,9);
    rect('#7f737a',-6,5,12,1);rect('#38343b',-10,12,20,4);
    rect(BRASS,-7,13,2,2);rect(BRASS,5,13,2,2);
    rect('#aa825c',-10,6,19,3);rect('#4d484f',-9,8,17,1);
    const turn=repaired?Math.floor(this.t/3)%4:0;
    for(let i=0;i<4;i++)rect(repaired?LIGHT:'#c2ae95',-8+(i*4+turn)%16,6,1,2);
    if(!this.unwound&&!repaired){
      rect('#6c4645',-4,3,12,8);
      for(let i=0;i<3;i++)rect('#e1b490',-3+i*4,3-i,2,6);
      rect('#a86259',-7,6,4,5);rect('#d9ac86',-10,8,4,4);rect('#f1ceb0',-13,10,4,2);
    }else{
      rect(repaired?'#9abfb1':'#62443b',-1,3,5,3);
      rect(repaired?'#cfe0cb':BRASS,0,2,3,1);
      if(this.oilTicks){
        const dy=Math.round(((OILING_TICKS-this.oilTicks)%6)/2);
        rect('#e1ad6f',1,2+dy,1,2);
      }
    }
    const side=this.stance(p);
    if(side&&!repaired&&!this.oilTicks)
      prompt(p,cx,y-17,this.unwound?OILER_WORDS[p.game.settings.lang].oil:OILER_WORDS[p.game.settings.lang].unwind);
  }
}

/** A local metal bucket with no collision or influence on the old cage.
 * Only Play's exact repaired physical return sends it a pulse. */
export class FannOilerBell extends Entity {
  pulse=0;

  constructor(x:number,y:number){
    super();
    this.x=x*TILE;this.y=y*TILE;
  }

  returned(p:Play):void{
    this.pulse=28;
    sound.sfx('clink',0.68,0.48);
    p.toastMsg(OILER_WORDS[p.game.settings.lang].returnClack,LIGHT);
  }

  override update():void{
    if(this.pulse&&--this.pulse===19)sound.sfx('clink',0.83,0.18);
  }

  override render(c:CanvasRenderingContext2D,_p:Play,x:number,y:number):void{
    const wobble=this.pulse?Math.round(Math.sin(this.pulse)*Math.min(2,this.pulse/8)):0;
    c.fillStyle='#2b2940';c.fillRect(x+1,y+13,14,3);
    c.fillStyle='#5e6674';c.fillRect(x+3+wobble,y+6,10,8);
    c.fillStyle=this.pulse?LIGHT:'#869291';c.fillRect(x+2+wobble,y+5,12,2);
    c.fillStyle='#36343d';c.fillRect(x+4+wobble,y+13,8,1);
    c.strokeStyle='#8e8f9a';c.lineWidth=1;c.beginPath();
    c.moveTo(x+4+wobble,y+5);c.quadraticCurveTo(x+8+wobble,y-3,x+12+wobble,y+5);c.stroke();
  }
}
