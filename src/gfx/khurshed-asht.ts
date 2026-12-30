import { D,E,L,R,drawFluffy,penAt } from '../game/entities/wildart';

export type KhurshedAshtPose='stand'|'squat'|'air'|'flat'|'ball'|'sit'|'throw'|'bump';
type Face='smile'|'grit'|'o'|'dizzy'|'puff'|'squeeze'|'bliss';
export interface KhurshedSummonPose {
  readonly phase:'call'|'release'|'recovery';
  readonly elapsed:number;
  readonly duration:number;
}
export interface KhurshedStandPose {
  readonly beat:'low'|'high'|'ram'|'open';
  readonly phase:'tell'|'active'|'gap'|'open';
  readonly elapsed:number;
  readonly duration:number;
}
export interface KhurshedAshtOptions {
  readonly white?:boolean; readonly crook?:boolean; readonly spin?:number;
  readonly dizzy?:boolean; readonly tea?:boolean; readonly face?:Face;
  readonly walk?:boolean; readonly whistle?:boolean; readonly lamb?:boolean;
  readonly cock?:boolean; readonly wave?:number; readonly red?:boolean;
  readonly sip?:boolean; readonly blink?:boolean;
  readonly summon?:KhurshedSummonPose|null;
  readonly finalStand?:KhurshedStandPose|null;
}
type Point=readonly [number,number];
const INK='#231d26', COAT0='#263339', COAT1='#34525a', COAT2='#427079', COAT3='#668783',
  FELT='#766350', FELT_SH='#54473e', THREAD='#bf9b68', BRICK='#864f49', SASH='#984b45',
  SASH_LIGHT='#b8785a', SKIN='#bb896b', SKIN_HI='#ddb295', SKIN_SH='#8e6152', BEARD='#544b4b',
  BEARD_HI='#85837d', BOOT='#563c32', BOOT_HI='#946952', BONE='#e6ceb0', WOOD='#89684d', WOOD_HI='#c69566';

/** Relative eye draw coordinates; the boss's existing attack cue stays attached to the real pose. */
export const KHURSHED_ASHT_EYE=new Float32Array(2);
const breathe=(t:number,step:number)=>Math.round(Math.sin(t*step));
function poly(color:string,points:readonly Point[]):void{
  let up=Infinity,down=-Infinity;
  for(const [,y] of points){up=Math.min(up,y);down=Math.max(down,y);}
  for(let y=Math.ceil(up);y<down;y++){
    let lo=Infinity,hi=-Infinity;
    for(let i=0;i<points.length;i++){
      const [x,a]=points[i]!,[u,b]=points[(i+1)%points.length]!;
      if((y+.5<a)===(y+.5<b))continue;
      const cross=x+(u-x)*(y+.5-a)/(b-a);
      lo=Math.min(lo,cross);hi=Math.max(hi,cross);
    }
    if(lo<hi)R(Math.round(lo),y,Math.max(1,Math.round(hi)-Math.round(lo)),1,color);
  }
}

function boot(x:number,knee:number,bottom:number,far:boolean):void{
  poly(INK,[[x-7,knee],[x+8,knee-2],[x+8,bottom-9],[x+14,bottom-6],[x+15,bottom-2],
    [x+12,bottom],[x-9,bottom],[x-9,bottom-5]]);
  poly(far?'#463a37':BOOT,[[x-6,knee+1],[x+6,knee],[x+7,bottom-8],
    [x+13,bottom-5],[x+12,bottom-2],[x-7,bottom-2]]);
  R(x-5,bottom-6,12,2,far?FELT_SH:BOOT_HI);R(x-7,bottom-2,19,1,INK);
  D(x+10,bottom-4,BONE);
}

