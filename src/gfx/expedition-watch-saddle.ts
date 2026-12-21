import {TILE} from '../config';
import {isAuthoredTurnPlatform} from '../world/expedition-turn-platform';
import {previewPassages} from '../world/preview-passages';
import {isAuthoredWatchSaddle,WATCH_SADDLE_BAG_GATE,WATCH_SADDLE_LAYOUT as L} from '../world/watch-saddle-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

const at=(tile:number)=>Math.round(tile*TILE);
export const WATCH_SADDLE_POSTS=[
  [24,25,28],[28,25,28],[32,22,28],[39,22,28],[45,24,28],
] as const;
export const WATCH_SADDLE_ROOF_POSTS=[3,8] as const;

/** Timber rises only from verified floor, cap or wall; all shapes stay in the middle scenery layer. */
export function expeditionWatchSaddleArchitecture(room:RoomDef){
  if(!isAuthoredWatchSaddle(room))return undefined;
  const tile=(x:number,y:number)=>room.rows[y]?.[x];
  const dry=(x:number,y:number)=>tile(x,y)==='.';
  const mounted=WATCH_SADDLE_POSTS.filter(([x,deck,foot])=>tile(x,deck)==='='&&tile(x,foot)==='#');
  const shelter=WATCH_SADDLE_ROOF_POSTS.every(x=>tile(x,20)==='#'&&tile(x,28)==='#'&&dry(x,24));
  const [rx,ry]=L.ring;
  const ringBack=tile(rx,14)==='#'&&dry(rx,15)&&dry(rx,ry);
  const recovery=tile(47,24)==='='&&tile(49,25)==='#';
  return(c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    const rect=(color:string,x:number,y:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h);
    };
    const slope=(color:string,x:number,y:number,r:number,b:number,w=1)=>{
      c.fillStyle=color;line(c,x,y,r,b,w);
    };
    c.save();
    if(shelter){
      const l=at(3.5),r=at(8.5),cap=at(21),foot=at(28);
      rect('#2d303e',l,cap,r-l,foot-cap);
      for(let x=l+5;x<r;x+=13){
        rect('#393642',x,cap+9,8,foot-cap-12);
        rect('#55454b',x+7,cap+11,1,foot-cap-15);
      }
      rect('#564449',l-4,cap+1,r-l+8,7);
      rect('#8c6d61',l-3,cap+1,r-l+6,1);
      for(const x of [l,r]){
        rect('#4d4149',x-4,cap,9,foot-cap);
        rect('#806357',x-3,cap+3,2,foot-cap-8);
        rect('#6e6063',x-7,foot-5,15,5);
        rect('#a58a78',x-2,cap+8,3,2);
      }
    }
    for(const [tx,deck,foot] of mounted){
      const x=at(tx+.5),top=at(deck)+4,floor=at(foot);
      const right=tx===28||tx===39?-1:1;
      rect('#423741',x-4,top,8,floor-top);
      rect('#74564e',x-3,top+2,1,floor-top-5);
      slope('#55424a',x,top+15,x+right*19,top,5);
      slope('#775a54',x,top+13,x+right*19,top,1);
      rect('#65515a',x-9,top-2,18,5);
      rect('#66545a',x-7,floor-5,15,5);
      rect('#92776b',x-2,top,2,2);
    }
    if(recovery){
      const x=at(47.5),top=at(24)+4,wall=at(49),stone=at(25.4);
      slope('#453842',x,top,wall,stone,6);
      slope('#715850',x,top,wall,stone);
      rect('#795d58',x-4,top-1,9,4);
    }
    if(ringBack){
      const x=at(rx+.5),cap=at(15),clip=at(ry+.22);
      // Dark hanging link from a real stone cap. The brighter native ring remains itself.
      rect('#4e4751',x-2,cap,4,clip-cap);
      rect('#817066',x-1,cap+2,1,clip-cap-3);
      rect('#635762',x-7,cap,14,4);
      rect('#75636a',x-4,clip-2,8,4);
    }
    c.restore();
  };
}


/** Only the extra narrow roof shaft linked to the Saddle. All legacy Turn treads are untouched. */
export const TURN_SADDLE_KNEES=[
  [73,2,70,3],[77,5,79,6],[73,8,70,6],
] as const;

export function expeditionTurnSaddleBraces(turn:RoomDef,saddle:RoomDef|undefined){
  if(!isAuthoredTurnPlatform(turn)||!saddle||!isAuthoredWatchSaddle(saddle))return undefined;
  const link=(from:RoomDef,to:RoomDef,i:number,j:number)=>
    previewPassages(from,to,i,j).some(gates=>gates.includes(WATCH_SADDLE_BAG_GATE));
  if(!link(turn,saddle,2,-1)||!link(saddle,turn,0,2))return undefined;
  const knees=TURN_SADDLE_KNEES.filter(([x,f,rock,y])=>turn.rows[f]?.[x]==='='&&turn.rows[y]?.[rock]==='#');
  if(!knees.length)return undefined;
  return(c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    c.save();
    for(const [x,f,rock,y] of knees){
      const left=rock<x;
      const px=at(x+.5),py=at(f)+5,sx=at(rock+(left?1:0)),sy=at(y+.52);
      c.fillStyle='#423844';line(c,px,py,sx+(left?-1:1),sy,6);
      c.fillStyle='#765d59';line(c,px,py-1,sx+(left?-1:1),sy-1,1);
      c.fillStyle='#685359';c.fillRect(px-5,py-2,11,4);
      c.fillStyle='#786b71';c.fillRect(sx-3,sy-3,7,6);
      c.fillStyle='#a89285';c.fillRect(sx+(left?1:-3),sy-1,2,2);
    }
    c.restore();
  };
}
