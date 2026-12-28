import {TILE,VIEW_MAX_H,VIEW_MAX_W} from '../config';
import {hash2} from '../engine/rng';
import {T,type Solid,type Tilemap} from '../engine/tilemap';
import {EDGE_DEN,LOOKOUT_CHIMNEY,NEST_CELLAR,POPLAR_ROOTWAY,REED_LOFT,WILLOW_POOL} from '../world/tugai-rework';
import {line} from './bossfx';

type C=CanvasRenderingContext2D;
const DARK='#2b2418',BARK='#5b4930',BARK_MID='#7a6442',BARK_LIGHT='#a88d5e',CLAY='#c39a63',CREAM='#e6d7ae';
const px=(c:C,color:string,x:number,y:number,w:number,h:number):void=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const bar=(c:C,color:string,a:number,b:number,x:number,y:number,w=1):void=>{c.fillStyle=color;line(c,Math.round(a),Math.round(b),Math.round(x),Math.round(y),w);};
/** Кадр меньше комнаты: рисуем только видимое. */
const seen=(x:number,y:number,w:number,h:number):boolean=>x+w>-24&&x<VIEW_MAX_W+24&&y+h>-24&&y<VIEW_MAX_H+24;

/** Живой или гнилой корень на настоящей опоре. */
function rootBeam(c:C,x:number,y:number,w:number,rot:number,shake=0):void{
  if(!seen(x,y-30,w,70))return;
  const j=shake?(shake%4<2?1:-1):0;
  px(c,DARK,x-1+j,y,w+2,8);px(c,rot>0?'#6b5a41':BARK,x+j,y,w,6);px(c,rot>0?'#94815e':BARK_LIGHT,x+j,y,w,2);
  for(let i=3;i<w-2;i+=7){
    const h=hash2(i,w,31);
    px(c,rot>0?'#493c29':BARK_MID,x+i+j,y+2+Math.floor(h*3),4,1);
    bar(c,BARK,x+i+j,y+7,x+i+j+(h-.5)*7,y+11+h*9);
  }
  // Гнилой корень узнаётся до наступания: светлые сколы и пустоты, а не один цвет.
  if(rot>0)for(let i=0;i<rot;i++){const h=hash2(i,w,77);px(c,'#1d180f',x+3+h*(w-8)+j,y+1+(i%3)*2,3,2);px(c,CREAM,x+3+h*(w-8)+j,y+(i%3)*2,2,1);}
}
function claws(c:C,x:number,y:number,len=13):void{
  for(let i=0;i<4;i++){bar(c,'#1b150d',x+i*4,y+Math.abs(i-1.5)*2,x+i*4+4,y+len-(i%2)*3,2);bar(c,CLAY,x+i*4+2,y+Math.abs(i-1.5)*2,x+i*4+5,y+len-3-(i%2)*3);}
}
function ropeWalk(c:C,l:number,r:number,y:number):void{
  if(!seen(l,y-12,r-l,24))return;
  const w=r-l,sag=(k:number)=>Math.sin(k*Math.PI)*4;
  for(let i=0;i<=w;i+=6){
    const k=i/w;px(c,'#8b7347',l+i,y-13+sag(k),6,1);
    if(i%24===0)px(c,'#6d5a38',l+i,y-13+sag(k),1,14-sag(k));
    if(i<w){px(c,'#3b2f1e',l+i,y+1,5,4);px(c,i%12?'#8c7247':'#a3865a',l+i,y,5,2);}
  }
}