function jacket(x:number,top:number,hem:number,width:number,wake:number,t:number):void{
  // Folded cloth mass rather than a large flat rectangle: broad rounded shoulders and staggered chapan panels.
  poly(INK,[[x-width+10,top+1],[x-11,top-4],[x+12,top-4],[x+width-7,top+2],
    [x+width-1,top+16],[x+width+wake-3,hem-8],[x+width-2,hem-2],[x+10,hem],
    [x-2,hem-5],[x-13,hem+1],[x-width,hem-3],[x-width+3,top+20]]);
  poly(COAT1,[[x-width+11,top+2],[x-9,top-2],[x+11,top-2],[x+width-8,top+3],
    [x+width-4,top+19],[x+width+wake-5,hem-9],[x+width-5,hem-3],[x+10,hem-1],
    [x-2,hem-7],[x-12,hem],[x-width+3,hem-4],[x-width+6,top+18]]);
  poly(COAT0,[[x-width+10,top+6],[x-7,top+11],[x-10,hem-7],[x-13,hem],
    [x-width+3,hem-4],[x-width+7,top+19]]);
  poly(COAT2,[[x+1,top+1],[x+14,top+1],[x+width-8,top+4],[x+width-5,top+15],
    [x+width+wake-8,hem-13],[x+14,hem-7],[x+5,hem-13],[x+9,top+18]]);
  // Upright coat folds disappear when the cloth is compressed against the ground.
  if(hem-top>38){
    poly('#2c454a',[[x-5,top+27],[x+3,top+35],[x-2,hem-9],[x-3,hem-6],[x-8,hem-5]]);
    poly('#3a6065',[[x+18,top+22],[x+width-9,top+17],[x+width+wake-8,hem-13],
      [x+width-13,hem-10],[x+22,hem-18],[x+14,top+32]]);
  }
  const edge=hem-9;
  for(let j=0;j<5;j++){
    const bx=x+(j-2)*9,by=top+8+(j%2)*4,m=breathe(t+j*4,.11);
    strokeFold(bx,by,bx+2+m,edge-Math.abs(2-j),j===3?COAT3:j===1?COAT2:'#3b6065');
  }
  // Khurshed's old striped coat remains recognizable, but the stripes follow folds and end at the sewn hem.
  L(x-width+8,edge,x-11,hem-3,THREAD);
  L(x+10,hem-4,x+width-7,edge-1,THREAD);
  L(x+2,hem-10,x+6,hem-3,FELT_SH,2);
  for(const d of [-16,-12,-8,12,16,20])D(x+d,edge+(d%3),d<0?FELT:THREAD);
}
function strokeFold(x:number,y:number,u:number,v:number,color:string):void{
  const k=Math.round((y+v)*.5);
  L(x,y,u-2,k,color);
  L(u-2,k,u,v,color);
}

function collar(x:number,y:number):void{
  poly(FELT_SH,[[x-26,y+5],[x-14,y-2],[x+15,y-3],[x+25,y+3],
    [x+23,y+12],[x+8,y+17],[x-1,y+11],[x-16,y+13],[x-25,y+11]]);
  poly(FELT,[[x-23,y+5],[x-13,y-1],[x+14,y-2],[x+23,y+4],
    [x+19,y+10],[x+8,y+13],[x-2,y+8],[x-18,y+10]]);
  for(let j=-18;j<=19;j+=3){
    const dy=(j%5+5)%5;
    D(x+j,y+4+dy,j%2?THREAD:'#957956');
    if(j%3===0)D(x+j+1,y+7+dy,FELT_SH);
  }
  L(x-9,y+4,x+6,y+18,BRICK,2);
  L(x+16,y+1,x+7,y+17,THREAD);
  E(x+7,y+16,2.3,2,BONE);
  D(x+8,y+17,INK);
}

function sash(x:number,y:number,width:number,t:number,drag:number,tail=1):void{
  const l=x-width+4,r=x+width-5;
  L(l,y,r,y-2,INK,5);L(l+1,y+1,r-1,y-1,SASH,3);
  L(l+2,y+2,r-2,y,SASH_LIGHT);
  const tie=x+Math.round(width*.48);
  E(tie,y+1,4,4,BRICK);E(tie+1,y,2.6,2,SASH_LIGHT);
  const flick=breathe(t,.15);
  L(tie,y+4,tie-2+drag,y+Math.round(13*tail),SASH,3);
  L(tie-2+drag,y+Math.round(13*tail),tie-4+drag+flick,y+Math.round(19*tail),BRICK,2);
  L(tie+3,y+4,tie+7+drag,y+Math.round(11*tail),SASH_LIGHT,2);
  D(tie-4+drag+flick,y+Math.round(19*tail),THREAD);D(tie+7+drag,y+Math.round(12*tail),THREAD);
}

