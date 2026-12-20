import { TILE } from '../../config';
import { fabricSailGust } from '../../world/expedition-fabric-sail';
import { Entity } from '../entity';
import type { Play } from '../play';

/** The mast is anchored to the launch ledge. The felt and its shadow
 * sample exactly the same wind as movement, not an independent animation. */
export class FabricSail extends Entity {
  constructor(tx: number, ty: number, private readonly part: 'mast'|'fold'|'lip') {

    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  override render(c: CanvasRenderingContext2D,p: Play,x: number,y: number): void {
    if(this.part==='fold'){
      for(let i=0;i<10*TILE;i++){
        const weave=Math.floor(i/8)%3;
        c.fillStyle=weave===0?'#805347':'#ad755a'; c.fillRect(x+i,y-4,1,4);
        if(i%10===4){c.fillStyle='#e0c0a0'; c.fillRect(x+i,y-4,2,1);}
      }
      for(const peg of [3,10*TILE-8]){
        c.fillStyle='#704d48'; c.fillRect(x+peg,y-10,4,11);
        c.fillStyle='#d1aa84'; c.fillRect(x+peg,y-10,1,4);
      }
      return;
    }
    if(this.part==='lip'){
      c.fillStyle='#4a4146'; c.fillRect(x+2,y-4,3*TILE-4,4);
      c.fillStyle='#ead0a3'; c.fillRect(x+2,y-4,3*TILE-4,1);
      for(const peg of [4,3*TILE-7]){c.fillStyle='#c18a61';c.fillRect(x+peg,y-6,3,5);}
      return;
    }
    const g = fabricSailGust(p.time), extent = Math.round(g * 83);
    const mast = x + 10;
    c.fillStyle = '#3a3440'; c.fillRect(mast-3,y-53,7,53);
    c.fillStyle = '#ac967f'; c.fillRect(mast-1,y-52,3,51);
    c.fillStyle = '#453c45'; c.fillRect(mast-6,y-4,13,4);
    c.fillStyle = '#ceb7a1'; c.fillRect(mast-6,y-46,12,2);
    const heel = Math.abs(extent);
    const sign = Math.sign(extent) || 1;
    c.fillStyle = '#26273581';
    c.beginPath(); c.moveTo(mast,y-1); c.lineTo(mast+extent,y-5);
    c.lineTo(mast+extent+sign*6,y-2); c.lineTo(mast,y); c.fill();
    for(let i=0;i<=heel+4;i++){
      const tx=mast+sign*i, sag=Math.floor(i*(.26+(.5-Math.abs(g))*.38));
      const fold=Math.floor(Math.sin(p.time/9-i*.25)*Math.min(3,i*.16));
      const ty=y-45+sag+fold;
      c.fillStyle=i%9<4?'#a65c43':'#bf805b'; c.fillRect(tx,ty,1,17);
      c.fillStyle='#ead0a3'; c.fillRect(tx,ty+2,1,2);
      c.fillStyle='#704b4a'; c.fillRect(tx,ty+14,1,2);
      if(i%7===3){c.fillStyle='#f3daba';c.fillRect(tx,ty+7,1,3);}
    }
  }
}