/** Рисуется поверх переднего камня: пробка сама лежит в его слое. */
export function edgePlug(c:C,ox:number,oy:number,map:Tilemap):void{
  const [l,top]=EDGE_DEN.plug;
  const plugX=ox+l*TILE,plugY=oy+top*TILE;
  if(seen(plugX,plugY-20,60,40)&&map.get(l,top)===T.BREAK){
    // Голая просевшая глина в траве, трещины и следы когтей видны с берега.
    px(c,'#8a6238',plugX+2,plugY-1,44,5);px(c,CLAY,plugX+5,plugY-1,36,2);
    for(let i=0;i<7;i++)px(c,i%2?'#e0b77c':'#3a2616',plugX+4+i*6,plugY+(i%3),4,1);
    bar(c,'#1b120a',plugX+6,plugY+1,plugX+14,plugY+15,1);bar(c,'#1b120a',plugX+42,plugY+1,plugX+33,plugY+13,1);bar(c,'#1b120a',plugX+14,plugY+15,plugX+10,plugY+27,1);
    claws(c,plugX+16,plugY+4,14);
  }
}
export function edgeDen(c:C,ox:number,oy:number,roots:readonly {solid:Solid;state:string;time:number}[],hold:number,roped:boolean,t:number):void{
  const [lx,ly]=EDGE_DEN.lair;
  for(const r of roots)if(r.state!=='fallen')rootBeam(c,ox+r.solid.x,oy+r.solid.y,r.solid.w,3+(r.state==='cracking'?Math.floor(r.time/hold*5):0),r.state==='cracking'?r.time:0);
  if(roped)ropeWalk(c,ox+EDGE_DEN.rope[0]*TILE,ox+(EDGE_DEN.rope[1]+1)*TILE,oy+EDGE_DEN.rope[2]*TILE);
  const x=ox+lx*TILE,y=oy+ly*TILE;
  if(!seen(x,y-60,64,60))return;
  claws(c,x+8,y-34,17);claws(c,x+30,y-41,14);
  for(let i=0;i<20;i++){const h=hash2(i,3,19);px(c,i%3?'#8d7a45':'#b39a5c',x+4+h*50,y-2-(i%4),6,1);}
  px(c,'#b4632f',x+13,y-22,2,1);px(c,'#c67b3c',x+17,y-20,3,1);
  if(!roped){for(let i=0;i<3;i++){px(c,'#a3865a',x+17,y-4-i*2,12-i,2);px(c,'#6d5a38',x+18,y-3-i*2,9-i,1);}}
  px(c,'#6f7472',x+41,y-13,8,10);px(c,t%90<12?'#e8efe2':'#a9b0a6',x+42,y-12,6,1);px(c,'#3c403d',x+43,y-9,5,1);px(c,'#3c403d',x+43,y-7,3,1);
}

export function reedLoft(c:C,ox:number,oy:number,limbs:readonly {solid:Solid;top:number;state:string;time:number}[],ripe:number,crack:number,done:boolean,t:number):void{
  limbs.forEach((l,i)=>{
    const s=l.solid,x=ox+s.x,y=oy+s.y,rest=oy+l.top,socket=i===0?x-20:ox+REED_LOFT.hall[0]*TILE,base=i===0?oy+28*TILE:rest+26;
    if(!seen(Math.min(socket,x),rest-40,s.w+80,110))return;
    // Ствол врос в настоящий пол или в стену, ветка пружинит от него.
    if(i===0){bar(c,DARK,socket,base,socket+3,rest+9,9);bar(c,BARK,socket,base,socket+3,rest+8,6);bar(c,BARK_LIGHT,socket-1,base-3,socket+1,rest+10);}
    else{bar(c,DARK,socket,base,x,rest+4,8);bar(c,BARK,socket,base-1,x,rest+3,5);}
    if(l.state==='snapped'){bar(c,BARK_MID,x-6,rest+5,x+s.w-10,rest+34,3);bar(c,CREAM,x-7,rest+3,x-2,rest+6,2);return;}
    const ready=l.state==='bend'&&l.time>=ripe,shiver=ready?(t%4<2?1:0):0,n=8;
    for(let k=0;k<n;k++){
      const a=k/n,b=(k+1)/n,dip=(v:number)=>rest+(y-rest)*v*v;
      const xa=(i===0?socket+3:x)+(x+s.w+6-(i===0?socket+3:x))*a,xb=(i===0?socket+3:x)+(x+s.w+6-(i===0?socket+3:x))*b;
      bar(c,DARK,xa,dip(a)+4+shiver,xb,dip(b)+4+shiver,6-Math.floor(k/3));bar(c,ready?'#c2a25d':BARK_MID,xa,dip(a)+2+shiver,xb,dip(b)+2+shiver,3);
    }
    px(c,ready?CREAM:BARK_LIGHT,x,y,s.w,1);px(c,BARK,x,y+1,s.w,3);
    for(let k=0;k<7;k++){
      const h=hash2(k,i,51),lx=x+4+k*(s.w/7),fall=l.state==='bend'?Math.floor(l.time/8):0;
      px(c,k%2?'#8f9c4a':'#6d7c3a',lx,y+5+h*5+(ready&&k%2?fall:0),4,2);px(c,'#b8c85a',lx+1,y+5+h*5,1,1);
    }
    if(l.time>crack-14)for(let k=0;k<3;k++)px(c,CREAM,x+8+k*16,y+1+(t+k)%3,3,1);
  });
  const [l,r,f]=REED_LOFT.platform,x=ox+l*TILE,y=oy+f*TILE,w=(r-l+1)*TILE,roof=oy+REED_LOFT.hall[1]*TILE;
  if(!seen(x-20,roof,w+40,y-roof+50))return;
  for(const dx of [3,w-4]){bar(c,'#6d5a38',x+dx,roof,x+dx,y,2);bar(c,'#a3865a',x+dx,roof,x+dx,y);}
  px(c,'#3b2f1e',x-4,y,w+8,6);for(let i=-4;i<w+4;i+=9)px(c,i%2?'#9a7f50':'#86703f',x+i,y,8,3);
  // Столб с семью зарубками.
  px(c,DARK,x+14,roof,7,y-roof);px(c,BARK,x+15,roof,5,y-roof);
  for(let i=0;i<7;i++)px(c,i===6?CREAM:'#c9b27c',x+14,y-7-i*6,i===6?7:5,1);
  if(!done){px(c,'#8a5c3c',x+w/2+2,y-8,14,8);px(c,'#b98154',x+w/2+3,y-7,12,2);px(c,CREAM,x+w/2+8,y-8,2,8);}
  else{px(c,'#6b4a33',x+w/2+2,y-3,14,3);}
}

