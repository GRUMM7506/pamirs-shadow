import {TILE} from '../config';
import {Input} from '../engine/input';
import type {Tilemap} from '../engine/tilemap';
import {AshtClosetTrial,closetTrialMounted} from '../game/entities/asht-closet-trial';
import type {Play} from '../game/play';
import {Player,type Ability,type PlayerHost} from '../game/player';
import {ASHT_CLOSET_LAYOUT as L,ASHT_CLOSET_ROOM,isAuthoredAshtCloset} from './asht-closet-route';
import {runClosetInput} from './asht-closet-input';
import type {RoomDef} from './room';

/** Real local Charog callback, movement and air; the graph separately
 * must prove the old kitchen visit and actual owned Light and Swim. */
export function replayCloset(def:RoomDef,map:Tilemap,ab:Set<Ability>):boolean{
 if(!isAuthoredAshtCloset(def)||def.secret!==true||!ab.has('light')||!ab.has('swim')||map.solids.length!==0)return false;
 const actors=def.ents?.filter(e=>e.type==='ashtClosetTrial')??[];
 if(actors.length!==1||actors[0]?.x!==L.hinge[0]||actors[0]?.y!==L.hinge[1])return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{l_home_kitchen_seen:1},visited:[ASHT_CLOSET_ROOM]};
 let writes=0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,time:0,light:1,lighting:false,lightRadius:()=>150,deathT:0,respawnT:0,modal:null,
  game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!closetTrialMounted(p))return false;const actor=new AshtClosetTrial();
 let unsafe=false;
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:e=>{if(e==='deep'||e==='drown'||e==='hazard')unsafe=true;}};
 const [sx,sy]=L.light;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask:number)=>{
  p.time++;input.feed(mask);player.update(host);
  p.lighting=ab.has('light')&&input.down('light')&&player.state!=='dead';
  if(p.lighting){p.light=Math.max(0,p.light-.0025);if(p.light<=0)p.lighting=false;}
  actor.update(p);
  if(p.lighting&&Math.hypot(actor.cx-player.cx,actor.cy-player.cy)<p.lightRadius())actor.onLit(p);
  return !unsafe&&player.x>=0&&player.y>=0&&player.x+player.body.w<=map.pw&&player.bottom<=map.ph&&
   !map.solidRect(player.x,player.y,player.body.w,player.body.h)&&!map.spikeHit(player.x,player.y,player.body.w,player.body.h);
 };
 return runClosetInput({player,actor,map,step})&&actor.earned&&actor.hingeWitness&&actor.submergedWitness&&actor.bubbleWitness&&writes===0&&
  !Object.hasOwn(save.flags,'design:discover_a_closet')&&player.onGround&&player.bottom===(L.chest[1]+1)*TILE;
}
