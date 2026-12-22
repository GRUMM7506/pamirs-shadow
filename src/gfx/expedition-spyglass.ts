import { TILE } from '../config';
import { isAuthoredBeachOverlook } from '../world/expedition-beach-overlook';
import type { RoomDef } from '../world/room';
import { isAuthoredSpy, SPY_LAYOUT } from '../world/spy-route';
import { line } from './bossfx';
import type { SceneGlow } from './scenery';

type Paint = (c: CanvasRenderingContext2D, lights: SceneGlow[]) => void;
const ink='#172c31', bronze='#63776c', salt='#98a18a', wood='#725e49';

function bridge(c:CanvasRenderingContext2D,r:RoomDef):void {
  const [left,right,f]=SPY_LAYOUT.bridge;
  if(r.rows[f]?.[left-1]!=='#'||r.rows[f]?.[right+1]!=='#'||
    !Array.from({length:right-left+1},(_,i)=>r.rows[f]?.[left+i]).every(cell=>cell==='='))return;
  const y=f*TILE;
  // Short rear brackets bolt into the two existing shoulders; neither
  // projects through the dry catch or pretends to be another platform.
  for(const [edge,dir] of [[left,1],[right+1,-1]] as const){
    const x=edge*TILE+Math.min(0,dir*9);
    c.fillStyle=ink;c.fillRect(x,y-2,9,9);
    c.fillStyle=bronze;c.fillRect(x+1,y,7,6);
    c.fillStyle=salt;c.fillRect(x+(dir===1?2:5),y+3,2,2);
    c.fillStyle=wood;c.fillRect(x+(dir===1?7:-5),y,7,3);
  }
}

function footing(c:CanvasRenderingContext2D,r:RoomDef):void {
  const x=SPY_LAYOUT.lens[0]-3, floor=SPY_LAYOUT.lensFloor[2];
  if(r.rows[floor]?.[x]!=='#'||r.rows[floor-1]?.[x]!=='.')return;
  // A narrow worn base, grounded to the actual floor, without
  // duplicating the interactive lens stand or indicating the solution.
  const u=x*TILE,v=floor*TILE;
  c.fillStyle=ink;c.fillRect(u+1,v-3,13,3);
  c.fillStyle=bronze;c.fillRect(u+3,v-2,8,2);
  c.fillStyle=salt;c.fillRect(u+4,v-2,2,1);
}

export function lakeSpyglassArchitecture(r:RoomDef):Paint|undefined {
  if(r.zone!=='lake'||!isAuthoredSpy(r))return undefined;
  return c=>{c.save();bridge(c,r);footing(c,r);c.restore();};
}

export function beachSpyApronArchitecture(r:RoomDef,existing:Paint):Paint {
  const [l,rr,f]=SPY_LAYOUT.beach.step;
  const [face,top,bottom]=SPY_LAYOUT.beach.beach;
  const floor=bottom+1;
  if(!isAuthoredBeachOverlook(r)||r.rows[top]?.[face]!=='.'||
    ![l,rr].every(x=>r.rows[f]?.[x]==='='&&r.rows[f+1]?.[x]==='.'&&r.rows[floor]?.[x]==='#'))return existing;
  return (c,lights)=>{
    existing(c,lights);
    const y=f*TILE+5, end=floor*TILE;
    c.save();
    // Two slim rear braces seat the board on actual rock without making
    // a new wall in the low lane or altering the old shafts either side.
    for(const [x,dir] of [[l,1],[rr,-1]] as const){
      const bolt=x*TILE+(dir===1?6:9), toe=bolt+dir*10;
      c.fillStyle=ink;line(c,bolt,y,toe,end-5,5);
      c.fillStyle=bronze;line(c,bolt,y,toe,end-5,2);
      c.fillStyle=ink;c.fillRect(toe-5,end-5,10,5);
      c.fillStyle=bronze;c.fillRect(toe-4,end-4,8,3);
      c.fillStyle=salt;c.fillRect(toe-1,end-4,2,1);
    }
    c.restore();
  };
}