function cap(x:number,y:number,tilt:number):void{
  poly(INK,[[x-13,y],[x-10,y-6-tilt],[x-2,y-9],[x+9,y-8+tilt],[x+15,y-3+tilt],[x+14,y+4],[x-14,y+5]]);
  poly('#414046',[[x-11,y-1],[x-8,y-5-tilt],[x-1,y-7],[x+9,y-6+tilt],[x+13,y-2],[x+12,y+2],[x-12,y+3]]);
  L(x-10,y+3,x+11,y+2,THREAD);
  for(const j of [-7,0,7]){
    const k=x+j;
    D(k,y-2,BONE);D(k-1,y,BONE);D(k,y-1,THREAD);D(k+1,y,BONE);
  }
}
function face(x:number,y:number,t:number,mood:Face,o:KhurshedAshtOptions):void{
  const d=breathe(t,.105);
  KHURSHED_ASHT_EYE[0]=x+7;KHURSHED_ASHT_EYE[1]=y-4;
  E(x-11,y+2,3,5,INK);E(x-11,y+2,2,3,SKIN_SH);
  poly(INK,[[x-11,y-11],[x+7,y-11],[x+12,y-6],[x+12,y-1],[x+16,y+1],
    [x+15,y+6],[x+11,y+7],[x+11,y+11],[x+8,y+16],[x-7,y+15],[x-12,y+8]]);
  poly(SKIN,[[x-9,y-10],[x+7,y-10],[x+10,y-6],[x+11,y],[x+14,y+2],
    [x+13,y+5],[x+9,y+6],[x+8,y+12],[x-6,y+12],[x-10,y+8]]);
  L(x-7,y-8,x+5,y-8,SKIN_HI);
  L(x-10,y+3,x-7,y+9,SKIN_SH,2);
  E(x+7,y+5,3+(mood==='puff'?2:0),2.2,o.red?'#b75f50':'#ad745f');
  D(x+13,y+2,SKIN_HI);D(x+12,y+5,SKIN_SH);
  poly(INK,[[x-11,y+7],[x-7,y+4],[x-3,y+8],[x+5,y+7],[x+12,y+8],
    [x+11,y+16],[x+6+d,y+22],[x-2+d,y+22],[x-8,y+17]]);
  poly(BEARD,[[x-9,y+8],[x-6,y+6],[x-3,y+10],[x+5,y+9],[x+10,y+9],
    [x+9,y+16],[x+5+d,y+20],[x-2+d,y+21],[x-7,y+16]]);
  for(const j of [-7,-4,-2,1,4,7]){
    L(x+j,y+10+(j%2),x+j+d+1,y+16+(j>-2?3:0),j%2?BEARD_HI:'#706768');
  }
  L(x+1,y+5,x+6,y+6,INK,2);L(x+7,y+6,x+11,y+6,BEARD,2);
  if(mood==='puff'||mood==='o')E(x+11,y+9,mood==='o'?2.2:1.4,2.2,INK);
  else if(mood==='grit')R(x+7,y+8,5,1,BONE);
  else if(mood==='smile'||mood==='bliss')L(x+7,y+9,x+11,y+8,'#ad7862');
  const ex=x+7,ey=y-4;
  if(mood==='dizzy'){
    D(ex-1,ey-1,INK);D(ex+1,ey+1,INK);D(ex-1,ey+1,INK);D(ex+1,ey-1,INK);D(ex,ey,INK);
  }else if(o.blink||mood==='squeeze'||mood==='bliss'){
    L(ex-2,ey,ex,ey+1,INK);D(ex+1,ey,INK);
  }else{
    R(ex-2,ey-1,4,mood==='o'?3:2,BONE);
    D(ex,ey,INK);D(ex,mood==='o'?ey+1:ey-1,INK);
  }
  L(ex-4,ey-4,ex+3,ey-(mood==='grit'?1:3),BEARD,2);
  L(x-7,y-4,x-3,y-4,SKIN_SH);
  cap(x,y-12,o.red?1:0);
}

