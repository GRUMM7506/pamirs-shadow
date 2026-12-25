import {TILE} from '../../config';
import {ACTIONS} from '../../engine/input';
import {T} from '../../engine/tilemap';
import {whisperStemFrame,whisperFeatherFrame,whisperFenceFrame} from '../../gfx/tugai-whisper';
import {WHISPER_WORDS} from '../../story/expedition-whisper';
import {WHISPER_DISCOVERY,whisperAllows,whisperDiscovered} from '../../story/expedition-whisper-route';
import {TUGAI_WHISPER_LAYOUT as L,TUGAI_WHISPER_ROOM,isAuthoredTugaiWhisper} from '../../world/whisper-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {windGust} from '../player';
import {prompt} from './items';
type Phase='idle'|'quiet'|'ready'|'far'|'dive'|'landed'|'earned';
type Spot=readonly[number,number];
export const WHISPER_QUIET_TICKS=48;
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#c8dfc2';
function mount(p:Play,[x,y]:Spot):boolean{return p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
function ray(p:Play,x:number,y:number,tx:number,ty:number):boolean{
 const dx=tx-x,dy=ty-y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
 for(let i=1;i<=n;i++)if(p.map.solidRect(x+dx*i/n,y+dy*i/n,1,1))return false;return true;
}
export function whisperTrialMounted(p:Play):boolean{
 if(!isAuthoredTugaiWhisper(p.def)||p.def.secret!==true||!mount(p,L.root)||!mount(p,L.fence))return false;
 const [l,t,r,b]=L.partition,[wl,wt,wr,wb]=L.water;
 for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(p.map.raw(x,y)!==T.SOLID)return false;
 for(let y=wt;y<=wb;y++)for(let x=wl;x<=wr;x++)if(p.map.raw(x,y)!==(x>=l&&x<=r&&y>=t&&y<=b?T.SOLID:T.WATER))return false;
 for(let x=wl;x<=wr;x++)if(p.map.raw(x,wb+1)!==T.SOLID)return false;
 return true;
}
export class TugaiWhisperTrial extends Entity {
 private mode:Phase='idle';private still=0;private quiet=false;private far=false;private under=false;private crossed=false;private hp=0;private wetTicks=0;private opened=0;private elapsed=0;
 get phase():Phase{return this.mode;}get quietTicks():number{return this.still;}
 get progress():number{return Math.min(1,this.still/WHISPER_QUIET_TICKS);}get quietWitness():boolean{return this.quiet;}
 get farWitness():boolean{return this.far;}get underWitness():boolean{return this.under;}get crossingWitness():boolean{return this.crossed;}
 get submergedTicks():number{return this.wetTicks;}get earned():boolean{return this.mode==='earned';}
 get fenceProgress():number{return Math.min(1,this.opened/12);}
 constructor(p:Play){super();this.x=L.root[0]*TILE;this.y=L.root[1]*TILE;if(whisperDiscovered(p.save))this.opened=12;}
 private supported(p:Play,[x,y]:Spot):boolean{
  const q=p.player;return q.state==='normal'&&q.onGround&&q.body.vy>=0&&!q.inWater&&q.bottom===feet(y)&&Math.abs(q.cx-center(x))<=22&&
    Math.abs(q.body.vx)<=.75&&p.map.raw(Math.floor(q.cx/TILE),y+1)===T.SOLID&&ray(p,q.cx,q.cy,center(x),feet(y)-12);
 }
 private dryFenceBank(p:Play):boolean{
  const q=p.player;return q.state==='normal'&&q.onGround&&q.body.vy>=0&&!q.inWater&&q.bottom===feet(L.fence[1])&&q.cx>=(L.nearStep[0]-1)*TILE&&q.cx<L.water[0]*TILE&&p.map.raw(Math.floor(q.cx/TILE),L.fence[1]+1)===T.SOLID;
 }
 private neutral(p:Play):boolean{
  const q=p.player;
  return this.supported(p,L.root)&&Math.abs(q.body.vx)<.15&&!ACTIONS.some(a=>p.input.down(a));
 }
 private submerged(p:Play):boolean{
  const q=p.player,[l,t,r,b]=L.water;
  return q.swimming&&q.inWater&&!q.wading&&q.x>=l*TILE&&q.x+q.body.w<=(r+1)*TILE&&q.y>=t*TILE&&q.bottom<=(b+1)*TILE&&
    p.map.at(q.cx,q.y+2)===T.WATER&&p.map.at(q.cx,q.cy)===T.WATER;
 }
 private reset():void{this.mode='idle';this.still=this.wetTicks=this.elapsed=0;this.quiet=this.far=this.under=this.crossed=false;if(!this.earned)this.opened=0;}
 private fail(p:Play):void{this.reset();p.toastMsg(WHISPER_WORDS[p.game.settings.lang].miss,cream);}
 override update(p:Play):void{
  if(!whisperTrialMounted(p)||p.modal)return;const q=p.player,w=WHISPER_WORDS[p.game.settings.lang],done=this.earned||whisperDiscovered(p.save);
  if(p.hp<=0||p.deathT||p.respawnT){if(!done)this.reset();return;}
  if(done){this.opened=Math.min(12,this.opened+1);if(this.supported(p,L.fence)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}return;}
  if(!whisperAllows('reeds',p.save)){this.reset();return;}
  if(this.mode==='idle'||this.mode==='quiet'){
   if(this.neutral(p)){
    this.mode='quiet';this.still++;
    if(this.still>=WHISPER_QUIET_TICKS){this.still=WHISPER_QUIET_TICKS;this.quiet=true;this.mode='ready';this.hp=p.hp;this.elapsed=0;p.toastMsg(w.ready,cream);}
   }else this.reset();
   if(this.supported(p,L.fence)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.closed,cream);}
   return;
  }
  if(p.hp<this.hp||q.state==='hurt'||++this.elapsed>1800){this.fail(p);return;}
  const wet=this.submerged(p),[l,,r,b]=L.partition;
  if(this.mode==='ready'){
   // The first full submersion must be on the far side. No short dip next
   // to the fence or direct walk can create the required crossing witness.
   if(wet){
    if(q.cx>=(L.farDive[0]-2)*TILE&&q.cx<(L.farDive[1]+1)*TILE&&q.x>(r+1)*TILE){this.far=true;this.wetTicks=1;this.mode='far';this.elapsed=0;p.toastMsg(w.far,cream);}
    else this.fail(p);
   }else if(this.supported(p,L.fence)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.closed,cream);}
   return;
  }
  if(this.mode==='far'){
   if(!wet){this.fail(p);return;}this.wetTicks++;
   if(q.y>=(b+1)*TILE&&q.x<(r+1)*TILE&&q.x+q.body.w>l*TILE)this.under=true;
   if(this.under&&q.x+q.body.w<=l*TILE&&q.air<600&&this.wetTicks>=8){this.mode='dive';this.crossed=true;this.elapsed=0;p.toastMsg(w.dive,cream);}
   return;
  }
  if(this.mode==='dive'){
   // Native Down+Jump from the near one-way step reports stale
   // onGround for its first falling tick; require local actual position,
   // not that flag alone. Leaving the near bank forfeits the witness.
   if(q.cx>=l*TILE||q.cx<(L.nearStep[0]-2)*TILE||q.bottom>(L.water[3]+1)*TILE){this.fail(p);return;}
   if(this.dryFenceBank(p)){this.mode='landed';this.elapsed=0;}
   return;
  }
  if(this.mode==='landed'){
   if(!this.dryFenceBank(p)){this.fail(p);return;}
   if(this.supported(p,L.fence)&&p.input.pressed('up')&&this.quiet&&this.far&&this.under&&this.crossed){
    p.input.consume();this.mode='earned';
    if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(TUGAI_WHISPER_ROOM)&&!whisperDiscovered(p.save)){p.save.flags[WHISPER_DISCOVERY]=1;p.autosave();}
    p.toastMsg(w.done,cream);
   }
  }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
  if(!whisperTrialMounted(p))return;
  const dx=this.x-x,dy=this.y-y,w=WHISPER_WORDS[p.game.settings.lang],done=this.earned||whisperDiscovered(p.save),phase=done?'earned':this.mode;
  const cx=center(L.root[0])-dx,fy=feet(L.root[1])-dy;
  whisperStemFrame(c,cx,fy-40,phase,this.progress,(windGust(p.roomTime)-.75)*4);
  whisperFeatherFrame(c,cx-TILE,fy,phase,this.progress);
  const rx=center(L.fence[0])-dx,ry=feet(L.fence[1])-dy;whisperFenceFrame(c,rx,ry,done,this.fenceProgress);
  if(!p.modal&&!done&&(this.mode==='idle'||this.mode==='quiet')&&this.supported(p,L.root))prompt(p,cx,fy-71,w.quiet);
  if(!p.modal&&this.supported(p,L.fence))prompt(p,rx,ry-58,w.read);
 }
}
