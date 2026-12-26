import {TILE} from '../../config';
import {Body,T} from '../../engine/tilemap';
import {overlapXYWH} from '../../engine/math';
import {shiftGulFrame,shiftGulCueFrame,shiftGulRockFrame,shiftLanternFrame} from '../../gfx/fann-shift-end';
import {shiftRoadEarned} from '../../story/expedition-shift-road-route';
import {shiftEndPaid,SHIFT_LANTERN_KEY} from '../../story/expedition-shift-end-route';
import {RIM_SHIFT_END_ROOM,RIM_SHIFT_END_RECEIPT,RIM_SHIFT_END_LAYOUT as L,isAuthoredRimShiftEnd} from '../../world/shift-rim-end-route';
import {Entity,type HitKind} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

export type ShiftGulTier='upper'|'lower';
export type ShiftGulPhase='idle'|'tell'|'fall'|'open'|'recover'|'defeat';
type Rock={body:Body;delay:number;active:boolean};
const center=(x:number)=>(x+.5)*TILE,cream='#d9d3ba';
const words={
 ru:{start:'Вызвать Каменный гул',cancel:'Прекратить испытание',upper:'Дрогнет верхний ярус.',lower:'Дрогнет нижний ярус.',open:'Осыпь стихла. Камень раскрылся.',claim:'Забрать фонарь смены',record:'Прочитать запись',done:'Фонарь смены. +90 монет.',note:'Сменный фонарь хранил имена горняков, работавших вдвоём.'},
 tg:{start:'Ғулғулаи сангиро бихон',cancel:'Озмоишро қатъ кун',upper:'Қабати боло меларзад.',lower:'Қабати поён меларзад.',open:'Сангреза ором шуд. Санг боз шуд.',claim:'Чароғи навбатро бигир',record:'Сабтро хон',done:'Чароғи навбат. +90 танга.',note:'Чароғи навбат номи маъданчиёнеро нигоҳ медошт, ки дунафарӣ кор мекарданд.'},
 en:{start:'Challenge the Stone Rumble',cancel:'End the trial',upper:'The upper tier will shake.',lower:'The lower tier will shake.',open:'The fall has ended. The stone opens.',claim:'Take the shift lantern',record:'Read the record',done:'Shift lantern. +90 coins.',note:'The shift lantern kept the names of miners who worked in pairs.'}
} as const;
export const SHIFT_GUL_TIMING={tell:74,open:124,recover:20,rockGravity:.6,rockMax:6.5,rockWidth:12,rockHeight:10} as const;
export function shiftGulMounted(p:Pick<Play,'def'|'map'>){
 if(!isAuthoredRimShiftEnd(p.def))return false;
 for(const [x,y] of [L.control,L.boss,L.claim,L.start])if(p.map.raw(x,y)!==T.EMPTY||p.map.raw(x,y-1)!==T.EMPTY||p.map.raw(x,y+1)!==T.SOLID)return false;
 for(const [l,r,f] of [L.stage,L.ceiling])for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;
 for(let x=L.upperTier[0];x<=L.upperTier[1];x++){if(p.map.raw(x,L.upperTier[2])!==T.ONEWAY)return false;for(let y=L.ceiling[2]+1;y<L.stage[2];y++)if(y!==L.upperTier[2]&&p.map.raw(x,y)!==T.EMPTY)return false;}
 return true;
}
export class RimShiftGul extends Entity{
 readonly body=new Body(36,64);maxHp=30;hp=30;
 private mode:ShiftGulPhase='idle';private tier:ShiftGulTier='lower';private activeFight=false;private timerT=0;private hurtT=0;private starts=0;private waves=0;private impacts=0;private actual=0;private contacts=0;private hitWave=false;private won=false;private claimedHere=false;
 readonly rocks:Rock[]=[];
 get phase(){return this.mode;}get warnedTier(){return this.tier;}get active(){return this.activeFight;}get timer(){return this.timerT;}
 get waveCount(){return this.waves;}get rockImpacts(){return this.impacts;}get actualHits(){return this.actual;}get rockContacts(){return this.contacts;}get earned(){return this.won;}get claimed(){return this.claimedHere;}
 constructor(p:Play){
  super();this.w=this.body.w;this.h=this.body.h;this.maxHp=p.save.difficulty==='easy'?22:p.save.difficulty==='hard'?36:30;this.hp=this.maxHp;
  this.body.x=center(L.boss[0])-this.w/2;this.body.y=L.stage[2]*TILE-this.h;this.x=this.body.x;this.y=this.body.y;this.z=1;
 }
 private onDeck(p:Play,x:number,r=22){const q=p.player;return q.state==='normal'&&q.onGround&&q.body.vy>=0&&!q.inWater&&q.bottom===L.stage[2]*TILE&&Math.abs(q.cx-center(x))<=r&&Math.abs(q.body.vx)<.9&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private inArena(p:Play){const q=p.player;return q.cx>=L.arena[0]*TILE&&q.cx<(L.arena[1]+1)*TILE&&q.bottom>(L.ceiling[2]+1)*TILE&&q.bottom<=L.stage[2]*TILE+2&&!q.inWater;}
 private phaseTo(m:ShiftGulPhase){this.mode=m;this.timerT=0;this.hittable=this.activeFight&&m!=='defeat';this.solidHit=this.hittable&&m!=='open';this.enemy=this.activeFight;}
 private reset(){
  this.activeFight=false;this.hp=this.maxHp;this.won=this.claimedHere=false;this.waves=this.impacts=this.actual=this.contacts=0;
  this.rocks.length=0;this.hitWave=false;this.hurtT=0;this.phaseTo('idle');
 }
 private beginTell(p:Play){
  if(this.waves===0)this.tier=p.player.bottom<=L.upperTier[2]*TILE+2?'upper':'lower';
  else this.tier=this.tier==='upper'?'lower':'upper';
  const [l,r]=L.upperTier,origin=this.tier==='upper'?(L.ceiling[2]+1)*TILE+1:L.upperTier[2]*TILE+4;
  this.rocks.length=0;
  for(let x=l;x<=r;x++){
   const body=new Body(SHIFT_GUL_TIMING.rockWidth,SHIFT_GUL_TIMING.rockHeight);body.x=x*TILE+2;body.y=origin;
   this.rocks.push({body,delay:(x-l)%3*3,active:true});
  }
  this.hitWave=false;this.impacts=0;this.phaseTo('tell');p.toastMsg(words[p.game.settings.lang][this.tier],cream);
 }
 override onHit(p:Play,dmg:number,_dir:number,kind:HitKind='melee'):boolean{
  if(!this.activeFight||this.mode!=='open'||!this.hittable||!shiftRoadEarned(p.save)||!p.attack?.hit.has(this)||kind==='light'||!Number.isFinite(dmg)||dmg<=0||this.hp<=0)return false;
  this.hp=Math.max(0,this.hp-dmg);this.actual++;this.hurtT=9;
  if(this.hp===0){this.won=this.starts>0&&this.actual>0&&this.waves>0;this.activeFight=false;this.rocks.length=0;this.phaseTo('defeat');}return true;
 }
 override update(p:Play){
  if(!shiftGulMounted(p)||p.modal)return;
  const q=p.player,w=words[p.game.settings.lang],paid=shiftEndPaid(p.save);
  if(this.hurtT>0)this.hurtT--;
  if(p.deathT||p.respawnT||q.state==='dead'){if(!paid)this.reset();return;}
  if(paid||this.claimedHere){if(this.onDeck(p,L.claim[0])&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.note,cream);}return;}
  if(!shiftRoadEarned(p.save)){if(this.activeFight)this.reset();return;}
  if(this.onDeck(p,L.control[0])&&p.input.pressed('up')){
   p.input.consume();if(this.activeFight){this.reset();return;}if(!this.won){this.reset();this.starts++;this.activeFight=true;this.phaseTo('idle');}return;
  }
  if(this.won){if(this.onDeck(p,L.claim[0])&&p.input.pressed('up')){
   p.input.consume();this.claimedHere=true;
   if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_SHIFT_END_ROOM)&&!shiftEndPaid(p.save)&&Array.isArray(p.save.collected)){
    p.save.flags[RIM_SHIFT_END_RECEIPT]=1;p.save.coins+=90;if(!p.save.collected.includes(SHIFT_LANTERN_KEY))p.save.collected.push(SHIFT_LANTERN_KEY);p.autosave();
   }p.toastMsg(w.done,cream);
  }return;}
  if(!this.activeFight)return;
  // Both dry side banks and the shaft remain a physical, unconditional exit.
  // Leave the arena during any attack to cancel, never to open an invisible lock.
  if(this.mode!=='idle'&&(q.cx<59*TILE||q.cx>=90*TILE||q.bottom>L.stage[2]*TILE+2)){this.reset();return;}
  this.timerT++;
  if(this.mode==='idle'){if(this.inArena(p))this.beginTell(p);return;}
  if(this.mode==='tell'){if(this.timerT>=SHIFT_GUL_TIMING.tell)this.phaseTo('fall');return;}
  if(this.mode==='fall'){
   const target=(this.tier==='upper'?L.upperTier[2]:L.stage[2])*TILE;
   for(const r of this.rocks){if(!r.active||this.timerT<=r.delay)continue;const b=r.body;b.vy=Math.min(SHIFT_GUL_TIMING.rockMax,b.vy+SHIFT_GUL_TIMING.rockGravity);
    const hit=b.moveY(p.map,b.vy);
    if(!this.hitWave&&overlapXYWH(b.x,b.y,b.w,b.h,q.x,q.y,q.body.w,q.body.h)){this.hitWave=true;this.contacts++;p.damage(1,b.cx);}
    if(hit){if(b.y+b.h!==target){this.reset();return;}r.active=false;this.impacts++;}
   }
   if(this.rocks.every(r=>!r.active)&&this.impacts===this.rocks.length){this.waves++;this.phaseTo('open');p.toastMsg(w.open,cream);}return;
  }
  if(this.mode==='open'){if(this.timerT>=SHIFT_GUL_TIMING.open)this.phaseTo('recover');return;}
  if(this.mode==='recover'&&this.timerT>=SHIFT_GUL_TIMING.recover)this.phaseTo('idle');
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){
  if(!shiftGulMounted(p))return;
  const cx=this.x-x,cy=this.y-y,w=words[p.game.settings.lang],paid=shiftEndPaid(p.save);
  if(!paid&&!this.claimedHere){
   const [l,r,f]=this.tier==='upper'?L.upperTier:[L.upperTier[0],L.upperTier[1],L.stage[2]];
   shiftGulCueFrame(c,l*TILE-cx,f*TILE-cy,(r-l+1)*TILE,this.tier,this.mode,Math.min(1,this.timerT/SHIFT_GUL_TIMING.tell));
   shiftGulFrame(c,x,y,this.w,this.h,this.mode,this.tier,this.timerT,this.hurtT>0);
   if(this.mode==='tell'||this.mode==='fall')for(const r of this.rocks)if(r.active){const b=r.body;shiftGulRockFrame(c,b.x-cx,b.y-cy,b.w,b.h);}
   if(this.activeFight){c.fillStyle='#252530';c.fillRect(x,y-6,this.w,3);c.fillStyle='#b7aba0';c.fillRect(x,y-6,this.w*this.hp/this.maxHp,3);}
  }
  const rx=center(L.claim[0])-cx,ry=L.stage[2]*TILE-cy;
  shiftLanternFrame(c,rx,ry,this.won,paid||this.claimedHere);
  if(!p.modal){
   if(!paid&&!this.won&&this.onDeck(p,L.control[0]))prompt(p,center(L.control[0])-cx,ry-40,this.activeFight?w.cancel:w.start);
   if((paid||this.won)&&this.onDeck(p,L.claim[0]))prompt(p,rx,ry-40,paid||this.claimedHere?w.record:w.claim);
  }
 }
}
