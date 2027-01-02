import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { whistlePush } from '../../world/expedition-wind-whistle';
import { promptLabel } from '../../ui/labels';
import type { Play } from '../play';
import { Entity } from '../entity';

const COPY={
  ru:['Прислушаться к посту','Первый свисток. Каменный карман держит тишину.','Второй свисток. Подожди паузу за уступом.','Третий свисток. Под свесом нужен короткий прыжок.'],
  tg:['Ба дидбонгоҳ гӯш кун','Ҳуштаки аввал. Паноҳи сангин ором аст.','Ҳуштаки дуюм. Пушти зина таваққуфро интизор шав.','Ҳуштаки сеюм. Зери соябон кӯтоҳ ҷаҳ.'],
  en:['Listen to the station','First whistle. The stone pocket stays quiet.','Second whistle. Wait for the lull behind the ledge.','Third whistle. Make a short hop under the overhang.'],
} as const;

const pattern=[{at:0,pitch:.81},{at:38,pitch:1.04},{at:82,pitch:.9}] as const;

export class WindWhistlePost extends Entity {
  age=-1;
  played=0;

  constructor(tx:number,ty:number){
    super();this.x=tx*TILE;this.y=ty*TILE;
  }

  private beside(p:Play):boolean {
    const q=p.player;
    return !p.modal&&q.state==='normal'&&q.onGround&&!q.inWater
      &&Math.abs(q.cx-this.cx)<=28&&Math.abs(q.bottom-this.y-TILE)<=2;
  }

  override update(p:Play):void {
    if(!this.beside(p)){
      this.age=-1;this.played=0;
      return;
    }
    if(p.input.pressed('up')&&this.age<0){this.age=0;this.played=0;}
    if(this.age<0)return;
    const note=pattern[this.played];
    if(note&&this.age===note.at){
      sound.sfx('whistle',note.pitch,.40);
      const line=COPY[p.game.settings.lang][this.played+1];
      if(line)p.toastMsg(line,'#c6d3be');
      this.played++;
    }
    this.age++;
    if(this.age>123)this.age=-1;
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    // Three brass mouths are staked into the sheltered deck, rather than
    // floating in the open gorge or suggesting a climbable chain.
    for(const dx of [0,25]){
      c.fillStyle='#302b35';c.fillRect(x+dx-1,y-33,6,49);
      c.fillStyle='#806d59';c.fillRect(x+dx,y-33,2,47);
      c.fillStyle='#ac9272';c.fillRect(x+dx-2,y+11,8,5);
    }
    c.fillStyle='#443939';c.fillRect(x-4,y-31,36,7);
    c.fillStyle='#9d886b';c.fillRect(x-3,y-31,34,1);
    for(let i=0;i<3;i++){
      const xx=x+6+i*7,dy=(i%2)*4,lit=this.age>=0&&i<this.played;
      c.fillStyle='#322f35';c.fillRect(xx-1,y-24,7,19+dy);
      c.fillStyle=lit?'#ddcc8f':'#8d775c';c.fillRect(xx,y-24,4,16+dy);
      c.fillStyle='#544c4a';c.fillRect(xx,y-11+dy,4,3);
      c.fillStyle='#cfb07b';c.fillRect(xx,y-23,1,9+dy);
    }
    if(this.beside(p)&&this.age<0)promptLabel(p,x+8,y-36,COPY[p.game.settings.lang][0],p.game.input.device==='touch'?null:'↑',1,true);
  }
}


/** The lee pocket is still; only the exact exposed gap gets visibly pushed
 * grains, with the same phase and direction as the physical wind. */
export class WindWhistleVeil extends Entity {
  constructor(tx:number,ty:number,readonly second:boolean){
    super();this.x=tx*TILE;this.y=ty*TILE;this.w=TILE*6;
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const gust=whistlePush(p.time,this.second),speed=Math.abs(gust);
    if(speed<.035)return;
    const normal=gust<0?-1:1;
    c.fillStyle=speed>.17?'rgba(211,226,219,.64)':'rgba(197,217,211,.32)';
    for(let i=0;i<9;i++){
      const phase=((p.time*(.35+i*.07)+i*13)%91+91)%91;
      const px=x+(normal>0?phase:91-phase), py=y+i*6+Math.round(Math.sin(phase*.05+i)*2);
      const length=2+Math.floor(speed*16);
      c.fillRect(Math.round(px)+(normal<0?-length:0),py,length,1);
    }
  }
}
