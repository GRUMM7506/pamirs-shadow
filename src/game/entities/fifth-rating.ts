import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {drawText} from '../../gfx/font';
import {drawStoryProp} from '../../gfx/story-props';
import {FIFTH as Q,FIFTH_REWARD,FIFTH_WORDS as W,fifthNote,fifthScene,fifthStage} from '../../story/expedition-rating';
import {DialogModal} from '../../ui/dialog';
import {clearErrandProof,errandProof,errandState} from '../../story/expedition-errand-state';
import {FIFTH_LAYOUT as L} from '../../world/fifth-rating';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
import {registerCast} from './npcs';

export type FifthPart='phone'|'board'|'tape'|'wheel'|'lift';
const GOLD='#ffd393',TEAL='#9ee8d7';
/** Колесо держится на вытянутой руке: ближе — толкает, дальше — его ещё надо догнать. */
const ARM=14,REACH=26;

function remember(p:Play,key:string,value=1):void{p.save.flags[key]=value;p.autosave();sound.sfx('lever');}

function measured(p:Play):boolean{
  const q=errandState(p.save,Q.quest);
  return(q===1||q===2)&&errandProof(p.save,Q.wheel);
}

export class FifthRating extends Entity{
  readonly start:number;
  readonly end=L.end*TILE;

  constructor(tx:number,ty:number,readonly part:FifthPart,p:Play){
    super();
    this.x=tx*TILE;this.y=ty*TILE;this.z=-1;
    this.start=this.cx;
    if(part==='phone')void registerCast();
    if(part==='wheel'&&measured(p))this.x=this.end-this.w/2;
  }

  private near(p:Play):boolean{
    const q=p.player,row=this.y/TILE;
    return q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===this.y+TILE&&Math.abs(q.cx-this.cx)<=20&&
      p.map.get(Math.floor(this.cx/TILE),row+1)!==T.EMPTY;
  }

  /** Замер — только шаги по полу за колесом. Прыжок и рывок обгоняют его, но ничего не меряют. */
  private roll(p:Play):void{
    const q=p.player,gap=this.cx-q.cx;
    if(errandState(p.save,Q.quest)!==1||errandProof(p.save,Q.wheel)||p.modal||p.deathT>0||p.respawnT>0||
      q.state!=='normal'||!q.onGround||q.bottom!==this.y+TILE||p.input.axisX()<=0||gap<0||gap>REACH||fifthStage(p.save)!=='active')return;
    const dx=Math.min(3.6,this.end-this.cx,ARM-gap);
    if(dx>0){
      const before=Math.floor((this.cx-this.start)/TILE);
      this.x+=dx;
      if(Math.floor((this.cx-this.start)/TILE)>before)sound.sfx('step',1.4,.25);
    }
    if(this.cx<this.end)return;
    remember(p,Q.wheel);
    p.ring(this.cx,this.cy,24,TEAL,14);
    p.toastMsg(W.rolled(),TEAL);
  }

