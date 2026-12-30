import { TILE } from '../config';
import { isAuthoredWaterlineRock, WATERLINE_ROCK_LAYOUT } from '../world/expedition-waterline-rock';
import type { RoomDef } from '../world/room';

export function waterlineRockArchitecture(room:RoomDef):((c:CanvasRenderingContext2D)=>void)|undefined {
  if(!isAuthoredWaterlineRock(room))return undefined;
  return c=>{
    const [l,y,r]=WATERLINE_ROCK_LAYOUT.oldLine;
    const ty=y*TILE;
    // An old continuous deposit is above the actual level: dry chalk and dark
    // residue, not a neon arrow or a platform the player could try to land on.
    c.fillStyle='#243942';c.fillRect(l*TILE,ty,(r-l)*TILE,3);
    for(let x=l;x<r;x++){
      const start=x*TILE+(x*13%7);
      c.fillStyle=x%4===0?'#68918e':'#496966';
      c.fillRect(start,ty-2+(x%3===0?1:0),4+(x*7%8),1);
    }
    const x=59*TILE,y0=24*TILE;
    c.fillStyle='#203543';c.fillRect(x,y0,66,84);
    c.fillStyle='#44636a';c.fillRect(x+4,y0+15,58,6);c.fillRect(x+4,y0+68,58,6);
    c.fillStyle='#102832';c.fillRect(x+13,y0+23,16,43);c.fillRect(x+37,y0+23,16,43);
    c.fillStyle='#3a565c';c.fillRect(x+31,y0+21,4,50);
    c.fillStyle='#637b73';c.fillRect(x+7,ty-1,53,2);
  };
}
