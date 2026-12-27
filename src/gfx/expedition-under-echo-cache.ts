/** The optical actor owns all evidence. This file never computes or records eligibility. */
import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;
type Paint=(c:C,l:SceneGlow[])=>void;
export type OpticalPoint=readonly [x:number,y:number];
/** Tile coordinates. The frame legs rest on the actual hard floor. */
export type OpticalFrameMount=readonly [centerTile:number,floorTile:number];
/** Rear receiver, x tile in clear air next to wall or on real floor; y range inclusive. */
export type OpticalReceiverMount=readonly [xTile:number,topTile:number,bottomTile:number,support:-1|1|0,notchTopPx:number,notchBottomPx:number];
export type EchoCacheArtLayout={
 readonly frames:readonly OpticalFrameMount[];
 readonly receivers:readonly OpticalReceiverMount[];
 readonly reels:readonly OpticalFrameMount[];
 readonly album:OpticalFrameMount;
};
export const ECHO_CACHE_ART:EchoCacheArtLayout={frames:[[20,11],[33,11]],receivers:[[13,6,10,0,153,171],[41,4,10,0,122,141]],reels:[[8,11],[42,32]],album:[55,32]};
export type NativeShadowProjection={
 readonly frame:'left'|'right';
 readonly lamp:OpticalPoint;
 readonly castFrom:readonly [OpticalPoint,OpticalPoint];
 readonly castTo:readonly [OpticalPoint,OpticalPoint];
 readonly receiverX:number;
 readonly intersects:boolean;
 readonly aligned:boolean;
};
/** World px, supplied by exact native optical helper. */
export type ShadowFrameArt={
 readonly projection:readonly NativeShadowProjection[];
 readonly lampOn:boolean;
 readonly visibleAt:(x:number,y:number)=>boolean;
 /** Effective physical gate is now open, not inferred from visuals. */
 readonly opened:boolean;
 readonly receivers:readonly (readonly [x:number,top:number,bottom:number])[];
 /** Optional current native stationary-shadow visible interval. */
 readonly stationary?:readonly [x:number,top:number,bottom:number];
};
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const px=(n:number)=>Math.round(n*TILE);
const DARK='#302831',SLATE='#51454e',EDGE='#78636a',RUST='#90656a',COPPER='#98796c',CHALK='#ac9998',CLOTH='#543f49',FILM='#675c70';
const LIGHT='#d7b797',SHADOW='#352c49',SHADOW_RIM='#62506d',TRACE='#8a708c',PALE='#b4a3a9';
function ink(c:C,k:string,x:number,y:number,w:number,h=1){if(w>0&&h>0){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function seg(c:C,k:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=k;line(c,Math.round(x),Math.round(y),Math.round(u),Math.round(v),w);}
function clear(r:RoomDef,l:number,t:number,h:number,b:number){for(let y=t;y<=b;y++)for(let x=l;x<=h;x++)if(at(r,x,y)!=='.')return false;return true;}
function dry(r:RoomDef,l:number,h:number,f:number,n=1){if(!clear(r,l,f-n,h,f-1))return false;for(let x=l;x<=h;x++)if(at(r,x,f)!=='#')return false;return true;}
export function shadowFrameMounted(r:RoomDef,[x,f]:OpticalFrameMount){return dry(r,x-1,x+1,f,3);}
function nail(c:C,x:number,y:number){ink(c,DARK,x-2,y-2,5,5);ink(c,COPPER,x-1,y-1,3,3);ink(c,CHALK,x,y-1,1);}
function rail(c:C,x:number,y:number,w:number,h:number){
 ink(c,DARK,x,y,w,h);ink(c,SLATE,x+1,y+1,w-2,h-2);
 if(w>h){for(let i=3;i<w-2;i+=6)ink(c,EDGE,x+i,y+1,2,1);}
 else{for(let i=3;i<h-2;i+=6)ink(c,EDGE,x+1,y+i,1,2);}
}
function frame(c:C,r:RoomDef,m:OpticalFrameMount,index:number){
 if(!shadowFrameMounted(r,m))return;
 const[x,f]=m,u=px(x+.5),v=px(f),top=v-42,b=v-12;
 // Two old rear projection frames share the same mounted outline and age.
 // No answer is visible in static tint, no false walkable floor.
 for(const d of [-1,1]){
   seg(c,DARK,u+d*10,b,u+d*14,v-2,4);seg(c,SLATE,u+d*10,b,u+d*14,v-2,2);
   ink(c,DARK,u+d*14-4,v-3,9,3);ink(c,COPPER,u+d*14-3,v-3,7);
 }
 rail(c,u-15,top,31,5);rail(c,u-15,top+4,5,b-top-4);rail(c,u+11,top+4,5,b-top-4);rail(c,u-15,b,31,5);
 for(const dx of [-12,12]){nail(c,u+dx,top+3);nail(c,u+dx,b+1);}
 // Opaque real caster inside this open frame: exactly y148..156 at the authored f11.
 const casterY=v-24;
 ink(c,DARK,u-1,casterY-4,3,9);ink(c,COPPER,u,casterY-4,1,9);
 seg(c,FILM,u-11,casterY-4,u-2,casterY-4);seg(c,FILM,u+2,casterY-4,u+11,casterY-4);
 // One little weathered film edge at each opposite side, not a puzzle icon.
 const d=index%2?1:-1;
 for(let i=0;i<6;i++){const a=u+d*(10-i),k=3+Math.floor(hash2(i,index,239)*5);ink(c,i%2?CLOTH:RUST,a,top+6,1,k);}
}
export function shadowReceiverMounted(r:RoomDef,[x,t,b,d]:OpticalReceiverMount){
 if(b<t||!clear(r,x,t,x,b))return false;
 if(d===0)return at(r,x,b+1)==='#';
 for(let y=t;y<=b;y++)if(at(r,x+d,y)!=='#')return false;
 return true;
}
function receiver(c:C,r:RoomDef,m:OpticalReceiverMount){
 if(!shadowReceiverMounted(r,m))return;
 const[x,t,b,d,nt,nb]=m,u=px(x),a=px(t),z=px(b+1);
 if(!Number.isFinite(nt)||!Number.isFinite(nb)||nt<a||nb>z||nb<=nt)return;
 // A very narrow freestanding silvered strip, held by actual backing. The empty
 // slate marks its interval, not a translucent panel covering the corridor.
 ink(c,DARK,u,a,7,z-a);ink(c,SLATE,u+1,a+1,5,z-a-2);ink(c,EDGE,u+2,a+2,1,z-a-4);
 for(let y=a+6;y<z-3;y+=8){ink(c,COPPER,u+3,y,2);ink(c,DARK,u+1,y+2,2);}
 // Notch pair follows the actual native receiver marks: shape, not color alone.
 for(const y of [nt,nb]){ink(c,PALE,u,y,6);ink(c,COPPER,u+4,y,2,y===nt?3:1);}
 if(d===0){ink(c,DARK,u,z-4,10,4);ink(c,COPPER,u+1,z-4,8,2);}
 else for(const y of [a+3,z-4]){
   const stone=px(x+(d>0?1:0))-d;
   seg(c,DARK,u,y,stone,y,3);seg(c,COPPER,u,y,stone,y);
 }
}
function reel(c:C,r:RoomDef,[x,f]:OpticalFrameMount){
 if(!dry(r,x-1,x+1,f,2))return;
 const u=px(x+.5),v=px(f),cy=v-15;
 seg(c,DARK,u-7,v-2,u-4,cy,4);seg(c,DARK,u+7,v-2,u+4,cy,4);ink(c,EDGE,u-9,v-2,5);
 for(let i=-6;i<=6;i++){const w=7-Math.max(0,Math.abs(i)-2);ink(c,DARK,u-w,cy+i,w*2+1);ink(c,SLATE,u-w+1,cy+i,w*2-1);}
 for(const d of [-1,1]){ink(c,COPPER,u+d*4-1,cy-1,3,3);ink(c,COPPER,u-1,cy+d*4-1,3,3);}
 nail(c,u,cy);
}
export function echoCacheArchitecture(room:RoomDef,layout:EchoCacheArtLayout,active:boolean,base?:Paint):Paint|undefined{
 if(!active||room.id!=='rim_echo_cache'||room.x!==-5||room.y!==27||room.w!==2||room.h!==2||room.footprint?.join('/')!=='11/01')return base;
 return(c)=>{c.save();layout.frames.forEach((m,i)=>frame(c,room,m,i));layout.receivers.forEach(m=>receiver(c,room,m));layout.reels.forEach(m=>reel(c,room,m));c.restore();};
}
function dotted(c:C,s:ShadowFrameArt,a:OpticalPoint,b:OpticalPoint,cx:number,cy:number,k:string){
 const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
 if(!Number.isFinite(d)||d<4||d>640)return;
 // Same boundaries from native ray math; individual physical visibility checks
 // make it impossible for an illustrative dotted line to leak across stone.
 for(let n=4;n<d-3;n+=5){const x=a[0]+dx*n/d,y=a[1]+dy*n/d;if(s.visibleAt(x,y))ink(c,k,x-cx,y-cy,1);}
}
function shadowStrip(c:C,s:ShadowFrameArt,x:number,t:number,b:number,cx:number,cy:number){
 if(![x,t,b].every(Number.isFinite)||b<t||b-t>128)return;
 for(let y=Math.ceil(t);y<=Math.floor(b);y++){
   for(let dx=-2;dx<=2;dx++)if(s.visibleAt(x+dx,y))ink(c,dx===-2||dx===2?SHADOW_RIM:SHADOW,x+dx-cx,y-cy,1);
 }
}
/** Draw only local true projection samples. No prediction of side, phase or success.
 * Both casts are clear in Low and reduced flashes, not color-only. */
export function drawEchoCacheOptics(c:C,s:ShadowFrameArt,camX:number,camY:number){
 c.save();
 if(s.lampOn){
   for(const p of s.projection){
     // The source beam and two extended rays share exact native geometry.
     // If a native ray didn't hit the receiving strip, its castTo must be actual
     // bounded visible endpoint; a failed cast never creates an aligned target.
     dotted(c,s,p.lamp,p.castFrom[0],camX,camY,LIGHT);
     dotted(c,s,p.lamp,p.castFrom[1],camX,camY,LIGHT);
     dotted(c,s,p.castFrom[0],p.castTo[0],camX,camY,TRACE);
     dotted(c,s,p.castFrom[1],p.castTo[1],camX,camY,TRACE);
     if(!p.intersects)continue;
     const t=Math.min(p.castTo[0][1],p.castTo[1][1]),b=Math.max(p.castTo[0][1],p.castTo[1][1]);
     // Receiver clipping based on authoritative mount, no through-wall cast.
     const receiver=s.receivers.find(r=>Math.abs(p.receiverX-r[0])<=1);
     if(!receiver)continue;
     const side=p.lamp[0]>p.receiverX?1:-1,rx=p.receiverX+side;
     shadowStrip(c,s,rx,Math.max(t,receiver[1]),Math.min(b,receiver[2]),camX,camY);
     // Real projected silhouette has two physical notches. A correct match closes
     // them visually, the wrong shape leaves a gap. Not activated by hint setting.
     if(p.aligned){
       for(const y of [Math.max(t,receiver[1]),Math.min(b,receiver[2])])if(s.visibleAt(rx,y)){
         ink(c,PALE,rx-camX,y-camY,1,1);
       }
     }
   }
 }
 // Stationary shadow is a genuine native retained interval only, not a synthetic timer.
 if(s.opened&&s.stationary)shadowStrip(c,s,...s.stationary,camX,camY);
 c.restore();
}
export function echoAlbumMounted(r:RoomDef,[x,f]:OpticalFrameMount){return dry(r,x-1,x+1,f,2);}
export function drawEchoCacheAlbum(c:C,cx:number,floor:number,claimed:boolean){
 const d=(k:string,x:number,y:number,w:number,h=1)=>ink(c,k,cx+x,floor+y,w,h);
 // Tiny low cabinet with angled feet; no reward duplicating old film/quests.
 d(DARK,-12,-4,25,4);d(SLATE,-11,-9,23,6);d(COPPER,-10,-9,21);
 d(DARK,-10,-4,2,4);d(DARK,9,-4,2,4);
 if(claimed)return;
 for(let i=0;i<5;i++){const w=10-Math.abs(2-i);d(i===0?DARK:SLATE,-w,-11-i,w*2+1);}
 d(COPPER,-10,-16,21,2);d(DARK,-10,-15,2,4);d(CHALK,-8,-13,15,1);
 // Small frame photograph with hand-cut perforated edge, not a map reveal.
 d(DARK,-4,-23,11,8);d(PALE,-3,-22,9,6);d(FILM,-1,-20,3,3);d(COPPER,3,-22,2,2);
 for(const x of [-3,0,3])d(DARK,x,-22,1);
}