export function hangingRoot(c:C,ax:number,ay:number,x:number,y:number):void{
  if(!seen(Math.min(ax,x)-8,ay,Math.abs(ax-x)+16,y-ay+12))return;
  const mx=(ax+x)/2+(x-ax)*.12,my=(ay+y)/2;
  bar(c,DARK,ax,ay,mx,my,5);bar(c,DARK,mx,my,x,y-2,4);bar(c,BARK_MID,ax,ay,mx,my,3);bar(c,BARK_MID,mx,my,x,y-2,2);bar(c,BARK_LIGHT,ax-1,ay,mx-1,my);
}
export function poplarRootway(c:C,ox:number,oy:number,lowered:boolean,t:number):void{
  const top=oy+POPLAR_ROOTWAY.hall[1]*TILE;
  for(const [x,y] of POPLAR_ROOTWAY.rings)hangingRoot(c,ox+(x+.5)*TILE+(x%2?5:-5),top,ox+(x+.5)*TILE,oy+(y+.5)*TILE);
  // Свод из корней над всей галереей.
  for(let i=0;i<26;i++){
    const h=hash2(i,8,5),x=ox+(56+i*2.35)*TILE;
    if(!seen(x-20,top,40,60))continue;
    bar(c,BARK,x,top,x+(h-.5)*34,top+9+h*26,h>.6?3:2);bar(c,BARK_MID,x-1,top,x-1+(h-.5)*30,top+8+h*20);
  }
  const mouth=ox+POPLAR_ROOTWAY.mouth[0]*TILE,my=oy+POPLAR_ROOTWAY.mouth[1]*TILE;
  if(seen(mouth,my,60,60)){bar(c,BARK,mouth,my,mouth+26,my+9,4);bar(c,BARK_LIGHT,mouth,my-1,mouth+22,my+6);bar(c,BARK,mouth+3,my,mouth-3,my+22,3);}
  if(lowered){
    const [l,r,y]=POPLAR_ROOTWAY.bridge;
    for(let x=l;x<=r;x++){
      const sx=ox+x*TILE,sy=oy+y*TILE;if(!seen(sx,sy,TILE,14))continue;
      px(c,DARK,sx,sy+2,TILE,6);px(c,BARK,sx,sy,TILE,6);px(c,BARK_LIGHT,sx+(x%3)*2,sy,9,1);px(c,BARK_MID,sx+(x%4)*3,sy+3,5,1);
      if(x%5===0)bar(c,BARK,sx+6,sy+6,sx+2,sy+15,2);
    }
  }
  const [sl,,sy]=POPLAR_ROOTWAY.shelf,x=ox+sl*TILE,y=oy+sy*TILE;
  if(!seen(x,y-64,112,70))return;
  // Дупло: тёмная сердцевина ствола, внутри детское добро.
  for(let i=0;i<16;i++){
    const h=hash2(i,6,61),spread=i>12?(i-12)*3:0;
    px(c,i%4?BARK:'#514027',x+36-spread-h*3,y-64+i*4,62+spread*2+h*5,4);px(c,BARK_MID,x+37-spread-h*3,y-64+i*4,4+h*4,3);px(c,'#46371f',x+88+h*5,y-63+i*4,4,3);
  }
  for(let i=0;i<12;i++){const w=i<5?20+i*5:42;px(c,'#18120b',x+67-w/2,y-47+i*4,w,4);if(i>1)px(c,'#2a2015',x+67-w/2+4,y-46+i*4,w-8,4);}
  bar(c,BARK_LIGHT,x+46,y-26,x+50,y-40);bar(c,BARK_LIGHT,x+50,y-40,x+58,y-47);
  px(c,'#8c7a56',x+52,y-22,16,11);px(c,'#c96f45',x+59,y-18,2,2);px(c,'#c96f45',x+61,y-16,2,2);px(c,'#c96f45',x+61,y-18,1,1);
  bar(c,'#a3865a',x+74,y-1,x+74,y-9,2);bar(c,'#a3865a',x+74,y-9,x+71,y-14);bar(c,'#a3865a',x+75,y-9,x+78,y-14);
  px(c,'#6f7472',x+64,y-7,9,7);px(c,t%110<10?'#eef2e6':'#a9b0a6',x+64,y-7,9,1);
}

