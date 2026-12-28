import {CUT_RECORDINGS} from '../story/expedition-under-cut';
import {line} from './bossfx';

export type CutRecordingPhase='idle'|'playing'|'seen'|'choosing'|'solved';
const PERIOD=108;
const DARK='#29232b', DIM='#665963', TRACK='#4d454d', SIL='#b29aad', FACE='#e2c7b7',
  COAT='#947a99', SCARF='#c18d91', HEEL='#edcaad', STEP='#a891a3', SPOOL='#9d8270';
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}
const frameX=(cx:number,tick:number)=>Math.round(cx-36+72*tick/PERIOD);
const trackX=(cx:number,tick:number)=>Math.round(cx-32+64*tick/PERIOD);
function person(c:CanvasRenderingContext2D,x:number,y:number,d:1|-1,t:number):void{
  // A walking performer, not the real player. A single warm scarf and
  // bent knees make it legible at game scale against the matte screen.
  const stride=Math.round(Math.sin(t*Math.PI/11)*3),v=Math.abs(stride)>1?1:0;
  ink(c,DARK,x-5,y-22+v,10,6);ink(c,SIL,x-4,y-21+v,8,5);
  ink(c,FACE,x+d-2,y-19+v,5,3);ink(c,SCARF,x-4,y-16+v,8,2);
  stroke(c,SCARF,x-d*4,y-15+v,x-d*9,y-13+v,2);
  ink(c,COAT,x-4,y-14+v,8,8);ink(c,SIL,x-5,y-13+v,2,6);
  stroke(c,SIL,x+d*3,y-12+v,x+d*(4-(stride>0?2:-1)),y-8+v,2);
  stroke(c,COAT,x-2,y-7+v,x-2+stride,y-2,2);
  stroke(c,SIL,x+2,y-7+v,x+2-stride,y-2,2);
  ink(c,FACE,x-3+stride+d,y-2,4,2);ink(c,SIL,x+1-stride+d,y-2,4,2);
}
/** One impossible-step clue and all genuine steps use exactly the same
 * visible boot impression. The neutral rail reveals elapsed events only. */
function print(c:CanvasRenderingContext2D,x:number,y:number,d:1|-1,bright:boolean):void{
  const color=bright?HEEL:STEP;
  for(const i of [-1,1] as const){
    const u=x+i*3,v=y+(i===-1?2:0);
    ink(c,DARK,u-3,v-2,7,3);ink(c,color,u-2,v-2,4,2);ink(c,color,u+d*2-1,v-1,3);
  }
}
function idleReel(c:CanvasRenderingContext2D,cx:number,v:number,phase:CutRecordingPhase):void{
  const y=v-26;
  ink(c,DARK,cx-9,y-6,19,13);ink(c,TRACK,cx-8,y-5,17,11);
  ink(c,SPOOL,cx-6,y-3,4,3);ink(c,SPOOL,cx+3,y-3,4,3);
  ink(c,DIM,cx-6,y+1,13,2);
  if(phase==='seen'||phase==='choosing'||phase==='solved'){
    // Equal neutral 'record has played' marker; no candidate gets a
    // special mark or different color because of content or correctness.
    ink(c,SPOOL,cx-3,y+4,7,1);ink(c,SIL,cx-1,y+6,3,1);
  }
}
/** Render a native film image with two chronological rows: a rising
 * presence stripe and visible boot marks at times already reached.
 * Offscreen or unplayed records do not disclose the future, and every
 * candidate uses identical marks/colors. */