function sleeve(sx:number,sy:number,elx:number,ely:number,hx:number,hy:number,far=false):void{
  L(sx-4,sy-4,elx-4,ely-4,INK,9);L(elx-3,ely-3,hx-3,hy-3,INK,7);
  L(sx-3,sy-3,elx-3,ely-3,far?COAT0:COAT2,7);
  L(elx-2,ely-2,hx-2,hy-2,far?COAT1:COAT2,5);
  if(!far){L(sx,sy-2,elx,ely-2,COAT3);L(elx,ely-2,hx,hy-2,THREAD);}
  E(hx,hy,4.4,4,INK); E(hx,hy,3.45,3.2,far?SKIN_SH:SKIN);
  if(!far){D(hx+1,hy-2,SKIN_HI);D(hx+3,hy,SKIN_SH);}
}
function staff(hx:number,hy:number,tx:number,ty:number,bx:number,by:number):void{
  L(bx-1,by-1,tx-1,ty-1,INK,4);L(bx,by-1,tx,ty-1,WOOD,2);
  L(tx,ty-2,tx-5,ty-6,WOOD_HI,2);
  L(tx-5,ty-6,tx-11,ty-5,INK,4);
  L(tx-6,ty-5,tx-11,ty-4,WOOD_HI,2);
  L(tx-11,ty-4,tx-13,ty,WOOD,2);
  L(tx-13,ty,tx-11,ty+4,WOOD_HI);
  for(let j=0;j<3;j++)R(hx-1,hy+4+j*3,3,1,BONE);
}

