import {line} from './bossfx';
import {frameIndex,NPC_CX,NPC_FY,npcSprite} from './npcsprites';
import type {FaceDef} from './portraits';

export type AshtWheelPhase='idle'|'cycling'|'locked'|'riding'|'ready'|'carrying'|'settled';
const DARK='#403a34', WOOD='#806b50', WORN='#9a7f58', HEMP='#b8a17a',
  PALE='#ded0aa', IRON='#6e6456', BRASS='#b49360', WOOL='#b49a85', RUST='#96684f';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}

/** Actual native moving contact. A level wooden slat deck is exactly
 * its real collision width and height; rotating hub/spokes never
 * pretend that the collision deck tilts. No decorative substitute at
 * its old position. Tied wool/rope makes the old shepherd work-frame
 * visually distinct from a stock platform. */
export function wheelBridgeFrame(c:CanvasRenderingContext2D,leftX:number,floorY:number,width:number,phase:AshtWheelPhase,angle:number,railY?:number):void{
  if(![leftX,floorY,width,angle].every(Number.isFinite)||width<12||width>128)return;
  const a=Math.round(leftX),b=Math.round(leftX+width),v=Math.round(floorY),u=Math.round((a+b)/2);
  if(railY!==undefined&&Number.isFinite(railY)&&v-railY>=5&&v-railY<=128){
    const r=Math.round(railY);
    for(const x of [a+5,b-6]){
      ink(c,DARK,x-4,r-3,9,7);ink(c,IRON,x-3,r-2,7,5);ink(c,HEMP,x-2,r-2,5,1);
      stroke(c,DARK,x,r+4,x,v+2,3);stroke(c,HEMP,x,r+4,x,v+2);
    }
  }
  ink(c,DARK,a,v,b-a,7);ink(c,WOOD,a+1,v,b-a-2,5);ink(c,HEMP,a+1,v,b-a-2,2);
  for(let x=a+3;x<b-2;x+=8){
    ink(c,DARK,x,v+2,1,3);ink(c,WORN,x+1,v+2,Math.min(4,b-x-2),1);
  }
  for(const x of [a+5,b-6]){
    ink(c,DARK,x-3,v+2,7,6);ink(c,WOOL,x-2,v+3,5,4);
    stroke(c,HEMP,x-2,v+3,x+2,v+6);stroke(c,IRON,x+2,v+3,x-2,v+6);
  }
  // A small real central swivel underneath the same board. The
  // angle follows the actual axle, so the visible buckle rotates
  // independently of the level collider without a fake diagonal deck.
  ink(c,DARK,u-6,v+5,13,7);ink(c,IRON,u-5,v+6,11,5);
  const x2=Math.round(u+4*Math.cos(angle)),y2=Math.round(v+8+2*Math.sin(angle));
  stroke(c,BRASS,u,v+8,x2,y2,2);
  if(phase==='locked'||phase==='riding'){
    ink(c,DARK,u-4,v+3,9,5);stroke(c,PALE,u-3,v+3,u+3,v+7);stroke(c,PALE,u+3,v+3,u-3,v+7);
  }
}

/** The actual wheel itself, centered on the physical axle. The
 * rotating brass notch is one honest mechanical landmark, not a
 * blinking timing tutorial. If the real moving support point is
 * supplied, its thin radial arm ends at the true underside. */
export function wheelHubFrame(c:CanvasRenderingContext2D,cx:number,cy:number,angle:number,phase:AshtWheelPhase,
  bridgeX?:number,bridgeY?:number):void{
  if(![cx,cy,angle].every(Number.isFinite))return;
  const u=Math.round(cx),v=Math.round(cy),r=13;
  if(bridgeX!==undefined&&bridgeY!==undefined&&[bridgeX,bridgeY].every(Number.isFinite)&&Math.hypot(bridgeX-cx,bridgeY-cy)<=256){
    const x=Math.round(bridgeX),y=Math.round(bridgeY);
    stroke(c,DARK,u,v,x,y,5);stroke(c,IRON,u,v,x,y,3);stroke(c,HEMP,u,v,x,y);
    ink(c,DARK,x-4,y-2,9,6);ink(c,BRASS,x-3,y-1,7,4);
  }
  // Faceted round wood, thick bronze rim and open-looking spokes.
  for(let y=-r;y<=r;y++){
    const w=Math.floor(Math.sqrt(r*r-y*y));ink(c,DARK,u-w,v+y,2*w+1);
    if(w>1)ink(c,WOOD,u-w+1,v+y,2*w-1);
    const inner=r-4;
    if(Math.abs(y)<=inner){const z=Math.floor(Math.sqrt(inner*inner-y*y));ink(c,IRON,u-z,v+y,2*z+1);}
  }
  for(let k=0;k<6;k++){
    const a=angle+k*Math.PI/3,x=Math.round(u+9*Math.cos(a)),y=Math.round(v+9*Math.sin(a));
    stroke(c,DARK,u,v,x,y,3);stroke(c,HEMP,u,v,x,y);
  }
  // One offset bronze socket rotates with the native wheel, not an
  // arrow or shape that labels a solution before real timing.
  const x=Math.round(u+11*Math.cos(angle)),y=Math.round(v+11*Math.sin(angle));
  ink(c,DARK,x-2,y-2,5,5);ink(c,BRASS,x-1,y-1,3,3);ink(c,PALE,x-1,y-1,2,1);
  ink(c,DARK,u-3,v-3,7,7);ink(c,BRASS,u-2,v-2,5,5);ink(c,PALE,u-1,v-2,3,1);
  if(phase==='locked'||phase==='riding'){
    // Physical clamp on the axle, not a new key or progress reward.
    ink(c,DARK,u-5,v+7,11,5);ink(c,RUST,u-4,v+8,9,3);ink(c,PALE,u-3,v+8,7,1);
  }
}

