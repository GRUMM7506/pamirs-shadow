// Powered street equipment. All coordinates are native game pixels.
type C = CanvasRenderingContext2D;
const ink='#100e22', casing='#29314e', edge='#596788', rim='#96afc6';
const pink='#ff4c91', ice='#82eaff', mint='#58ffd1', amber='#ffc35d';

function panel(c:C,x:number,y:number) {
  function box(dx:number,dy:number,w:number,h:number,color:string) {
    c.fillStyle=color;
    c.fillRect(Math.round(x+dx),Math.round(y+dy),w,h);
  }
  function frame(left:number,top:number,w:number,h:number,light:string) {
    box(left+2,top,w-4,h,ink);
    box(left,top+2,w,h-4,ink);
    box(left+2,top+2,w-4,h-4,casing);
    box(left+3,top+1,w-6,1,edge);
    box(left+4,top+1,Math.floor(w/3),1,rim);
    box(left+1,top+4,1,h-8,edge);
    box(left+3,top+4,w-6,h-8,ink);
    for(const u of [left+1,left+w-2]) box(u,top+6,1,Math.min(h-10,7),light);
    for(const u of [left+4,left+w-7]) box(u,top+h-3,3,1,edge);
  }
  function up(cx:number,cy:number,color:string) {
    for(let d=-4;d<=4;d++) box(cx+d,cy+Math.abs(d),1,2,color);
  }
  function base(w:number) {
    box(-w/2,-5,w,5,ink);
    box(-w/2+2,-4,w-4,2,edge);
    box(-w/2+4,-3,w-8,1,casing);
  }
  return {box,frame,up,base};
}

// The two touch stations occupy the same 48-pixel span as the live inputs.
export function callRouter(c:C,x:number,y:number,time:number,ready:boolean,back:boolean,done:boolean) {
  const {box,frame,base}=panel(c,x,y);
  const light=done?mint:ready?pink:edge;
  for(const u of [-32,24]) {
    box(u,-19,8,19,ink);
    box(u+1,-16,3,14,edge);
    box(u+4,-15,2,12,casing);
  }
  base(74);
  frame(-38,-52,76,38,light);
  box(-33,-46,66,25,'#101d35');
  for(let k=-28;k<=28;k+=7) box(k,-46,1,25,'#172943');
  for(let k=-43;k<=-23;k+=5) box(-33,k,66,1,'#172943');
  box(-6,-44,5,7,ice); box(-5,-43,3,5,ink);
  box(1,-44,1,5,ice); box(1,-40,6,1,ice); box(5,-44,1,7,ice);
  for(let k=-29;k<=29;k++) {
    const amp=ready? Math.sin(.42*k+.16*time)*Math.cos(.18*k-.04*time)*5:0;
    box(k,-29+Math.round(amp),1,2,done?mint:(k>0)!==back?light:ice);
  }
  for(const side of [-1,1]) {
    const u=side*24;
    const active=ready && !done && (back ? side<0 : side>0);
    const color=done || (back && side>0) ? mint : active ? amber : edge;
    if(active) {
      const tip=-34-Math.floor(time%48/12);
      for(let d=-4;d<=4;d++) box(u+d,tip-Math.abs(d),1,2,amber);
    }
    frame(u-9,-32,18,17,color);
    box(u-5,-26,10,5,color);
    box(u-3,-25,6,2,active?'#fff6d9':casing);
    if(!active) for(let i=0;i<3;i++) box(u-5+i*4,-43,2,2+i*2,color);
  }
  for(let i=-13;i<=13;i+=4) box(i,-19,2,1,done?mint:edge);
}

