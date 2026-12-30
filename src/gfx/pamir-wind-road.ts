import {line} from './bossfx';
type C=CanvasRenderingContext2D;
const DARK='#30303f',IRON='#52606d',SNOW='#dce8e7',STEEL='#91a4b3',HEMP='#b9a089',RUST='#a36964',OCHRE='#d0af85',INDIGO='#5d7c8a';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
/** A torn woven streamer deforms continuously from the actual signed
 * physics sample. Calm hangs almost straight down; gust stretches the
 * same cloth downwind. No independent animation, answer light or particles. */
export function windRoadStreamerFrame(c:C,cx:number,cy:number,wind:number,maxWind:number,ringReady=false):void{
 if(![cx,cy,wind,maxWind].every(Number.isFinite)||maxWind<=0)return;
 const x=Math.round(cx),y=Math.round(cy),s=Math.max(0,Math.min(1,Math.abs(wind)/maxWind)),d=wind<0?-1:1;
 const dx=(wind===0?0:d)*(3+34*s),drop=22*(1-s)+2*s;
 // Ribbon parameter follows the actual vector, not a clock. Offset
 // perpendicular to its centerline so cloth droops with real volume.
 const n=38,mag=Math.hypot(dx,drop),px=drop/Math.max(1,mag),py=-dx/Math.max(1,mag);
 const samples=Array.from({length:n+1},(_,i)=>{const t=i/n,curve=Math.sin(t*Math.PI)*s*3;
  return {t,u:x+Math.round(dx*t),v:y+Math.round(drop*t+curve),half:Math.max(1,Math.round(4.5-2.5*t))};
 });
 // Outline first, inner textile second; remains readable at Low.
 for(let pass=0;pass<2;pass++)for(const a of samples){
  const h=pass===0?a.half:Math.max(0,a.half-1);
  for(let j=-h;j<=h;j++){const u=a.u+Math.round(px*j),v=a.v+Math.round(py*j);let color=pass===0?DARK:RUST;
   if(pass===1){if(a.t>.42&&a.t<.51||a.t>.72&&a.t<.81)color=SNOW;else if(j===-h)color=OCHRE;else if(a.t>.90&&j===h)color=HEMP;}
   ink(c,color,u,v,1);
  }
 }
 // Attachment hardware stays put. Cloth never moves the bolt.
 ink(c,DARK,x-3,y-3,7,7);ink(c,IRON,x-2,y-2,5,5);ink(c,HEMP,x-1,y-1,3,3);ink(c,SNOW,x-1,y-2,2);
 // The supported post has a dark fixed clapper bracket. Only the
 // real corresponding Anchor availability moves its brass tongue out;
 // the changed silhouette distinguishes falling gust from rising gust.
 if(ringReady){
  stroke(c,DARK,x+2,y+9,x+8,y+13,3);stroke(c,OCHRE,x+2,y+9,x+8,y+13);
  ink(c,IRON,x+7,y+12,5,5);ink(c,OCHRE,x+8,y+13,3,3);ink(c,SNOW,x+9,y+13,1,2);
 }
}
/** A local slate brake witness after the genuine supported read only.
 * The two worn fastening impressions imply the actual paired rings;
 * no extra anchor, reward icon or future doorway. */
export function windRoadBrakeFrame(c:C,cx:number,floorY:number,earned:boolean):void{
 if(!earned||![cx,floorY].every(Number.isFinite))return;const x=Math.round(cx),y=Math.round(floorY)-24;
 for(const d of [-1,1]){const u=x+d*6;stroke(c,IRON,u-3,y-5,u+3,y-5,2);stroke(c,STEEL,u-4,y-4,u-4,y+3);stroke(c,HEMP,u+4,y-4,u+4,y+3);stroke(c,STEEL,u-3,y+4,u+3,y+4);ink(c,SNOW,u-2,y-4,2);}
 stroke(c,INDIGO,x-4,y+8,x+4,y+8,2);ink(c,OCHRE,x-2,y+7,5);
}