function stand(pose:KhurshedAshtPose,t:number,o:KhurshedAshtOptions):void{
  const squat=pose==='squat',air=pose==='air',bump=pose==='bump',throwing=pose==='throw';
  const last=o.finalStand;
  const low=last?.beat==='low',high=last?.beat==='high',ram=last?.beat==='ram';
  const telling=last?.phase==='tell',striking=last?.phase==='active',open=last?.phase==='open';
  const raise=telling?Math.min(1,last.elapsed/10):1;
  const call=o.summon?.phase==='call',release=o.summon?.phase==='release',recover=o.summon?.phase==='recovery';
  const c=call?Math.min(1,(o.summon?.elapsed??0)/Math.max(1,o.summon?.duration??1)):0;
  const push=last?(open?7:telling&&low?6:striking?5:0):bump?8:throwing?5:air?1:call?-3:release?4:0;
  const step=o.walk?Math.sin(t*.18):0, sway=breathe(t,.09);
  const shift=(last?(open?11:low&&telling?10:ram&&telling?3:striking?5:0):squat?13:air?-5:bump?6:recover?5:call?6-Math.round(c*4):0)-Math.round(Math.abs(step)*2);
  const upper=-70+shift-sway,hem=-10+(air?-9:squat?4:0),wide=34+(squat?2:bump?2:0);
  const yBoot=air?-8:0;
  boot(-19+(squat?-4:Math.round(step*5)),yBoot-18,Math.min(0,yBoot-Math.round(Math.max(0,step)*3)),true);
  boot(9+(squat?4:-Math.round(step*5)),yBoot-17,Math.min(0,yBoot-Math.round(Math.max(0,-step)*4)),false);
  const farx=open?-12:telling&&high?-19:air?-30:bump?-26:release?-38:-25, farY=open?-23:telling&&high?upper-7:air?upper-7:release?upper-3:upper+25;
  sleeve(-20+push,upper+9,farx+7,farY-8,farx,farY,true);
  jacket(push,upper,hem,wide,air?2:bump?3:0,t);
  collar(push,upper+2);
  sash(push,-34+shift,wide,sway+t,air?-5:bump?-4:-2);
  const hx=5+push+(air?1:bump?-5:0),hy=upper-11+(bump?3:0)+(release?-2:0)+(open?3:0);
  face(hx,hy,t,
    o.face??(open?'squeeze':telling&&ram?'puff':last?'grit':air?'o':bump?'squeeze':squat?'grit':recover?'bliss':call?'puff':release?'o':'smile'),o);
  const shoulder=19+push,sy=upper+10;
  if(open){
    // Upper body sags onto the planted crook. No spark needed to signal the real punish window.
    if(o.crook)staff(23,-41,22,-76,33,-3);
    sleeve(shoulder,sy,30,-35,23,-41);
  }else if(telling&&low){
    // The bent knees and diagonal grip visibly point down before the low flight.
    const hand=25+Math.round(raise*8),handY=upper+24+Math.round(raise*15);
    if(o.crook)staff(hand,handY,hand+10,Math.min(-10,handY+11),hand-24,handY-24);
    sleeve(shoulder,sy,shoulder+10,handY-8,hand,handY);
  }else if(telling&&high){
    // Project the same wool-and-wood silhouette upward, not just in a different color.
    const hand=25,handY=upper+14-Math.round(raise*31);
    if(o.crook)staff(hand,handY,hand+10,handY-23,hand-13,handY+28);
    sleeve(shoulder,sy,34,upper-3,hand,handY);
  }else if(telling&&ram){
    const hand=hx+11,handY=hy+7;
    if(o.crook)staff(22,upper+25,33,upper-14,22,-3);
    sleeve(shoulder,sy,32,handY+17,hand,handY);
  }else if(striking&&(low||high)){
    const hand=37,handY=low?-23:-53;
    sleeve(shoulder,sy,27,handY-8,hand,handY);
  }else if(o.lamb){
    sleeve(shoulder,sy,21+push,upper-10,14+push,upper-29);
    drawFluffy(8+push,upper-30,1,t,.72,0,false,true);
  }else if(release){
    const hand=35+push,hy2=upper-5;
    if(o.crook)staff(hand,hy2,hand+3,upper-27,hand-8,upper+25);
    sleeve(shoulder,sy,29+push,upper+4,hand,hy2);
  }else if(call){
    const hand=29+push,hy2=upper+23-Math.round(33*c);
    if(o.crook)staff(hand,hy2,hand-3+Math.round(c*8),hy2-30,hand-6,Math.min(-3,hy2+28));
    sleeve(shoulder,sy,shoulder+8,hy2+10,hand,hy2);
  }else if(o.whistle){
    const hand=hx+12,hy2=hy+9;
    sleeve(shoulder,sy,shoulder+6,hy2+14,hand,hy2);
    L(hand-1,hy2-4,hand+3,hy2-2,SKIN_HI,2);
  }else if(throwing){
    sleeve(shoulder,sy,shoulder+11,upper+2,38+push,upper-4);
  }else if(air||bump){
    sleeve(shoulder,sy,shoulder+(air?7:0),upper+4,air?34:12+push,air?upper-10:upper+26);
  }else if(o.cock){
    if(o.crook)staff(9+push,upper-10,7+push,upper-23,-32+push,upper+1);
    sleeve(shoulder,sy,shoulder-4,upper-1,10+push,upper-11);
  }else{
    const hand=28+push,handY=upper+27+sway;
    if(o.crook)staff(hand,handY,hand+2,upper-16,hand-2,-3);
    sleeve(shoulder,sy,shoulder+5,upper+22,hand,handY);
  }
}

