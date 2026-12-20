import { TILE } from '../config';
import { siphonApproachArchitecture } from './expedition-fann-siphon';
import { isAuthoredFannDrain } from '../world/fann-drain';
import { CELL_H, CELL_W, type RoomDef } from '../world/room';

type C=CanvasRenderingContext2D;
const t=TILE;

function footing(c:C,room:RoomDef,tx:number,y:number) {
  const x=tx*t+8,v=y*t;
  let roof=y-1;
  while(roof>0&&room.rows[roof]?.[tx]!=='#')roof--;
  if(y-roof>2&&y-roof<14) {
    c.fillStyle='#544963';
    c.fillRect(x,roof*t+t,1,v-(roof+1)*t);
    c.fillStyle='#887482';
    c.fillRect(x-4,roof*t+t,9,2);
  }
  c.fillStyle='#372c41';c.fillRect(x-6,v+2,12,6);
  c.fillStyle='#846973';c.fillRect(x-5,v+3,10,3);
  c.fillStyle='#b39183';c.fillRect(x-3,v+4,2,1);
}

function wetStone(c:C,x:number,y:number,w:number,h:number,seed:number) {
  c.beginPath();
  c.moveTo(x,y+h);
  c.lineTo(x+w*.07,y+h*.24);
  c.lineTo(x+w*.38,y);
  c.lineTo(x+w*.71,y+h*.18);
  c.lineTo(x+w,y+h);
  c.closePath();
  c.fillStyle=seed%2?'#3b334d':'#493e56';c.fill();
  for(let i=0;i<6;i++) {
    const u=x+w*.13+i*w*.122;
    const v=y+h*.34+(i*2.4+seed)%5*3;
    c.fillStyle=i%3===0?'#74617e':'#5a4c67';
    c.fillRect(u,v,3+i%3,1);
  }
}

export function fannDrainArchitecture(room:RoomDef) {
  if(!isAuthoredFannDrain(room))return undefined;
  return(c:C):void=>{
    c.save();
    c.beginPath();
    for(let j=0;j<room.h;j++)for(let i=0;i<room.w;i++)
      if(room.footprint?.[j]?.[i]==='1')c.rect(i*CELL_W*t,j*CELL_H*t,CELL_W*t,CELL_H*t);
    c.clip();
    c.save();c.globalAlpha=.43;
    for(const [x,y,w,h] of [[2,2,13,8],[20,1,14,8],[33,6,18,10],[34,17,20,14],[30,36,23,10],[48,29,11,15]] as const)
      wetStone(c,x*t,y*t,w*t,h*t,w+y);
    c.restore();

    for(let y=1;y<room.rows.length;y++){
      const row=room.rows[y]!;
      for(let x=1;x<row.length-1;x++)
        if(row[x]==='='&&(row[x-1]!=='='||row[x+1]!=='='))footing(c,room,x,y);
    }

    // The dry bank is picked out by anchored bands of pale mineral, not
    // a floating collectable, pointer, or painted doorway.
    for(let y=5;y<room.rows.length-1;y++) {
      const row=room.rows[y]!,below=room.rows[y+1]!;
      for(let x=1;x<row.length-2;x++) {
        if(row[x]!=='~'||row[x-1]==='~'||room.rows[y-1]?.[x]==='~')continue;
        if(row[x+1]!=='~'||below[x]!=='~')continue;
        for(const u of [x-1,x+2]) {
          const xx=u*t,yy=y*t-9;
          c.fillStyle='#70627b';c.fillRect(xx+4,yy+2,6,1);
          c.fillStyle='#ac9290';c.fillRect(xx+6,yy,3,1);
        }
      }
    }
    siphonApproachArchitecture(room,c);
    c.restore();
  };
}
