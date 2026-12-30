import {TILE} from '../config';
import {isAuthoredGlacier} from '../world/expedition-glacier-heart';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

const at=(n:number)=>Math.round(n*TILE);

export const GLACIER_STONE_BRACES=[
  [25,34,28,32],[23,37,17,40],[47,42,55,44],[51,45,55,47],
  [49,48,55,51],[50,51,55,54],[50,54,55,56],[39,66,33,68],
  [52,75,54,78],[50,81,54,83],
  // Support the arrival flight at the sides. Nothing crosses the mouth x43–46.
  [46,87,54,89],[38,90,33,93],[39,93,33,95],[47,96,49,99],
] as const;

export const GLACIER_WALKWAY_MAST={x:33,cap:34,bank:46,treads:[37,39,40,43]} as const;

/** Baked behind both actors and the real rock; no geometry or extra light. */
export function expeditionPamirGlacierArchitecture(room:RoomDef){
  if(!isAuthoredGlacier(room))return undefined;
  const tile=(x:number,y:number)=>room.rows[y]?.[x];
  const stone=(x:number,y:number)=>tile(x,y)==='#';
  const sides=[[-1,34],[1,53]] as const;
  const coldFlutes=sides.flatMap(([out,x])=>[[65,74],[77,85],[89,98]].flatMap(([a,b],i)=>{
    const top=a!,bottom=b!;
    if(!Array.from({length:bottom-top+1},(_,j)=>top+j).every(y=>stone(x+out,y)&&!stone(x,y)))return [];
    return [{out,x,top,bottom,i}];
  }));
  const braces=GLACIER_STONE_BRACES.filter(([x,f,s,y])=>tile(x,f)==='='&&stone(s,y));
  const mast=GLACIER_WALKWAY_MAST;
  const mastTreads=mast.treads.filter(y=>tile(mast.x,y)==='=');
  const mountedMast=stone(mast.x,mast.cap)&&stone(mast.x,mast.bank)&&mastTreads.length>=2&&
    Array.from({length:mast.bank-mast.cap-1},(_,i)=>mast.cap+i+1).every(y=>tile(mast.x,y)==='.'||tile(mast.x,y)==='=');
  const northFloor=[6,7,8].every(x=>stone(x,11)&&tile(x,10)==='.');
  const recess=[33,37,42].every(x=>tile(x,11)==='='&&stone(x,15));
  return (c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    const rect=(color:string,x:number,y:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h);
    };
    const beam=(color:string,x0:number,y0:number,x1:number,y1:number,w=1)=>{
      c.fillStyle=color;line(c,x0,y0,x1,y1,w);
    };
    c.save();
    for(const {out,x,top,bottom,i} of coldFlutes){
      // Blue layers follow the actual walls and taper toward the open shaft.
      // They read as an old ice lining, not as a wall or foothold.
      const outer=at(x+(out>0?1:0));
      for(let y=at(top);y<at(bottom+1);y++){
        const k=y-at(top),span=8+i*2+Math.floor(3*Math.sin(k*.07+i))+(k%19<6?2:0);
        const start=out>0?outer-span:outer;
        rect('#263243',start,y,span,1);
        const stripe=out>0?outer-4:outer+2;
        rect(k%31<17?'#394859':'#344052',stripe,y,2,1);
        if(k%25<9)rect('#344456',out>0?start:outer+span-2,y,2,1);
      }
    }
    if(mountedMast){
      // Shared rear timber from the solid roof cap to the wolf-bank granite.
      // Four overlapping treads bear on it; the separate east flight
      // remains on side brackets and keeps its open edge readable.
      const x=at(mast.x+.5),cap=at(mast.cap+1)-2,bank=at(mast.bank);
      rect('#2c2a36',x-4,cap,9,bank-cap+1);
      rect('#514754',x-2,cap+6,2,bank-cap-13);
      rect('#3f3643',x+2,cap+7,2,bank-cap-16);
      rect('#42434f',x-8,cap,16,8);
      rect('#57545d',x-9,bank-5,18,6);
      for(const f of mastTreads){
        const y=at(f)+3;
        rect('#373542',x-10,y-2,20,6);
        rect('#625b67',x-8,y-1,16,1);
        rect('#79717a',x-5,y+1,2,2);rect('#79717a',x+4,y+1,2,2);
      }
    }
    for(const [x,f,s,y] of braces){
      const deck=at(x+.5),height=at(f),wall=at(s+(s<x?1:0)),socket=at(y+.45),d=wall<deck?-1:1;
      // A cantilever bracket ends exactly at the side granite it bolts into.
      // Neither the darker members nor the iron sockets are playable surfaces.
      rect('#302d38',deck-7,height+1,15,5);
      rect('#555264',deck-5,height+2,10,1);
      beam('#333240',deck,height+6,wall-d*2,socket,4);
      beam('#5a5362',deck,height+6,wall-d*2,socket,1);
      beam('#3c3947',deck+d*9,height+4,wall-d*2,socket-8,3);
      rect('#4b4d5a',wall-3,socket-9,6,13);
      rect('#737784',wall-2,socket-7,2,2);
      rect('#696b77',wall-2,socket,2,2);
    }
    if(recess){
      // Simple uninterrupted recessed stone, no lettering, glyph or bright trim
      // that would advertise the side shelf as significant from the upper walk.
      rect('#232a3b',at(32.7),at(11.2),at(10.4),at(3.85));
      rect('#252c3e',at(33.15),at(13.45),at(9.75),at(1.6));
      beam('#2d3547',at(33.2),at(14.45),at(38.8),at(14.1));
      beam('#283143',at(39.2),at(13.85),at(42.55),at(13.55));
    }
    if(northFloor){
      // Two grounded marks make the north overlook an observation, not a door clue.
      const x=at(7.7),f=at(11);
      rect('#333747',x-14,f-9,28,9);
      rect('#434955',x-11,f-13,22,5);
      beam('#727480',x-8,f-11,x-4,f-8);
      beam('#727480',x,f-11,x+4,f-8);
      rect('#282d39',x-14,f-2,28,2);
    }
    c.restore();
  };
}
