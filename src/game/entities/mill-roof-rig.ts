import { TILE } from '../../config';
import { Entity } from '../entity';
import type { Play } from '../play';

type Part='belt'|'gear'|'linen'|'rim';

/** Old drive seen from the roof, not an interactable or secret detector. */
export class MillRoofRig extends Entity {
  constructor(tx:number,ty:number,readonly part:Part){
    super();this.x=tx*TILE;this.y=ty*TILE;
    this.w=part==='belt'||part==='rim'?160:52;
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    if(this.part==='rim'){
      // The return shelf is backed by visible old ropework, not a wall hook.
      const knots=[[x,y],[x+49,y+21],[x+105,y+35],[x+158,y+25]] as const;
      for(const [color,weight] of [['#352c2e',3],['#917451',1]] as const){
        c.strokeStyle=color;c.lineWidth=weight;c.beginPath();
        c.moveTo(...knots[0]);for(const [px,py] of knots.slice(1))c.lineTo(px,py);c.stroke();
      }
      for(const [px,py] of [knots[0],knots[3]]) {
        c.fillStyle='#5a584e';c.fillRect(px-3,py-4,7,7);
        c.fillStyle='#c9aa75';c.fillRect(px-1,py-2,3,3);
      }
      return;
    }
    if(this.part==='linen'){
      c.fillStyle='#403d3e';c.fillRect(x-7,y-9,126,10);
      for(let i=0;i<12;i++){
        c.fillStyle=i%3?'#9d9d82':'#b7af90';
        c.fillRect(x-6+i*10,y-8+(i%3===0?1:0),10,5);
        c.fillStyle='#54686b';c.fillRect(x-2+i*10,y-7,2,4);
        c.fillStyle='#d7c5a0';c.fillRect(x-6+i*10,y-8,4,1);
      }
      for(const dx of [-5,35,77,116]){c.fillStyle='#52524c';c.fillRect(x+dx,y-8,3,9);}
      return;
    }
    if(this.part==='gear'){
      // Sit the exposed wheel above the pier; the whole first pass
      // silhouette otherwise disappeared inside the foreground stone.
      const ax=x+21,ay=y-29;
      c.fillStyle='#292b30';c.fillRect(ax-2,ay-4,40,8);
      for(const dx of [-13,12]){
        c.fillStyle='#333337';c.fillRect(ax+dx-2,ay+11,7,18);
        c.fillStyle='#7e705d';c.fillRect(ax+dx,ay+12,2,16);
        c.fillStyle='#515351';c.fillRect(ax+dx-5,y-3,11,4);
      }
      c.fillStyle='#44353a';c.fillRect(ax-22,ay-14,44,29);c.fillRect(ax-16,ay-20,32,42);
      for(let i=0;i<12;i++){
        const u=i*Math.PI/6;
        const dx=Math.round(Math.cos(u)*21),dy=Math.round(Math.sin(u)*20);
        c.fillStyle=i%3?'#6d5549':'#92715a';c.fillRect(ax+dx-3,ay+dy-2,6,4);
      }
      c.fillStyle='#756850';c.fillRect(ax-15,ay-10,30,21);c.fillRect(ax-9,ay-15,19,30);
      c.fillStyle='#3b3439';c.fillRect(ax-11,ay-8,22,17);c.fillRect(ax-6,ay-11,13,22);
      c.fillStyle='#b6956b';c.fillRect(ax-4,ay-4,9,8);c.fillRect(ax-1,ay-9,2,18);
      c.fillRect(ax-8,ay-1,17,2);c.fillStyle='#4f4944';c.fillRect(ax-2,ay-2,5,5);
      return;
    }
    // Patched strips below the footpath. Reflections in wet iron are only
    // visual, independent of the old mill quest and read from both banks.
    for(const [dx,dy] of [[0,9],[14,2]]){
      c.strokeStyle='#2e2529';c.lineWidth=5;
      c.beginPath();c.moveTo(x+dx,y+dy+10);c.lineTo(x+101+dx,y+dy+31);c.lineTo(x+152+dx,y+dy+27);c.stroke();
      c.strokeStyle='#80634e';c.lineWidth=2;
      c.beginPath();c.moveTo(x+dx,y+dy+9);c.lineTo(x+101+dx,y+dy+29);c.lineTo(x+152+dx,y+dy+25);c.stroke();
      for(let i=0;i<5;i++){
        const bx=x+18+dx+i*17,by=y+dy+13+i*3;
        c.fillStyle='#a08664';c.fillRect(bx,by,3,1);
      }
    }
    c.fillStyle='#647771';
    for(let i=0;i<6;i++){
      const j=(Math.floor(p.roomTime/34)+i)%6;
      if(j<4)c.fillRect(x+82+i*9,y+56+i*2,5+j,1);
    }
  }
}
