import {TILE} from '../../config';
import {Entity} from '../entity';
import type {Play} from '../play';

/** Cold, unlit roadside wreck. All pixels terminate on the authored road bed. */
export class PamirRoadTruck extends Entity {
  constructor(tx:number,ty:number){
    super();
    this.x=tx*TILE-20;this.y=(ty+1)*TILE-22;this.w=51;this.h=22;
  }

  override render(c:CanvasRenderingContext2D,_p:Play,x:number,y:number):void {
    const px=(color:string,dx:number,dy:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(Math.round(x+dx),Math.round(y+dy),w,h);
    };
    // Load bed, wheelbase and driver side; the doorway is a dark empty aperture.
    px('#24283b',1,20,49,2);
    px('#303247',3,15,45,4);
    px('#383946',2,10,23,6);
    px('#76747c',1,9,25,2);
    px('#aeaaa9',1,9,20,1);
    px('#58505a',25,6,14,11);
    px('#514b58',28,2,12,5);
    px('#88828b',29,2,10,1);
    px('#6a7787',31,4,7,4);
    px('#bed2db',32,4,5,1);
    px('#242936',27,8,9,7);
    px('#737079',26,8,1,8);
    px('#a28782',35,8,2,7);
    px('#816364',37,8,10,8);
    px('#b69b90',39,8,8,1);
    px('#565461',47,11,3,5);
    px('#a1968a',47,12,2,2);
    for(const dx of [8,37]){
      px('#232837',dx,15,8,7);
      px('#373b50',dx+1,16,6,5);
      px('#92919b',dx+3,17,2,3);
    }
    px('#9b9ca7',3,19,5,1);px('#888995',21,20,13,1);px('#9b9ca7',46,19,4,1);
  }
}
