import {TILE} from '../config';
import {Input,BIT} from '../engine/input';
import type {Tilemap} from '../engine/tilemap';
import {Player,type Ability,type PlayerHost} from '../game/player';
import type {Play,AttackState} from '../game/play';
import {Anchor} from '../game/entities/items';
import {RimEchoEndTrial,echoEndMounted,ECHO_END_TIMING} from '../game/entities/rim-echo-end';
import {nativeAttackBox,nativeStartMelee,nativeMeleeWindow,nativeMeleeHit} from '../game/native-melee';
import {RIM_ECHO_END_LAYOUT as L,RIM_ECHO_END_RECEIPT,RIM_ECHO_END_ROOM,isAuthoredRimEchoEnd} from './echo-rim-end-route';
import {RIM_ECHO_ROAD_RECEIPT,RIM_ECHO_ROAD_ROOM} from './echo-rim-road-route';
import {ECHO_PATTERN_KEY} from '../story/expedition-echo-end-route';
import type {RoomDef} from './room';
import {runEchoEndCombat} from './echo-end-combat-input';
import {riverRoadDryController} from './river-road-input';
import {echoEndController} from './echo-end-input';
function makeEchoEndFight(def:RoomDef,map:Tilemap,road:RoomDef,ab:Set<Ability>,preview:boolean,allowDamage=false){
 if(!isAuthoredRimEchoEnd(def)||map.solids.length!==0||!ab.has('hook'))return;
 const actors=(def.ents??[]).filter(e=>e.type==='rimEchoEndTrial');if(actors.length!==1||actors[0]?.x!==L.control[0]||actors[0]?.y!==L.control[1])return;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{[RIM_ECHO_ROAD_RECEIPT]:1} as Record<string,number>,difficulty:'normal',coins:71,collected:['older-item'],visited:[RIM_ECHO_ROAD_ROOM,RIM_ECHO_END_ROOM]};
 let writes=0,unsafe=false,cd=0,combo=0,comboT=0,buffer=0,hitstop=0;
 const p={def,map,player,input,save,slot:preview?-1:0,disposablePreview:preview,hp:5,attack:null as AttackState|null,time:0,roomTime:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;},has:(a:Ability)=>ab.has(a),damage:(n:number,fromX:number)=>{if(!allowDamage){p.hp-=n;unsafe=true;return;}if(player.invuln>0||player.state==='dash'||player.blinkT>0||player.pogoSafe>0)return;p.hp-=n;hitstop=12;player.hurt(fromX,host);if(p.hp<=0)unsafe=true;},attackBox:(a:AttackState)=>nativeAttackBox(player,a),ents:[]} as unknown as Play;
 if(!echoEndMounted(p,road))return;const actor=new RimEchoEndTrial(p,road);p.ents=[...L.rings.map(([x,y])=>new Anchor(x,y)),actor];
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>p.ents.filter(e=>e instanceof Anchor).map(e=>({x:e.cx,y:e.cy,active:true})),current:()=>0,wind:()=>0,event:(e,x,y)=>{if(e==='hook')actor.recordHook(p,x,y);if(e==='deep'||e==='drown'||e==='hazard')unsafe=true;}};
 player.place((L.control[0]+.5)*TILE-player.body.w/2,(L.control[1]+1)*TILE-player.body.h);
 const step=(mask:number)=>{
  input.feed(mask);if(hitstop>0){hitstop--;return true;}p.time++;player.update(host);
  if(cd>0)cd--;if(comboT>0)comboT--;else combo=0;
  if(input.pressed('attack'))buffer=8;else if(buffer>0)buffer--;
  if((player.state==='normal'||player.state==='swim')&&buffer>0&&cd<=0){buffer=0;p.attack=nativeStartMelee(player,input,combo);cd=18;combo=p.attack.combo+1;comboT=32;player.attackLock=10;}
  const a=p.attack;if(a){a.t++;if(a.t>14)p.attack=null;else if(nativeMeleeWindow(a)&&nativeMeleeHit(p,a,actor,nativeAttackBox(player,a),false)){
   hitstop=a.combo===2?6:4;if(a.dir==='down'&&!a.pogoDone){a.pogoDone=true;player.pogo();cd=Math.min(cd,10);player.pogoSafe=12;}else if(a.dir==='side')player.recoil=-a.facing*1.2;
  }}
  actor.update(p);
  return !unsafe&&player.x>=0&&player.y>=0&&player.bottom<=map.ph&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 return {player,actor,p,step,save,attackReady:()=>cd<=0&&hitstop===0,writes:()=>writes};
}
export function replayEchoEndCombat(def:RoomDef,map:Tilemap,road:RoomDef,ab:Set<Ability>=new Set(['hook']),preview=true){
 const d=makeEchoEndFight(def,map,road,ab,preview);if(!d)return false;
 const {actor,step,save}=d,writes=d.writes;
 const ok=runEchoEndCombat(d);
 if(!ok||!actor.earned||!actor.claimed||actor.completedCycles<2||actor.actualHits<=0||!actor.hookCrossed)return false;
 if(preview){if(writes()!==0||save.coins!==71||save.collected.length!==1||Object.hasOwn(save.flags,RIM_ECHO_END_RECEIPT))return false;}
 else if(writes()!==1||save.coins!==156||save.flags[RIM_ECHO_END_RECEIPT]!==1||save.collected.filter(k=>k===ECHO_PATTERN_KEY).length!==1)return false;
 return step(0)&&step(0)&&step(BIT.up)&&writes()===(preview?0:1)&&save.coins===(preview?71:156);
}

