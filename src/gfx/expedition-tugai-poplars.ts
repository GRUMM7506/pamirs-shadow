import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {isAuthoredTugaiPoplars,TUGAI_POPLARS_LAYOUT as L} from '../world/tugai-poplar-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import {drawBankReeds,drawTuranga,POPLAR_MUD_COLOR} from './expedition-turanga-shapes';
import type {SceneGlow} from './scenery';

const at=(n:number)=>Math.round(n*TILE);
export {POPLAR_MUD_COLOR};

/** Board endpoints and the real masonry or clay roots carrying them. */
export const POPLARS_ROOTS=[
  [74,2,70,3],[76,5,78,5],[77,8,79,5],[58,11,64,12],
  [53,14,59,15],[53,17,59,18],[44,17,37,16],[42,20,37,19],[40,23,37,19],
  [41,26,41,32],[52,26,55,29],
] as const;
// The Den trail passes through the old x37/f19 socket. Both beams still land on its real sill.
export const POPLARS_DEN_CROWN_ROOTS=[
  [42,20,38,23],[40,23,37,23],
] as const;
type RootSocket=readonly [number,number,number,number];
export const POPLARS_TREES=[[69,11,48,.92],[87,11,91,.71]] as const;
export const POPLARS_POCKET_BACK='#292419';

/** The hidden pocket is buried in silt, never a rectangular clean slice of outdoor sky. */
function poplarPocketBacking(c:CanvasRenderingContext2D,l:number,t:number,r:number,b:number):void{
  const x=at(l),y=at(t),w=at(r-l+1),h=at(b-t+1);
  c.fillStyle=POPLARS_POCKET_BACK;c.fillRect(x,y,w,h);
  // Broad broken strata on the rear plane, lower contrast than the actual rock lip.
  const strata=[
    ['#31291d',[[0,0],[w,0],[w,8],[w-20,7],[w-56,11],[w-80,7],[38,12],[16,8],[0,10]]],
    ['#342c20',[[0,h-12],[14,h-14],[35,h-10],[61,h-15],[87,h-13],[114,h-17],[137,h-15],[w,h-20],[w,h],[0,h]]],
    ['#272219',[[0,18],[23,14],[42,21],[52,20],[77,27],[74,33],[51,31],[40,33],[17,27],[0,28]]],
  ] as const;
  for(const [color,points] of strata){
    c.fillStyle=color;c.beginPath();
    for(const [i,[dx,dy]] of points.entries())if(i)c.lineTo(x+dx,y+dy);else c.moveTo(x+dx,y+dy);
    c.closePath();c.fill();
  }
  // Two roots descend from the existing overhang. No edge highlight at the mouth.
  for(const [dx,dy,ax,ay] of [[10,1,25,17],[25,17,35,22],[25,17,23,23],[89,1,104,20],
    [104,20,119,26],[104,20,107,30],[125,2,136,16]] as const){
    c.fillStyle='#3f3324';line(c,x+dx,y+dy,x+ax,y+ay,2);
  }
  for(let i=0;i<54;i++){
    const dx=2+Math.floor(hash2(i,144,28)*(w-8)),dy=2+Math.floor(hash2(i,31,62)*(h-5));
    c.fillStyle=i%3===0?'#413429':'#372c22';
    c.fillRect(x+dx,y+dy,2+i%3,1);
  }
}


export function expeditionTugaiPoplarsArchitecture(room:RoomDef){
  if(!isAuthoredTugaiPoplars(room))return undefined;
  const tile=(x:number,y:number)=>room.rows[y]?.[x];
  const trees=POPLARS_TREES.filter(([x,f])=>tile(x,f)==='#'&&tile(x,f-1)==='.');
  const roots=POPLARS_ROOTS.flatMap((k):RootSocket[]=>{
    const [x,f,sock,rock]=k;
    if(tile(x,f)!=='=')return [];
    if(tile(sock,rock)==='#')return [k];
    const sill=POPLARS_DEN_CROWN_ROOTS.find(([ax,ay,sx,sy])=>x===ax&&f===ay&&tile(sx,sy)==='#');
    return sill?[sill]:[];
  });
  const [bl,bt,br,bb]=L.blind;
  const pocket=Array.from({length:bb-bt+1},(_,i)=>bt+i).every(y=>
    Array.from({length:br-bl+1},(_,i)=>bl+i).every(x=>tile(x,y)==='?'));
  const reeds=([[43,32,13],[54,30,19],[56,28,17],[65,11,7],[89,11,37]] as const)
    .filter(([x,f])=>tile(x,f)==='#'&&tile(x,f-1)==='.');
  const [ml,mr,wet]=L.mud;
  const silt=Array.from({length:mr-ml+1},(_,i)=>ml+i).filter(x=>tile(x,wet)==='~');
  // All these authored marks lie on the common eastern route, beyond the unseen west pocket.
  const lowerDeck=[42,46,49].filter(x=>tile(x,26)==='='&&tile(x,25)==='.');
  return(c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    const ink=(color:string,x:number,y:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h);
    };
    c.save();
    if(pocket)poplarPocketBacking(c,bl,bt,br,bb);
    for(const [x,f,seed,size] of trees)drawTuranga(c,at(x+.5),at(f),seed,size);
    for(const [x,f,rock,y] of roots){
      const left=rock<x;
      const ax=at(x+.5),ay=at(f)+5,sx=at(rock+(left?.97:.12)),sy=at(y+(f===23&&x===40&&y===23&&rock===37?.8:.42));
      // Narrow, matte works behind player; a broken edge remains visibly real and passable.
      c.fillStyle='#4a4438';line(c,ax,ay,sx,sy,6);
      c.fillStyle='#796c52';line(c,ax,ay-1,sx,sy-1,1);
      ink('#867454',ax-6,ay-2,12,4);
      ink('#9f8868',ax-2,ay-1,3,2);
      ink('#706652',sx-3,sy-2,6,5);
    }
    for(const tx of silt){
      const x=at(tx),y=at(wet);
      for(let j=0;j<3;j++){
        const h=hash2(tx,j,82),dx=1+Math.floor(h*10),dy=Math.round(hash2(j,tx,218)*5)-2;
        ink(j===1?'#7c6954':'#6e614e',x+dx,y+dy,2+Math.floor(h*4),1);
      }
    }
    for(const [x,f,seed] of reeds)drawBankReeds(c,ink,at(x+.5),at(f),seed);
    for(const [i,x] of lowerDeck.entries()){
      // Asymmetric paired impressions suggest an animal's landing, not a painted arrow.
      const bx=at(x+.25),by=at(26)-1-(i%2);
      ink('#655848',bx,by-2,4,2);ink('#9a8061',bx+1,by-2,2,1);
      ink('#76654e',bx+6,by-5,2,2);ink('#7c6a52',bx+9,by-4,2,1);
    }
    c.restore();
  };
}