export function signalRelay(c:C,x:number,y:number,time:number,progress:number,done:boolean) {
  const {box,frame}=panel(c,x,y);
  const live=progress>0, target=12*16;
  for(const u of [0,target]) {
    const light=done?mint:(live?u===0:u!==0)?edge:pink;
    panel(c,x+u,y).base(26);
    box(u-6,-21,12,17,ink);
    box(u-4,-20,7,16,casing);
    for(let j=0;j<3;j++) box(u-2,-12+j*3,5,1,edge);
    frame(u-13,-42,26,28,light);
    for(let i=0;i<3;i++) {
      const h=done?12:5+Math.round(4*Math.sin(time*.11+i*1.6));
      box(u-7+i*6,-23-h,3,h,light);
      box(u-7+i*6,-24-h,3,1,ice);
    }
  }
  // Optical pulse along the gap, with a draining charge meter at the emitter.
  if(!live && !done) return;
  for(let i=16;i<target-12;i+=8) box(i,-29,3,1,done?'#4d9f98':'#668fa8');
  if(live) {
    const pos=14+Math.floor((target-28)*progress);
    for(let i=0;i<4;i++) box(pos-i*3,-30,2,3,i===0?'#fff5b9':i===1?amber:pink);
    box(-11,-45,22,2,ink);
    box(-11,-45,Math.ceil(22*(1-progress)),2,amber);
  }
}

export function shutterDrive(c:C,x:number,y:number,time:number,open:boolean) {
  const {box,frame,up,base}=panel(c,x,y);
  const light=open?mint:amber;
  // Recessed electrical conduit descends to the motor at the shutter header.
  box(-82,-6,82,6,ink); box(-81,-5,80,1,edge);
  box(-83,-4,6,23,ink); box(-81,-4,1,21,edge);
  for(let u=-78;u<-12;u+=8) box(u,-3,5,1,open?mint:edge);
  frame(-92,10,24,14,light);
  box(-86,16,12,2,light);
  base(30);
  frame(-12,-39,24,35,light);
  for(let k=0;k<3;k++) up(0,-32+7*k,open?mint:2-Math.floor(time/9)%3===k?amber:'#885254');
  box(-5,-11,11,2,light);
}

export function signStudio(c:C,x:number,y:number,open:boolean) {
  const {box,frame}=panel(c,x,y);
  for(const u of [-24,21]) box(u,-40,4,40,ink);
  frame(-26,-50,53,16,open?mint:pink);
  for(let i=0;i<3;i++) {
    const u=-18+14*i;
    box(u,-43,9,2,ice);
    for(let j=0;j<4;j++) box(u+9-j,-46+j,2,8-2*j,ice);
  }
  box(-21,-34,42,30,'#19172e');
  for(let j=0;j<(open?1:6);j++) {
    box(-20,-34+j*5,40,4,casing);
    box(-20,-34+j*5,40,1,edge);
  }
  box(-25,-4,51,4,ink);box(-23,-4,47,1,open?mint:edge);
}

export function scanPad(c:C,x:number,y:number,done:boolean,time:number) {
  const {box}=panel(c,x,y);
  box(-15,-5,30,5,ink);
  box(-13,-4,26,1,edge);
  for(let i=0;i<5;i++) {
    const u=i*6-13;
    const a=done?mint:Math.floor(time/6)%5===i?'#fff0ce':pink;
    box(u,-3,4,2,a);
    if(!done) for(let d=-3;d<=3;d++) box(u+3-Math.abs(d),-12+d,1,1,a);
  }
}

export function carriageMotor(c:C,x:number,y:number,t:number) {
  const {box,frame}=panel(c,x,y);
  frame(-10,-7,20,14,ice);
  box(-6,-2,12,4,edge);
  box(-6+Math.floor(Math.abs(t))%9,-2,3,4,mint);
}

export function safetySwitch(c:C,x:number,y:number,on:boolean,time:number) {
  const {box,frame,base}=panel(c,x,y);
  const light=on?mint:time%48<34?pink:'#b64479';
  base(16);
  frame(-9,-20,18,17,light);
  box(-5,-15,10,7,edge);
  box(-5,-14,10,5,ink);
  const handle=on?1:-5;
  box(handle,-16,5,8,light);
  box(handle+1,-15,3,2,on?ice:'#ffccdb');
}
