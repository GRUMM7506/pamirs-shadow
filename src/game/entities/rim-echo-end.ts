import {TILE,MOVE} from '../../config';
import {Body,T} from '../../engine/tilemap';
import {overlapXYWH} from '../../engine/math';
import {Entity,type HitKind} from '../entity';
import type {Play} from '../play';
import {Anchor,prompt} from './items';
import {nativeMeleeWindow} from '../native-melee';
import {RIM_ECHO_END_LAYOUT as L,RIM_ECHO_END_ROOM,RIM_ECHO_END_RECEIPT,isAuthoredRimEchoEnd} from '../../world/echo-rim-end-route';
import {echoRoadEarned} from '../../story/expedition-echo-road-route';
import {echoEndLinked,echoEndPaid,echoEndHasPattern,ECHO_PATTERN_KEY} from '../../story/expedition-echo-end-route';
import type {RoomDef} from '../../world/room';
import {drawEchoCourier,drawEchoClothReward,type EchoPose,type EchoBox,type EchoMode} from '../../gfx/under-echo-courier';
type Sample={x:number;y:number;facing:number;anim:string;animT:number;drop:boolean;slash:EchoBox|null;hook?:readonly[number,number]};
type Bank=-1|1;
type Pull={from:Bank;ax:number;ay:number;lastD:number;lastT:number;released:boolean;popped:boolean};
const center=(x:number)=>(x+.5)*TILE,cream='#e3caba';
export const ECHO_END_TIMING={recordMin:60,recordMax:150,tell:30,open:150,recover:30,settle:36,diverge:20,range:40} as const;
const timing=ECHO_END_TIMING;
const words={
 ru:{start:'Начать дубль',cancel:'Остановить дубль',record:'Запоминается путь. Покажи, куда идёшь.',tell:'Дубль повторит записанное.',replay:'Смени путь!',open:'Кадр остановлен.',retry:'Плёнка ждёт другого маршрута.',second:'Крюк меняет маршрут — запись не знает выбора.',claim:'Забрать узор',paid:'Узор дубля. +85 монет.',note:'Я записал путь, но не выбор. Этот стежок напомнит мне, что дорога может быть другой.'},
 tg:{start:'Дублро оғоз кун',cancel:'Дублро боздор',record:'Роҳ сабт мешавад. Ба куҷо рафтанатро нишон деҳ.',tell:'Дубл сабтро такрор мекунад.',replay:'Роҳатро иваз кун!',open:'Кадр бозистод.',retry:'Навор роҳи дигарро интизор аст.',second:'Чангак роҳро дигар мекунад — навор интихобро намедонад.',claim:'Нақшро бигир',paid:'Нақши дубл. +85 танга.',note:'Роҳро сабт кардам, на интихобро. Ин кӯк ба ман ёд медиҳад, ки роҳ метавонад дигар бошад.'},
 en:{start:'Start the take',cancel:'Stop the take',record:'The route is being recorded. Show where you are going.',tell:'The double will replay the recording.',replay:'Change your route!',open:'The frame has stopped.',retry:'The film is waiting for another route.',second:'The hook changes the route — the recording knows no choices.',claim:'Take the pattern',paid:'Double’s pattern. +85 coins.',note:'I recorded the route, not the choice. This stitch reminds me the road can be different.'},
} as const;
function mount(p:Pick<Play,'map'>,[x,y]:readonly[number,number]){return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function echoEndMounted(p:Pick<Play,'def'|'map'>,road?:RoomDef){
 if(!isAuthoredRimEchoEnd(p.def)||!echoEndLinked(p.def,road))return false;
 if(![L.start,L.control,L.foe,L.claim].every(t=>mount(p,t)))return false;
 for(const [x,y] of L.ringRoofs)if(p.map.raw(x,y)!==T.SOLID)return false;
 for(const [x,y] of L.rings)if(p.map.raw(x,y)!==T.EMPTY)return false;
 for(let x=L.gap[0];x<=L.gap[1];x++)if(p.map.raw(x,L.gap[2])!==T.EMPTY)return false;
 const a=(p.def.ents??[]).filter(e=>e.type==='anchor');
 return a.length===L.rings.length&&L.rings.every(([x,y])=>a.filter(e=>e.x===x&&e.y===y).length===1);
}
const bank=(p:Play):Bank|0=>{const q=p.player,x=q.cx/TILE;return q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===31*TILE&&q.body.onGround(p.map)?x>=21&&x<40?-1:x>=49&&x<84?1:0:0;};
function inArena(p:Play){const q=p.player,[l,t,r,b]=L.arena;return q.cx>=l*TILE&&q.cx<(r+1)*TILE&&q.bottom>=t*TILE&&q.bottom<=b*TILE+2&&!q.inWater;}
function at(p:Play,label:readonly[number,number]){const[x,y]=label,q=p.player;return q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===(y+1)*TILE&&Math.abs(q.cx-center(x))<=18&&Math.abs(q.body.vx)<.8&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
export class RimEchoEndTrial extends Entity{
 readonly body=new Body(MOVE.hitboxW,MOVE.hitboxH);
 readonly maxHp:number;private readonly secondHp:number;hp:number;
 private mode:EchoMode='idle';private timerT=0;private activeFight=false;private stageN:1|2=1;
 private path:Sample[]=[];private artPath:EchoPose[]=[];private index=0;private lo=0;private hi=0;
 private lastBank:Bank|0=0;private pull:Pull|undefined;private crossed=false;private seenPop=false;
 private apart=0;private damaged=false;private contacts=0;private hits=0;private cycles=0;private passedFirst=false;
 private won=false;private claimedHere=false;private hurtT=0;
 private pose:EchoPose={x:0,y:0,facing:-1,anim:'hero_idle',animT:0};
 get phase(){return this.mode;}get stage(){return this.stageN;}get timer(){return this.timerT;}get active(){return this.activeFight;}
 get recordCount(){return this.path.length;}get samples():readonly Sample[]{return this.path;}get replayIndex(){return this.index;}
 get actualHits(){return this.hits;}get replayContacts(){return this.contacts;}get divergenceTicks(){return this.apart;}
 get hookWitness(){return this.seenPop;}get hookCrossed(){return this.crossed;}get earned(){return this.won;}get claimed(){return this.claimedHere;}get completedCycles(){return this.cycles;}
 constructor(p:Play,private readonly road?:RoomDef){
  super();const d=p.save.difficulty;this.secondHp=d==='easy'?6:d==='hard'?10:8;this.maxHp=this.secondHp+(d==='easy'?4:d==='hard'?7:6);this.hp=this.maxHp;
  this.w=this.body.w;this.h=this.body.h;this.z=1;this.home();
 }
 private sync(){this.x=this.body.x;this.y=this.body.y;}
 private home(){this.body.x=center(L.foe[0])-this.w/2;this.body.y=(L.foe[1]+1)*TILE-this.h;this.body.rx=this.body.ry=0;this.sync();this.pose={x:this.cx,y:this.y+this.h,facing:-1,anim:'hero_idle',animT:0};}
 private to(m:EchoMode){this.mode=m;this.timerT=0;this.hittable=this.activeFight&&m==='open';this.enemy=this.activeFight;this.touchDamage=0;this.solidHit=false;}
 private reset(){this.activeFight=false;this.hp=this.maxHp;this.stageN=1;this.path=[];this.artPath=[];this.index=this.apart=this.contacts=this.hits=this.cycles=0;this.passedFirst=this.won=this.claimedHere=this.crossed=this.seenPop=this.damaged=false;this.pull=undefined;this.lastBank=0;this.hurtT=0;this.home();this.to('idle');}
 private valid(p:Play){if(!echoEndMounted(p,this.road)||!(echoRoadEarned(p.save)||p.echoEndPreviewApproach===true))return false;const rings=p.ents.filter(e=>e instanceof Anchor&&!e.dead);return rings.length===L.rings.length&&L.rings.every(([x,y])=>rings.filter(e=>e.cx===center(x)&&e.cy===center(y)).length===1);}
 private startRecord(p:Play,b:Bank){this.path=[];this.artPath=[];this.index=this.apart=0;this.damaged=this.crossed=this.seenPop=false;this.pull=undefined;this.lastBank=b;this.lo=this.hi=p.player.cx;this.to('record');this.capture(p);p.toastMsg(words[p.game.settings.lang].record,cream);}
 private capture(p:Play){const q=p.player,a=p.attack,h=q.state==='hook'&&q.hookTarget?[q.hookTarget.x,q.hookTarget.y] as const:undefined;const s:Sample={x:q.x,y:q.y,facing:q.facing,anim:q.anim,animT:q.animT,drop:q.dropT>0,slash:a&&nativeMeleeWindow(a)?{...p.attackBox(a)}:null,hook:h};this.path.push(s);this.artPath.push(this.fromSample(s));this.lo=Math.min(this.lo,q.cx);this.hi=Math.max(this.hi,q.cx);}
 private fromSample(s:Sample):EchoPose{return {x:s.x+this.w/2,y:s.y+this.h,facing:s.facing,anim:s.anim,animT:s.animT,hook:s.hook};}
 private readyPlayback(p:Play){const s=this.path[0]!;this.body.x=s.x;this.body.y=s.y;this.body.rx=this.body.ry=0;this.sync();this.pose=this.artPath[0]!;this.index=0;this.to('tell');p.toastMsg(words[p.game.settings.lang].tell,cream);}
 recordHook(p:Play,x:number,y:number){
  if(!this.activeFight||!['record','tell','replay'].includes(this.mode)||!p.has('hook')||!Array.isArray(p.save.abilities)||!p.save.abilities.includes('hook'))return;
  const q=p.player;if(!L.rings.some(([rx,ry])=>x===center(rx)&&y===center(ry))||q.state!=='hook'||q.hookT!==0||q.hookTarget?.x!==x||q.hookTarget.y!==y)return;
  const from=this.pull?.from||this.lastBank;
  // Initial capture needs fresh dash; a real buffered follow-up can reuse actual origin.
  if(!from||(!p.input.pressed('dash')&&!this.pull))return;
  this.pull={from,ax:x,ay:y,lastD:Infinity,lastT:0,released:false,popped:false};
 }
 private trackHook(p:Play){const q=p.player,h=this.pull,b=bank(p);
  if(h){
   if(!h.popped&&q.state==='hook'){
    if(q.hookTarget?.x!==h.ax||q.hookTarget.y!==h.ay||q.hookT>50)this.pull=undefined;
    else{h.lastD=Math.hypot(q.cx-h.ax,q.cy-h.ay);h.lastT=q.hookT;h.released=!p.input.down('dash');}
   }else if(!h.popped){
    if(q.state==='normal'&&q.stateT===0&&q.body.vy===-MOVE.hookPop&&h.lastD<10&&h.lastT<50&&h.released&&!p.input.down('dash')&&Math.hypot(q.cx-h.ax,q.cy-h.ay)<=10){h.popped=true;this.seenPop=true;}
    else this.pull=undefined;
   }
   if(this.pull?.popped&&b){if(b!==this.pull.from)this.crossed=true;this.pull=undefined;}
  }
  if(b)this.lastBank=b;
 }
 private recover(p:Play){this.pull=undefined;this.to('recover');p.toastMsg(words[p.game.settings.lang].retry,cream);}
 private eligible(){return this.apart>=timing.diverge&&!this.damaged&&(this.stageN===1||this.crossed);}
 private open(p:Play){this.cycles++;this.pull=undefined;this.to('open');p.toastMsg(words[p.game.settings.lang].open,cream);}
 private playback(p:Play){
  const s=this.path[this.index];if(!s){if(this.eligible())this.open(p);else if(this.stageN===2&&this.apart>=timing.diverge&&!this.damaged&&this.pull)this.to('settle');else this.recover(p);return;}
  this.body.moveX(p.map,s.x-this.body.x);this.body.moveY(p.map,s.y-this.body.y,s.drop);this.sync();
  if(this.x!==s.x||this.y!==s.y||p.map.solidRect(this.x,this.y,this.w,this.h)){this.recover(p);return;}
  this.pose=this.artPath[this.index]!;const q=p.player;if(Math.hypot(q.cx-this.cx,q.cy-this.cy)>=timing.range)this.apart++;
  const body=overlapXYWH(this.x,this.y,this.w,this.h,q.x,q.y,q.body.w,q.body.h),blade=s.slash&&overlapXYWH(s.slash.x,s.slash.y,s.slash.w,s.slash.h,q.x,q.y,q.body.w,q.body.h);
  if(!this.damaged&&(body||blade)){const hp=p.hp;p.damage(1,this.cx);if(p.hp<hp){this.damaged=true;this.contacts++;}}
  this.index++;
 }
 override onHit(p:Play,dmg:number,_dir:number,kind:HitKind='melee'):boolean{
  if(!this.valid(p)||!this.activeFight||this.mode!=='open'||!this.hittable||!p.attack?.hit.has(this)||kind==='light'||!Number.isFinite(dmg)||dmg<=0||this.hp<=0)return false;
  this.hp=Math.max(this.stageN===1?this.secondHp:0,this.hp-dmg);this.hits++;this.hurtT=9;
  if(this.stageN===1&&this.hp===this.secondHp){this.passedFirst=true;this.stageN=2;this.path=[];this.artPath=[];this.index=0;this.to('recover');p.toastMsg(words[p.game.settings.lang].second,cream);}
  else if(this.stageN===2&&this.hp===0){this.won=this.passedFirst&&this.cycles>=2&&this.hits>0;this.activeFight=false;this.to('defeat');}
  return true;
 }
 override update(p:Play){
  if(p.modal)return;if(this.hurtT>0)this.hurtT--;const q=p.player,w=words[p.game.settings.lang],paid=echoEndPaid(p.save);
  if(!this.valid(p)||p.deathT||p.respawnT||q.state==='dead'){if(!paid)this.reset();return;}
  if(paid||this.claimedHere){if(at(p,L.claim)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.note,cream);}return;}
  if(at(p,L.control)&&p.input.pressed('up')){p.input.consume();if(this.activeFight)this.reset();else if(!this.won){this.reset();this.activeFight=true;this.to('idle');}return;}
  if(this.won){this.timerT++;if(at(p,L.claim)&&p.input.pressed('up')){p.input.consume();let award=false;if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_ECHO_END_ROOM)&&p.save.visited.includes('rim_echo_road')&&!echoEndPaid(p.save)&&Array.isArray(p.save.collected)&&!p.save.collected.includes(ECHO_PATTERN_KEY)){p.save.flags[RIM_ECHO_END_RECEIPT]=1;p.save.collected.push(ECHO_PATTERN_KEY);p.save.coins+=85;award=true;p.autosave();}this.claimedHere=award||p.slot<0||p.disposablePreview;p.toastMsg(award?w.paid:w.note,cream);}return;}
  if(!this.activeFight)return;
  if(this.mode!=='idle'&&!inArena(p)){this.reset();return;}
  this.timerT++;
  if(this.mode==='idle'){const b=bank(p);if(b)this.startRecord(p,b);return;}
  if(this.mode==='record'||this.mode==='tell'||this.mode==='replay'||this.mode==='settle')this.trackHook(p);
  if(this.mode==='record'){this.capture(p);if(this.path.length>=timing.recordMin&&this.hi-this.lo>=4*TILE&&bank(p))this.readyPlayback(p);else if(this.path.length>=timing.recordMax)this.recover(p);return;}
  if(this.mode==='tell'){if(this.timerT>=timing.tell){this.to('replay');p.toastMsg(w.replay,cream);}return;}
  if(this.mode==='replay'){this.playback(p);return;}
  if(this.mode==='settle'){if(this.eligible())this.open(p);else if(this.timerT>=timing.settle||!this.pull)this.recover(p);return;}
  if(this.mode==='open'){if(this.timerT>=timing.open)this.recover(p);return;}
  if(this.mode==='recover'&&this.timerT>=timing.recover)this.to('idle');
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){
  if(!echoEndMounted(p,this.road))return;const camX=this.x-x,camY=this.y-y,w=words[p.game.settings.lang],paid=echoEndHasPattern(p.save),claim=this.claimedHere;
  if(!paid&&!claim){
   const s=this.path[Math.max(0,this.index-1)],pose=this.mode==='record'&&this.artPath.length?this.artPath[this.artPath.length-1]!:this.pose;
   const danger:EchoBox[]=[];if(this.mode==='replay'&&this.index>0&&s&&!this.damaged){danger.push({x:this.x,y:this.y,w:this.w,h:this.h});if(s.slash)danger.push(s.slash);}
   drawEchoCourier(c,{mode:this.mode,tick:this.timerT,pose,stage:this.stageN,path:this.artPath,activeIndex:this.index-1,danger,visibleAt:(wx,wy)=>p.map.at(wx,wy)!==T.SOLID&&!p.map.solidRect(wx,wy,1,1),hurt:this.hurtT>0},camX,camY);
   if(this.activeFight){c.fillStyle='#302638';c.fillRect(x-7,y-7,this.w+14,3);c.fillStyle='#d4ab95';c.fillRect(x-7,y-7,(this.w+14)*this.hp/this.maxHp,3);}
  }
  const rx=center(L.claim[0])-camX,ry=(L.claim[1]+1)*TILE-camY;drawEchoClothReward(c,rx,ry,this.won,paid||claim);
  if(!p.modal){if(!paid&&!this.won&&at(p,L.control))prompt(p,center(L.control[0])-camX,(L.control[1]+1)*TILE-camY-42,this.activeFight?w.cancel:w.start);
   if((paid||this.won)&&at(p,L.claim))prompt(p,rx,ry-42,paid||claim?w.note:w.claim);}
 }
}