/** The real dry work pole lowers under earned pressure and engages
 * its mounted latch. Frame/rack is static, no airborne lever or
 * whole-screen animation. `progress` supplied by the actual actor. */
export function wheelPoleFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,phase:AshtWheelPhase,progress:number):void{
  if(![cx,floorY,progress].every(Number.isFinite))return;
  const u=Math.round(cx),v=Math.round(floorY),p=Math.max(0,Math.min(1,progress)),pivot=v-19;
  const down=phase==='locked'||phase==='riding'?1:phase==='settled'?.2:phase==='ready'?.4:0;
  const tipX=u+15,tipY=pivot-13+Math.round(18*down);
  ink(c,DARK,u-5,pivot-5,11,11);ink(c,IRON,u-4,pivot-4,9,9);ink(c,BRASS,u-2,pivot-2,5,5);
  stroke(c,DARK,u-9,pivot+3,tipX,tipY,5);stroke(c,WOOD,u-9,pivot+3,tipX,tipY,3);
  stroke(c,HEMP,u-9,pivot+2,tipX,tipY-1);
  // Folded wool tie on the actual handle, no floating meter.
  ink(c,DARK,tipX-4,tipY-3,9,7);ink(c,WOOL,tipX-3,tipY-2,7,5);ink(c,PALE,tipX-2,tipY-2,5,1);
  ink(c,DARK,u-10,v-8,21,4);ink(c,WOOD,u-9,v-7,19,2);
  const n=u-7+Math.round(14*p);
  ink(c,DARK,n-2,v-9,5,5);ink(c,BRASS,n-1,v-8,3,3);
  if(phase==='locked'||phase==='riding'){
    stroke(c,DARK,u-4,pivot+6,u+3,pivot+10,2);stroke(c,PALE,u-4,pivot+6,u+3,pivot+10);
  }
}

/** Same loose shepherd's cargo pole in the actor's actual three
 * poses: strapped on the moving deck, held by the hero's hand, then
 * returned on the far rack. No duplicate loose pole in cached art. */
export function wheelCargoFrame(c:CanvasRenderingContext2D,cx:number,cy:number,pose:'deck'|'held'|'rack',direction:1|-1=1):void{
  if(![cx,cy].every(Number.isFinite))return;
  const u=Math.round(cx),v=Math.round(cy),d=direction===-1?-1:1;
  const a=pose==='held'?-14:-17,b=pose==='held'?14:17;
  const y1=pose==='held'?9:pose==='rack'?-2:-1,y2=pose==='held'?-9:pose==='rack'?2:1;
  stroke(c,DARK,u+d*a,v+y1,u+d*b,v+y2,4);stroke(c,WOOD,u+d*a,v+y1,u+d*b,v+y2,2);
  stroke(c,HEMP,u+d*a,v+y1-1,u+d*b,v+y2-1);
  const x=u+d*5,y=v+(pose==='held'?-3:0);
  ink(c,DARK,x-4,y-3,8,7);ink(c,WOOL,x-3,y-2,6,5);ink(c,PALE,x-2,y-2,4,1);
  if(pose==='deck'){
    // The same tool rides in two tiny rests actually attached to the
    // native board at v+10. No floating cargo or new stepping surface.
    for(const q of [-11,11]){
      ink(c,DARK,u+q-3,v+2,7,8);ink(c,IRON,u+q-2,v+3,5,7);
      ink(c,HEMP,u+q-1,v+3,3,5);ink(c,DARK,u+q-2,v-3,5,6);ink(c,HEMP,u+q-1,v-2,3,4);
    }
  }
}

const WORKER_FACE:FaceDef={skin:'#b98d72',hair:'#5d5048',hat:'tubeteika',hatColor:'#52473f',
  hatColor2:'#b9a98b',cloth:'#88775e',cloth2:'#ac987d',beard:'short',beardColor:'#64544b'};
/** Real native resident pipeline (body, face, embroidered cap and
 * work apron), rather than an abstract rectangle or a cached
 * panorama person. The ordinary breathing/greeting pose is local. */
export function wheelWorkerFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,tick:number,settled:boolean,facing:1|-1=-1):void{
  if(![cx,floorY,tick].every(Number.isFinite))return;
  const sprite=npcSprite('asht_wheel_shearer',WORKER_FACE);
  const frame=frameIndex(settled?sprite.acts+1:0,Math.floor(tick/28)%2,Number(tick%157>=151),0);
  c.save();c.translate(Math.round(cx),Math.round(floorY));if(facing===-1)c.scale(-1,1);
  c.drawImage(sprite.frames[frame]!,-NPC_CX,-NPC_FY);c.restore();
}
