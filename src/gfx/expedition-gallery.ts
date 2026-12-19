import { TILE } from '../config';
import { CELL_H, CELL_W, type RoomDef } from '../world/room';
import { isAuthoredFannGallery } from '../world/fann-gallery';

type C = CanvasRenderingContext2D;
type P = readonly [number, number];
const t = TILE;
const soot='#2e2639', stone='#4e435b', iron='#736779', wood='#745b60', bevel='#a18076';

function rect(c:C,color:string,x:number,y:number,w:number,h:number) {
  if(w<=0||h<=0)return;
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}

function face(c:C,col:string,points:readonly P[]) {
  c.fillStyle=col;
  const ys=points.map(a=>a[1]);
  for(let y=Math.floor(Math.min(...ys));y<Math.ceil(Math.max(...ys));y++){
    const h=y+.5,cross:number[]=[];
    for(let i=0;i<points.length;i++){
      const a=points[i]!,b=points[(i+1)%points.length]!;
      if((a[1]<=h)===(b[1]<=h))continue;
      cross.push(a[0]+(b[0]-a[0])*(h-a[1])/(b[1]-a[1]));
    }
    cross.sort((a,b)=>a-b);
    for(let i=1;i<cross.length;i+=2){
      const l=Math.round(cross[i-1]!),r=Math.round(cross[i]!);
      if(r>l)c.fillRect(l,y,r-l,1);
    }
  }
}
const veins=(c:C,color:string,p:readonly P[]) => face(c,color,p.map(([x,y])=>[x*t,y*t] as const));

function quietRock(c:C,x:number,y:number,w:number,h:number,seed:number) {
  veins(c,soot,[[x,y+1.7],[x+w*.28,y+.32],[x+w*.56,y+.8],[x+w*.79,y],
    [x+w,y+1.45],[x+w,y+h],[x,y+h]]);
  veins(c,stone,[[x,y+2.65],[x+w*.29,y+.68],[x+w*.61,y+1.67],[x+w*.82,y+.67],
    [x+w,y+2.55],[x+w,y+h-.15],[x,y+h-.75]]);
  for(let i=1.4;i<w-1;i+=2.9){
    const h0=y+2.1+(i*2.7+seed)%Math.max(2,h-4.2);
    veins(c,'#625168',[[x+i-.28,h0+.32],[x+i+.17,h0],[x+i+.61,h0+.17],[x+i+.3,h0+.41]]);
  }
}

function lantern(c:C,x:number,roof:number,y:number,activeAnchor=false) {
  rect(c,soot,x-2,roof,4,y-roof);
  for(let u=roof+3;u<y-3;u+=5)rect(c,iron,x-1,u,2,3);
  rect(c,iron,x-4,roof,9,2);
  rect(c,bevel,x-2,roof,4,1);
  face(c,soot,[[x-6,y],[x-3,y-3],[x+4,y-3],[x+7,y],[x+8,y+14],[x+5,y+17],
    [x-4,y+17],[x-7,y+14]]);
  rect(c,wood,x-4,y-2,9,2);
  rect(c,iron,x-6,y+1,13,2);
  rect(c,activeAnchor?'#835f54':'#665968',x-4,y+4,9,8);
  rect(c,soot,x,y+4,2,9);
  rect(c,wood,x-5,y+13,11,2);
  rect(c,bevel,x-3,y+14,6,1);
}

function bracket(c:C,x:number,top:number,base:number) {
  rect(c,soot,x-5,top,10,base-top);
  rect(c,wood,x-3,top+1,6,base-top-5);
  rect(c,bevel,x-2,top+4,1,base-top-10);
  for(let k=top+14;k<base-6;k+=16)rect(c,iron,x-5,k,10,3);
  for(const y of [top,base-4])rect(c,iron,x-7,y,14,4);
}

function workbench(c:C,x:number,f:number) {
  bracket(c,x-28,f-21,f);
  bracket(c,x+30,f-21,f);
  rect(c,soot,x-36,f-26,72,7);
  rect(c,wood,x-34,f-26,68,4);
  rect(c,bevel,x-34,f-26,66,1);
  rect(c,'#68505b',x-22,f-17,10,3);
  rect(c,'#68505b',x+10,f-17,12,3);
  // A leather offcut and an unused boot, not glitter or interactable loot.
  face(c,'#63535f',[[x-22,f-26],[x-21,f-36],[x-17,f-38],[x-14,f-35],[x-14,f-29],
    [x-7,f-28],[x-6,f-26]]);
  face(c,'#766579',[[x+7,f-26],[x+15,f-31],[x+19,f-28],[x+23,f-27],[x+20,f-26]]);
}

