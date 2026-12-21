import {TILE} from '../config';
import {isAuthoredObservatoryBeacon,OBSERVATORY_BACK_GATE,OBSERVATORY_BEACON_LAYOUT as L} from '../world/observatory-beacon-route';
import {isAuthoredWatchRear} from '../world/expedition-watch-rear';
import {previewPassages} from '../world/preview-passages';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import {mix} from './canvas';
import type {SceneGlow} from './scenery';

const at=(n:number)=>Math.round(n*TILE);
export const BEACON_STAIR_KNEES=[
  [37,11,33,13],[42,14,37,16],[48,17,57,18],[46,20,41,22],[50,23,45,26],[52,26,52,28],
] as const;

/** No imported archive stage art and no light sources in the scenery layer. */
export function expeditionObservatoryBeaconArchitecture(room:RoomDef){
  if(!isAuthoredObservatoryBeacon(room))return undefined;
  const tile=(x:number,y:number)=>room.rows[y]?.[x];
  const floor=L.lens[1]+1;
  const plinth=[21,24,27].every(x=>tile(x,floor)==='#'&&tile(x,floor-1)==='.');
  const railing=[28,29,30,31,32,33].every(x=>tile(x,floor)==='#'&&tile(x,floor-1)==='.');
  const knees=BEACON_STAIR_KNEES.filter(([x,f,socket,rock])=>tile(x,f)==='='&&tile(socket,rock)==='#');
  return (c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    const rect=(color:string,x:number,y:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h);
    };
    const seam=(color:string,x:number,y:number,v:number,w:number,thick=1)=>{
      c.fillStyle=color;line(c,x,y,v,w,thick);
    };
    c.save();
    if(plinth){
      // A low ash panel and the bronze instrument's real bed. The sky aperture remains open.
      const l=at(21.4),r=at(27.15),f=at(floor);
      rect('#302a35',l,f-31,r-l,31);
      for(let x=l+4;x<r-3;x+=12){
        rect('#44343c',x,f-28,9,25);
        rect('#60484a',x,f-27,1,24);
      }
      rect('#59434a',l-3,f-31,r-l+6,4);
      rect('#8c6a58',l-3,f-31,r-l+6,1);
      for(const x of [l,r]){
        rect('#68514e',x-4,f-30,8,30);
        rect('#9b7a5e',x-2,f-28,1,24);
        rect('#6e6669',x-7,f-4,14,4);
      }
    }
    if(railing){
      const f=at(floor),l=at(28.4),r=at(33.6);
      for(const x of [l,l+at(2.6),r]){
        rect('#57444a',x-2,f-21,5,21);
        rect('#90685b',x-2,f-21,1,19);
        rect('#63575a',x-4,f-3,9,3);
      }
      rect('#704f49',l-2,f-17,r-l+5,4);
      rect('#9a7965',l-2,f-17,r-l+5,1);
    }
    for(const [x,f,socket,rock] of knees){
      const ax=at(x+.5),ay=at(f)+4;
      const bx=at(socket+(socket<x?.85:.1)),by=at(rock+.35);
      seam('#483943',ax,ay,bx,by,7);
      seam('#785852',ax,ay,bx,by,2);
      rect('#73574f',ax-7,ay-2,14,4);
      rect('#94796f',bx-2,by-2,5,5);
    }
    c.restore();
  };
}

export const WATCH_BEACON_KNEES=[
  [40,113,38,114],[40,116,38,117],
] as const;

