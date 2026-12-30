import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;
type Paint=(c:C,l:SceneGlow[])=>void;
/** Each point is a tile of a physical mount. A roof mounting has actual # above,
 * floor mounting has actual # below, socket must otherwise be genuinely clear. */
export type NeonCableEnd={readonly x:number;readonly y:number;readonly base:number;readonly kind:'roof'|'floor'};
export type NeonClothSpan={
 readonly ends:readonly [NeonCableEnd,NeonCableEnd];
 readonly sag:number; // world px; dry rear cable, never a collider
 /** Positions along cable; each cloth hangs at one fixed stitch.
  * Width is alternate woven vertical strip, height world px, not collision. */
 readonly cloth:readonly {readonly ratio:number;readonly width:number;readonly height:number;readonly variant:0|1|2}[];
};
export type NeonDrySpan=readonly [left:number,right:number,floor:number];
export type NeonRoadArtLayout={
 readonly cables:readonly NeonClothSpan[];
 readonly cornices:readonly NeonDrySpan[];
 readonly gutters:readonly NeonDrySpan[];
 readonly serviceFixtures:readonly (readonly [tileX:number,floor:number])[];
};
export const NEON_ROAD_ART:NeonRoadArtLayout={
 cables:[{ends:[{x:24,y:23,base:27,kind:'floor'},{x:35,y:19,base:22,kind:'floor'}],sag:20,cloth:[{ratio:.24,width:13,height:23,variant:0},{ratio:.46,width:16,height:28,variant:1},{ratio:.68,width:11,height:22,variant:2}]}],
 cornices:[[10,24,27],[35,49,22],[31,58,45]],gutters:[[4,49,33]],serviceFixtures:[[14,33],[40,33],[36,45],[46,45],[42,22]],
};
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const px=(n:number)=>Math.round(n*TILE);
const DARK='#1c142b',COPPER='#94605d',TEAL='#407581',EMBER='#d6a477',PLASTER='#382b3d',TRIM='#604451',INK='#2e243a';
const WEFT=[['#574252','#8c6570','#c39b99'],['#344957','#527982','#a4b4ac'],['#594b55','#886d69','#c9aa8d']] as const;
function ink(c:C,k:string,x:number,y:number,w:number,h=1){if(w>0&&h>0){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function seg(c:C,k:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=k;line(c,Math.round(x),Math.round(y),Math.round(u),Math.round(v),w);}
function dry(r:RoomDef,l:number,h:number,f:number,n=1){for(let x=l;x<=h;x++){if(at(r,x,f)!=='#')return false;for(let y=f-n;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;}
function air(r:RoomDef,x:number,y:number){return at(r,Math.floor(x/TILE),Math.floor(y/TILE))==='.';}
function localInk(c:C,r:RoomDef,k:string,x:number,y:number,w:number,h=1){
 // Every decorative pixel is clipped to true air; never a fake bright platform.
 const a=Math.round(x),b=a+w,t=Math.round(y),e=t+h;
 for(let yy=t;yy<e;){const bottom=Math.min(e,(Math.floor(yy/TILE)+1)*TILE);
   for(let xx=a;xx<b;){const right=Math.min(b,(Math.floor(xx/TILE)+1)*TILE);if(air(r,xx,yy))ink(c,k,xx,yy,right-xx,bottom-yy);xx=right;}
   yy=bottom;
 }
}
function mounted(r:RoomDef,e:NeonCableEnd){
 if(![e.x,e.y,e.base].every(Number.isInteger)||at(r,e.x,e.base)!=='#')return false;
 if(e.kind==='roof'&&e.base>=e.y||e.kind==='floor'&&e.base<=e.y)return false;
 for(let y=Math.min(e.y,e.base)+1;y<Math.max(e.y,e.base);y++)if(at(r,e.x,y)!=='.')return false;
 return at(r,e.x,e.y)==='.';
}
function cableXY(s:NeonClothSpan,u:number):[number,number]{
 const [a,b]=s.ends,x=px(a.x+.5)+(px(b.x+.5)-px(a.x+.5))*u;
 const y=px(a.y+.5)+(px(b.y+.5)-px(a.y+.5))*u+4*s.sag*u*(1-u);
 return [Math.round(x),Math.round(y)];
}
export function neonClothMounted(r:RoomDef,s:NeonClothSpan){
 const[a,b]=s.ends;
 if(!mounted(r,a)||!mounted(r,b)||b.x<=a.x||!Number.isFinite(s.sag)||s.sag<0||s.sag>24)return false;
 if(s.cloth.some(d=>!Number.isFinite(d.ratio)||d.ratio<=0||d.ratio>=1||d.width<5||d.width>20||d.height<10||d.height>38))return false;
 const n=px(b.x-a.x),ax=px(a.x+.5),ay=px(a.y+.5),dy=px(b.y+.5)-ay;
 for(let i=0;i<=n;i++){const u=i/n,y=Math.round(ay+dy*u+4*s.sag*u*(1-u));if(!air(r,ax+i,y))return false;}
 return true;
}
function fitting(c:C,r:RoomDef,e:NeonCableEnd){
 if(!mounted(r,e))return;
 const x=px(e.x+.5),y=px(e.y+.5),by=px(e.base+(e.kind==='roof'?1:0)),a=Math.min(by,y),b=Math.max(by,y);
 localInk(c,r,DARK,x-3,a,6,b-a+1);localInk(c,r,TRIM,x-2,a+1,1,b-a-1);
 for(let j=a+7;j<b-3;j+=17){localInk(c,r,COPPER,x-4,j,8,2);localInk(c,r,INK,x-3,j+2,6,1);}
 localInk(c,r,DARK,x-6,y-2,13,5);localInk(c,r,TEAL,x-4,y,9,2);
 localInk(c,r,COPPER,x-6,y+2,3,3);localInk(c,r,COPPER,x+4,y+2,2,3);
}
function cable(c:C,r:RoomDef,s:NeonClothSpan){
 if(!neonClothMounted(r,s))return;
 const n=px(s.ends[1].x-s.ends[0].x);
 fitting(c,r,s.ends[0]);fitting(c,r,s.ends[1]);
 for(let i=0;i<=n;i++){const[x,y]=cableXY(s,i/n);localInk(c,r,DARK,x,y,1,2);if(i%7===0)localInk(c,r,TRIM,x,y,1);}
 for(const q of s.cloth){const[x,y]=cableXY(s,q.ratio);localInk(c,r,COPPER,x-2,y-1,5,2);localInk(c,r,INK,x-1,y+1,3,2);}
}
/** Live fabric: native wind sign is the only lateral orientation input.
 * No timing function flips apparent direction. Sway magnitude is clipped by the measured
 * native wind, meaning still air hangs downward and favorable gust visibly leans.
 * No outline or horizontal bright rail under the free fabric end. */
export function drawNeonRoadCloth(c:C,r:RoomDef,s:NeonClothSpan,time:number,wind:number,camX:number,camY:number){
 if(!Number.isFinite(wind)||!neonClothMounted(r,s))return;
 c.save();c.translate(-camX,-camY);
 const strength=Math.min(1,Math.abs(wind)/.16),d=Math.sign(wind);
 for(const q of s.cloth){
   const[x,y]=cableXY(s,q.ratio),palette=WEFT[q.variant],h=q.height;
   // Each row represents woven fabric cross-section. Cloth is tethered at its top,
   // with rounded, frayed free end and asymmetrical downward droop.
   for(let j=0;j<h;j++){
     const f=j/(h-1),w=Math.max(2,Math.floor(q.width*(.52+.28*Math.sin(f*Math.PI)-.22*f)));
     const drift=d*Math.round(strength*(7+q.width*.7)*f*f+strength*Math.sin(time*.17-f*6+q.ratio*7)*f*.9);
     const droop=Math.round(j*(1-strength*.28*f)),u=x+drift-Math.floor(w/2),v=y+3+droop;
     const color=j%7===4?palette[1]:palette[0];
     localInk(c,r,color,u,v,w,1);
     if(j%3!==1)localInk(c,r,palette[1],u+Math.floor(w/3),v,Math.max(1,Math.floor(w/3)));
     if(j%6===2&&f>.14&&f<.85)localInk(c,r,palette[2],u+Math.floor(w*.5),v,1);
     if(j>h-4&&j%2===0)localInk(c,r,palette[1],u+1,v+1,1,2);
   }
   localInk(c,r,DARK,x-3,y+1,7,2);localInk(c,r,COPPER,x-2,y+1,5);
 }
 c.restore();
}
function cornice(c:C,r:RoomDef,[a,b,f]:NeonDrySpan){
 // Render on supported masonry only. Existing native turquoise collision lip remains unchanged.
 for(let x=a;x<=b;x++)if(dry(r,x,x,f)){
   const u=px(x),v=px(f),n=hash2(x,f,240);
   ink(c,PLASTER,u+1,v+2,14,3);ink(c,TRIM,u+2,v+2,12);
   ink(c,DARK,u+Math.floor(n*7),v+4,3,2);
   if(n>.64){ink(c,COPPER,u+4,v+2,4);ink(c,TRIM,u+4,v-2,5,1);ink(c,DARK,u+9,v-3,2,2);}
 }
}
function gutter(c:C,r:RoomDef,[a,b,f]:NeonDrySpan){
 for(let x=a;x<=b;x++)if(dry(r,x,x,f)){
   const u=px(x),v=px(f);
   // Low drain grate is flush with true floor; no drawn water, spike or raised collider.
   ink(c,DARK,u+1,v+2,14,4);ink(c,TEAL,u+2,v+2,12);
   for(let j=3;j<13;j+=3)ink(c,'#4f5261',u+j,v+3,1,2);
   if(hash2(x,f,240)>.64){ink(c,COPPER,u+6,v+2,2);ink(c,DARK,u+2,v-2,12,2);for(let j=3;j<13;j+=3)ink(c,'#615763',u+j,v-2,1,1);}
 }
}
function fixture(c:C,r:RoomDef,x:number,f:number){
 if(!dry(r,x-1,x+1,f,4))return;
 const u=px(x+.5),v=px(f);
 // Small plaster-mounted utility junction with copper elbow and insulator,
 // exact ground support, no illuminated rectangle or false portal.
 ink(c,DARK,u-4,v-51,9,50);ink(c,TRIM,u-3,v-50,2,47);
 ink(c,DARK,u+2,v-37,13,16);ink(c,'#465461',u+3,v-35,11,12);
 for(let i=0;i<4;i++)ink(c,INK,u+5,v-33+i*2,7);
 ink(c,COPPER,u+7,v-22,3,3);
 seg(c,DARK,u+9,v-21,u+9,v-6,4);seg(c,TEAL,u+9,v-21,u+9,v-6,2);
 ink(c,DARK,u-8,v-4,16,4);ink(c,TRIM,u-7,v-4,14);
 // One subdued warm status diode, not a new light source.
 ink(c,EMBER,u+5,v-25,2);
}
export function neonRoadArchitecture(room:RoomDef,layout:NeonRoadArtLayout,active:boolean,base?:Paint):Paint|undefined{
 if(!active||room.id!=='rim_neon_road'||room.x!==14||room.y!==2||room.w!==2||room.h!==3||room.footprint?.join('/')!=='10/11/01')return base;
 return(c)=>{c.save();for(const s of layout.cables)cable(c,room,s);for(const s of layout.cornices)cornice(c,room,s);for(const s of layout.gutters)gutter(c,room,s);for(const[x,f] of layout.serviceFixtures)fixture(c,room,x,f);c.restore();};
}

/** A small fixed copper fastening on the supported lower deck, not a platform. */
export function drawNeonRoadMarker(c:C,x:number,y:number,earned:boolean){
 c.save();ink(c,DARK,x-5,y-20,10,20);ink(c,TRIM,x-4,y-19,2,15);
 ink(c,DARK,x-7,y-22,14,6);ink(c,COPPER,x-5,y-21,10,3);
 ink(c,TEAL,x-2,y-20,4,2);ink(c,DARK,x-3,y-15,6,5);
 ink(c,earned?'#91aca1':EMBER,x-1,y-14,2,2);ink(c,TRIM,x-8,y-3,16,3);c.restore();
}