export function nestCellar(c:C,ox:number,oy:number,stump:Solid,blows:number,shake:number,done:boolean,t:number):void{
  const x=ox+stump.x+(shake?(shake%4<2?1:-1):0),y=oy+stump.y,w=stump.w;
  if(seen(x-8,y-6,w+16,60)){
    if(stump.active){
      px(c,DARK,x-1,y+1,w+2,stump.h-1);px(c,BARK,x,y+2,w,stump.h-2);
      // Срез с годовыми кольцами, рваная кора и корни, вцепившиеся в пол.
      px(c,'#a98b57',x+1,y,w-2,5);px(c,'#cdb07a',x+3,y,w-7,2);px(c,'#7a6038',x+9,y+2,13,1);px(c,'#7a6038',x+12,y+1,6,1);
      for(let i=0;i<7;i++){const h=hash2(i,5,44);bar(c,i%2?BARK_MID:'#3d2f1b',x+2+i*4.6,y+5,x+1+i*4.6+(h-.5)*5,y+30,i%3?1:2);}
      px(c,'#3d2f1b',x+19,y+12,5,4);px(c,DARK,x+20,y+13,3,2);
      for(let i=0;i<3;i++)px(c,'#6d7c3a',x-1+i*3,y+3+i*2,3,2);
      bar(c,BARK,x+w-5,y+24,x+w+13,y+33,4);bar(c,BARK_LIGHT,x+w-4,y+23,x+w+9,y+30);
      // Белёсые следы клыков на высоте зверя, а не героя.
      for(let i=0;i<4;i++)px(c,CREAM,x+w-4,y+20+i*3,4-(i%2),1);
      if(blows)for(const [a,b,d,e] of [[w,24,w-12,17],[w-12,17,w-19,26],[w-12,17,w-15,6]] as const)bar(c,'#160f08',x+a,y+b,x+d,y+e,2);
      bar(c,BARK,x+w-2,y+30,x+w+8,y+33,3);
    }else{bar(c,BARK,x-2,y+31,x+4,y+41,3);bar(c,BARK_LIGHT,x+w,y+32,x+w-5,y+40,2);px(c,CREAM,x+w-6,y+33,2,2);}
  }
  const fx=ox+NEST_CELLAR.find[0]*TILE,fy=oy+(NEST_CELLAR.find[1]+1)*TILE;
  if(!seen(fx-20,fy-30,60,30))return;
  px(c,'#4c4436',fx-2,fy-(done?6:12),16,done?6:12);px(c,'#776a4f',fx,fy-(done?6:12),11,2);px(c,'#a08c62',fx+4,fy-(done?7:14),4,3);
  for(let i=0;i<9;i++){const a=i/8*Math.PI*1.5;px(c,t%100===i?'#eef2e6':'#8d9390',fx+22+Math.cos(a)*7,fy-9+Math.sin(a)*7,1,2);}
}

