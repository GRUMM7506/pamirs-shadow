import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {errandProof,errandState} from '../../story/expedition-errand-state';
import {STONE as S,STONE_WORDS as W,stonePrints} from '../../story/expedition-stone';
import {BOWLS_LAYOUT as L,type BowlMark} from '../../world/potter-bowls';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

const TEAL='#a0d7c2',CLAY='#e1b489';
const center=(x:number)=>(x+.5)*TILE;

/** Рисунок следа, одинаковый на полке и на прилавке Заррины. */
export function bowlArt(c:CanvasRenderingContext2D,cx:number,floor:number,mark:BowlMark,star:boolean):void{
  const r=(col:string,dx:number,dy:number,w:number,h:number)=>{c.fillStyle=col;c.fillRect(Math.round(cx+dx),Math.round(floor+dy),w,h);};
  r('#40282b',-10,-13,20,2);r('#a96a4c',-9,-12,18,3);r('#d59a6d',-9,-12,18,1);
  r('#97593f',-8,-9,16,3);r('#7f4837',-6,-6,12,3);r('#5b3530',-3,-3,6,3);
  if(mark!=='palms'){r('#5b3530',-1,-10,2,6);r('#edc79a',0,-10,1,5);}
  if(mark!=='cord')for(const side of [-1,1]){
    r('#edc79a',side*5-1,-8,3,3);
    for(let i=0;i<3;i++)r('#edc79a',side*5-1+i,-10,1,2);
  }
  if(star){r('#7d3a44',-2,-17,5,5);r('#f0cb7b',0,-17,1,5);r('#f0cb7b',-2,-15,5,1);}
}

export class PotterBowls extends Entity{
  constructor(){
    super();
    const [x,y]=L.shelf;
    this.x=center(x)-TILE*5;this.y=y*TILE;this.w=TILE*10;this.h=TILE;this.z=-1;
  }

  private at(p:Play):(typeof L.bowls)[number]|undefined{
    const q=p.player,row=L.shelf[1];
    if(q.state!=='normal'||!q.onGround||q.inWater||q.bottom!==(row+1)*TILE)return undefined;
    return L.bowls.find(b=>Math.abs(q.cx-center(b.x))<=18&&p.map.get(b.x,row+1)===T.SOLID&&p.map.get(b.x,row)===T.EMPTY);
  }

  override update(p:Play):void{
    if(p.modal||p.deathT>0||p.respawnT>0||!p.input.pressed('up'))return;
    const bowl=this.at(p);
    if(!bowl)return;
    p.input.consume();
    const f=p.save.flags,quest=errandState(p.save,S.quest),taken=errandProof(p.save,S.bowl);
    if(bowl.mark==='both'&&quest===2){p.toastMsg(W.empty(),CLAY);return;}
    if(bowl.mark==='both'&&quest===1&&taken){p.toastMsg(W.taken(),CLAY);return;}
    if(quest!==1){p.toastMsg(W.stamped(),CLAY);return;}
    if(!errandProof(p.save,S.name)||!stonePrints(p.save)){p.toastMsg(W.unread(),CLAY);return;}
    if(bowl.mark!=='both'){sound.sfx('clink',.7,.35);p.toastMsg(W.wrong(bowl.mark),CLAY);return;}
    f[S.bowl]=1;
    p.autosave();
    sound.sfx('chest');
    p.ring(center(bowl.x),this.y+4,22,TEAL,14);
    p.toastMsg(W.right(),TEAL);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const camX=this.x-x,floor=y+TILE,state=errandState(p.save,S.quest);
    const gone=state===2||state===1&&errandProof(p.save,S.bowl);
    const r=(col:string,l:number,t:number,w:number,h:number)=>{c.fillStyle=col;c.fillRect(Math.round(l),Math.round(t),w,h);};
    for(const b of L.bowls){
      const cx=center(b.x)-camX;
      r('#3b2a31',cx-13,floor-9,26,2);r('#8a6248',cx-13,floor-11,26,3);r('#bd8c61',cx-13,floor-11,26,1);
      r('#543c38',cx-11,floor-8,3,8);r('#543c38',cx+8,floor-8,3,8);
      if(b.mark==='both'&&gone){r('#a97c58',cx-4,floor-10,8,1);continue;}
      bowlArt(c,cx,floor-11,b.mark,true);
    }
    const bowl=p.modal?undefined:this.at(p);
    if(bowl)prompt(p,center(bowl.x)-camX,floor-44,W.look());
  }
}
