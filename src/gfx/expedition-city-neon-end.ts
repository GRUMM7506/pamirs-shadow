import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {npcSprite,npcDetailFrame,frameIndex,NPC_CX,NPC_FY,NPC_W,NPC_H} from './npcsprites';
import type {FaceDef} from './portraits';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;
type Paint=(c:C,l:SceneGlow[])=>void;
type Span=readonly [left:number,right:number,floor:number];
type Socket=readonly [x:number,floor:number];
export type NeonEndArtLayout={
 readonly stairs:readonly Span[];
 readonly hardCornices:readonly Span[];
 readonly windows:readonly {readonly x:number;readonly floor:number;readonly kind:'dispatch'|'roof'|'both'}[];
 readonly canopy:readonly [left:number,right:number,roof:number,floor:number];
 readonly fixtures:readonly Socket[];
 readonly samovar:Socket;
};
export const NEON_END_KEEPER_ID='neon_end_keeper';
export const NEON_END_KEEPER_FACE:FaceDef={skin:'#bf9876',hair:'#453e43',eyes:'#483d43',hat:'tubeteika',hatColor:'#334b56',hatColor2:'#c99d83',beard:'short',beardColor:'#7b756d',cloth:'#5a6672',cloth2:'#c38a6e',old:true};
export const NEON_END_ART:NeonEndArtLayout={
 stairs:[...[44,47,50,53,56,59].map(f=>[37,40,f] as const),...[26,29,32,35,38,41].map(f=>[49,52,f] as const),...[11,14,17,20,23].map(f=>[34,37,f] as const)],
 hardCornices:[[1,57,62],[41,52,44],[33,48,26],[38,57,11]],
 windows:[{x:42,floor:26,kind:'dispatch'},{x:55,floor:11,kind:'both'}],canopy:[40,52,2,11],fixtures:[[16,62],[27,62],[47,26],[39,11]],samovar:[48,11],
};
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const px=(n:number)=>Math.round(n*TILE);
const DARK='#1c142b',INK='#2e243a',PLASTER='#382b3d',TRIM='#604451',COPPER='#94605d',TEAL='#407581',ROSE='#aa627c',EMBER='#d6a477',HONEY='#f1cf95';
function ink(c:C,k:string,x:number,y:number,w:number,h=1){if(w>0&&h>0){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function seg(c:C,k:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=k;line(c,Math.round(x),Math.round(y),Math.round(u),Math.round(v),w);}
function dry(r:RoomDef,l:number,h:number,f:number,n=1){for(let x=l;x<=h;x++){if(at(r,x,f)!=='#')return false;for(let y=f-n;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;}
function air(r:RoomDef,x:number,y:number){return at(r,Math.floor(x/TILE),Math.floor(y/TILE))==='.';}
function local(c:C,r:RoomDef,k:string,x:number,y:number,w:number,h=1){
 const a=Math.round(x),b=a+w,t=Math.round(y),e=t+h;
 for(let yy=t;yy<e;){const bottom=Math.min(e,(Math.floor(yy/TILE)+1)*TILE);
  for(let xx=a;xx<b;){const right=Math.min(b,(Math.floor(xx/TILE)+1)*TILE);if(air(r,xx,yy))ink(c,k,xx,yy,right-xx,bottom-yy);xx=right;}
  yy=bottom;
 }
}
function tread(c:C,r:RoomDef,[l,h,f]:Span){
 if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
 const y=px(f);
 for(const [tx,d] of [[l,-1],[h,1]] as const){
  if(at(r,tx+d,f)!=='#'||at(r,tx,f+1)!=='.')continue;
  const x=px(tx+(d>0?1:0)),u=px(tx+.5);
  seg(c,DARK,x+d*2,y+12,u,y+4,4);seg(c,TRIM,x+d*2,y+12,u,y+4,2);
  ink(c,COPPER,u-2,y+4,4,1);ink(c,TEAL,x-d*3,y+8,3,2);
 }
}
function sill(c:C,r:RoomDef,[l,h,f]:Span){
 for(let x=l;x<=h;x++)if(dry(r,x,x,f)){
  const u=px(x),y=px(f);
  if(hash2(x,f,241)>.55){ink(c,TRIM,u+2,y-2,5);ink(c,COPPER,u+9,y-3,3,1);}
 }
}
function canopy(c:C,r:RoomDef,[l,h,t,f]:NeonEndArtLayout['canopy']){
 if(!dry(r,l,h,f,f-t-1))return;
 for(let x=l;x<=h;x++)if(at(r,x,t)!=='#')return;
 const y=px(t+1),a=px(l),b=px(h+1),v=px(f);
 // Painted joists exactly under real roof, local carved brackets and plaster
 // columns on real floor, no false platform/collision strip in mid-air.
 for(let x=l;x<=h;x++){
  const u=px(x);ink(c,DARK,u,y-4,TILE,4);ink(c,TRIM,u+1,y-3,14,2);
  if(x%3===1)ink(c,COPPER,u+3,y-2,8,1);
 }
 for(const x of [a+7,b-8]){
  local(c,r,DARK,x-3,y,7,v-y);local(c,r,PLASTER,x-2,y+3,5,v-y-5);
  local(c,r,COPPER,x-1,y+4,1,v-y-9);local(c,r,DARK,x-5,y+3,11,4);
  local(c,r,TRIM,x-4,v-4,9,4);local(c,r,COPPER,x-3,v-5,7,1);
 }
 // Handmade textile valance behind room; irregular scallops, never a horizontal ledge.
 for(let x=a+12;x<b-12;x++){
  const d=(x-a)%15,depth=4+Math.floor(4*Math.sin(d*Math.PI/15));
  local(c,r,d%3?PLASTER:ROSE,x,y+4,1,depth);
  if(depth>6&&d===7)local(c,r,EMBER,x,y+8,1,2);
 }
}
function view(c:C,r:RoomDef,x:number,f:number,kind:'dispatch'|'roof'|'both'){
 if(!dry(r,x-2,x+2,f,5))return;
 const u=px(x+.5),v=px(f),left=u-32,right=u+32,top=v-74,bottom=v-12;
 // A real rear window, distinct jambs and inset arched crown (not a doorway).
 // Entire painting occupies confirmed air above real floor only.
 c.save();c.beginPath();c.moveTo(left+2,bottom-1);c.lineTo(left+2,top+13);c.lineTo(left+10,top+4);c.lineTo(u-9,top);c.lineTo(u+9,top);c.lineTo(right-10,top+4);c.lineTo(right-2,top+13);c.lineTo(right-2,bottom-1);c.closePath();c.clip();
 ink(c,'#2c344a',left,top,65,bottom-top);
 // Layered low-contrast mountain skyline from city; view is panoramic, not geometry.
 for(let i=0;i<65;i++){
  const z=top+16+Math.round(4*Math.sin(i*.17)+5*Math.sin(i*.05+1));
  ink(c,'#454255',left+i,z,1,bottom-z);
  const y=top+25+Math.round(3*Math.sin(i*.11));
  ink(c,'#3c3b4b',left+i,y,1,bottom-y);
 }
 for(const [dx,w,h] of [[-29,14,22],[-12,21,28],[13,14,19],[29,17,26]] as const){
  const a=u+dx-Math.floor(w/2),y=bottom-h;
  ink(c,'#39303f',a,y,w,h);ink(c,'#584655',a+1,y,Math.max(1,w-2),1);
  for(let yy=y+5;yy<bottom-3;yy+=6)for(let xx=a+3;xx<a+w-2;xx+=5){
   const warm=hash2(xx,yy,241)>.78;ink(c,warm?'#a47b63':'#46515b',xx,yy,2,3);
  }
 }
 if(kind==='dispatch'||kind==='both'){
  // Small warm backlit sign: no letter glyph rendering at a distance, no invented map route.
  const a=u-8,y=bottom-28;ink(c,DARK,a-3,y-2,24,7);ink(c,'#653d55',a-2,y-1,22,5);
  ink(c,ROSE,a,y,4,2);ink(c,EMBER,a+6,y,4,2);ink(c,ROSE,a+12,y,4,2);
 }
 if(kind==='roof'||kind==='both'){
  // The warm individual window of the starting roofs, among muted panes.
  ink(c,DARK,u-21,bottom-23,9,12);ink(c,TRIM,u-20,bottom-22,7,10);
  ink(c,HONEY,u-18,bottom-19,3,4);
  seg(c,DARK,u-12,bottom-20,u+13,bottom-30,1);
  seg(c,TEAL,u+12,bottom-30,u+12,bottom-20);
 }
 c.restore();
 // Actual frame/jamb follows opening; no giant square mass or false exit.
 for(const q of [left,right-3]){ink(c,DARK,q,top+13,4,bottom-top-13);ink(c,COPPER,q+1,top+14,1,bottom-top-15);}
 seg(c,DARK,left+2,top+13,left+10,top+4,4);seg(c,DARK,left+10,top+4,u-9,top,4);
 seg(c,DARK,u-9,top,u+9,top,4);seg(c,DARK,u+9,top,right-10,top+4,4);seg(c,DARK,right-10,top+4,right-2,top+13,4);
 ink(c,TRIM,u-28,bottom,57,3);ink(c,COPPER,u-25,bottom,51);
 ink(c,DARK,u-1,top+7,2,bottom-top-7);ink(c,TRIM,left+5,top+39,55,2);
}
function fixture(c:C,r:RoomDef,x:number,f:number){
 if(!dry(r,x-1,x+1,f,3))return;
 const u=px(x+.5),v=px(f);
 // Copper elbow and little ventilation junction, fastened to grounded post.
 ink(c,DARK,u-3,v-42,7,41);ink(c,TRIM,u-2,v-41,2,38);
 ink(c,DARK,u+1,v-30,12,14);ink(c,'#465461',u+2,v-29,10,12);
 for(let i=0;i<4;i++)ink(c,INK,u+4,v-27+i*2,6);
 ink(c,EMBER,u+5,v-19,2);seg(c,DARK,u+8,v-16,u+8,v-4,3);seg(c,TEAL,u+8,v-16,u+8,v-4);
 ink(c,TRIM,u-6,v-3,13,3);ink(c,COPPER,u-5,v-4,11,1);
}
export function neonEndArchitecture(room:RoomDef,layout:NeonEndArtLayout,active:boolean,base?:Paint):Paint|undefined{
 if(!active||room.id!=='rim_neon_end'||room.x!==16||room.y!==1||room.w!==2||room.h!==4||room.footprint?.join('/')!=='01/01/01/11')return base;
 return(c,l)=>{c.save();for(const m of layout.windows)view(c,room,m.x,m.floor,m.kind);canopy(c,room,layout.canopy);for(const s of layout.stairs)tread(c,room,s);for(const s of layout.hardCornices)sill(c,room,s);for(const [x,f] of layout.fixtures)fixture(c,room,x,f);
 // Warm light only on actual support and actual mounted samovar socket; not global bloom.
 const[x,f]=layout.samovar;if(neonEndSamovarMounted(room,layout.samovar))l.push({x:px(x+.5),y:px(f)-34,color:'#e9a76c',r:44,a:.23,flicker:0});
 c.restore();};
}
export function neonEndSamovarMounted(r:RoomDef,[x,f]:Socket){return dry(r,x-3,x+4,f,5);}
export function drawNeonEndKeeper(c:C,cx:number,floor:number,time:number){
 const s=npcSprite(NEON_END_KEEPER_ID,NEON_END_KEEPER_FACE),i=frameIndex(0,Math.floor(time/54)%2,time%157<5?1:0,0);
 ink(c,DARK,cx-7,floor-1,14);
 c.drawImage(npcDetailFrame(NEON_END_KEEPER_ID,NEON_END_KEEPER_FACE,s,i),Math.round(cx)-NPC_CX,Math.round(floor)-NPC_FY,NPC_W,NPC_H);
}
export function drawNeonEndSamovar(c:C,cx:number,floor:number,time:number){
 const d=(k:string,x:number,y:number,w:number,h=1)=>ink(c,k,cx+x,floor+y,w,h);
 // Raised round rooftop tea table: tapered legs, enamel rim, lapis ceramic and bread.
 for(const [x,h] of [[-26,12],[1,10],[24,12]] as const){d(DARK,x,-h,4,h);d(TRIM,x+1,-h,1,h-1);}
 for(let i=0;i<6;i++){const w=32-Math.abs(3-i)*2;d(i===0?'#c59c71':i===5?DARK:'#694e4b',-w,-17+i,2*w+1);}
 d(TEAL,-27,-15,55);for(let x=-26;x<=25;x+=8)d(COPPER,x,-14,3,1);
 // Little rectangular rug beneath stool is folded/angled, no collision.
 for(let i=0;i<5;i++){const w=35-Math.abs(3-i)*3;d(i%2?TRIM:PLASTER,-w,-5+i,2*w+1);}
 for(let i=-24;i<24;i+=8){d(ROSE,i,-3,2,1);d(EMBER,i+1,-2,1,1);}
 // Blue glazed teapot, curved spout and ear.
 for(let i=0;i<9;i++){const w=Math.max(2,Math.floor(7*Math.sin((i+1)*Math.PI/10)));d('#30485c',-13-w,-20-i,w*2+1);d('#6a9295',-13-w+1,-20-i,Math.max(1,2*w-1));}
 d(HONEY,-17,-29,8,1);d('#c1b59a',-14,-31,3,2);
 d(TEAL,-5,-27,4,2);d(TEAL,-2,-25,2,4);d(TEAL,-5,-21,4,2);
 seg(c,'#456c74',cx-18,floor-22,cx-24,floor-28,3);
 d('#ad7651',-29,-20,10,2);d('#edc48e',-28,-22,8,2);
 d('#a5b0a6',-2,-22,9,1);d(TEAL,-1,-21,7,3);d(HONEY,0,-22,5);
 // Tall nickeled samovar from city workshop, detailed cast pedestal and copper banding.
 d(DARK,12,-18,19,3);d(COPPER,14,-20,15,2);d('#856c63',16,-24,11,4);
 for(let i=0;i<26;i++){const w=Math.max(4,Math.floor(11*Math.sin((i+3)*Math.PI/31)));d('#55434a',20-w,-24-i,2*w+1);d('#9a8276',21-w,-24-i,Math.max(1,w*2-1));if(w>4){d('#ddc5a0',22-w,-24-i,2);d('#6a4d51',19+w,-24-i,1);}}
 for(const y of [-44,-35]){d(COPPER,11,y,19,2);d('#d8ad85',12,y,17,1);}
 d('#c4ab8c',15,-50,11,2);d('#785c56',17,-53,7,3);d('#e2c69b',19,-58,3,5);d(COPPER,17,-58,7,1);
 d('#795d5b',8,-42,4,2);d(COPPER,6,-40,2,8);d('#795d5b',8,-32,4,2);
 d('#795d5b',28,-42,4,2);d(COPPER,32,-40,2,8);d('#795d5b',29,-32,3,2);
 d('#674746',28,-30,9,2);d(HONEY,37,-30,3,4);d(COPPER,35,-32,4,1);
 for(let i=0;i<3;i++){const t=(time*.42+i*10)%30;d(t<18?'#c7c3bb':'#8e919a',20+Math.sin(t*.17+i)*2,-59-t*.31,t>20?2:1);}
}
