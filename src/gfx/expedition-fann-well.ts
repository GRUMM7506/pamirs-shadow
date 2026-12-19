import { TILE } from '../config';
import { isAuthoredFannWell } from '../world/fann-well';
import { CELL_H, CELL_W, type RoomDef } from '../world/room';

type C=CanvasRenderingContext2D;
const t=TILE;
const buttress = (c:C,x:number,top:number,base:number) => {
  c.fillStyle='#2c2739';c.fillRect(x-7,top,16,base-top);
  c.fillStyle='#665665';c.fillRect(x-3,top,7,base-top);
  for (let y=top+5;y<base;y+=17) {
    c.fillStyle='#352d40';c.fillRect(x-5,y,11,2);
    c.fillStyle='#9b7f78';c.fillRect(x-4,y+2,2,1);
  }
};
function stratum(c:C,x:number,y:number,w:number,h:number,tone:string) {
  c.beginPath();
  c.moveTo(x,y+h);
  c.lineTo(x+w*.11,y+h*.31);
  c.lineTo(x+w*.35,y);
  c.lineTo(x+w*.58,y+h*.25);
  c.lineTo(x+w*.70,y+h*.19);
  c.lineTo(x+w*.86,y+h*.68);
  c.lineTo(x+w,y+h);
  c.closePath();
  c.fillStyle=tone;c.fill();
  c.fillStyle='#645578';
  for(let i=0;i<4;i++) c.fillRect(x+w*(.19+i*.109),y+h*(.55+(i%2)*.11),w*.10,1);
}

export function fannWellArchitecture(room:RoomDef) {
  if(!isAuthoredFannWell(room))return undefined;
  return(c:C):void=>{
    c.save();
    c.beginPath();
    for(let j=0;j<room.h;j++)for(let i=0;i<room.w;i++)
      if(room.footprint?.[j]?.[i]==='1')c.rect(i*CELL_W*t,j*CELL_H*t,CELL_W*t,CELL_H*t);
    c.clip();
    c.save();
    c.globalAlpha=.43;
    for(const [x,y,w,h,near] of [[2,3,13,8,false],[20,4,13,8,true],[43,1,18,9,false],[64,3,7,8,true],
      [76,11,13,13,false],[62,34,22,12,true],[38,36,16,12,false]] as const)
      stratum(c,x*t,y*t,w*t,h*t,near?'#443a53':'#342e47');
    c.restore();

    // Every timber ledge has an iron boot and can hang from an actual solid
    // ceiling; distant ropes are deliberately dimmer than the walkable boards.
    for(let y=1;y<room.rows.length;y++){
      const row=room.rows[y]!;
      for(let x=1;x<row.length-1;x++) {
        if(row[x]!=='=' || (row[x-1]==='=' && row[x+1]==='='))continue;
        let roof=y-1;
        while(roof>0 && room.rows[roof]?.[x]!=='#')roof--;
        const u=x*t+8,v=y*t;
        if(y-roof>2 && y-roof<15 && x>=65){
          c.fillStyle='#54475d';c.fillRect(u,roof*t+t,1,v-(roof+1)*t);
          c.fillStyle='#826771';c.fillRect(u-3,roof*t+t,7,2);
        }
        if (x<65) {
          // Short outriggers end at the real floor of the nook or runoff.
          let footing=y+1;
          while(footing<=y+4 && room.rows[footing]?.[x]!=='#')footing++;
          if(footing<=y+4) {
            c.fillStyle='#403549';c.fillRect(u-2,v+6,5,footing*t-v-6);
            c.fillStyle='#775d67';c.fillRect(u-1,v+8,1,footing*t-v-9);
            c.fillStyle='#635261';c.fillRect(u-5,footing*t-4,11,4);
          }
        }
        c.fillStyle='#3b3042';c.fillRect(u-6,v+2,12,7);
        c.fillStyle='#8c6d73';c.fillRect(u-5,v+3,9,3);
        c.fillStyle='#b18e80';c.fillRect(u-3,v+4,2,1);
      }
    }

    // The west props touch the actual low roof, not a freestanding doorway.
    for(const x of [3,8]) {
      const u=x*t;
      c.fillStyle='#393144';c.fillRect(u-3,3*t,6,2*t);
      c.fillStyle='#75616c';c.fillRect(u-7,3*t,14,3);c.fillRect(u-6,5*t-3,12,3);
      c.fillStyle='#a08078';c.fillRect(u-5,3*t+1,2,1);c.fillRect(u+4,3*t+1,2,1);
    }
    // The east shaft is a constructed well inside a natural rock fault.
    for(const [x,y,f] of [[3,5,11],[8,5,11],[67,8,21],[84,10,28],[67,27,42],[86,31,46]] as const)
      buttress(c,x*t,y*t,f*t);
    c.restore();
  };
}
