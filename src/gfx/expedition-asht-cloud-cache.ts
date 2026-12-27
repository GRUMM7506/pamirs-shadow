/** Room 236 wool work. Geometry and discovery authority belong to the native route/entity. */
import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
import {cloudRoadRibbon} from './asht-cloud-road';
type C=CanvasRenderingContext2D;
type Paint=(c:C,l:SceneGlow[])=>void;
export type ClothStake=readonly [tileX:number,floorTile:number,direction:1|-1];
export type FadedBeltMount=readonly [tileX:number,underRoofTile:number,direction:1|-1];
export type WoolMatMount=readonly [tileX:number,floorTile:number];
export type CloudCacheArtLayout={
 /** Upward cloth flags, independent of discovery. Both use the true wind phase. */
 readonly ribbons:readonly ClothStake[];
 /** Under an actual ledge near the hidden approach; never on the gate itself. */
 readonly faded:FadedBeltMount;
 /** Texture in the cache itself, never drawn into any neighboring room. */
 readonly mats:readonly WoolMatMount[];
 /** All tile coordinates for the local reward socket. */
 readonly cache:WoolMatMount;
};
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const px=(x:number)=>Math.round(x*TILE);
const DARK='#4b4039', BROWN='#795640', WOOD='#a98056', HEMP='#c9b58b', RED='#98624b', FADED='#96816b', OCHRE='#b79a74', LAPIS='#496a71', LINEN='#d5c2a0';
function ink(c:C,k:string,x:number,y:number,w:number,h=1){if(w>0&&h>0){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function seg(c:C,k:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=k;line(c,Math.round(x),Math.round(y),Math.round(u),Math.round(v),w);}
function clear(r:RoomDef,l:number,t:number,h:number,b:number){for(let y=t;y<=b;y++)for(let x=l;x<=h;x++)if(at(r,x,y)!=='.')return false;return true;}
function dry(r:RoomDef,l:number,h:number,f:number,n=1){if(!clear(r,l,f-n,h,f-1))return false;for(let x=l;x<=h;x++)if(at(r,x,f)!=='#')return false;return true;}
/** Entire animated cloth footprint must occupy actual air; no misleading sprite in stone. */
export function cloudCacheRibbonMounted(r:RoomDef,m:ClothStake){const [x,f,d]=m;return dry(r,x,x,f,3)&&clear(r,Math.min(x,x+2*d),f-4,Math.max(x,x+2*d),f-1);}
export function drawCloudCacheRibbon(c:C,r:RoomDef,m:ClothStake,phase:number,taut:boolean){
 if(!cloudCacheRibbonMounted(r,m))return;
 const [x,f,d]=m,u=px(x+.5),v=px(f)-32;
 c.save();c.translate(u,v);c.scale(d,1);
 // Native ribbon shape; crown follows the actual sampled phase, never faux particles.
 cloudRoadRibbon(c,0,0,phase,taut);
 c.restore();
}
/** The worn belt hangs from a real stone seam above a fully clear downward cloth corridor.
 * It is a quiet piece of local work attire, without a sign/icon or reward-colored glow.
 * Render on the Road before/after discovery; never expose the secret seam itself. */
export function cloudCacheFadedMounted(r:RoomDef,m:FadedBeltMount){
 const[x,y,d]=m;
 return at(r,x,y)==='#'&&clear(r,Math.min(x,x+2*d),y+1,Math.max(x,x+2*d),y+3);
}
export function drawCloudCacheFaded(c:C,r:RoomDef,m:FadedBeltMount,time:number){
 if(!cloudCacheFadedMounted(r,m))return;
 const[x,y,d]=m,u=px(x+.5),v=px(y+1);
 c.save();c.translate(u,v);c.scale(d,1);
 // Two little threads loop around a weathered peg: the belt slopes down beneath the ledge.
 ink(c,DARK,-3,0,7,4);ink(c,BROWN,-2,0,5,2);ink(c,HEMP,-2,3,5);
 for(let i=0;i<24;i++){
   const bx=Math.round(i*.78),by=4+Math.round(i*.81+Math.sin(i*.32+time*.045)*1.1);
   // Folded edges and woven thread, muted to look like aged cloth instead of quest marker.
   ink(c,DARK,bx-2,by,5,3);ink(c,FADED,bx-1,by,3,2);
   if(i%4===0)ink(c,OCHRE,bx-1,by,2);
   if(i%7===0)ink(c,'#ad8265',bx,by+1,2);
 }
 for(let i=0;i<3;i++)seg(c,FADED,16+i*2,23,19+i*2,27+i%2);
 c.restore();
}
function woven(c:C,r:RoomDef,m:WoolMatMount){
 const[x,f]=m;if(!dry(r,x-1,x+1,f,2))return;
 const u=px(x+.5),v=px(f);
 // Compact, irregular wool bundle at floor with a folded edge, no rectangular wall mural.
 for(let i=0;i<5;i++){const h=15-Math.abs(2-i)*2;ink(c,i===0?DARK:i===4?WOOD:RED,u-h,v-5+i,h*2+1);}
 for(let i=-10;i<=10;i+=4){ink(c,OCHRE,u+i,v-4,1,2);if(hash2(x,i,236)>.5)ink(c,LINEN,u+i+1,v-3,2);}
 ink(c,HEMP,u-13,v-2,2);ink(c,HEMP,u+11,v-2,2);
}
export function cloudCacheRewardMounted(r:RoomDef,m:WoolMatMount){return dry(r,m[0]-1,m[0]+1,m[1],2);}
export function drawCloudCacheReward(c:C,cx:number,floor:number,claimed:boolean){
 // Render only from the local mounted reward entity; no separate marker or baked reward.
 const d=(k:string,x:number,y:number,w:number,h=1)=>ink(c,k,cx+x,floor+y,w,h);
 // Angled little dry stone niche at the foot of a ledge, grounded stand.
 for(let i=0;i<6;i++){const w=17-Math.abs(3-i);d(i===0?'#8d806d':DARK,-w,-6+i,w*2+1);}
 d('#a38d73',-13,-6,26);d('#735942',-14,-5,28,3);
 if(claimed)return; // bare stand remains, no ghost second reward
 // Folded sash of handwoven wool. Three rounded overlapping folds, alternating tiny stitches.
 for(const [ox,oy,w] of [[-8,-8,9],[5,-10,9],[-3,-14,10]] as const){
   for(let y=0;y<7;y++){const q=Math.max(3,w-Math.abs(y-3));d(y===0?LINEN:y===6?DARK:FADED,ox-q,oy-y,q*2+1);if(y%2===0)d(RED,ox-q+2,oy-y,2);if(y===3)d(OCHRE,ox+q-3,oy-y,2);}
 }
 for(let i=-5;i<=7;i+=4){d(LAPIS,i,-19,2);d(OCHRE,i-1,-18,4);}
 // Frayed belt tail and narrow note with a folded corner, not a glowing collectible.
 seg(c,DARK,cx+7,floor-12,cx+14,floor-8,4);seg(c,OCHRE,cx+7,floor-12,cx+14,floor-8,2);
 d('#b5a98d',-11,-23,9,5);d('#ded0a9',-10,-24,7,4);d('#b9aa86',-4,-24,1,1);d('#82715d',-9,-22,5);d('#82715d',-9,-21,3);
}
/** Static art is called ONLY for a linked authored local cache. Road stays untouched.
 * Its cache-entry hint is the mounted cloth renderer above, not a scene preview. */
export function cloudCacheLocalArchitecture(room:RoomDef,layout:CloudCacheArtLayout,active:boolean,base?:Paint):Paint|undefined{
 if(!active||room.id!=='rim_cloud_cache'||room.x!==-27||room.y!==-25||room.w!==2||room.h!==2||room.footprint?.join('/')!=='10/11')return base;
 return(c)=>{c.save();for(const m of layout.mats)woven(c,room,m);c.restore();};
}
