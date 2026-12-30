/** Render-only wayfinding for the large Expedition gorge rooms.
 * The existing moving-platform state is the sole clock. Thin vertical rails
 * and real stone-backed brackets never invent a walking surface or a gate. */
import { TILE } from '../config';
import type { RoomDef } from '../world/room';

type Box = (x:number,y:number,w:number,h:number,color:string)=>void;
type Rail = Readonly<{x:number;y:number;w:number;dy:number;period:number}>;
const TRACKS: Readonly<Record<string,readonly Rail[]>> = {
  v_road_transfer:[{x:10,y:25,w:4,dy:-15,period:320}],
  v_flume:[{x:9,y:57,w:8,dy:-52,period:510},{x:66,y:113,w:8,dy:-51,period:520}],
  v_brake:[{x:47,y:64,w:4,dy:-33,period:400}],
  v_low:[{x:35,y:61,w:8,dy:-47,period:490},{x:46,y:112,w:8,dy:-47,period:510}],
};
const TILE_AT=(room:RoomDef,x:number,y:number)=>room.rows[y]?.[x];
const EMPTY=(r:RoomDef,x:number,y:number)=>TILE_AT(r,x,y)==='.';
/** Only the authored vertical car: a relocated custom platform is not decorated
 * as if the original route and stations still existed. */
function clearShaft(room:RoomDef,a:Rail):boolean{
  for(let y=a.y+a.dy;y<=a.y;y++)
    for(let x=a.x;x<a.x+a.w;x++)if(!EMPTY(room,x,y))return false;
  return true;
}
export function varzobLiftTracks(room:RoomDef): readonly Rail[] {
  if(room.zone!=='varzob')return [];
  return (TRACKS[room.id]??[]).filter(a=>room.ents?.some(e=>e.type==='platform'&&e.suspended===true&&
    e.x===a.x&&e.y===a.y&&e.w===a.w&&e.dy===a.dy&&e.period===a.period&&(e.dx??0)===0)&&
    clearShaft(room,a));
}
export function varzobLiftTrack(room:RoomDef,ox:number,oy:number,w:number,dy:number,period:number):Rail|undefined {
  return varzobLiftTracks(room).find(a=>a.x*TILE===ox&&a.y*TILE===oy&&a.w*TILE===w&&a.dy===dy&&a.period===period);
}
export const ROAD_DOCK={x:18,y:28,markX:19} as const;
/** The pole at the tested boarding edge is not a new platform or action. */
export function varzobRoadDock(room:RoomDef):boolean {
  return room.id==='v_road_transfer'&&varzobLiftTracks(room).length===1&&
    TILE_AT(room,ROAD_DOCK.x,ROAD_DOCK.y)==='#'&&TILE_AT(room,ROAD_DOCK.markX,ROAD_DOCK.y)==='#'&&
    EMPTY(room,ROAD_DOCK.markX,ROAD_DOCK.y-1)&&
    EMPTY(room,ROAD_DOCK.x-1,ROAD_DOCK.y-1)&&EMPTY(room,ROAD_DOCK.x,ROAD_DOCK.y-1);
}

/** Baked once into the existing back layer. Vertical stops are local fittings,
 * not broad horizontal bars that might imply an invisible platform. */