function bird(c:C,x:number,y:number,flip:boolean,fly:boolean,t:number):void{
  const b=(col:string,dx:number,dy:number,w:number,h:number)=>px(c,col,x+(flip?-dx-w:dx),y+dy,w,h);
  if(fly){b(t%6<3?'#2f7f9e':'#49a9c2',-7,t%6<3?-14:-5,7,4);}
  b('#1f5a75',-7,-5,5,2);b('#2f7f9e',-4,-8,8,5);b('#d98a45',-2,-5,6,4);b('#2f7f9e',1,-12,6,5);b('#74d0dd',2,-12,4,1);b(CREAM,4,-9,2,2);b('#14202a',5,-11,1,1);b('#2a2a2a',7,-10,5,1);
  if(!fly)b('#c96f45',0,-1,1,1);
}
export function lookoutChimney(c:C,ox:number,oy:number,perches:readonly {solid:Solid;state:string;time:number}[],pose:{x:number;y:number;fly:boolean;flip:boolean}|null,t:number,done:boolean):void{
  for(const r of perches){
    if(r.state==='fallen')continue;
    const s=r.solid,x=ox+s.x,y=oy+s.y+(r.state==='cracking'?Math.floor(r.time/3):0);
    if(!seen(x-20,y-6,s.w+40,20))continue;
    // Все ветки одинаковы на вид: крепкие выдаёт только птица.
    const left=(s.x/TILE)<55,wall=left?x-14:x+s.w+14;
    if(s.y<19*TILE){bar(c,DARK,wall,y+7,left?x:x+s.w,y+3,5);bar(c,BARK,wall,y+6,left?x:x+s.w,y+2,3);}
    else{bar(c,BARK,x+s.w/2,y+3,x+s.w/2+(left?-9:9),y-20,1);bar(c,BARK,x+s.w/2,y+3,x+s.w/2+(left?7:-7),y-24,1);}
    px(c,DARK,x-1,y,s.w+2,6);px(c,BARK_MID,x,y,s.w,4);px(c,BARK_LIGHT,x+2,y,s.w-6,1);px(c,'#8f9c4a',left?x+s.w-4:x,y-3,3,3);
  }
  const [nl,,,nb]=LOOKOUT_CHIMNEY.nest,x=ox+LOOKOUT_CHIMNEY.perch[0]*TILE+8,y=oy+(nb+1)*TILE;
  if(seen(ox+nl*TILE,y-50,130,52)){
    for(let i=0;i<26;i++){const h=hash2(i,4,9);px(c,i%3?'#6d5a38':'#a3865a',x-13+h*22,y-1-(i%5),6,1);}
    if(done||!pose)for(let i=0;i<3;i++)px(c,'#dfe3d2',x-6+i*4,y-7,3,3);
    px(c,'#4d86a8',x-11,y-5,1,3);px(c,'#4d86a8',x-7,y-5,1,3);
    if(!done&&!pose)for(let i=0;i<9;i++)bar(c,i%2?'#8f9c4a':'#6d7c3a',x-14+i*3,y,x-10+i*3,y-15);
    bar(c,CLAY,ox+45*TILE,y-26,ox+47*TILE,y-26);bar(c,CLAY,ox+45*TILE,y-22,ox+46.4*TILE,y-22);
  }
  if(pose&&seen(pose.x-12,pose.y-20,24,24))bird(c,pose.x,pose.y,pose.flip,pose.fly,t);
}

