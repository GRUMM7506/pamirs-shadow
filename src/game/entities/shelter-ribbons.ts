import { TILE } from '../../config';
import { promptLabel } from '../../ui/labels';
import { shelterGust } from '../../world/expedition-stone-shelter';
import { Entity } from '../entity';
import type { Play } from '../play';

const COPY={
  ru:['Расправить ленты','Длинная тень отклоняется вправо. На уступе дует туда же.','Длинная тень отклоняется влево. На уступе дует туда же.','Тени короткие. На уступе на миг стихло.'],
  tg:['Наворҳоро рост кун','Сояи дароз ба рост хам шуд. Бод дар зина ҳамон сӯ мевазад.','Сояи дароз ба чап хам шуд. Бод дар зина ҳамон сӯ мевазад.','Сояҳо кӯтоҳанд. Бод дар зина лаҳзае ором шуд.'],
  en:['Unfold the ribbons','The long shadow leans right. The ledge wind blows that way too.','The long shadow leans left. The ledge wind blows that way too.','The shadows are short. The ledge is briefly calm.'],
} as const;

export class ShelterRibbons extends Entity {
  unfolded=false;

  constructor(tx:number,ty:number){
    super();this.x=tx*TILE;this.y=ty*TILE;
  }

  private beside(p:Play):boolean {
    const q=p.player;
    return !p.modal&&q.state==='normal'&&q.onGround&&!q.inWater
      &&Math.abs(q.cx-this.cx)<=25&&Math.abs(q.bottom-this.y-TILE)<=2;
  }

  override update(p:Play):void {
    if(!this.beside(p)||!p.input.pressed('up'))return;
    this.unfolded=true;
    const g=shelterGust(p.time);
    p.toastMsg(COPY[p.game.settings.lang][Math.abs(g)<.055?3:g>0?1:2],'#d0cba9');
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    c.fillStyle='#302f37';c.fillRect(x-4,y-29,8,45);
    c.fillStyle='#827461';c.fillRect(x-2,y-28,2,42);
    c.fillStyle='#b9a485';c.fillRect(x-2,y-28,1,14);
    c.fillStyle='#424c54';c.fillRect(x-7,y-30,24,4);
    c.fillStyle='#b99b69';c.fillRect(x-5,y-28,19,1);
    const bend=this.unfolded?shelterGust(p.time):0;
    // The dark marks start at the post and fall across the floor tiles,
    // so their changing direction is readable even if ribbons overlap.
    if(this.unfolded){
      c.fillStyle='rgba(23,25,40,.46)';
      c.beginPath();c.moveTo(x,y+13);
      c.lineTo(x+bend*148,y+11);c.lineTo(x+bend*160,y+13);c.lineTo(x+4,y+15);c.fill();
    }
    for(const [i,col] of ['#ab7356','#c3ad7c','#738f8b'].entries()){
      c.strokeStyle='#363239';c.lineWidth=4;
      const x0=x+4+i*4,y0=y-26+i;
      const stretch=this.unfolded?bend*(44+i*21):i-1;
      const length=this.unfolded?13+3*i-Math.abs(stretch)*.32:7+i;
      const ribbon=()=>{
        c.beginPath();c.moveTo(x0,y0);c.lineTo(x0+stretch*.48,y0+length*.28);
        c.lineTo(x0+stretch,y0+length);c.stroke();
      };
      ribbon();c.strokeStyle=col;c.lineWidth=2;ribbon();
      c.fillStyle='#d0c7a5';c.fillRect(x0-1,y0,2,1);
    }
    if(this.beside(p)&&!this.unfolded)promptLabel(p,x+8,y-35,COPY[p.game.settings.lang][0],p.game.input.device==='touch'?null:'↑');
  }
}
