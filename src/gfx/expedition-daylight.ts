import { TILE } from '../config';
import { DAYLIGHT } from '../world/expedition-daylight';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function daylightArchitecture(room:RoomDef) {
  if(room.id!=='r_sogd_daylight'||room.footprint?.[2]!=='01') return undefined;
  return (ctx:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE, ink='#362a27', clay='#6e4b39', wear='#a07e61', cool='#647170';
    const box=(x:number,y:number,w:number,h:number,c:string):void=>{
      if(w<=0||h<=0)return;
      ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    function strap(x:number,y:number,u:number,v:number,c:string):void{
      const len=Math.max(Math.abs(u-x),Math.abs(v-y));
      for(let i=0;i<=len;i++) box(x+(u-x)*i/(len||1),y+(v-y)*i/(len||1),3,2,c);
    }
    function post(x:number,y:number,f:number,w:number, glazed=false):void{
      box(x-w/2,y,w,f-y,ink);
      box(x-w/2+2,y+4,w-4,f-y-7,glazed?'#4e5651':clay);
      for(let j=y+9,n=0;j<f-5;j+=8,n++){
        box(x-w/2+2,j,w-4,1,'#483831');
        box(x-w/2+3+n%3,j+2,1,5,glazed?cool:wear);
      }
      box(x-w/2-2,y,w+4,4,glazed?cool:wear);
      box(x-w/2-2,f-4,w+4,4,'#534036');
    }
    function arch(x:number,u:number,y:number,rise:number,c:string):void{
      const span=u-x;
      for(let i=0;i<=20;i++){
        const at=x+span*i/20, fy=y-rise*Math.sin(Math.PI*i/20), width=Math.ceil(span/20)+1;
        box(at,fy,width,6,ink); box(at,fy-2,width-1,5,c);
        if(i%2===0)box(at,fy-2,1,4,'#665145');
      }
    }
    // An old side corridor and the blue-grey chimney footing frame the
    // route under the approach. No painted opening where future walls stand.
    for(const [a,b] of [[4,9],[21,28]] as const){
      post(a*t,6*t,11*t,14,true); post(b*t,6*t,11*t,14,true);
      arch(a*t,b*t,6*t,26,'#7b8280');
    }
    const hatchL=11*t+2,hatchR=18*t+9;
    post(hatchL,0,11*t,9,true);post(hatchR,0,11*t,9,true);
    for(const [a,b,y] of [[11,18,2],[11,19,5],[10,18,8]] as const) {
      box(a*t,y*t+2,(b-a+1)*t,3,'#685645');
      box(hatchL-3,y*t+3,8,4,cool);
      box(hatchR-3,y*t+3,8,4,cool);
    }
    // Two upright rails are socketed into real stone below the throat
    // and at the wheel floor. Every staggered board has a visible stay.
    const left=36*t,right=51*t+7;
    post(left,11*t,45*t,12,true);
    post(right,11*t,45*t,13,true);
    for(const [a,b,y] of DAYLIGHT.shaft){
      const fy=y*t,out=(b+1)*t;
      if(a*t>left)box(left+3,fy+2,a*t-left+4,4,'#5c4c40');
      if(out<right)box(out-3,fy+2,right-out+7,4,'#5c4c40');
      strap(Math.max(a*t+8,left+7),fy+3,left+4,fy+16,'#736153');
      strap(Math.min(out-8,right-4),fy+3,right,fy+16,'#736153');
      box(left-3,fy+14,9,3,'#776958');box(right-4,fy+14,9,3,'#776958');
    }
    for(const [x,y] of [[36,15],[51,24],[36,33],[43,42]] as const){
      const a=x*t+1,b=y*t;
      box(a-4,b-2,10,8,ink);
      box(a-2,b-2,6,4,'#bc9c74');
      lights.push({x:a+1,y:b,r:43,a:.27,color:y<33?'#adb9aa':'#e6b682',flicker:.015});
    }
    // The frame sprite owns its arch and moving gear. Its stone back wall
    // and horizontal saddle here seat the light slit in the side foundation.
    const hub=(DAYLIGHT.control[0]+.5)*t, f=DAYLIGHT.workFloor*t;
    box(hub-64,38*t-2,7*t,8,'#564237');
    box(hub-63,38*t,7*t-2,2,'#ae8b68');
    box(hub-58,38*t+4,5,26,'#745947');
    box(hub+43,38*t+4,5,26,'#745947');
    post(48*t+2,39*t,f,10);
    post(58*t-2,39*t,f,11);
    box(hub-52,f-3,99,3,'#a58161');
    for(const x of [hub-56,hub+44])box(x,f-14,5,14,'#664939');
    // The wisp bay is low and different: narrow stone ribs instead of a
    // second luminous vault. The lower equipment never lights the stairs.
    for(const [a,b,y] of DAYLIGHT.service){
      const floor=(y<56?57:64)*t;
      for(const x of [a+1,b-1])post((x+.4)*t,y*t,floor,8);
    }
    box(48*t,54*t-1,10*t,4,'#674c3f');
    box(48*t,54*t+2,10*t,1,'#977962');
    post(57*t+6,54*t,64*t,14);
    // Warm bronze jambs share the Daylight mechanism without painting a
    // second door. Its native dynamic gate draws the actual moving screen.
    box(58*t-2,40*t-4,2*t+2,5,'#9c7655');
    box(58*t-3,40*t+1,4,5*t-4,'#8f7157');
    box(58*t-4,45*t-2,2*t+4,2,'#ac8868');
    vaultLower();
    function vaultLower():void{
      const l=49*t,r=57*t+6,y=57*t;
      arch(l,r,y,29,'#6d564d');
      post(l,y,64*t,10);
    }
  };
}