export function willowPool(c:C,ox:number,oy:number,done:boolean,t:number):void{
  const pool=WILLOW_POOL,bx=ox+15.5*TILE,by=oy+25*TILE;
  if(seen(bx-30,by-40,60,50)){
    // Из-под корня просачиваются пузыри и мокрое пятно: пустота слышна раньше, чем видна.
    for(let i=0;i<4;i++){const k=((t+i*23)%92)/92;px(c,k>.75?'#d8efe2':'#9ed8c8',bx-9+i*6,by-3-k*13,k>.5?2:3,k>.5?2:3);}
  }
  for(const [l,u,r,b] of [pool.curtain,pool.sill,pool.bell]){
    const x=ox+l*TILE,y=oy+u*TILE,w=(r-l+1)*TILE,h=(b-u+1)*TILE;
    if(!seen(x-10,y,w+20,h))continue;
    for(let i=0;i<5;i++){const h2=hash2(i,l,12),dx=2+i*(w-4)/4;bar(c,i%2?BARK:'#4a3b26',x+dx,y+2,x+dx+(h2-.5)*9,y+h-3,3);bar(c,BARK_MID,x+dx-1,y+4,x+dx+(h2-.5)*8,y+h-8);}
  }
  const [sl,,f]=pool.shelf,x=ox+sl*TILE,y=oy+f*TILE;
  if(!seen(x,y-20,64,24))return;
  px(c,'#7d6a4a',x+20,y-4,9,4);px(c,'#8f9aa0',x+47,y-2,9,1);px(c,'#c96f45',x+8,y-3,8,3);px(c,'#a3583a',x+15,y-2,5,2);px(c,CREAM,x+40,y-3,3,3);
  if(!done){px(c,'#d9a94e',x+31,y-4,3,2);px(c,t%80<9?'#fff4c0':'#e6c86a',x+34,y-3,3,2);px(c,'#b98a3c',x+29,y-2,3,2);}
}
export function willowKnot(c:C,ox:number,oy:number,map:Tilemap):void{
  const pool=WILLOW_POOL,bx=ox+15.5*TILE,by=oy+25*TILE;
  if(!seen(bx-30,by-10,60,30))return;
  if(map.get(pool.plug[0],pool.plug[1])===T.BREAK){
    // Узел корня вспучил дёрн; светлая расщелина посередине дышит.
    for(let i=0;i<4;i++)bar(c,i%2?BARK:DARK,bx-26+i*3,by+1,bx-4+i*5,by-5+i,4);
    bar(c,BARK_MID,bx+3,by-5,bx+27,by+2,4);bar(c,BARK_LIGHT,bx-20,by-2,bx-3,by-6);bar(c,BARK_LIGHT,bx+4,by-6,bx+20,by-2);
    px(c,'#17120b',bx-4,by-5,7,7);px(c,'#8fc9b8',bx-2,by-1,3,2);
    bar(c,'#17120b',bx,by+2,bx-7,by+14);bar(c,'#17120b',bx,by+2,bx+8,by+12);
  }
}
/** Струи видны только там, где действительно несёт. */
export function willowFlow(c:C,ox:number,oy:number,phase:'slack'|'warn'|'surge',t:number,exposed:(tx:number,ty:number)=>boolean,map:Tilemap):void{
  const [l,u,r,b]=WILLOW_POOL.flow,n=phase==='slack'?26:phase==='warn'?48:92,speed=phase==='slack'?.15:phase==='warn'?.6:3.4;
  c.save();
  for(let i=0;i<n;i++){
    const h=hash2(i,2,91),v=hash2(i,7,33),span=(r-l+1)*TILE,wx=l*TILE+(((h*span-t*speed*(.7+v*.5))%span)+span)%span,wy=(u+.4+v*(b-u))*TILE;
    if(!seen(ox+wx,oy+wy,20,2))continue;
    if(map.at(wx,wy)!==T.WATER||map.at(wx+10,wy)!==T.WATER||!exposed(wx/TILE,wy/TILE))continue;
    c.globalAlpha=phase==='surge'?.62:phase==='warn'?.5:.25;
    px(c,i%3?'#a8e0d0':'#d8efe2',ox+wx,oy+wy,phase==='surge'?14:phase==='warn'?5:3,1);
    if(i%9===0){c.globalAlpha=.85;px(c,'#a8b45a',ox+wx,oy+wy-1,4,2);}
  }
  c.restore();
}
