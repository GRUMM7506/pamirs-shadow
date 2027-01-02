import { TILE } from '../../config';
import { promptLabel } from '../../ui/labels';
import { SHELTER_REPAIR_NOOK,shelterGust } from '../../world/expedition-stone-shelter';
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
    if(this.beside(p)&&!this.unfolded)promptLabel(p,x+8,y-35,COPY[p.game.settings.lang][0],p.game.input.device==='touch'?null:'↑',1,true);
  }
}


// One unchanged world-local still life. Its two mittens and red peg explain
// the note without introducing a new prompt, pickup, glow or save action.
export class ShelterRepairMarks extends Entity {
  constructor(){
    super();this.x=SHELTER_REPAIR_NOOK.art[0]*TILE;this.y=SHELTER_REPAIR_NOOK.art[1]*TILE;
    this.w=10*TILE;this.h=3*TILE;
  }
  override render(c:CanvasRenderingContext2D,_p:Play,x:number,y:number):void{
    const r=(u:number,v:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x+u,y+v,w,h);};
    // Nail marks and weather tally on a short old board, wholly within the air.
    r(15,6,38,18,'#393945');r(17,7,34,15,'#8b7e70');r(18,9,32,12,'#675f60');
    for(let i=0;i<5;i++)r(22+i*5,11,1,7,i===3?'#b87972':'#a39a99');
    r(36,10,2,9,'#b87972');r(16,7,2,2,'#b6b2b3');r(49,19,2,2,'#b6b2b3');
    // A pair of heavy, dry mittens rests on a repaired rack above the floor.
    r(12,33,46,4,'#544d53');r(14,37,4,11,'#665d5d');r(52,37,4,11,'#665d5d');
    r(12,37,4,1,'#9d9181');r(53,40,2,1,'#b1a397');
    for(const [i,col] of ['#bd937d','#a68d81'].entries()){
      const u=23+i*14;r(u,23,7,7,col);r(u+1,21,5,3,'#c6a58d');r(u-2,25,3,4,col);
      r(u,30,7,2,'#57596a');r(u+1,31,5,1,'#c1a990');
    }
    // At the short throat, worn floor scratches continue inside. No sign
    // points directly to the note and none of these marks hides a reward.
    for(let i=0;i<4;i++){r(139+i*4,45-(i%2),3,1,'#817d83');r(136+i*4,46-(i%2),2,1,'#4e5263');}
    r(153,26,4,1,'#aa776e');r(154,27,1,4,'#aa776e');
  }
}
