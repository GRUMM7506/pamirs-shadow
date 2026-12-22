import { TILE as t } from '../config';
import type { RoomDef } from '../world/room';
import { line } from './bossfx';
import type { SceneGlow } from './scenery';

type Paint=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const ink='#332933',wood='#765442',woodLit='#a57b56',iron='#545159',cloth='#725161',brass='#bc966d';
const solid=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x]==='#';
const open=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x]==='.';
const floorAt=(r:RoomDef,x:number,f:number)=>solid(r,x,f)&&open(r,x,f-1)&&open(r,x,f-2);

function last(c:CanvasRenderingContext2D,x:number,y:number,flip:boolean):void{
  c.fillStyle=ink;c.fillRect(x,y-3,12,3);c.fillRect(x+(flip?7:0),y-8,5,6);
  c.fillStyle=wood;c.fillRect(x+1,y-3,10,2);
  c.fillStyle=woodLit;c.fillRect(x+(flip?8:1),y-8,3,4);c.fillRect(x+3,y-4,6,1);
}

function workshop(c:CanvasRenderingContext2D,r:RoomDef,lights:SceneGlow[]):void{
  const f=14,base=f*t;
  // Bench sits behind the artisan; never paints a collidable top or
  // a duplicate person. Legs and loaded shelf share the stone foundation.
  if(![38,40,43,46,48].every(x=>floorAt(r,x,f)))return;
  const x=38*t+5,w=10*t-10,z=base-16;
  c.fillStyle=ink;c.fillRect(x,z-1,w,8);
  c.fillStyle=wood;c.fillRect(x+2,z,w-4,5);
  c.fillStyle=woodLit;c.fillRect(x+3,z,w-6,1);
  for(const post of [x+8,x+w-13]){
    c.fillStyle=ink;c.fillRect(post-2,z+5,9,11);
    c.fillStyle=wood;c.fillRect(post,z+6,5,10);
    c.fillStyle=iron;c.fillRect(post-2,base-4,9,4);
    c.fillStyle=brass;c.fillRect(post+1,base-3,2,1);
  }
  for(const [off,flip] of [[17,false],[31,true],[w-43,false],[w-27,true]] as const)
    last(c,x+off,z,flip);
  c.fillStyle=cloth;c.fillRect(x+48,z-1,22,2);
  c.fillStyle=woodLit;c.fillRect(x+54,z-3,5,2);c.fillRect(x+w-59,z-2,10,1);
  if(floorAt(r,51,f)&&open(r,51,f-3)&&open(r,51,f-4)){
    const st=51*t+6,sy=base-38;
    c.fillStyle=iron;c.fillRect(st-2,sy+8,5,30);
    c.fillStyle=woodLit;c.fillRect(st-4,base-4,9,4);
    c.fillStyle=ink;c.fillRect(st-6,sy-4,13,14);
    c.fillStyle=brass;c.fillRect(st-4,sy-2,9,10);
    c.fillStyle='#f6ce92';c.fillRect(st-1,sy,3,6);
    lights.push({x:st,y:sy+3,r:61,a:.42,color:'#f3b578',flicker:.013});
  }
}

function jamb(c:CanvasRenderingContext2D,r:RoomDef,x:number,warm:boolean):void{
  if(!floorAt(r,x,11)||!open(r,x,8)||!open(r,x,7))return;
  const px=x*t+t/2,f=11*t;
  c.fillStyle=ink;c.fillRect(px-4,f-32,8,32);
  c.fillStyle=warm?wood:iron;c.fillRect(px-2,f-28,4,28);
  c.fillRect(px-6,f-5,12,5);
  c.fillStyle=warm?woodLit:brass;c.fillRect(px-3,f-29,6,2);
  if(warm){
    c.fillStyle=cloth;c.fillRect(px-2,f-27,14,10);
    c.fillStyle=brass;
    line(c,px+1,f-25,px+4,f-22);line(c,px+4,f-22,px+7,f-25);
  }else{
    c.fillStyle='#889ca3';
    line(c,px-2,f-22,px+2,f-26);line(c,px-2,f-17,px+2,f-21);
  }
}

export function expeditionSharifShopArchitecture(r:RoomDef):Paint|undefined{
  if(r.id!=='k_sharif_shop'||r.zone!=='caves'||r.x!==-27||r.y!==18||r.w!==3||r.h!==2||
    r.footprint?.join('/')!=='111/111')return undefined;
  return(c,lights)=>{
    c.save();
    jamb(c,r,4,true);
    jamb(c,r,85,false);
    workshop(c,r,lights);
    c.restore();
  };
}
