import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;
type Painter=(c:C,l:SceneGlow[])=>void;
/** Inclusive tile limits of an actual noncolliding rear frame. */
type Box=readonly [left:number,top:number,right:number,bottom:number];
export type EchoFrameMount={readonly box:Box;readonly kind:'whole'|'empty';readonly anchor?:readonly [x:number,y:number]};
/** Real native hard floor, used only for small working debris. */
type Floor=readonly [x:number,y:number];
export type EchoRoadArtLayout={readonly frames:readonly EchoFrameMount[];readonly spools:readonly Floor[];readonly scraps:readonly Floor[]};
export const ECHO_ROAD_ART:EchoRoadArtLayout={frames:[{kind:'empty',box:[24,3,25,7]},{kind:'whole',box:[27,3,30,7],anchor:[28,6]}],spools:[[17,11],[46,13],[40,33]],scraps:[[20,11],[43,13],[28,33]]};
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const px=(n:number)=>Math.round(n*TILE);
const DARK='#302831',SLATE='#51454e',EDGE='#78636a',RUST='#90656a',COPPER='#98796c',CHALK='#ac9998',CLOTH='#543f49';
const LIT='#d5b7a0',FAINT='#7d727f';
function ink(c:C,k:string,x:number,y:number,w:number,h=1){if(w>0&&h>0){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function seg(c:C,k:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=k;line(c,Math.round(x),Math.round(y),Math.round(u),Math.round(v),w);}
function clear(r:RoomDef,l:number,t:number,h:number,b:number){for(let y=t;y<=b;y++)for(let x=l;x<=h;x++)if(at(r,x,y)!=='.')return false;return true;}
function dry(r:RoomDef,l:number,h:number,f:number,n=1){if(!clear(r,l,f-n,h,f-1))return false;for(let x=l;x<=h;x++)if(at(r,x,f)!=='#')return false;return true;}
function anchors(r:RoomDef,x:number,y:number){return (r.ents??[]).filter(e=>e.type==='anchor'&&e.x===x&&e.y===y).length;}
export function echoFrameMounted(r:RoomDef,m:EchoFrameMount){
 const[l,t,h,b]=m.box;
 if(!m.box.every(Number.isInteger)||h-l<(m.kind==='whole'?2:1)||b-t<1||!clear(r,l,t,h,b))return false;
 if(at(r,l,t-1)!=='#'||at(r,h,t-1)!=='#')return false;
 if(m.kind==='whole'){
   if(!m.anchor)return false;
   const[x,y]=m.anchor;
   return x>=l&&x<=h&&y>=t&&y<=b&&anchors(r,x,y)===1&&at(r,x,t-1)==='#';
 }
 // An empty, fractured frame is never a native hook candidate or painted ring.
 return !m.anchor&&!(r.ents??[]).some(e=>e.type==='anchor'&&e.x>=l&&e.x<=h&&e.y>=t&&e.y<=b);
}
function nail(c:C,x:number,y:number){ink(c,DARK,x-2,y-2,5,5);ink(c,COPPER,x-1,y-1,3,3);ink(c,CHALK,x,y-1,1);}
function rail(c:C,a:number,y:number,b:number,vertical=false){
 if(b-a<4)return;
 if(vertical){
   ink(c,DARK,y-2,a,5,b-a+1);ink(c,SLATE,y-1,a+1,3,b-a-1);
   for(let i=a+3;i<b-2;i+=6){ink(c,EDGE,y-1,i,1,3);if(hash2(y,i,237)>.6)ink(c,RUST,y+1,i,1);}
 }else{
   ink(c,DARK,a,y-2,b-a+1,5);ink(c,SLATE,a+1,y-1,b-a-1,3);
   for(let i=a+3;i<b-2;i+=7){ink(c,EDGE,i,y-1,3);if(hash2(i,y,237)>.5)ink(c,RUST,i+1,y+1,2);}
 }
}
function skeleton(c:C,r:RoomDef,m:EchoFrameMount){
 if(!echoFrameMounted(r,m))return;
 const[l,t,h,b]=m.box,a=px(l)+7,z=px(h+1)-8,y=px(t)+7,v=px(b+1)-8;
 // Actual stone crown holds two little straps, never an arbitrary floating property.
 for(const x of [a,z]){
   ink(c,DARK,x-4,px(t),9,4);ink(c,RUST,x-3,px(t)+1,7,2);nail(c,x,px(t)+3);
   seg(c,DARK,x,px(t)+5,x,y+1,3);seg(c,COPPER,x,px(t)+5,x,y+1);
 }
 if(m.kind==='whole'){
   // Complete rear frame: only thin perimeter and worn teeth. No opaque screen.
   rail(c,a,y,z);
   rail(c,y,a,v,true);rail(c,y,z,v,true);
   // Lower rim deliberately dull and broken in color, but complete silhouette.
   rail(c,a,v,z);
   for(const x of [a+4,z-4]){nail(c,x,y+1);nail(c,x,v-1);}
   const anchor=m.anchor!;const ax=px(anchor[0]+.5),ay=px(anchor[1]+.5);
   // Only the native hook ring renderer draws the ring itself.
   // This cold iron chain joins the true mount to the native anchor (never a substitute).
   if(ay-6>y+4){
     ink(c,DARK,ax-4,y-1,9,5);ink(c,COPPER,ax-3,y,7,2);
     seg(c,DARK,ax,y+3,ax,ay-6,3);
     for(let j=y+4;j<ay-7;j+=5){ink(c,EDGE,ax-1,j,3,3);ink(c,RUST,ax-1,j,1,2);}
   }
 }else{
   // Incomplete film carrier. No circle, crosshair, spark trail or fake anchor.
   rail(c,a,y,a+Math.floor((z-a)*.30));rail(c,z-Math.floor((z-a)*.24),y,z);
   rail(c,y,a,Math.min(v,y+17),true);rail(c,y,z,Math.min(v,y+23),true);
   rail(c,Math.max(y+27,v-12),a+3,v,true);rail(c,Math.max(y+27,v-12),z-3,v,true);
   // Two asymmetrically torn cloth remnants make breakage readable at Low.
   for(let x=a+3;x<Math.min(a+13,z-3);x++){
     const k=6+Math.floor(hash2(x,y,237)*9);
     ink(c,x%3===0?RUST:CLOTH,x,y+4,1,Math.min(k,v-y-3));if(k>11)ink(c,EDGE,x,y+4+k,1);
   }
   ink(c,RUST,z-6,Math.min(v,y+20),4,2);ink(c,EDGE,z-7,Math.min(v,y+22),3,1);
 }
}
/** Native trial passes exact current light witness, not inherited receipt or proximity.
 * Whole frame stays stable in light. Empty frame flickers only locally; no misleading ring. */
export function drawEchoFrameLight(c:C,r:RoomDef,m:EchoFrameMount,time:number,lit:boolean){
 if(!lit||!echoFrameMounted(r,m))return;
 const[l,t,h,b]=m.box,a=px(l)+7,z=px(h+1)-8,y=px(t)+7,v=px(b+1)-8;
 if(m.kind==='whole'){
   for(const x of [a,z]){ink(c,LIT,x-1,y+1,2,7);ink(c,COPPER,x-1,v-6,2,6);}
   ink(c,LIT,a+3,y-1,Math.max(1,z-a-5));ink(c,LIT,a+3,v-1,Math.max(1,z-a-5));
 }else{
   // The broken film edge flashes in short separate loose strips, never completes the outline.
   for(let j=0;j<4;j++)if(Math.floor(time/5+j)%4===0){
     const x=j%2===0?a+3:z-9,b0=y+8+j*3;
     if(b0+4<v)ink(c,j%2?RUST:FAINT,x,b0,5,1);
   }
 }
}
function spool(c:C,r:RoomDef,[x,f]:Floor){
 if(!dry(r,x-1,x+1,f,3))return;
 const u=px(x+.5),v=px(f);
 // Small slanted rack resting on two bolt-on feet, then octagonal spool.
 seg(c,DARK,u-9,v-2,u-5,v-16,4);seg(c,EDGE,u-9,v-2,u-5,v-16,2);
 seg(c,DARK,u+9,v-2,u+3,v-16,4);seg(c,SLATE,u+9,v-2,u+3,v-16,2);
 ink(c,DARK,u-12,v-3,7,3);ink(c,DARK,u+5,v-3,8,3);
 const cy=v-19;
 for(let i=-7;i<=7;i++){const w=8-Math.max(0,Math.abs(i)-3);ink(c,DARK,u-w,cy+i,w*2+1);if(w>3)ink(c,SLATE,u-w+1,cy+i,w*2-1);}
 for(const d of [-1,1]){ink(c,EDGE,u+d*4-1,cy-1,3,3);ink(c,EDGE,u-1,cy+d*4-1,3,3);}
 nail(c,u,cy);seg(c,CLOTH,u+6,cy+3,u+10,v-7,2);ink(c,EDGE,u+9,v-7,4);
}
function scrap(c:C,r:RoomDef,[x,f]:Floor){
 if(!dry(r,x,x,f))return;const u=px(x+.5),v=px(f);
 seg(c,CLOTH,u-6,v-2,u+5,v-5,3);seg(c,RUST,u-5,v-2,u+4,v-5);
 for(let j=0;j<3;j++)ink(c,EDGE,u-5+j*3,v-2-j,1);
}
/** active means current Expedition/local room AND valid authored reciprocal link.
 * Old x_cut art is returned unchanged. No secret or future seam rendered here. */
export function echoRoadArchitecture(room:RoomDef,layout:EchoRoadArtLayout,active:boolean,base?:Painter):Painter|undefined{
 if(!active||room.id!=='rim_echo_road'||room.x!==-7||room.y!==26||room.w!==2||room.h!==2||room.footprint?.join('/')!=='11/11')return base;
 return(c)=>{c.save();for(const m of layout.frames)skeleton(c,room,m);for(const m of layout.spools)spool(c,room,m);for(const m of layout.scraps)scrap(c,room,m);c.restore();};
}