export function cutRecordingFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,index:number,tick:number,phase:CutRecordingPhase):void{
  const r=CUT_RECORDINGS[index];
  if(!r||![cx,floorY,tick].every(Number.isFinite))return;
  const v=Math.round(floorY),u=Math.round(cx);
  if(phase!=='playing'){idleReel(c,u,v,phase);return;}
  const t=Math.max(0,Math.min(PERIOD,Math.floor(tick))),a=frameX(u,0),b=frameX(u,PERIOD);
  // Top horizontal ruler shows the current instant in the projection.
  ink(c,TRACK,a,v-48,b-a+1,2);
  ink(c,DIM,a,v-48,frameX(u,t)-a+1);
  for(let i=0;i<=PERIOD;i+=18)ink(c,DIM,frameX(u,i),v-49,1,3);
  ink(c,HEEL,frameX(u,t)-1,v-50,3,4);
  // Presence row fills only when and where the performer actually was
  // visible. A lens aperture (same color as coat) is the role cue.
  ink(c,DARK,a,v-44,b-a+1,2);
  ink(c,SIL,a-4,v-44,2,2);
  if(t>=r.heroStart){
    const l=frameX(u,r.heroStart),h=frameX(u,Math.min(t,r.heroEnd));
    ink(c,SIL,l,v-44,h-l+1,2);
  }
  const d=index===1?-1:1;
  const lane=v-19;
  // A fixed stage edge, no floor extension. Candidate two is filmed
  // in the opposite direction; timeline still runs left to right.
  ink(c,DARK,u-37,lane+1,75,2);ink(c,TRACK,u-37,lane,75);
  if(t>=r.heroStart&&t<=r.heroEnd){
    const p=(t-r.heroStart)/(r.heroEnd-r.heroStart),x=Math.round(u+d*(-26+52*p));
    person(c,x,lane,d,t);
  }
  // Last 12 ticks of each actual recorded step leave a transient
  // impression at the corresponding spatial frame. No sound required.
  for(const s of r.steps){
    if(s>t||t-s>14)continue;
    const pos=trackX(u,d===1?s:PERIOD-s);
    print(c,pos,lane-1,d,t-s<8);
  }
  // Step event row: keep the already seen marks so a player need not
  // catch just a single frame on a touch screen. Marks aren't pre-baked.
  ink(c,TRACK,a,v-10,b-a+1);
  ink(c,STEP,a-4,v-10,2,2);
  for(const s of r.steps)if(s<=t){
    const x=frameX(u,s);
    ink(c,s===t?HEEL:STEP,x-1,v-13,3,3);ink(c,STEP,x,v-10,1,1);
  }
  ink(c,DIM,frameX(u,t),v-8,1,2);
}
/**
 * A console contact strip derived from the same filmed interval and
 * step events as cutRecordingFrame. Time is horizontal on both tracks;
 * the step markers use shapes, never an early/late colour classification.
 * Partial ticks expose no future of an incomplete showing.
 */
export function cutEvidenceRail(c:CanvasRenderingContext2D,left:number,right:number,y:number,index:number,tick:number):void {
  const r=CUT_RECORDINGS[index];
  if(!r||![left,right,y,tick].every(Number.isFinite)||right<=left)return;
  const t=Math.max(0,Math.min(PERIOD,Math.floor(tick)));
  const at=(n:number)=>Math.round(left+(right-left)*n/PERIOD);
  const railW=at(PERIOD)-at(0)+1;
  ink(c,TRACK,at(0),y,railW,7);
  ink(c,TRACK,at(0),y+12,railW,7);
  for(let n=0;n<=t;n+=18){
    ink(c,DIM,at(n),y+7,1,5);
    ink(c,DIM,at(n),y+19,1,2);
  }
  if(t>=r.heroStart){
    const first=at(r.heroStart),last=at(Math.min(t,r.heroEnd));
    ink(c,SIL,first,y+2,last-first+1,3);
    ink(c,FACE,first,y+1,2,5);
    if(t>=r.heroEnd)ink(c,FACE,last-1,y+1,2,5);
  }
  for(const s of r.steps)if(s<=t){
    const x=at(s);
    ink(c,HEEL,x-2,y+13,3,3);
    ink(c,HEEL,x+1,y+16,3,3);
    ink(c,STEP,x,y+19,1,2);
  }
}

/** The lower slate is blank until a genuine local result. The shown
 * outline is a clipped, worn first-footprint impression under a tilted
 * frame (not a second exit). Localized explanatory text stays in actor. */
export function cutCueFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,shown:boolean):void{
  if(!shown||![cx,floorY].every(Number.isFinite))return;
  const u=Math.round(cx),v=Math.round(floorY),x=u-8,y=v-37;
  stroke(c,SPOOL,u-21,v-44,u+21,v-44,2);
  stroke(c,DIM,u-21,v-43,u-19,v-32,2);stroke(c,DIM,u+21,v-43,u+19,v-32,2);
  // An old single sole, complete heel and worn toe; neither a glyph
  // announcing a future room nor an icon for an unearned item.
  // Tapered angled sole: broad round toe, narrow instep and a
  // separate heel. Broken cross-grooves read as worn sole tread.
  ink(c,'#8e7385',x-2,y,8,2);ink(c,STEP,x-4,y+2,11,4);
  ink(c,'#ae9099',x-4,y+6,11,3);ink(c,STEP,x-2,y+9,10,3);
  ink(c,'#8e7385',x,y+12,6,2);ink(c,'#8e7385',x+2,y+14,5,2);
  ink(c,STEP,x+1,y+17,8,4);ink(c,'#ae9099',x+2,y+21,6,2);
  for(const [dx,dy,w] of [[-2,3,7],[-1,7,7],[1,10,5],[3,19,4]] as const)
    ink(c,'#3e363f',x+dx,y+dy,w,1);
  ink(c,HEEL,x-2,y+1,4);ink(c,'#c4a79d',x+2,y+22,5);
  for(let j=0;j<3;j++)ink(c,'#9d8270',u+7+j*4,v-14,2,1);
  stroke(c,DIM,u-18,v-13,u+18,v-13);
}
