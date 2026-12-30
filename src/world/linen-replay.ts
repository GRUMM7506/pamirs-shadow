import {TILE} from '../config';
import {Input} from '../engine/input';
import type {Tilemap} from '../engine/tilemap';
import {VarzobLinenTrial,linenTrialMounted} from '../game/entities/varzob-linen-trial';
import type {Play} from '../game/play';
import {Player,type Ability,type PlayerHost,type PlayerEvent} from '../game/player';
import {VARZOB_LINEN_LAYOUT as L,VARZOB_LINEN_ROOM,isAuthoredVarzobLinen} from './linen-route';
import {runLinenInput} from './linen-input';
import type {RoomDef} from './room';

/** The graph must separately own both old mill flags and Double. This
 * local replay proves the actual loaded support, physical flap and
 * timed native Double sequence, including the explicit grounded map read.
 * It writes neither durable receipt nor save slot. */
export function replayLinen(def:RoomDef,map:Tilemap,ab:Set<Ability>):boolean{
 if(!isAuthoredVarzobLinen(def)||def.secret!==true||!ab.has('double')||map.solids.length!==0)return false;
 const actors=def.ents?.filter(e=>e.type==='varzobLinenTrial')??[];
 if(actors.length!==1||actors[0]?.x!==L.pickup[0]||actors[0]?.y!==L.pickup[1])return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{mill_clutch:1,mill_brake:1},visited:[VARZOB_LINEN_ROOM]};
 let writes=0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,deathT:0,respawnT:0,modal:null,
  game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!linenTrialMounted(p))return false;const actor=new VarzobLinenTrial(p);
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,
  event:(e:PlayerEvent,x:number,y:number)=>{if(e==='jump')actor.recordTakeoff(p,x,y);else if(e==='djump')actor.recordSecond(p,x,y);
   else if(e==='hook'||e==='dash'||e==='blink'||e==='walljump'||e==='hazard')actor.recordInterruption(p);}};
 const [sx,sy]=L.pickup;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask:number)=>{input.feed(mask);player.update(host);actor.update(p);
  return player.x>=0&&player.y>=0&&player.x+player.body.w<=map.pw&&player.bottom<=map.ph&&!player.inWater&&
   !map.solidRect(player.x,player.y,player.body.w,player.body.h)&&!map.spikeHit(player.x,player.y,player.body.w,player.body.h);};
 return runLinenInput({player,actor,step})&&actor.earned&&actor.loaded&&actor.clapWitness&&actor.farWitness&&actor.doubleWitness&&writes===0&&
  !Object.hasOwn(save.flags,'design:discover_v_linen')&&player.onGround&&player.bottom===L.ledge[2]*TILE;
}
