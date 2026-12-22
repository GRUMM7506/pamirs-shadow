import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { T } from '../../engine/tilemap';
import { SILL_ECHO_WORDS, WATERMARK_FLAG, watermarkOpened } from '../../story/expedition-watermark';
import { SILL_LAYOUT } from '../../world/sill-route';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';
import { strike } from './sharif';

const TONES=[0.85,0.61,1.4] as const;
const DISTANCES=[2,3,1] as const; // Out and back; fourteen simulation frames per notch.
const MATERIAL=['#a27655','#9691a7','#bd754a'] as const;
const ECHO='#b9d7d3';

type Echo={index:0|1|2;start:number};
const MATERIALS=[0,1,2] as const;

/** Individual mounted plates keep the same physical delays and order as the
 * archived workshop without spawning the unrelated room-wide Workshop actor. */
export class SillEchoes extends Entity {
  private readonly notes: number[]=[];
  readonly echoes: Echo[]=[];

  constructor(x:number,y:number) {
    super();
    this.x=x*TILE;this.y=y*TILE;this.w=TILE;this.h=TILE;
  }

  contact(p:Play): Echo['index']|null {
    const pl=p.player,b=pl.body;
    if(pl.state!=='normal'||!pl.onGround||pl.inWater||pl.wading||!b.onGround(p.map))return null;
    for(const i of MATERIALS){
      const [x,y]=SILL_LAYOUT.echoes[i],target=x*TILE+TILE/2;
      if(pl.bottom!==(y+1)*TILE||Math.abs(pl.cx-target)>15||p.map.get(x,y+1)!==T.SOLID)continue;
      const rayY=y*TILE+7;
      let blocked=false;
      for(let px=Math.min(pl.cx,target);px<=Math.max(pl.cx,target);px++){
        if(p.map.solidRect(px,rayY,1,1)){blocked=true;break;}
      }
      if(!blocked)return i;
    }
    return null;
  }

  override update(p:Play):void {
    for(let n=this.echoes.length-1;n>=0;n--){
      const e=this.echoes[n]!,age=this.t-e.start;
      if(age===DISTANCES[e.index]*14)sound.sfx('clink',TONES[e.index],0.32);
      if(age>=DISTANCES[e.index]*14+10)this.echoes.splice(n,1);
    }
    if(watermarkOpened(p.save.flags)||p.modal||!p.input.pressed('up'))return;
    const i=this.contact(p);
    if(i===null)return;
    const words=SILL_ECHO_WORDS[p.game.settings.lang];
    p.input.consume();
    this.echoes.push({index:i,start:this.t});
    sound.sfx('clink',TONES[i],0.7);
    const result=strike(this.notes,i);
    if(result==='open'){
      p.save.flags[WATERMARK_FLAG]=1;
      p.autosave();
      p.toastMsg(words.open,ECHO);
    }else if(result==='retry'){
      p.toastMsg(words.retry,'#e0b287');
    }else{
      p.toastMsg(words.materials[i],ECHO);
    }
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const active=watermarkOpened(p.save.flags)?null:this.contact(p);
    const words=SILL_ECHO_WORDS[p.game.settings.lang];
    for(const i of MATERIALS){
      const [tx,ty]=SILL_LAYOUT.echoes[i],cx=x+tx*TILE-this.x+8,top=y+ty*TILE-this.y;
      c.fillStyle='#30282f';c.fillRect(cx-7,top+1,14,15);
      c.fillStyle=MATERIAL[i];c.fillRect(cx-5,top+3,10,10);
      c.fillStyle='#e1c19b';c.fillRect(cx-6,top+1,2,2);c.fillRect(cx+4,top+1,2,2);
      c.fillStyle='#51434b';
      for(let j=0;j<DISTANCES[i];j++)c.fillRect(cx-3+j*3,top+5,1,6);
      for(const pulse of this.echoes){
        if(pulse.index!==i)continue;
        const age=this.t-pulse.start,delay=DISTANCES[i]*14;
        if(age<4||age>=delay){
          c.fillStyle=age<4?'#e5ba8a':ECHO;c.fillRect(cx-5,top+3,10,2);
          c.fillRect(cx-7,top-2,14,1);
        }else{
          const travel=Math.min(age,delay-age);
          c.fillStyle='#9ba8a6';c.fillRect(cx-2,top-3-Math.min(14,travel),4,1);
        }
      }
      if(active===i)prompt(p,cx,top-23,`${words.strike}: ${words.materials[i]}`);
    }
  }
}