/** The new receiving treads tie into the visible right face of old stone; no other shaft gets new paint. */
export function expeditionWatchBeaconBraces(rear:RoomDef,beacon:RoomDef|undefined){
  if(!isAuthoredWatchRear(rear)||!beacon||!isAuthoredObservatoryBeacon(beacon))return undefined;
  const paired=(a:RoomDef,b:RoomDef,i:number,j:number)=>
    previewPassages(a,b,i,j).some(gates=>gates.includes(OBSERVATORY_BACK_GATE));
  if(!paired(rear,beacon,0,6)||!paired(beacon,rear,2,1))return undefined;
  const sockets=WATCH_BEACON_KNEES.filter(([x,f,rock,s])=>rear.rows[f]?.[x]==='='&&rear.rows[s]?.[rock]==='#');
  if(!sockets.length)return undefined;
  return(c:CanvasRenderingContext2D,_glows:SceneGlow[]):void=>{
    c.save();
    for(const [x,f,rock,s] of sockets){
      const ax=at(x+.45),ay=at(f)+6,bx=at(rock+1),by=at(s+.58);
      c.fillStyle='#413742';line(c,ax,ay,bx-1,by,7);
      c.fillStyle='#69545a';line(c,ax,ay-1,bx-1,by-1,2);
      c.fillStyle='#65525b';c.fillRect(ax-5,ay-2,11,4);
      c.fillStyle='#746971';c.fillRect(bx-2,by-3,6,6);
      c.fillStyle='#aa8e82';c.fillRect(bx+1,by-1,2,2);
    }
    c.restore();
  };
}

/** The answering light is a transient sight down the pass, never another quest or collectible. */
export function beaconReplyVisible(age:number):boolean{
  return age>=18&&age<29||age>=46&&age<57;
}

/** Brass and glass stand on the actor's exact stone level. The white core means the fire is self-sustaining. */
export function drawPassBeacon(c:CanvasRenderingContext2D,cx:number,floor:number,heat:number,lit:boolean,age:number):void{
  const y=floor-44,x=Math.round(cx),hw=lit?1:Math.max(0,Math.min(1,heat));
  const rect=(color:string,dx:number,dy:number,w:number,h:number)=>{
    c.fillStyle=color;c.fillRect(x+dx,y+dy,w,h);
  };
  if(lit){
    // Visible through the actual right-hand viewing aperture; darkness and dry stone still own their shapes.
    const g=c.createLinearGradient(x,y,x+157,y+14);
    g.addColorStop(0,'rgba(255,207,118,.60)');
    g.addColorStop(.45,'rgba(248,179,99,.23)');
    g.addColorStop(1,'rgba(247,169,91,0)');
    c.fillStyle=g;
    c.beginPath();c.moveTo(x+12,y-6);c.lineTo(x+158,y+5);c.lineTo(x+158,y+26);
    c.lineTo(x+12,y+6);c.closePath();c.fill();
  }
  rect('#352c37',-19,36,38,8);
  rect('#a18169',-18,36,36,2);
  rect('#65505a',-11,15,22,21);
  rect('#96705e',-9,17,4,17);
  rect('#75575a',6,18,3,16);
  rect('#5e4544',-14,12,28,6);
  rect('#ad805f',-13,12,26,2);
  for(let dx=-16;dx<=16;dx++){
    const h=Math.round(Math.sqrt(17*17-dx*dx)*.88);
    rect('#372a36',dx,-h-2,1,h*2+4);
    rect(dx>13||dx< -13?'#be9570':mix('#426070','#ffce82',hw),dx,-h,1,Math.max(1,h*2));
    if(dx%4===0&&Math.abs(dx)<=12)rect(mix('#70939b','#fff0b1',hw),dx,-h+3,1,Math.max(1,h*2-6));
  }
  rect('#a8866e',-5,-19,10,3);
  rect('#655057',-3,-22,6,3);
  rect('#abc3c4',-10,-9,4,2);
  const n=Math.round(hw*14);
  if(n>0){
    rect(lit?'#fff4cf':'#ffc678',-Math.round(n/2),-3,n,6);
    if(lit)rect('#fffdf1',-2,-7,4,14);
  }
  // Two clean discrete pulses: the distant source is never a permanent navigation marker.
  if(lit&&beaconReplyVisible(age)){
    const dx=12*TILE,dy=10;
    rect('#925f48',dx-3,dy-3,7,7);
    rect('#f1c680',dx-2,dy-1,5,3);
    rect('#fff0bf',dx,dy-2,1,5);
  }
}
