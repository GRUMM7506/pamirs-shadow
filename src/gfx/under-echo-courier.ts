import {animFrame,drawFrame,getAtlas,type Frame} from './atlas';
import {TILE} from '../config';
import {hash2} from '../engine/rng';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
import {heroMeta,heroTint,tintH} from './hero';
import {line} from './bossfx';
/** Art-only snapshots in world px, rooted at actor's feet. No physics decisions here. */
export type EchoPose={readonly x:number;readonly y:number;readonly facing:number;readonly anim:string;readonly animT:number;readonly frame?:Frame;readonly flip?:boolean;readonly sx?:number;readonly sy?:number;readonly hook?:readonly [number,number]};
export type EchoBox={readonly x:number;readonly y:number;readonly w:number;readonly h:number};
export type EchoMode='idle'|'record'|'tell'|'replay'|'settle'|'open'|'recover'|'defeat';
export type EchoArtFrame={
 readonly mode:EchoMode;readonly tick:number;readonly pose:EchoPose;
 readonly stage?:1|2;
 readonly path?:readonly EchoPose[];readonly activeIndex?:number;
 /** Only the native actor's actual contact/strike bounds in the damage phase. */
 readonly danger?:readonly EchoBox[];
 /** Should reject future/occluded segments and any point on a closed tile. */
 readonly visibleAt?:(worldX:number,worldY:number)=>boolean;
 readonly hurt?:boolean;
};
type C=CanvasRenderingContext2D;
const DARK='#312934',FILM='#6a5767',COPPER='#b58b79',CYAN='#a4d7db',WINE='#b870a0',WARN='#e7cbbc',ACTIVE='#f8ddb1',HOT='#d77467';
const cap=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
function ink(c:C,k:string,x:number,y:number,w:number,h=1){if(w>0&&h>0){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function seg(c:C,k:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=k;line(c,Math.round(x),Math.round(y),Math.round(u),Math.round(v),w);}
function poseFrame(p:EchoPose):Frame|undefined{
 if(p.frame)return p.frame;
 const at=getAtlas(),a=at.anims.get(p.anim);
 if(a)return animFrame(a,Math.max(0,Math.floor(p.animT)));
 return at.frames.get(p.anim)??at.frames.get('hero_idle0');
}
function exposure(c:C,p:EchoPose,f:Frame,x:number,y:number,pink:boolean,alpha:number,dx=0,dy=0){
 const tint=heroTint(),q=tint?.pos.get(f),flip=p.flip??p.facing<0,sx=cap(p.sx??1,.8,1.2),sy=cap(p.sy??1,.8,1.2);
 c.globalAlpha=alpha;
 if(!tint||!q){drawFrame(c,f,x+dx,y+dy,flip,true,sx,sy);return;}
 const ax=flip?f.w-f.ax:f.ax;
 c.drawImage(tint.canvas,q.x+(pink?f.w+1:0),q.y+(flip?tintH:0),f.w,f.h,Math.round(x+dx-ax*sx),Math.round(y+dy-f.ay*sy),Math.round(f.w*sx),Math.round(f.h*sy));
}
function drawPose(c:C,p:EchoPose,camX:number,camY:number,mode:EchoMode,tick:number,hurt=false){
 const f=poseFrame(p);if(!f)return;const x=p.x-camX,y=p.y-camY,flip=p.flip??p.facing<0,d=flip?-1:1;
 const sx=cap(p.sx??1,.8,1.2),sy=cap(p.sy??1,.8,1.2),m=heroMeta(f);
 c.save();
 const weak=mode==='record'||mode==='tell',fading=mode==='defeat';
 if(fading){
   // A handful of exposure strips sliding apart; transparent spaces between them.
   const a=cap(1-tick/44,0,1);if(a<=0){c.restore();return;}
   for(let k=0;k<5;k++){
     c.save();c.beginPath();const ht=Math.max(1,Math.ceil(f.h/5)*sy);
     c.rect(x-f.w*2,y-f.ay*sy+k*ht,f.w*4,ht);c.clip();
     exposure(c,p,f,x,y,k%2===0,a*.67,Math.round((k-2)*tick*.13));
     c.restore();
   }
 }else{
   // Slight split between two registered film exposures, never a detached full-size decoy.
   exposure(c,p,f,x,y,false,weak?.36:.54,-d*(weak?1:2));
   exposure(c,p,f,x,y,true,weak?.42:.62,d*(weak?1:2),-1);
   c.globalAlpha=weak?.40:.91;
   if(hurt){exposure(c,p,f,x,y,true,.82);}else drawFrame(c,f,x,y,flip,false,sx,sy);
   // Actual hood/cap/backpack silhouette preserved from native hero. Re-dye edge, not entire sprite.
   if(m){
     const nx=Math.round(x+m.nx*d*sx),ny=Math.round(y+m.ny*sy);
     c.globalAlpha=weak?.47:.86;
     // Small two-tone scarf folded behind shoulder; fixed to actual neck metadata.
     seg(c,WINE,nx,ny,nx-d*5,ny+2,3);seg(c,FILM,nx-d*5,ny+2,nx-d*8,ny+5,2);
     ink(c,CYAN,nx-d*6,ny+3,2,1);
     if(m.lamp){
       const lx=x+m.lx*d,ly=y+m.ly*sy;
       ink(c,DARK,lx-2,ly,4,4);ink(c,weak?CYAN:COPPER,lx-1,ly+1,2,2);
     }
   }
 }
 c.restore();
}
function visible(s:EchoArtFrame,p:EchoPose){return !s.visibleAt||s.visibleAt(p.x,p.y-8);}
/** Film trace only: small spaced dots at *actual* sampled poses, no fake hazards. */
function recording(c:C,s:EchoArtFrame,cx:number,cy:number){
 const path=s.path;if(!path?.length)return;
 const n=path.length,end=s.mode==='record'||s.mode==='tell'?n:Math.min(n,Math.max(0,s.activeIndex??0)+64);
 // Tell shows the whole recorded route sampled to <=32 marks; replay centers the current index.
 const begin=s.mode==='tell'?0:Math.max(0,end-128),stride=Math.max(4,Math.ceil((end-begin)/32));
 for(let i=begin;i<end;i+=stride){
   const q=path[i]!;if(!visible(s,q))continue;
   const x=q.x-cx,y=q.y-cy-5,past=s.mode==='replay'&&i<=(s.activeIndex??0);
   ink(c,past?FILM:s.mode==='tell'?WARN:CYAN,x-1,y,3,1);
   if(i%16===0)ink(c,past?FILM:s.mode==='tell'?WARN:CYAN,x,y-1,1,3);
   if(q.hook&&!past&&(!s.visibleAt||s.visibleAt(q.hook[0],q.hook[1]))){
     const dx=q.hook[0]-q.x,dy=q.hook[1]-(q.y-8),len=Math.hypot(dx,dy);
     // Dotted shortened tether *only* on real recorded Hook, inspect each dot for wall occlusion.
     for(let t=8;t<Math.min(24,len-3);t+=6){
       const u=q.x+dx*t/len,v=q.y-8+dy*t/len;
       if(!s.visibleAt||s.visibleAt(u,v))ink(c,CYAN,u-cx,v-cy,1);
     }
   }
 }
}
/** Corners and diagonal hatches precisely inside authoritative damage boxes.
 * No hitbox extent guessed from pose or artwork. No alpha/flash dependence. */
function activeBounds(c:C,b:EchoBox,cx:number,cy:number){
 if(!(b.w>1&&b.h>1))return;const x=Math.round(b.x-cx),y=Math.round(b.y-cy),w=Math.floor(b.w),h=Math.floor(b.h),a=Math.min(4,w),z=Math.min(4,h);
 for(const dx of [0,w-a])for(const dy of [0,h-z]){
   ink(c,HOT,x+dx,y+dy,a,1);ink(c,HOT,x+dx,y+dy,1,z);
   if(a>2&&z>2)ink(c,ACTIVE,x+dx+1,y+dy+1,Math.min(2,a-1),1);
 }
 for(let i=3;i<w-3;i+=6)ink(c,ACTIVE,x+i,y+Math.floor(h/2),2,1);
}
/** Must use the active boss actor's local validated scope. No global effects or shader. */
export function drawEchoCourier(c:C,s:EchoArtFrame,camX:number,camY:number){
 c.save();
 if(['record','tell','replay'].includes(s.mode))recording(c,s,camX,camY);
 drawPose(c,s.pose,camX,camY,s.mode,s.tick,s.hurt===true);
 const x=Math.round(s.pose.x-camX),y=Math.round(s.pose.y-camY);
 // Different shape as well as color: recording two registration dots; warning chevrons; open broad split-film bars.
 if(s.mode==='record'){ink(c,DARK,x-7,y-28,14,3);ink(c,CYAN,x-4,y-27,2);ink(c,CYAN,x+2,y-27,2);}
 if(s.mode==='tell'){seg(c,WARN,x-10,y-23,x-5,y-28,2);seg(c,WARN,x+10,y-23,x+5,y-28,2);if(s.stage===2){ink(c,WARN,x-3,y-30,2,2);ink(c,WARN,x+2,y-30,2,2);}}
 if(s.mode==='open'){ink(c,WINE,x-12,y-4,8,2);ink(c,CYAN,x+5,y-4,8,2);ink(c,ACTIVE,x-12,y-5,4);ink(c,ACTIVE,x+9,y-5,4);}
 if(s.mode==='settle'){ink(c,FILM,x-3,y-4,6);}
 if(s.mode==='recover'){ink(c,FILM,x-7,y-26,15,2);for(let i=-5;i<=5;i+=5)ink(c,COPPER,x+i,y-26,2);}
 if(s.mode==='replay')for(const b of s.danger??[])activeBounds(c,b,camX,camY);
 c.restore();
}
// Local set dressing for the authored arena; native anchors remain native.
type Painter=(c:C,l:SceneGlow[])=>void;
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const px=(n:number)=>Math.round(n*TILE);
function clear(r:RoomDef,l:number,t:number,h:number,b:number){for(let y=t;y<=b;y++)for(let x=l;x<=h;x++)if(at(r,x,y)!=='.')return false;return true;}
function dry(r:RoomDef,l:number,h:number,f:number,n=1){if(!clear(r,l,f-n,h,f-1))return false;for(let x=l;x<=h;x++)if(at(r,x,f)!=='#')return false;return true;}
function reel(c:C,r:RoomDef,x:number,f:number){
 if(!dry(r,x-1,x+1,f,3))return;
 const u=px(x+.5),v=px(f);
 seg(c,DARK,u-10,v-2,u-4,v-18,4);seg(c,FILM,u-10,v-2,u-4,v-18,2);
 seg(c,DARK,u+9,v-2,u+3,v-18,4);seg(c,FILM,u+9,v-2,u+3,v-18,2);
 ink(c,DARK,u-13,v-3,7,3);ink(c,DARK,u+5,v-3,8,3);
 const cy=v-22;
 for(let i=-8;i<=8;i++){const w=9-Math.max(0,Math.abs(i)-3);ink(c,DARK,u-w,cy+i,w*2+1);if(w>3)ink(c,FILM,u-w+1,cy+i,w*2-1);}
 for(const d of [-1,1]){ink(c,COPPER,u+d*5-1,cy-1,3,3);ink(c,COPPER,u-1,cy+d*5-1,3,3);}
 ink(c,DARK,u-2,cy-2,5,5);ink(c,COPPER,u,cy,1);
 // Loose tape end descends behind the stand, never across a gap.
 seg(c,FILM,u+7,cy+3,u+12,v-7,3);seg(c,COPPER,u+7,cy+3,u+12,v-7);
}
function scraps(c:C,r:RoomDef,x:number,f:number){
 if(!dry(r,x,x,f))return;const u=px(x+.5),v=px(f);
 for(let i=0;i<7;i++){const n=hash2(x,i,238);ink(c,i%2?FILM:COPPER,u-6+i*2,v-1-Math.floor(n*3),2,1);}
}
function ringRig(c:C,r:RoomDef,tx:number,ty:number,roof:number){
 if((r.ents??[]).filter(e=>e.type==='anchor'&&e.x===tx&&e.y===ty).length!==1||at(r,tx,roof)!=='#'||!clear(r,tx,roof+1,tx,ty))return;
 const x=px(tx+.5),y=px(roof+1),end=px(ty+.5)-6;
 // Cold metal chain fixed to stone and small reel, not a second painted hook.
 ink(c,DARK,x-6,y,13,5);ink(c,FILM,x-5,y+1,11,3);
 ink(c,COPPER,x-4,y+1,2,2);ink(c,COPPER,x+3,y+1,2,2);
 seg(c,DARK,x,y+4,x,end,3);
 for(let j=y+6;j<end-1;j+=6){ink(c,FILM,x-1,j,3,4);ink(c,COPPER,x-1,j,1,2);}
}
function collar(c:C,r:RoomDef,x:number,y:number){
 if(at(r,x,y-1)!=='#'||at(r,x,y)!=='.')return;const u=px(x),v=px(y);
 // Only small local actual overhead sockets; no broad rectangle or false platform spanning the gap.
 ink(c,DARK,u+2,v,12,4);ink(c,FILM,u+3,v,10,2);ink(c,COPPER,u+5,v+1,2);
}
export function echoEndArchitecture(room:RoomDef,active:boolean,base?:Painter):Painter|undefined{
 if(!active||room.id!=='rim_echo_end'||room.x!==-7||room.y!==28||room.w!==3||room.h!==3||room.footprint?.join('/')!=='100/111/010')return base;
 return(c)=>{c.save();
   for(const [x,f] of [[21,14],[12,31],[29,31],[72,31],[39,49]] as const)reel(c,room,x,f);
   for(const [x,f] of [[25,31],[60,31],[85,31],[47,49]] as const)scraps(c,room,x,f);
   for(const x of [23,30,37,52,60,73,81])collar(c,room,x,18);
   ringRig(c,room,41,25,17);ringRig(c,room,47,25,17);
   c.restore();
 };
}
/** Grounded spool of embroidery thread and folded garment detail displayed at native reward. */
export function drawEchoClothReward(c:C,x:number,f:number,won:boolean,claimed:boolean){
 const d=(k:string,u:number,v:number,w:number,h=1)=>ink(c,k,x+u,f+v,w,h);
 for(const q of [-10,9]){d(DARK,q,-9,3,9);d(FILM,q+1,-8,1,7);}
 d(DARK,-14,-13,29,5);d(FILM,-13,-13,27,3);d(COPPER,-11,-13,23);
 if(!won||claimed)return;
 for(let y=0;y<7;y++){const w=9-Math.abs(3-y);d(y===0?COPPER:y===6?DARK:FILM,-w,-15-y,w*2+1);}
 for(const a of [-5,1,5]){d(CYAN,a,-20,2,1);d(WINE,a,-18,1,1);}
 d(COPPER,7,-15,4,2);d(DARK,8,-16,2,1);
}
