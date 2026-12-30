import {TILE} from '../config';
import {CAMP_REST,isAuthoredRestCamp} from '../world/pamir-camp-rest';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

const at=(n:number)=>Math.round(n*TILE);
export const CAMP_SHELTER_LADDERS=[
  {x:12,foot:38,treads:[29,32,35]},
  {x:27,foot:38,treads:[32,35]},
] as const;
export const CAMP_LOWER_BRACES=[
  {x:18,deck:40,socket:20,rock:39},
  {x:16,deck:42,socket:19,rock:45},
] as const;
export const CAMP_ROOF_BRACES=[
  {x:13,deck:2,socket:9,rock:3},{x:17,deck:5,socket:20,rock:6},
  {x:10,deck:8,socket:6,rock:9},{x:18,deck:11,socket:23,rock:12},
  {x:10,deck:14,socket:6,rock:15},
] as const;

export function drawCampSamovar(c:CanvasRenderingContext2D,cx:number,floor:number,time:number):void {
  const px=(color:string,x:number,y:number,w:number,h:number)=>{
    c.fillStyle=color;c.fillRect(Math.round(cx+x),Math.round(floor+y),w,h);
  };
  // Compact low bench; the shelf above stays clear of this foreground sprite.
  px('#302b35',-36,-2,72,2);px('#69534c',-33,-4,65,2);
  px('#493940',-32,-10,64,5);px('#b17360',-33,-11,66,2);
  px('#544049',-29,-6,5,6);px('#544049',23,-6,5,6);
  for(const x of [-7,3]){px('#88706c',x,-15,6,4);px('#ceb1a6',x,-15,5,1);}
  px('#45343c',11,-13,23,2);px('#795045',12,-15,21,3);
  px('#693c39',15,-24,16,10);px('#b66e46',16,-25,14,10);
  px('#d69660',18,-25,8,9);px('#f0b679',19,-23,2,6);
  px('#e6ab67',15,-25,16,2);px('#8e5e4a',18,-28,11,3);
  px('#d4935e',19,-29,7,2);px('#533e42',23,-31,3,2);
  px('#c8895b',28,-21,8,2);px('#78574b',34,-20,2,3);
  px('#9d6046',12,-22,3,5);
  for(let i=0;i<3;i++){
    const phase=(time*.48+i*13)%39;
    const x=22+Math.sin(phase*.16+i)*1.5;
    px(phase<20?'#d8d2c8':'#9a9195',x,-32-phase*.27,phase>19?2:1,1);
  }
}


/** The back of the shelter, never a collider and never visible at the old west seal. */
export function expeditionPamirCampArchitecture(room:RoomDef){
  if(!isAuthoredRestCamp(room))return undefined;
  const floor=CAMP_REST.samovar.y+1;
  const footing=(x:number)=>room.rows[floor]?.[x]==='#';
  const back=[12,27] as const;
  const posts=back.filter(footing);
  const quietFloor=posts.length===2&&room.rows[floor-1]?.[CAMP_REST.samovar.x]==='.';
  const table=footing(CAMP_REST.bolo.x)&&room.rows[floor-1]?.[CAMP_REST.bolo.x]==='.';
  const ladders=CAMP_SHELTER_LADDERS.flatMap(a=>{
    const mounted=a.treads.filter(f=>room.rows[f]?.[a.x]==='=');
    return room.rows[a.foot]?.[a.x]==='#'&&mounted.length>=2?[{...a,mounted}]:[];
  });
  const braces=[...CAMP_LOWER_BRACES,...CAMP_ROOF_BRACES].filter(a=>room.rows[a.deck]?.[a.x]==='='&&room.rows[a.rock]?.[a.socket]==='#');
  return (c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    const rect=(color:string,x:number,y:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h);
    };
    const seam=(color:string,x0:number,y0:number,x1:number,y1:number,w=1)=>{
      c.fillStyle=color;line(c,x0,y0,x1,y1,w);
    };
    const y=at(floor);
    c.save();
    if(quietFloor){
      // Inner windbreak recess and hand-sewn shelter on actual stone jambs.
      const l=at(12.45),r=at(27.5);
      rect('#262734',l,y-80,r-l,80);
      rect('#32313a',l+5,y-63,r-l-10,60);
      for(let px=l+14;px<r-6;px+=16){
        rect('#39363c',px,y-62,1,57);
        rect('#2b2a32',px+1,y-62,2,57);
      }
      for(let px=l;px<=r;px++){
        const d=Math.abs(px-(l+r)/2),pitch=Math.round(d*.12);
        rect('#463b42',px,y-89+pitch,1,11);
        rect('#7d655c',px,y-88+pitch,1,1);
        if(px%11<4)rect('#66535a',px,y-85+pitch,1,5);
      }
      rect('#4b4147',l-3,y-74,r-l+6,7);
      rect('#74686b',l,y-74,r-l,1);
      for(const [i,tx] of posts.entries()){
        const x=at(tx+.5),d=i===0?1:-1;
        rect('#4d4144',x-4,y-74,9,74);
        rect('#8a7169',x-3,y-71,2,66);
        seam('#5a4c50',x,y-54,x+d*20,y-72,4);
        rect('#65606b',x-7,y-5,15,5);
        rect('#8e8180',x-6,y-5,13,1);
      }
      // Old felt at the dry feet; no gold edge, no in-world pointer.
      rect('#50464d',l+25,y-4,r-l-50,4);
      for(let px=l+27;px<r-25;px+=8)rect('#745652',px,y-4,3,1);
    }
    for(const a of ladders){
      const x=at(a.x+.5),y0=at(a.mounted[0]!)+2,bottom=at(a.foot);
      // Narrow rear tie of the actual upper boards into the shelter foot.
      rect('#3d3845',x-3,y0,6,bottom-y0);
      rect('#65545b',x-2,y0+2,1,bottom-y0-5);
      for(const f of a.mounted){
        const y=at(f)+3;
        rect('#514651',x-8,y-1,16,5);
        rect('#7e6e73',x-6,y,12,1);
      }
    }
    for(const a of braces){
      const x=at(a.x+.5),y=at(a.deck)+5,sx=at(a.socket),sy=at(a.rock+.48);
      // The cold knees are in the background and end in solid rock, not in air.
      seam('#3c3746',x,y,sx,sy,5);
      seam('#655661',x,y,sx,sy,1);
      rect('#514751',x-6,y-3,12,5);
      rect('#555463',sx-2,sy-4,5,9);
    }
    if(table){
      // The cartographer's low board is visibly supported, not a new platform.
      const x=at(CAMP_REST.bolo.x+.5);
      rect('#544750',x-16,y-11,32,4);
      rect('#927a70',x-16,y-11,32,1);
      rect('#423a43',x-12,y-7,4,7);rect('#423a43',x+8,y-7,4,7);
      rect('#978375',x-10,y-12,15,1);
      rect('#5c4c52',x+7,y-14,4,3);
    }
    c.restore();
  };
}
