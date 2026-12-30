import {TILE} from '../config';
import {Input} from '../engine/input';
import type {Tilemap} from '../engine/tilemap';
import {overlapXYWH} from '../engine/math';
import {PamirTrackSnow,trackSnowMounted} from '../game/entities/pamir-track-snow';
import {Anchor} from '../game/entities/items';
import type {AttackState,Play} from '../game/play';
import {Player,type Ability,type PlayerEvent,type PlayerHost} from '../game/player';
import {PAMIR_TRACK10_LAYOUT as L,PAMIR_TRACK10_ROOM,isAuthoredPamirTrack10} from './pamir-track10-route';
import {runSnowTrackInput} from './pamir-track10-input';
import type {RoomDef} from './room';

/** Validator witness only: real Player and Input run the shared recorded
 * route, exact live Anchor entities, and the actual production proof actor.
 * The only combat in this fixture is a normal downward sword swing using
 * the same native first-frame timing and unmodified base attack envelope.
 * No save is written, no flag is injected, no body is moved after start. */
export function replayTrackSnow(def:RoomDef,map:Tilemap,ab:Set<Ability>):boolean{
 if(!isAuthoredPamirTrack10(def)||!ab.has('pogo')||!ab.has('hook')||!ab.has('double')||map.solids.length!==0)return false;
 const authored=def.ents?.filter(e=>e.type==='pamirTrackSnow')??[];
 if(authored.length!==1||authored[0]?.x!==L.facet[0]||authored[0]?.y!==L.facet[2])return false;
 const records=def.ents?.filter(e=>e.type==='anchor')??[];
 if(records.length!==2)return false;
 const player=new Player(),input=new Input(),trial=new PamirTrackSnow();
 const anchors=records.map(e=>new Anchor(e.x,e.y)),ents=[...anchors,trial];
 let attack:AttackState|null=null,writes=0;
 const attackBox=()=>({x:player.cx-12,y:player.bottom-4,w:24,h:24});
 const save={abilities:[...ab],bosses:['leopard'],flags:{},visited:[PAMIR_TRACK10_ROOM]};
 const p={def,map,player,input,ents,save,slot:-1,disposablePreview:true,hp:5,deathT:0,respawnT:0,modal:null,
  game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;},has:(a:Ability)=>ab.has(a),attack:null,attackCd:0,attackBox} as unknown as Play;
 if(!trackSnowMounted(p))return false;
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>anchors.map(e=>({x:e.cx,y:e.cy,active:true})),current:()=>0,wind:()=>0,
  event:(event:PlayerEvent,x:number,y:number)=>{
   if(event==='jump')trial.recordTakeoff(p,x,y);
   else if(event==='hook')trial.recordHook(p,x,y);
   else if(event==='djump')trial.recordSecond(p,x,y);
   else if(event==='dash'||event==='blink'||event==='walljump'||event==='hazard')trial.recordInterruption(p);
  }};
 const [sx,sy]=L.control;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask:number)=>{
  input.feed(mask);player.update(host);
  // Native normal attack without amulets: fresh Down+Attack, airborne,
  // immediate attack t=1, ticks 1..13 active, one contact per target.
  if(p.attackCd>0)p.attackCd--;
  if(input.pressed('attack')&&input.down('down')&&!player.onGround&&player.state==='normal'&&p.attackCd<=0){
   attack={t:0,dir:'down',combo:0,facing:player.facing,hit:new Set(),pogoDone:false,kind:'normal'};
   p.attackCd=18;player.attackLock=10;player.anim='hero_atkdown';player.animT=0;
  }
  p.attack=attack;
  if(attack&&++attack.t<=13&&!attack.hit.has(trial)){
   const b=attackBox();if(overlapXYWH(b.x,b.y,b.w,b.h,trial.x,trial.y,trial.w,trial.h)){
    attack.hit.add(trial);trial.onHit(p,1,0,'pogo');
   }
  }
  if(attack&&attack.t>14){attack=null;p.attack=null;}
  trial.update(p);
  return player.x>=0&&player.y>=0&&player.x+player.body.w<=map.pw&&player.bottom<=map.ph&&!player.inWater&&
   !map.solidRect(player.x,player.y,player.body.w,player.body.h)&&!map.spikeHit(player.x,player.y,player.body.w,player.body.h);
 };
 return runSnowTrackInput({player,step,aimAnchor:()=>player.aimAnchor(host)})&&trial.released&&trial.completedBands===3&&writes===0&&
  !Object.hasOwn(save.flags,'design:snow')&&player.onGround&&player.bottom===L.band3[2]*TILE&&Math.abs(player.cx-(L.rope[0]+.5)*TILE)<TILE/2;
}
