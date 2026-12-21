import {TILE} from '../config';
import {isAuthoredObservatoryShutter,OBSERVATORY_SHUTTER_LAYOUT as L} from '../world/observatory-shutter-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

const at=(tile:number)=>Math.round(tile*TILE);
export const GALLERY_MOUNTS=[
  [28,27,28,28],[45,22,47,23],[50,18,49,21],[55,15,60,16],[58,12,61,13],[63,11,63,13],
] as const;
const SHELTER_POSTS=[36,41] as const;
export const VANE_APRON_TIE={treadX:51,treadY:18,stoneX:51,stoneY:21} as const;

/** Rear timber and knees: only where the real floor, roof or stone sockets support them. */
export function expeditionObservatoryShutterArchitecture(room:RoomDef){
  if(!isAuthoredObservatoryShutter(room))return undefined;
  const tile=(x:number,y:number)=>room.rows[y]?.[x];
  const floor=L.station[1]+1;
  const shelter=SHELTER_POSTS.every(x=>tile(x,18)==='#'&&tile(x,floor)==='#'&&tile(x,floor-1)==='.');
  const mounts=GALLERY_MOUNTS.filter(([x,f,socket,rock])=>tile(x,f)==='='&&tile(socket,rock)==='#');
  const rail=Array.from({length:7},(_,i)=>66+i).every(x=>tile(x,11)==='#'&&tile(x,10)==='.');
  const tie=VANE_APRON_TIE;
  const apronTie=tile(tie.treadX,tie.treadY)==='='&&tile(tie.stoneX,tie.stoneY)==='#';
  const [vx,vf]=L.vane;
  const mast=tile(vx,vf)==='#'&&tile(vx,vf-1)==='.';
  return(c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    const rect=(color:string,x:number,y:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h);
    };
    const seam=(color:string,x:number,y:number,v:number,w:number,thick=1)=>{
      c.fillStyle=color;line(c,x,y,v,w,thick);
    };
    c.save();
    if(shelter){
      const l=at(36.5),r=at(41.5),cap=at(19),f=at(floor);
      // Read as the back of the work platform, not a foreground barrier.
      rect('#282630',l,cap,r-l,f-cap);
      for(let x=l+4;x<r;x+=12){
        rect('#373037',x,cap+6,8,f-cap-10);
        rect('#44363a',x+7,cap+8,1,f-cap-14);
      }
      rect('#554044',l-4,cap+3,r-l+8,7);
      rect('#78564f',l-4,cap+3,r-l+8,1);
      for(const x of [l,r]){
        rect('#4b3b40',x-4,cap,8,f-cap);
        rect('#77584d',x-3,cap+2,1,f-cap-3);
        rect('#66545a',x-7,f-5,14,5);
        rect('#9a7963',x-1,cap+8,2,2);
      }
      seam('#644b4b',l,cap+22,l+20,cap+6,4);
      seam('#624d4f',r,cap+22,r-20,cap+6,4);
    }
    for(const [x,f,socket,rock] of mounts){
      const ax=at(x+.5),ay=at(f)+4;
      const bx=at(socket+(socket<x?1:.25)),by=at(rock+.24);
      seam('#3c303b',ax,ay,bx,by,5);
      seam('#674c4d',ax,ay,bx,by);
      rect('#6b574f',ax-5,ay-2,10,3);
      rect('#776565',bx-2,by-2,4,4);
    }
    if(apronTie){
      const x=at(tie.treadX+.45),y=at(tie.treadY)+5,f=at(tie.stoneY);
      // Readable timber directly carries the outer tread to the stone apron.
      rect('#4c3b43',x-3,y,7,f-y);
      rect('#926d63',x-2,y,1,f-y-3);
      rect('#7a5954',x-8,y-1,16,5);
      rect('#6d5860',x-7,f-4,14,4);
      rect('#ac8373',x-6,f-4,12,1);
      rect('#b09080',x-1,y+1,2,2);
    }
    if(mast){
      const x=at(vx),y=at(vf);
      rect('#4f3d42',x-2,y-6,11,6);
      rect('#856657',x-2,y-6,11,1);
      rect('#665a5c',x+6,y-4,2,2);
    }
    if(rail){
      const left=at(66.2),right=at(72.5),f=at(11);
      for(let x=left;x<=right;x+=at(2.5)){
        rect('#463940',x-2,f-17,4,17);
        rect('#7c6055',x-2,f-17,1,14);
        rect('#686266',x-4,f-2,8,2);
      }
      rect('#544346',left,f-14,right-left,4);
      rect('#71564d',left,f-14,right-left,1);
    }
    c.restore();
  };
}

/** The battered local specimen folds against its own post. This is scenery, not a new door. */
export function drawGalleryShutter(c:CanvasRenderingContext2D,cx:number,floor:number,gust:number,time:number,fixed:boolean):void{
  const rect=(color:string,x:number,y:number,w:number,h:number)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h);
  };
  const x=cx+27;
  // Both support feet meet the winch's solid working apron.
  for(const px of [x,x+37]){
    rect('#523f40',px,floor-42,4,42);
    rect('#977054',px,floor-42,1,37);
    rect('#7c655f',px-2,floor-4,8,4);
  }
  rect('#675047',x-2,floor-42,45,4);
  rect('#b59270',x-2,floor-42,45,1);
  const swing=fixed?0:Math.round(Math.max(0,gust-.62)*8*Math.sin(time*.6));
  const leaf=x+5+swing,w=fixed?8:31;
  rect('#715044',leaf,floor-36,w,26);
  rect('#9c7459',leaf,floor-36,w,2);
  for(let i=4;i<w-1;i+=5){
    rect('#4c393b',leaf+i,floor-33,1,21);
    rect('#ad8265',leaf+i+1,floor-31,1,17);
  }
  rect('#4e3b3e',leaf,floor-16,w,3);
  for(const dy of [-33,-16])rect(fixed?'#858d83':'#9e8064',x+3,floor+dy,5,3);
}
