import {TILE} from '../config';
import {isAuthoredPamirRoad} from '../world/pamir-road-letter';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Point=readonly [number,number];
const t=(n:number)=>Math.round(n*TILE);

/** Baked midground only; the snow-topped foreground remains the collision silhouette. */
export function expeditionPamirRoadArchitecture(room:RoomDef) {
  if(!isAuthoredPamirRoad(room))return undefined;
  const solid=(x:number,y:number)=>room.rows[y]?.[x]==='#';
  const trestle=[46,48].every(x=>solid(x,21)&&solid(x,27)&&
    [22,23,24,25,26].every(y=>room.rows[y]?.[x]==='.'));
  const recess=[43,44].every(x=>[29,30,31].every(y=>room.rows[y]?.[x]==='?'))&&
    [45,50,55,58].every(x=>solid(x,27)&&solid(x,32));
  return (c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    const rect=(color:string,l:number,y:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(l,y,w,h);
    };
    const facet=(color:string,points:readonly Point[])=>{
      c.fillStyle=color;c.beginPath();c.moveTo(t(points[0]![0]),t(points[0]![1]));
      for(const [x,y] of points.slice(1))c.lineTo(t(x),t(y));
      c.closePath();c.fill();
    };
    c.save();
    if(recess){
      // A continuous recessed mountain plane, extended behind both the false
      // jamb and the genuine surrounding tilework. No outline at the seam.
      rect('#161e2d',t(44),t(27),t(15.25),t(5.25));
      rect('#161e2d',t(43),t(29),TILE,t(3.25));
      facet('#202a3b',[[43,30.95],[46.6,30.45],[48.3,30.75],[51.8,30.3],[54.9,30.5],[57.5,29.85],[59.25,30.15],[59.25,32.25],[43,32.25]]);
      facet('#1b2434',[[44,27],[59.25,27],[59.25,28.65],[56.2,28.55],[54,28.9],[51,28.65],[48.3,29],[46.2,28.75],[44,29.15]]);
      facet('#253043',[[44,32],[46.1,31.45],[48.2,31.58],[49.6,31.28],[53.5,31.57],[56.4,31.2],[59.25,31.42],[59.25,32.25],[44,32.25]]);
      // Broken bedding planes are matte and broad, never a locational glint.
      for(const [x,y,w] of [[45.8,30.22,12],[49.4,29.43,17],[51.6,31.10,13],[55.1,29.6,18],[57.0,31.55,14]] as const){
        rect('#202939',t(x),t(y),w,1);
        rect('#1b2431',t(x)+3,t(y)+1,w-4,1);
      }
    }
    if(trestle){
      // Heavy cold-tinted timber, socketed into the stone underside and
      // bearing on the lower granite shelf. The open space remains walkable.
      const a=t(46.15),b=t(48.45),top=t(22)-5,base=t(27);
      rect('#272731',a-7,top-3,b-a+18,10);
      rect('#524952',a-7,top+3,b-a+18,2);
      const beam=(color:string,x0:number,y0:number,x1:number,y1:number,w:number)=>{
        c.fillStyle=color;line(c,x0,y0,x1,y1,w);
      };
      beam('#302d3a',a+3,top+12,b-1,base-13,5);
      beam('#302d3a',b+1,top+15,a-2,base-11,5);
      beam('#514650',a+4,top+12,b,base-13,1);
      beam('#514650',b+2,top+15,a-1,base-11,1);
      for(const x of [a,b]){
        rect('#292730',x-3,top,9,base-top+1);
        rect('#60535a',x-2,top+8,2,base-top-13);
        rect('#3d3540',x+3,top+9,2,base-top-15);
        rect('#292f3c',x-6,top+5,15,6);
        rect('#626774',x-6,top+5,15,1);
        rect('#424451',x-7,base-5,17,6);
        rect('#565765',x-5,base-5,13,1);
        rect('#756f6e',x,top+8,2,2);
      }
    }
    c.restore();
  };
}