function sit(t:number,o:KhurshedAshtOptions):void{
  const breath=breathe(t,.08),y=-48+breath;
  boot(-8,-10,0,true);boot(17,-15,0,false);
  sleeve(-19,y+7,-24,-26,-29,-12,true);
  jacket(0,y,-4,30,0,t); collar(0,y+2);sash(0,-21,29,t,-3);
  face(5,y-9,t,o.dizzy?'dizzy':o.sip?'bliss':o.face??'smile',o);
  if(o.crook)staff(-30,y+22,-31,-62,-27,-3);
  if(o.wave){
    const w=breathe(o.wave,.37);
    sleeve(20,y+9,27,y-1,29,y-13);
    poly('#e4d4b8',[[28,y-14],[34,y-20+w],[43,y-19+w*2],[42,y-12+w],
      [34,y-10],[28,y-9]]);
    L(31,y-12,42,y-15+w,'#b4a88f');
  }else if(o.tea){
    const hx=o.sip?17:25,hy=o.sip?y-1:y+18;
    sleeve(20,y+9,26,y+20,hx,hy+2);
    E(hx+3,hy+1,6,3,INK);E(hx+3,hy+1,5,2,BONE);
    L(hx-1,hy,hx+6,hy,'#799a9a');R(hx+1,hy+2,4,1,COAT2);
    E(-34,-5,6,4,INK);E(-34,-5,5,3,BONE);
    L(-29,-6,-25,-9,BONE,2);L(-41,-8,-41,-3,COAT2,2);
    R(-37,-5,7,1,COAT3);
  }else sleeve(20,y+9,24,y+17,24,y+23);
}

function flattened(t:number,o:KhurshedAshtOptions):void{
  boot(-27,-26,-11,true);boot(-15,-19,-6,false);
  jacket(-4,-24,-3,33,1,t);sash(-4,-11,30,t,-3,.38);
  sleeve(10,-20,21,-13,27,-6);
  // A resting head rotates down to the real floor, rather than sinking its beard through the stone.
  const y=-25+breathe(t,.07);
  face(22,y,t,'dizzy',o);
}

function rolling(t:number,o:KhurshedAshtOptions):void{
  const a=o.spin??0, mid=-22;
  KHURSHED_ASHT_EYE[0]=0;KHURSHED_ASHT_EYE[1]=mid;
  E(0,mid,24,22,INK);E(0,mid,22,21,COAT1);
  E(-3,mid+3,18,16,COAT0);E(3,mid-4,16,15,COAT2);
  for(let i=0;i<6;i++){
    const s=a+i*Math.PI/3,d=s+.39;
    L(Math.round(Math.cos(s)*7),Math.round(mid+Math.sin(s)*7),
      Math.round(Math.cos(d)*20),Math.round(mid+Math.sin(d)*19),i%2?THREAD:COAT3,i%2?1:2);
  }
  const ca=Math.cos(a+.6),sa=Math.sin(a+.6);
  L(Math.round(-ca*19),Math.round(mid-sa*18),Math.round(ca*19),Math.round(mid+sa*18),SASH,2);
  for(const [k,co] of [[0,SKIN],[.39,BEARD],[2.6,BOOT],[3.17,BOOT_HI]] as const){
    const x=Math.round(Math.cos(a+k)*15),y=Math.round(mid+Math.sin(a+k)*15);
    E(x,y,3.8,3,INK);E(x,y,2.5,2.2,co);
  }
  D(-4+breathe(t,.12),mid-18,COAT3);
}

/** Authored Asht-only version. This changes pixels, never body sizes or simulation. */
export function drawKhurshedAsht(ctx:CanvasRenderingContext2D,cx:number,base:number,f:number,
  pose:KhurshedAshtPose,t:number,o:KhurshedAshtOptions={}):void{
  penAt(ctx,cx,base,f,!!o.white);
  if(pose==='ball')rolling(t,o);
  else if(pose==='flat')flattened(t,o);
  else if(pose==='sit')sit(t,o);
  else stand(pose,t,o);
}

