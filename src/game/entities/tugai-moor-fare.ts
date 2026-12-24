import {TILE} from '../../config';
import {T,type Tilemap} from '../../engine/tilemap';
import {moorAllows,moorCanPay,moorLinked} from '../../story/expedition-tugai-moor-route';
import {MOOR_FARE_ARM_TICKS,MOOR_WORDS} from '../../story/expedition-tugai-moor';
import {TUGAI_COTTON_ROOM,isAuthoredTugaiCotton} from '../../world/cotton-route';
import {TUGAI_MOOR_ROOM,TUGAI_MOOR_LAYOUT as L,isAuthoredTugaiMoor} from '../../world/moor-route';
import {getRoom} from '../../world/world';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
const cream='#ead4a0',center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
export function moorFareMounted(p:Play):boolean{
  const [x,y]=L.fareControl,actors=p.def.ents?.filter(e=>e.type==='moorFare')??[];
  return isAuthoredTugaiCotton(p.def)&&actors.length===1&&actors[0]?.x===x&&actors[0]?.y===y&&
    p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID&&
    moorLinked(getRoom(TUGAI_MOOR_ROOM),p.def,'fare');
}
export class MoorFare extends Entity{
  private ticks=0;
  private readonly source:Tilemap;
  get remaining():number{return this.ticks;}
  get armed():boolean{return this.ticks>0;}
  constructor(p:Play){
    super();this.source=p.map;
    this.x=center(L.fareControl[0]);this.y=feet(L.fareControl[1]);
  }
  active(p:Play):boolean{
    return this.source===p.map&&this.armed&&moorFareMounted(p)&&moorCanPay(p.save)&&
      !p.modal&&p.hp>0&&p.deathT===0&&p.respawnT===0;
  }
  private near(p:Play):boolean{
    const q=p.player;
    if(!moorFareMounted(p)||q.state!=='normal'||!q.onGround||q.inWater||q.bottom!==this.y||
      Math.abs(q.cx-this.x)>20||Math.abs(q.body.vx)>.72||p.map.get(Math.floor(q.cx/TILE),L.fareControl[1]+1)!==T.SOLID)return false;
    for(let i=1;i<=8;i++)if(p.map.solidRect(q.cx+(this.x-q.cx)*i/8,q.cy+(this.y-16-q.cy)*i/8,1,1))return false;
    return true;
  }
  override update(p:Play):void{
    if(this.source!==p.map||!moorFareMounted(p)||p.hp<=0){this.ticks=0;return;}
    if(p.modal)return;
    const words=MOOR_WORDS[p.game.settings.lang],q=p.player;
    if(this.ticks>0){
      this.ticks--;
      // Walking toward the same dry boarding face is the only armed
      // approach. Dropping to the free lower path or jumping cancels it.
      if(!moorCanPay(p.save)||q.bottom!==this.y||q.cx>5*TILE)this.ticks=0;
    }
    if(!p.input.pressed('up')||!this.near(p))return;
    p.input.consume();
    if(this.armed){this.ticks=0;p.toastMsg(words.fareCancel,cream);return;}
    if(!moorAllows(p.save)){p.toastMsg(words.fareNeed,cream);return;}
    if(!moorCanPay(p.save)){p.toastMsg(words.farePoor,cream);return;}
    this.ticks=MOOR_FARE_ARM_TICKS;p.toastMsg(words.fareReady,cream);
  }
  override render(_c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(this.near(p))prompt(p,x,y-46,this.armed?MOOR_WORDS[p.game.settings.lang].cancelFare:MOOR_WORDS[p.game.settings.lang].fare);
  }
}
/** No saved fare flag opens either physical gate. Only a current mounted
 * arm or the synchronous receiving side of an actual paid crossing. */
export function moorFareGateAllowed(p:Play,at?:readonly[number,number]):boolean{
  if(!moorAllows(p.save)||!p.def)return false;
  if(p.def.id===TUGAI_COTTON_ROOM&&isAuthoredTugaiCotton(p.def)){
    if(at&&(at[0]!==L.fare[0]||at[1]!==L.fare[1]))return false;
    return (p.ents??[]).some(e=>e instanceof MoorFare&&e.active(p));
  }
  if(p.def.id===TUGAI_MOOR_ROOM&&isAuthoredTugaiMoor(p.def)){
    if(at&&(at[0]!==L.fareEast[0]||at[1]!==L.fareEast[1]))return false;
    return p.moorFareArrival&&moorLinked(p.def,getRoom(TUGAI_COTTON_ROOM),'fare');
  }
  return false;
}
