/** Lantern states are observable signals, not replacements for the native arena state. */
export type WatchSignalState='banked'|'watch'|'recorded';

export function drawWatchSignal(c:CanvasRenderingContext2D,x:number,floor:number,state:WatchSignalState,time:number,upper=false):void{
  const h=upper?29:37, y=floor-h;
  const rect=(color:string,dx:number,dy:number,w:number,ht:number)=>{
    c.fillStyle=color;c.fillRect(Math.round(x+dx),Math.round(y+dy),w,ht);
  };
  // Thick footing on real flags or planks; no floating cage.
  rect('#392e38',-10,h-4,20,4);
  rect('#81685e',-8,h-4,16,1);
  rect('#544348',-4,15,8,h-19);
  rect('#a17c61',-3,17,2,h-21);
  rect('#302b37',-9,2,18,15);
  rect('#766365',-8,4,3,11);
  rect('#8f795e',6,4,2,11);
  rect('#65534c',-11,0,22,4);
  rect('#9f8261',-9,0,18,1);
  rect('#443840',-6,-4,12,4);
  rect('#aa8871',-4,-4,8,1);
  rect('#40363f',-2,-7,4,3);
  rect('#5e4f57',-10,14,20,3);
  const active=state!=='banked';
  rect(state==='recorded'?'#83bead':active?'#b87753':'#64737e',-5,4,11,10);
  if(active){
    const shade=state==='recorded'?'#c9eee1':'#ffc881';
    rect(shade,-2,3,5,10);
    rect(state==='recorded'?'#eefff5':'#fff1cc',0,5+Math.floor((1+Math.sin(time*.38))*1.5),2,6);
  }else{
    rect('#8c9ba5',-4,5,2,7);
    rect('#494a56',1,4,2,10);
  }
  if(!upper){
    // Wind pulls this short marked cloth. Neither fabric nor colors stand for a collider.
    for(let i=0;i<18;i++){
      const bend=Math.round(i*.16+Math.sin(i*.37+time*.2)*i*.15);
      rect(i%8<2?'#c09d78':'#986b60',8+i,18+bend,1,i>13?3:5);
    }
  }
}

/** A small attention pulse around the real ring, only after the lower watch is won. */
export function drawWatchRingPulse(c:CanvasRenderingContext2D,x:number,y:number,time:number):void{
  if(time%45>=30)return;
  const widen=time%45>=15?2:0,r=10+widen;
  c.fillStyle='#d8bd98';
  for(const [dx,dy] of [[-r,0],[r,0],[0,-r],[0,r]] as const){
    c.fillRect(Math.round(x+dx)-(dx===0?1:0),Math.round(y+dy)-(dy===0?1:0),dx===0?3:1,dy===0?3:1);
  }
}

/** Secured wicker cart and iron catch, low to the existing stone, with no premature glow. */
export function drawWatchBasket(c:CanvasRenderingContext2D,x:number,floor:number,released:boolean):void{
  const rect=(color:string,dx:number,dy:number,w:number,h:number)=>{
    c.fillStyle=color;c.fillRect(Math.round(x+dx),Math.round(floor+dy),w,h);
  };
  rect('#40333c',-13,-4,27,4);
  rect('#77635e',-11,-4,23,1);
  rect('#473940',-10,-20,20,3);
  rect('#766050',-8,-17,16,12);
  rect('#94775d',-7,-15,14,9);
  for(let i=0;i<3;i++){
    rect('#675044',-8,-15+i*3,16,1);
    rect('#b0916b',-7+i*5,-14,1,8);
  }
  rect('#554751',10,-21,3,17);
  rect('#836e68',11,-20,1,13);
  if(released){
    rect('#938072',11,-14,5,3);
    rect('#816a64',14,-14,2,5);
  }else{
    rect('#70727a',6,-21,9,3);
    rect('#a28d7c',8,-19,3,4);
  }
}
