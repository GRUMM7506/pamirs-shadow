import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {SURVEY_LOOKOUT_FORK_TREADS} from '../world/expedition-survey-lookout';
import {surveyForkLookoutLinked} from '../world/survey-fork-connection';
import type {RoomDef} from '../world/room';
import {isAuthoredSurveyFork,SURVEY_FORK_LAYOUT as L,SURVEY_FORK_TREADS} from '../world/tugai-survey-fork-route';
import {line} from './bossfx';
import {drawBankReeds} from './expedition-turanga-shapes';
import type {SceneGlow} from './scenery';

const px=(n:number)=>Math.round(n*TILE);
export const FORK_SOCKET='#8b785d';
export const FORK_PILE='#4c4536';
export const FORK_NEST='#64523d';
export const FORK_EDGE='#a39372';
type Tread=readonly [number,number,number];
type Socket=readonly [number,number,number,number];
type Ink=(color:string,x:number,y:number,w:number,h:number)=>void;

function tile(room:RoomDef,x:number,y:number){return room.rows[y]?.[x];}
function solidReach(room:RoomDef,x:number,f:number):readonly [number,number]|undefined{
  const targets: {x:number;y:number;score:number}[]=[];
  for(let dy=0;dy<=4;dy++)for(let dx=-5;dx<=5;dx++){
    if(Math.abs(dx)+dy<2||tile(room,x+dx,f+dy)!=='#')continue;
    targets.push({x:x+dx,y:f+dy,score:Math.abs(dx)*1.4+dy});
  }
  const rock=targets.sort((a,b)=>a.score-b.score)[0];
  if(rock)return [rock.x,rock.y];
}
export function surveyForkKnees(room:RoomDef,treads:readonly Tread[]):Socket[]{
  return treads.flatMap(([left,right,f])=>{
    const starts=[left,right].filter(x=>tile(room,x,f)==='=');
    // One end tucked against native stone already reads as mounted. Support the otherwise loose end.
    const floats=starts.filter(x=>tile(room,x+(x===left?-1:1),f)!=='#');
    const valid:Socket[]=floats.flatMap(x=>{
      const target=solidReach(room,x,f);
      return target?[[x,f,target[0],target[1]]]:[];
    });
    return right-left>=7?valid:valid.slice(0,1);
  });
}

function mount(c:CanvasRenderingContext2D,ink:Ink,[x,f,sock,rock]:Socket):void{
  const ax=px(x+.5),ay=px(f)+4,bx=px(sock+(sock<x?.97:sock>x?.08:.5)),by=px(rock+(rock===f?.82:.34));
  c.fillStyle='#403d33';line(c,ax,ay,bx,by,6);
  c.fillStyle='#675b49';line(c,ax,ay-1,bx,by-1);
  ink(FORK_SOCKET,ax-5,ay-2,10,3);
  ink('#6a604c',bx-3,by-3,6,4);
}

export function expeditionLookoutForkBraces(sight:RoomDef,fork:RoomDef|undefined){
  if(!fork||!isAuthoredSurveyFork(fork)||!surveyForkLookoutLinked(fork,sight))return undefined;
  const knees=surveyForkKnees(sight,SURVEY_LOOKOUT_FORK_TREADS);
  return(c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    const ink:Ink=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    c.save();
    for(const knee of knees)mount(c,ink,knee);
    c.restore();
  };
}

/** Only the bottom Lookout board visible above the Fork during the earned seam preview. */
export function expeditionLookoutForkApron(sight:RoomDef,fork:RoomDef|undefined){
  if(!surveyForkLookoutLinked(fork,sight)||tile(sight,43,66)!=='='||tile(sight,42,67)!=='#')return undefined;
  return(c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    const ink:Ink=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    mount(c,ink,[43,66,42,67]);
  };
}

export function expeditionTugaiForkArchitecture(room:RoomDef,sight:RoomDef|undefined){
  if(!isAuthoredSurveyFork(room))return undefined;
  const attached=surveyForkLookoutLinked(room,sight);
  const knees=surveyForkKnees(room,SURVEY_FORK_TREADS.filter(([,,f])=>f>8||attached));
  const [fl,ft,fr,fb]=L.fordWater;
  const wet=Array.from({length:fr-fl+1},(_,i)=>fl+i).every(x=>tile(room,x,ft)==='~');
  const ledge=(x:number,f:number)=>tile(room,x,f)==='#'&&tile(room,x,f-1)==='.';
  return(c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    const ink:Ink=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    c.save();
    for(const knee of knees)mount(c,ink,knee);
    // The old crossing leaves two jagged piles around the actual shallow bed. No painted full span.
    if(wet){
      for(const [tx,side] of [[fl-.40,1],[fr+1.38,-1]] as const){
        const x=px(tx),y=px(ft)-6,b=px(fb+1);
        c.fillStyle=FORK_PILE;line(c,x,y+6,x+side*4,b,6);
        c.fillStyle='#8c7454';line(c,x-2,y+6,x+side*4-2,b-2);
        for(let i=0;i<5;i++)ink(i%2?'#6c5d48':FORK_PILE,x+side*i*2-2,y+i,4,4);
      }
    }
    const [bx,by]=L.brush;
    // Nest silhouettes sit behind, high enough above the board to let the path read.
    for(const [dx,seed] of [[-2,11],[1,65],[2,14]] as const){
      const x=bx+dx,f=by+1;
      // A strip of soil caught on the real observation boards, not a foreground obstacle.
      if(tile(room,x,f-1)!=='.'||!['#','='].includes(tile(room,x,f)??''))continue;
      ink('#625741',px(x)+2,px(f)-2,TILE-3,3);
      drawBankReeds(c,ink,px(x+.5),px(f),seed);
      if(dx===2){
        const cx=px(x+.36),cy=px(f)-11;
        for(let i=0;i<5;i++)ink(i===1?'#756044':FORK_NEST,cx-6+i%2,cy+i,12-i,1);
      }
    }
    const [lx,ly]=L.bank;
    for(let dx=-4;dx<=6;dx++){
      const x=lx+dx,f=ly+1;if(!ledge(x,f))continue;
      const seed=hash2(x,f,61),y=px(f),cx=px(x);
      ink('#746752',cx+1,y-2,14,2);
      ink(FORK_EDGE,cx+2,y-2,5+Math.floor(seed*7),1);
      ink('#84765e',cx+4+Math.floor(seed*4),y-5,4,2);
    }
    c.restore();
  };
}