export function paintVarzobLiftRails(room:RoomDef,box:Box):void {
  for(const a of varzobLiftTracks(room)){
    const top=a.y+a.dy,low=a.y;
    for(const [col,edge,side] of [[a.x,a.x*TILE+7,-1],[a.x+a.w-1,(a.x+a.w)*TILE-8,1]] as const){
      for(let row=top-1;row<=low;row++){
        if(!EMPTY(room,col,row))continue;
        const y=row*TILE;
        box(edge-2,y,5,TILE,'#29353d');
        box(edge,y,1,TILE,'#71888a');
        box(edge+1,y,1,TILE,'#475a60');
        // Rivets in a REAL wall rather than bars suspended in thin air.
        if(row%5===0&&TILE_AT(room,col+side,row)==='#'){
          box(side<0?col*TILE:edge-2,y+7,side<0?9:10,4,'#3d4148');
          box(edge-1,y+8,3,2,'#ac8b63');
        }
      }
      for(const row of [top,low])if(EMPTY(room,col,row)){
        const y=row*TILE;
        box(edge-4,y-7,8,16,'#24333b');
        box(edge-3,y-5,6,12,'#657778');
        box(edge-2,y-4,4,3,'#d6a66b');
        box(edge-2,y+3,4,3,'#b68c5e');
      }
    }
  }
  if(varzobRoadDock(room)){
    const x=ROAD_DOCK.markX*TILE+9,y=ROAD_DOCK.y*TILE;
    // The small brass yardmark is rooted on the real dry edge. No painted
    // stepping stone is placed in the pit itself.
    box(x-3,y-30,6,30,'#31383d');
    box(x-1,y-30,2,30,'#896f53');
    box(x-7,y-29,14,11,'#202b33');
    box(x-6,y-28,12,9,'#516367');
    for(let i=0;i<4;i++)box(x-5+i,y-24-i,2,2,'#e0b379');
    for(let i=0;i<4;i++)box(x-5+i,y-24+i,2,2,'#e0b379');
    box(x+1,y-24,5,2,'#e0b379');
    box(x-5,y-3,10,3,'#63574a');
  }
}

/** Indicates *current direction and proximity to the lowest stop*, not a
 * promise that any input will make the jump. No new timer or state. */
export function lowApproach(oy:number,y:number,dy:number):boolean{
  return dy>=0&&y<=oy&&oy-y<=TILE*1.25;
}

const SCAFFOLDS: Readonly<Record<string,readonly [number,number]>>={
  v_river:[3,3],v_gorge:[1,3],v_falls:[2,4],v_spray:[2,2],v_wall:[2,4],
  v_upper_beacon:[3,4],v_top:[2,4],v_eagle:[3,3],v_vane:[2,6],
};
/** Reuse real row spans. Wall-backed decks gain short contrasting brackets;
 * freely suspended decks get two distinct natural suspension treatments.
 * All marks are behind the existing unchanged platform top. */
export function paintVarzobSpanSupport(room:RoomDef,row:number,l:number,r:number,box:Box):boolean{
  const size=SCAFFOLDS[room.id];
  if(room.zone!=='varzob'||!size||room.w!==size[0]||room.h!==size[1]||
    row<=0||row>=room.rows.length-1||r<=l||
    room.rows[row]?.slice(l,r+1)!=='='.repeat(r-l+1))return false;
  const left=l*TILE,right=(r+1)*TILE,y=row*TILE;
  for(const side of [-1,1]){
    const col=side<0?l:r,edge=side<0?left:right,
      wall=TILE_AT(room,col+side,row+1)==='#';
    if(wall){
      // Bolt the end where the actual deck meets real side rock. The short
      // tapered support underneath is plainly not another flat landing.
      box(side<0?edge:edge-7,y+6,7,16,'#36383d');
      box(side<0?edge:edge-5,y+7,5,14,'#656966');
      for(let i=0;i<10;i++)box(edge-side*(15-i),y+9+i,2,3,i%3?'#775f49':'#9c896d');
      box(side<0?edge+1:edge-3,y+15,3,3,'#c5a47b');
    }else{
      const x=side<0?left+9:right-11;
      // Use the actual rope column, not the deck edge's neighboring stone.
      const ax=Math.floor(x/TILE);let anchor=row-1;
      while(anchor>0&&!['#','='].includes(TILE_AT(room,ax,anchor)??''))anchor--;
      const top=anchor*TILE;
      const iron=(Math.floor(row/3)+Math.floor(l/4))%3===1;
      box(x-1,top,3,y-top+14,iron?'#26363c':'#363336');
      box(x,top+1,1,y-top+13,iron?'#769093':'#887361');
      if(iron){
        for(let j=top+8;j<y;j+=28)box(x-2,j,5,2,'#4e6266');
        box(x-4,y+8,9,8,'#404b50');
        box(x-2,y+9,5,2,'#a5b1a2');
      }else{
        for(let i=0;i<12;i++)box(x-side*i,y+22-i,2,3,'#674c39');
        box(x-3,y+12,7,6,'#473e3c');
        box(x-1,y+13,3,3,'#a98a64');
      }
    }
  }
  return true;
}