function hangingSteps(c:C,room:RoomDef) {
  for(let y=1;y<room.rows.length;y++) {
    const row=room.rows[y]!;
    for(let x=1;x<row.length-1;) {
      if(row[x]!=='='){x++;continue;}
      const l=x++;
      while(row[x]==='=')x++;
      for(const u of [l,x-1]){
        let above=y;
        while(above>0 && room.rows[above-1]?.[u]!=='#')above--;
        const px=u*t+8,py=y*t;
        if(above>0 && above<y) {
          rect(c,'#4d4157',px,above*t,2,py-above*t);
          rect(c,iron,px-3,above*t+1,8,2);
        }
        rect(c,soot,px-6,py+1,12,6);
        rect(c,wood,px-5,py+2,10,3);
        rect(c,bevel,px-2,py+3,3,1);
      }
    }
  }
}

export function fannGalleryArchitecture(room:RoomDef) {
  if(!isAuthoredFannGallery(room) || !room.ents?.some(e=>e.type==='galleryEcho'))return undefined;
  const station=(role:string)=>room.ents?.find(e=>e.type==='galleryEcho'&&e.role===role);
  return(c:C):void=>{
    c.save();
    c.beginPath();
    for(let j=0;j<room.h;j++)for(let i=0;i<room.w;i++)
      if(room.footprint?.[j]?.[i]==='1')c.rect(i*CELL_W*t,j*CELL_H*t,CELL_W*t,CELL_H*t);
    c.clip();
    c.save();c.globalAlpha=.46;
    quietRock(c,31,1,53,17,1);
    quietRock(c,31,16,56,27,2);
    quietRock(c,78,18,41,11,3);
    quietRock(c,28,33,24,16,4);
    quietRock(c,31,49,37,16,5);
    c.restore();

    const caller=station('caller');
    if(caller){
      const x=(caller.x+.5)*t,f=(caller.y+1)*t;
      for(const dx of [-9,-4,0,4,9]){
        const pos=x+dx*t;
        const tx=Math.round(pos/t-.5);
        let roof=caller.y-3;
        while(roof>0 && room.rows[roof-1]?.[tx]!=='#')roof--;
        if(roof>0)lantern(c,pos,roof*t,f-(dx===0?62:66+Math.abs(dx)),dx===0);
      }
      rect(c,soot,x-11,f-10,22,10);
      rect(c,wood,x-12,f-11,24,3);
      rect(c,bevel,x-8,f-11,15,1);
    }

    const keeper=station('keeper');
    if(keeper) {
      const x=(keeper.x+.5)*t,f=(keeper.y+1)*t;
      veins(c,'#443748',[[keeper.x-1.65,keeper.y+1],[keeper.x-1.2,keeper.y-3.2],
        [keeper.x+.3,keeper.y-4],[keeper.x+1.7,keeper.y-3.15],[keeper.x+2,keeper.y+1]]);
      // Closed, pinned planks. The local illuminated mark depicts the
      // latch, not a glowing portal through this wall.
      for (let i=0;i<6;i++) {
        const u=x-19+i*6,top=f-55+(i===5?2:i%2);
        rect(c,i%2?'#64505d':'#5d4b58',u,top,5,f-top-2);
        rect(c,'#775e66',u+1,top+5,1,23-(i*3)%10);
        rect(c,'#493a50',u+3,top+26,1,15+(i%2)*4);
      }
      for(const u of [x-23,x+23])bracket(c,u,f-60,f);
      rect(c,wood,x-27,f-61,54,5);
      for(const y of [f-49,f-10]) {
        rect(c,iron,x-19,y,38,3);
        for(const u of [x-15,x+13])rect(c,bevel,u,y+1,2,1);
      }
      rect(c,soot,x-21,f-3,42,3);
    }

    const traveler=station('traveler');
    if(traveler)workbench(c,(traveler.x+.5)*t,(traveler.y+1)*t);
    hangingSteps(c,room);
    c.restore();
  };
}
