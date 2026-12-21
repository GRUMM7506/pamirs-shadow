import {TILE} from '../config';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

const TILE_PX=(n:number)=>Math.round(n*TILE);

export const PAMIR_ICE_ART={
  practice:{y:45,firstIce:24,lastIce:35,westPost:23,eastPost:40},
  braces:[
    {beam:42,feet:45,posts:[45,53]},
    {beam:47,feet:49,posts:[36,39]},
    {beam:27,feet:30,posts:[80,90]},
  ],
} as const;

function isIceArtRoom(room:RoomDef):boolean {
  return room.id==='p_ice'&&room.x===7&&room.y===0&&room.w===5&&room.h===4&&
    room.footprint?.join('/')==='01100/00111/11100/01100';
}

/** Cold, non-colliding survey timber; never changes where a player can stand. */
export function expeditionPamirIceArchitecture(room:RoomDef){
  if(!isIceArtRoom(room))return undefined;
  const tile=(x:number,y:number)=>room.rows[y]?.[x];
  const a=PAMIR_ICE_ART.practice;
  const genuinelySlippery=tile(a.firstIce,a.y)==='I'&&tile(a.lastIce,a.y)==='I'&&
    Array.from({length:a.lastIce-a.firstIce+1},(_,i)=>a.firstIce+i).every(x=>tile(x,a.y)==='I'&&tile(x,a.y-1)==='.');
  const exitFall=tile(a.eastPost-1,a.y)==='.'&&tile(a.eastPost-2,a.y)==='.';
  const landings=PAMIR_ICE_ART.braces.map(a=>({...a,active:a.posts.filter(x=>
    tile(x,a.beam)==='='&&tile(x,a.feet)==='#'&&
    Array.from({length:a.feet-a.beam-1},(_,i)=>a.beam+1+i).every(y=>tile(x,y)==='.')
  )}));
  return (c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    const rect=(color:string,x:number,y:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h);
    };
    const brace=(color:string,x:number,y:number,k:number,z:number,w:number)=>{
      c.fillStyle=color;line(c,x,y,k,z,w);
    };
    c.save();
    for(const a of landings){
      const cap=TILE_PX(a.beam)+3,foot=TILE_PX(a.feet);
      for(const tile of a.active){
        const x=TILE_PX(tile+.5),d=tile===a.posts[0]?1:-1;
        // Brackets overlap the real one-way tread, and the shoes finish on dry stone.
        rect('#33333d',x-4,cap,9,foot-cap);
        rect('#645759',x-3,cap+5,2,foot-cap-8);
        rect('#4b424b',x+2,cap+7,2,foot-cap-9);
        brace('#34343f',x-1,foot-9,x+d*10,cap+4,4);
        brace('#5a515b',x,foot-9,x+d*10+1,cap+4,1);
        rect('#393b49',x-7,cap,15,5);
        rect('#797786',x-6,cap+1,12,1);
        rect('#5b5660',x-6,foot-4,13,4);
      }
    }
    if(genuinelySlippery)for(const x of [a.westPost,...(exitFall?[a.eastPost]:[])]){
      if(tile(x,a.y)!=='#'||tile(x,a.y-1)!=='.')continue;
      // Two blunt scarlet-painted bands are survey markers, not a new footing or waypoint.
      const tx=TILE_PX(x+.5),y=TILE_PX(a.y);
      rect('#32303c',tx-3,y-19,6,19);
      rect('#817175',tx-3,y-17,1,14);
      rect('#90676b',tx-3,y-14,6,3);
      rect('#b76660',tx-3,y-14,5,1);
      rect('#90676b',tx-3,y-8,6,2);
      rect('#b0a3a4',tx-2,y-19,3,1);
      rect('#514e5a',tx-5,y-3,10,3);
    }
    c.restore();
  };
}
