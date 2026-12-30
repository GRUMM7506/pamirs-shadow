import {TILE} from '../config';
import {Input} from '../engine/input';
import type {Tilemap} from '../engine/tilemap';
import {FannGlassTrial,glassTrialMounted} from '../game/entities/fann-glass-trial';
import type {Play} from '../game/play';
import {Player,type Ability,type PlayerHost,type PlayerEvent} from '../game/player';
import {FANN_GLASS_LAYOUT as L,FANN_GLASS_ROOM,isAuthoredFannGlass} from './glass-route';
import {runGlassInput} from './glass-input';
import type {RoomDef} from './room';

/** Actual Player/Input and production causal event witness. The graph must
 * independently own both abilities; no local key or save is written here. */
export function replayGlass(def:RoomDef,map:Tilemap,ab:Set<Ability>):boolean{
 if(!isAuthoredFannGlass(def)||def.secret!==true||!ab.has('double')||!ab.has('swim')||map.solids.length!==0)return false;
 const actors=def.ents?.filter(e=>e.type==='fannGlassTrial')??[];
 if(actors.length!==1||actors[0]?.x!==L.read[0]||actors[0]?.y!==L.read[1])return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{},visited:[FANN_GLASS_ROOM]};
 let writes=0,unsafe=false;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,time:0,deathT:0,respawnT:0,modal:null,
  game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!glassTrialMounted(p))return false;const actor=new FannGlassTrial();
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:(e:PlayerEvent,x:number,y:number)=>{
  if(e==='deep'||e==='drown'||e==='hazard')unsafe=true;
  if(e==='jump')actor.recordSurface(p,x,y);else if(e==='djump')actor.recordSecond(p,x,y);
  else if(e==='walljump'||e==='dash'||e==='blink'||e==='hook'||e==='hazard'||e==='pogo')actor.recordInterruption(p);
 }};
 const [sx,sy]=L.control;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask:number)=>{p.time++;input.feed(mask);player.update(host);actor.update(p);
  return !unsafe&&player.x>=0&&player.y>=0&&player.x+player.body.w<=map.pw&&player.bottom<=map.ph&&
   !map.solidRect(player.x,player.y,player.body.w,player.body.h)&&!map.spikeHit(player.x,player.y,player.body.w,player.body.h);};
 return runGlassInput({player,actor,map,step})&&actor.earned&&actor.submergedWitness&&actor.surfaceWitness&&actor.clearanceWitness&&actor.doubleWitness&&writes===0&&
  !Object.hasOwn(save.flags,'design:discover_k_glass')&&player.onGround&&player.bottom===L.ledge[2]*TILE;
}
