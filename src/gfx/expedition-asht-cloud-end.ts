import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {npcSprite,npcDetailFrame,frameIndex,NPC_CX,NPC_FY,NPC_W,NPC_H} from './npcsprites';
import type {FaceDef} from './portraits';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
import {isAuthoredRimCloudEnd} from '../world/cloud-rim-end-route';
import {isAuthoredRimCloudRoad} from '../world/cloud-rim-road-route';
import {cloudEndLinked} from '../story/expedition-cloud-end-route';

export const CLOUD_END_KEEPER_ID='cloud_end_keeper';
export const CLOUD_END_KEEPER_FACE:FaceDef={cloth:'#88724f',cloth2:'#d5b88c',hair:'#4b4138',skin:'#b99167',eyes:'#403b32',hat:'tubeteika',hatColor:'#4d6565',hatColor2:'#d8c5a0',beard:'short',beardColor:'#a39a83',old:true};
type C=CanvasRenderingContext2D;
type Paint=(c:C,l:SceneGlow[])=>void;
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const px=(t:number)=>Math.round(t*TILE);
const DARK='#4b4039', BARK='#795640', WOOD='#a98056', TWINE='#c9b58b', SALT='#d8c7aa', CLAY='#b27d58', LAPIS='#496a71';
function ink(c:C,k:string,x:number,y:number,w:number,h=1){if(w>0&&h>0){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function seg(c:C,k:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=k;line(c,Math.round(x),Math.round(y),Math.round(u),Math.round(v),w);}
function dry(r:RoomDef,a:number,b:number,f:number,h=1){for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;}
function tread(c:C,r:RoomDef,l:number,h:number,f:number){if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;for(const [x,d] of [[l,-1],[h,1]] as const){if(at(r,x+d,f)!=='#'||at(r,x,f+1)!=='.')continue;const u=px(x+.5),v=px(f);seg(c,DARK,u,v+4,px(x+(d===1?1:0))+d*3,v+10,3);seg(c,WOOD,u,v+4,px(x+(d===1?1:0))+d*3,v+10);ink(c,TWINE,u-2,v+3,4);}}
function salt(c:C,r:RoomDef,l:number,h:number,f:number){for(let x=l;x<=h;x++){if(!dry(r,x,x,f)||hash2(x,f,235)<.33)continue;const u=px(x),v=px(f),n=hash2(x,1,235);ink(c,'#a18e78',u+2,v-2,12,2);ink(c,SALT,u+3+Math.floor(n*5),v-3,3+Math.floor(n*4));if(n>.64)ink(c,'#eadcc0',u+11,v-4,2,1);}}
function post(c:C,r:RoomDef,x:number,roof:number,f:number){if(at(r,x,roof)!=='#'||!dry(r,x,x,f,f-roof-1))return;const u=px(x+.5),v=px(roof+1),b=px(f);ink(c,DARK,u-4,v,9,b-v);ink(c,BARK,u-3,v+2,7,b-v-4);ink(c,WOOD,u-2,v+3,2,b-v-7);ink(c,TWINE,u-5,v+8,11,2);ink(c,TWINE,u-5,v+12,11,2);ink(c,CLAY,u-6,b-7,13,7);ink(c,SALT,u-5,b-8,11,2);}
function roof(c:C,r:RoomDef,l:number,h:number,fy:number){for(let x=l;x<=h;x++)for(let y=1;y<=fy-3;y++){if(at(r,x,y)!=='#'||at(r,x,y+1)!=='.')continue;const u=px(x),v=px(y+1);ink(c,DARK,u,v-5,TILE,5);ink(c,BARK,u+1,v-4,TILE-2,3);ink(c,WOOD,u+1,v-4,TILE-2);for(let j=2;j<TILE-1;j+=4)ink(c,TWINE,u+j,v-2,1);if(x%3===0)ink(c,'#b79972',u+3,v-7,4,3);break;}}
function wool(c:C,r:RoomDef,x:number,f:number){if(!dry(r,x-1,x+1,f,4))return;const u=px(x+.5),v=px(f);ink(c,DARK,u-17,v-22,34,3);ink(c,WOOD,u-15,v-21,30,2);for(const d of [-1,1]){seg(c,DARK,u+d*13,v-20,u+d*16,v-2,3);seg(c,WOOD,u+d*13,v-20,u+d*16,v-2);ink(c,DARK,u+d*16-4,v-2,8,2);}for(let i=0;i<8;i++){const a=u-12+i*3,b=v-27-(i%3);ink(c,'#726753',a,b,5,10);ink(c,i%2?'#c0a77e':'#e0cda4',a+1,b,3,8);ink(c,TWINE,a,b+6,4,1);}}
function jar(c:C,r:RoomDef,x:number,f:number){if(!dry(r,x,x,f,2))return;const u=px(x+.5),v=px(f);ink(c,DARK,u-6,v-3,13,3);for(let y=2;y<17;y++){const w=Math.max(3,Math.floor(6*Math.sin(y*Math.PI/19)));ink(c,'#7e503e',u-w,v-y,2*w+1);ink(c,CLAY,u-w+1,v-y,Math.max(1,2*w-2));if(y===7||y===13)ink(c,'#db9c6d',u-w,v-y,2*w+1);}ink(c,'#633e33',u-3,v-18,7,2);ink(c,'#d29d72',u-4,v-19,9);}
function view(c:C,r:RoomDef,l:number,h:number,f:number){
 if(!dry(r,l,h,f,4))return;
 const a=px(l),b=px(h+1),w=b-a,v=px(f),ascent=l>80;
 c.save();c.beginPath();c.rect(a,v-4*TILE,w,4*TILE-9);c.clip();
 c.globalAlpha=.45;
 for(let x=a;x<b;x++){
   const i=x-a,crest=v-55+Math.round(8*Math.sin(i*.034)+4*Math.sin(i*.071));
   ink(c,'#aa8273',x,crest,1,v-32-crest);
   const slope=v-42+Math.round(4*Math.sin(i*.061));ink(c,'#bd987d',x,slope,1,18);
   if(!ascent){const saltline=v-28+Math.round(3*Math.sin(i*.055));ink(c,'#e9debf',x,saltline,1,8);if(i%11<4)ink(c,'#cbbda6',x,saltline+2,1);}
 }
 if(ascent){
   // Distant rising trail, not a horizontal platform. Backdrop figures are subpixel scale.
   c.globalAlpha=.38;
   for(let i=0;i<w;i++){const t=i/w,y=v-14-Math.round(t*37+5*Math.sin(t*Math.PI*3));ink(c,'#936f58',a+i,y,1,2);if(i%67===17){ink(c,'#675d4f',a+i,y-5,1,5);ink(c,'#a96d51',a+i+1,y-5,3);}}
 }else{
   c.globalAlpha=.42;
   for(let i=0;i<9;i++){const u=a+7+Math.floor(hash2(i,f,235)*(w-14)),z=v-24+Math.floor(hash2(i,l,235)*6);ink(c,'#767e4d',u,z-7,2,7);ink(c,'#9b9c61',u-1,z-6,4,4);}
 }
 c.restore();
}
function local(c:C,r:RoomDef){
 view(c,r,29,32,11);view(c,r,92,112,11);
 roof(c,r,7,32,11);
 for(const x of [8,31]){const y=Array.from({length:7},(_,i)=>i+1).find(y=>at(r,x,y)==='#'&&at(r,x,y+1)==='.');if(y!==undefined)post(c,r,x,y,11);}
 wool(c,r,17,11);jar(c,r,10,11);jar(c,r,27,11);
 for(const [a,b,f] of [[7,32,11],[33,54,13],[55,83,11],[88,115,11],[64,72,33],[77,87,33]] as const)salt(c,r,a,b,f);
 for(const f of [11,14,17,20,23,26,29,32])tread(c,r,84,87,f);
 tread(c,r,73,76,31);
}
export function rimCloudEndArchitecture(room:RoomDef,end:RoomDef|undefined,road:RoomDef|undefined,base?:Paint):Paint|undefined{
 const here=isAuthoredRimCloudEnd(room),old=isAuthoredRimCloudRoad(room);
 if((!here&&!old)||!cloudEndLinked(here?room:end,old?room:road))return base;
 if(!here)return base;
 return(c)=>{c.save();local(c,room);c.restore();};
}
export function drawCloudEndKeeper(c:C,cx:number,floor:number,time:number){
 const spr=npcSprite(CLOUD_END_KEEPER_ID,CLOUD_END_KEEPER_FACE),i=frameIndex(0,Math.floor(time/52)%2,time%173<5?1:0,0);
 ink(c,'#56493a',cx-7,floor-1,14);
 c.drawImage(npcDetailFrame(CLOUD_END_KEEPER_ID,CLOUD_END_KEEPER_FACE,spr,i),Math.round(cx)-NPC_CX,Math.round(floor)-NPC_FY,NPC_W,NPC_H);
}
export function drawCloudEndSamovar(c:C,cx:number,floor:number,time:number){
 const d=(k:string,x:number,y:number,w:number,h=1)=>ink(c,k,cx+x,floor+y,w,h);
 // Rounded felt mat and alternating diamond embroidery.
 for(let i=0;i<7;i++){const w=37-Math.abs(3-i)*2;d(i===0?'#6e4840':i===5?'#b17b58':'#98634f',-w,-7+i,2*w+1);}
 d('#ceb38b',-31,-5,63);for(let i=-29;i<30;i+=8){d('#e2c297',i,-4,1,3);d('#d8a67e',i-2,-3,5);}
 // Carved stool on three visible legs; piола and bread on the tabletop.
 for(const [x,h] of [[-24,7],[4,8],[23,6]] as const){d('#513b2f',x,-h,3,h);d('#9e744b',x+1,-h,1,h-1);}
 for(let i=0;i<6;i++){const w=31-Math.abs(2-i)*2;d(i===0?'#d2a876':i===5?'#654b38':'#9c744f',-w,-13+i,2*w+1);}
 d('#dfbc8a',-26,-13,52);d('#654a35',-20,-18,13,2);d('#b58654',-19,-20,11,3);d('#d9b277',-17,-21,7,1);for(const x of [-16,-12,-9])d('#896140',x,-19,1,2);
 d('#514a43',-3,-14,11,2);d(LAPIS,-4,-20,13,1);d('#d8d2b7',-3,-21,11,2);d('#729091',-2,-19,9,3);d(LAPIS,-1,-16,7,1);d('#cfddd0',-1,-20,7);
 // Cast pedestal, broad shoulder, narrow neck, chimney and soot rim.
 d('#5e4936',10,-15,18,2);d('#b5824d',13,-17,12,2);d('#76523a',15,-21,8,4);
 for(let y=-42;y<=-21;y++){const k=(y+32)/11,w=Math.max(3,Math.floor(11*Math.sqrt(Math.max(.08,1-k*k))));d('#674631',19-w,y,2*w+1);d('#b77b4b',20-w,y,Math.max(1,w*2-1));if(w>4){d('#dbab71',21-w,y,2);d('#83563c',18+w,y,1);}}
 for(let i=0;i<5;i++){const y=-36+i,w=2+Math.min(i,4-i)*2;d('#d8b27a',19-w,y,2*w+1);d('#95613e',19-w+1,y,Math.max(1,2*w-1));}d('#f0c58a',19,-34,1,2);
 d('#754d35',9,-39,21,2);d('#dfae79',11,-41,17,2);d('#9a673e',15,-44,9,3);d('#e0ab68',17,-49,5,5);d('#76533c',16,-49,7);d('#d9ca94',17,-50,5);
 d('#805337',8,-36,3,2);d('#d2a06a',6,-35,2,9);d('#79533a',8,-27,4,2);d('#805337',28,-36,4,2);d('#d2a06a',32,-35,2,9);d('#79533a',28,-27,4,2);
 d('#694a32',27,-26,11,2);d('#dfb77b',37,-26,3,4);d('#9d6e44',35,-29,2,4);d('#e2c28c',34,-29,4);
 for(let i=0;i<4;i++){const t=(time*.36+i*9)%30;d(t<18?'#ddd4b8':'#abaaa0',19+Math.sin(t*.22+i)*2,-51-t*.33,t>19?2:1);}
}