export type EchoEndNegative='stationary'|'contact'|'leave-left'|'fall-catch'|'second-no-hook';
export function replayEchoEndNegative(def:RoomDef,map:Tilemap,road:RoomDef,kind:EchoEndNegative){
 const d=makeEchoEndFight(def,map,road,new Set<Ability>(['hook']),false,kind==='contact');if(!d)return false;
 const {player:q,actor:a,p,step,save}=d,c=riverRoadDryController({player:q,step});
 const phase=()=>a.phase; // avoid TS narrowing of a mutable getter across native simulation steps
 const unpaid=()=>!a.earned&&!a.claimed&&d.writes()===0&&save.coins===71&&!save.collected.includes(ECHO_PATTERN_KEY)&&!Object.hasOwn(save.flags,RIM_ECHO_END_RECEIPT);
 const untouched=()=>a.actualHits===0&&a.completedCycles===0&&p.hp===5&&unpaid();
 const start=()=>c.many(0,4)&&c.fine(18.5,31)&&step(BIT.up)&&a.active;
 const startRecord=()=>start()&&c.until(()=>phase()==='record',90,BIT.right);
 const fineGround=()=>c.fine(23.5,31);
 const trueRecord=()=>startRecord()&&c.until(()=>phase()==='tell',150,BIT.right)&&a.samples.length>=ECHO_END_TIMING.recordMin;
 const reset=()=>!a.active&&phase()==='idle'&&a.stage===1&&a.hp===a.maxHp&&a.recordCount===0&&!a.hookCrossed&&untouched();
 if(kind==='stationary'){
  if(!startRecord()||!fineGround())return false;
  if(!c.until(()=>phase()==='recover',ECHO_END_TIMING.recordMax+1)||a.recordCount!==ECHO_END_TIMING.recordMax)return false;
  const xs=a.samples.map(s=>s.x);
  return Math.max(...xs)-Math.min(...xs)<4*TILE&&a.active&&untouched();
 }
 if(kind==='contact'){
  if(!trueRecord())return false;
  const last=a.samples[a.samples.length-1];if(!last)return false;
  const target=(last.x+q.body.w/2)/TILE;
  if(!c.fine(target,31)||!c.until(()=>phase()==='replay',ECHO_END_TIMING.tell+1))return false;
  // Never damage directly. Remain at the actual recorded endpoint, so the native
  // replay's swept trajectory must overlap our live body and call Play-style damage.
  for(let i=0;i<220&&phase()!=='recover';i++){
   if(phase()==='open'||!a.active||!step(0))return false;
  }
  return phase()==='recover'&&p.hp===4&&a.replayContacts===1&&a.completedCycles===0&&a.actualHits===0&&unpaid();
 }
 if(kind==='leave-left'){
  if(!startRecord()||!fineGround()||!c.fine(18.5,31)||!reset())return false;
  // A genuine second start from the control must be a clean slate.
  return step(BIT.up)&&a.active&&phase()==='idle'&&a.hp===a.maxHp&&untouched();
 }
 if(kind==='fall-catch'){
  if(!startRecord()||!c.until(()=>c.x()>=44.5,230,BIT.right)||!c.until(()=>c.g(49),130,()=>c.steer(44.5,.4))||!reset())return false;
  const e=echoEndController({player:q,step});
  if(!e.catchToControl()||!reset())return false;
  return step(BIT.up)&&a.active&&phase()==='idle'&&a.hp===a.maxHp&&untouched();
 }
 if(!runEchoEndCombat(d,true)||a.stage!==2||a.completedCycles<1||a.actualHits<1||!unpaid())return false;
 // Same real ground record/evade pattern that worked in stage 1. Own Hook,
 // yet deliberately never press Dash, so no true capture/pop/opposite landing.
 const before=a.completedCycles,hp=a.hp,hits=a.actualHits;
 if(!c.fine(24.5,31)||!c.until(()=>phase()==='record',120)||!c.until(()=>phase()==='tell',150,BIT.right)||!c.fine(37.5,31))return false;
 for(let i=0;i<260&&phase()!=='recover';i++){
  if(phase()==='open'||!step(0))return false;
 }
 return phase()==='recover'&&a.stage===2&&a.completedCycles===before&&a.hp===hp&&a.actualHits===hits&&a.divergenceTicks>=ECHO_END_TIMING.diverge&&!a.hookWitness&&!a.hookCrossed&&p.hp===5&&unpaid();
}