  override update(p:Play):void{
    if(this.part==='wheel'){this.roll(p);return;}
    if(this.part==='lift'||p.modal||!p.input.pressed('up')||!this.near(p))return;
    if(this.part==='board'){
      if(errandState(p.save,Q.quest)!==2)return;
      p.input.consume();p.toastMsg(W.correction(),TEAL);return;
    }
    p.input.consume();
    const stage=fifthStage(p.save);
    if(this.part==='tape'){
      if(stage!=='done'&&stage!=='active'&&stage!=='return')p.toastMsg(W.noOrder(),GOLD);
      else if(stage==='done'||errandProof(p.save,Q.tape))p.toastMsg(W.reread(),GOLD);
      else{remember(p,Q.tape);p.toastMsg(W.read(),TEAL);}
      return;
    }
    if(stage==='locked')return;
    if(stage==='busy'){sound.sfx('blip',.6,.3);p.toastMsg(W.busy(),GOLD);return;}
    if(stage==='active'){p.toastMsg(fifthNote(p.save),GOLD);return;}
    // Запись только после последней реплики: оборванный звонок ничего не выдаёт.
    p.modal=new DialogModal(fifthScene(stage),stage==='offer'?scene=>{
      if(fifthStage(scene.save)!=='offer')return;
      clearErrandProof(scene.save,Q.tape,Q.wheel);
      remember(scene,Q.quest);
      scene.toastMsg(W.took(),TEAL);
    }:stage==='return'?scene=>{
      if(fifthStage(scene.save)!=='return')return;
      scene.save.coins+=FIFTH_REWARD;
      remember(scene,Q.quest,2);
      sound.sfx('chest');
      scene.toastMsg(W.returned(),TEAL);
    }:undefined);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const done=errandState(p.save,Q.quest)===2,cx=x+this.w/2,floor=y+TILE;
    if(this.part==='lift'){this.renderLift(c,cx,floor,measured(p),done);return;}
    if(this.part==='wheel'){
      const hasMeasurement=measured(p);
      drawStoryProp(c,'wheelFrame',cx,floor,+hasMeasurement);
      c.fillStyle=hasMeasurement?'#85bba9':'#b5976a';
      const turn=(this.cx-this.start)/10;
      for(let i=0;i<4;i++){
        const a=turn+i*Math.PI/2;
        for(let r=2;r<9;r+=2)c.fillRect(Math.round(cx+Math.cos(a)*r),Math.round(floor-10+Math.sin(a)*r),1,1);
      }
      if(hasMeasurement||errandState(p.save,Q.quest)!==1)return;
      const metres=Math.floor((this.cx-this.start)/TILE);
      if(Math.abs(p.player.cx-this.cx)<44&&Math.abs(p.player.bottom-(this.y+TILE))<20)
        drawText(c,metres>0?W.metres(metres):W.push(),cx,floor-46,{align:'center',color:GOLD});
      return;
    }
    if(this.part==='board'){
      if(!done)return;
      drawStoryProp(c,'routeRegister',cx-10,floor,2);
      drawText(c,W.sign(),cx+1,floor-43,{align:'center',color:'#2c4b4d',shadow:null});
      if(!p.modal&&this.near(p))prompt(p,cx,floor-66,W.board());
      return;
    }
    if(this.part==='phone')drawStoryProp(c,'courierPhone',cx,floor,+done);
    else drawStoryProp(c,'routeRegister',cx-10,floor,+errandProof(p.save,Q.tape));
    if(!p.modal&&this.near(p))prompt(p,cx,floor-68,this.part==='phone'?W.phone():W.tape());
  }

  /** Створки служебного лифта в торце прохода. Герой ими не пользуется; кнопка отвечает на замер. */
  private renderLift(c:CanvasRenderingContext2D,cx:number,floor:number,called:boolean,used:boolean):void{
    const r=(col:string,dx:number,dy:number,w:number,h:number)=>{c.fillStyle=col;c.fillRect(cx+dx,floor+dy,w,h);};
    r('#1b1828',-15,-50,30,50);r('#4d4b61',-14,-49,28,3);
    r('#393749',-13,-46,26,46);r('#565369',-12,-45,11,45);r('#565369',1,-45,11,45);
    r('#747088',-12,-45,1,45);r('#747088',1,-45,1,45);r('#1b1828',-1,-46,2,46);
    r('#8c7f63',-13,-3,26,3);r('#c4ad7c',-13,-3,26,1);
    for(const dx of [-9,4]){r('#2d2b3c',dx,-36,5,10);r(called?'#b9d9c4':'#454357',dx+1,-35,3,8);}
    r('#252233',-22,-30,5,9);r(called?TEAL:'#7a5050',-21,-28,3,3);
    if(used){r('#d9c79f',-10,-59,20,8);r('#2c4b4d',-6,-56,9,2);r('#2c4b4d',1,-58,2,6);r('#2c4b4d',3,-57,1,4);}
  }

  override lights(p:Play):void{
    const done=errandState(p.save,Q.quest)===2;
    if(this.part==='phone')p.lightLayer.add(this.cx,this.cy-23,40,done?TEAL:GOLD,.42);
    if(this.part==='board'&&done)p.lightLayer.add(this.cx,this.cy-23,44,TEAL,.45);
    if(this.part==='lift'&&measured(p))p.lightLayer.add(this.cx,this.cy-18,48,'#cfe3c9',.5);
  }
}