export type KhurshedRamDrawPose='hoof'|'charge'|'recover';
/** Only the summoned arena ram; hips, swept horn and feet share the actual compact body center. */
export function drawKhurshedAshtRam(ctx:CanvasRenderingContext2D,x:number,y:number,dir:number,
  state:KhurshedRamDrawPose,time:number,white=false):void {
  penAt(ctx,x,y,dir,white);
  const charge=state==='charge',paw=state==='hoof',beat=time*(charge?.55:.3);
  const stride=charge?Math.round(Math.sin(beat)*3):0, lift=charge?Math.round(Math.abs(Math.sin(beat))*2):0;
  const headY=(charge?-8:paw?-9:-13)-lift;
  const runOff=charge?1:0, fore=paw?Math.max(0,breathe(time,.75)*2):0;
  // Four legs, with a visible hoof scraping away before the actual forward lunge.
  for(const [hip,step,offset,col] of [[-7,-stride,2,'#434143'],[4,stride,1,'#575050'],[-8,stride,0,'#6e6260'],[6,-stride+fore,0,'#8a7466']] as const){
    const foot=hip+step,base=-offset-(paw&&hip===6?fore:-0);
    L(hip,-7-lift,foot,base-2,INK,2);L(hip,-7-lift,foot,base-2,col);
    R(foot-1,base-2,3,2,INK);
  }
  poly(INK,[[-12,-10-lift],[-10,-17-lift],[-4,-20-lift],[4,-19-lift],[10,-15-lift],
    [10,-5-lift],[6,-4-lift],[-8,-4-lift],[-12,-7-lift]]);
  poly('#514945',[[-11,-10-lift],[-9,-16-lift],[-4,-19-lift],[3,-18-lift],
    [9,-14-lift],[9,-6-lift],[6,-5-lift],[-7,-5-lift],[-11,-8-lift]]);
  for(const [u,v,r] of [[-9,-12,3],[-6,-16,3],[-2,-17,3],[2,-16,3],[6,-14,3],[-5,-10,3],[-1,-11,3],[3,-10,3]] as const){
    E(u,v-lift,r,2.4,u%2===0?'#77706a':'#66625e');
    D(u+1,v-lift-1,'#918275');
  }
  const h=9+runOff;
  poly(INK,[[h-2,headY-6],[h+4,headY-6],[h+8,headY-2],[h+7,headY+3],
    [h+2,headY+4],[h-2,headY+2]]);
  poly('#695449',[[h,headY-5],[h+4,headY-4],[h+7,headY-1],
    [h+6,headY+2],[h+2,headY+2],[h,headY+1]]);
  D(h+6,headY+1,'#a28471');
  // Swept ram horn has a filled base and two contour turns, not a red cartoon eye used as the sole tell.
  E(h-1,headY-5,5.5,5.5,INK);
  E(h-1,headY-5,4.4,4.4,'#a4815d');
  E(h-1,headY-5,2.1,2.25,'#57463f');
  L(h-4,headY-8,h,headY-9,'#dec695',2);
  D(h+2,headY-6,'#cfab75');
  D(h+4,headY-3,charge?'#e6bb8c':'#b67d63');
  if(paw){
    for(let i=0;i<3;i++){
      const k=(time+i*4)%12;
      D(h+6+Math.round(k*.42),headY+1-(k>>2),i===0?'#ad9981':'#806f63');
    }
    if(fore>0){D(10,-2,'#ae9372');D(11,-3,'#8e775b');}
  }
}

/** Hint on an actual pending ram pad only. It is not an active hit, flash or spawn by itself. */
export function drawKhurshedPendingTracks(ctx:CanvasRenderingContext2D,x:number,base:number,dir:number,
  elapsed:number,delay:number):void{
  if(elapsed>=delay||elapsed<0)return;
  penAt(ctx,x,base,dir);
  const close=delay-elapsed<=12;
  for(const j of [-8,-2,4]){
    R(j,-2,2,1,close?'#c09669':'#907052');
    D(j+2,-3,close?'#a7805d':'#735943');
  }
  if(close){
    const p=elapsed%5;
    D(-7-p,-2-(p>>1),'#b89370');
    D(1-p,-4-(p>>1),'#94765a');
  }
}


/** Draw short, steady notches along the actual flight. A rail can shorten it to the
 * initial projectile only; even then the launch position remains visibly announced. */
export function drawKhurshedStandSweep(ctx:CanvasRenderingContext2D,from:number,to:number,y:number,
  dir:number,elapsed:number,duration:number):void{
  if(elapsed<0||elapsed>=duration)return;
  penAt(ctx,Math.round(from),Math.round(y),dir);
  const ready=duration-elapsed<=10,reach=Math.abs(to-from);
  const ink=ready?'#e2bf92':'#b18c6c';
  for(let a=0;a<=reach;a+=43){
    R(a-5,-1,9,3,'#443231');
    R(a-5,0,8,1,ink);
    D(a+4,-1,ink);
  }
}
