import {TILE} from '../config';
import {Input} from '../engine/input';
import type {Tilemap} from '../engine/tilemap';
import {UnderNegativeTrial,negativeTrialMounted} from '../game/entities/under-negative-trial';
import type {Play} from '../game/play';
import {Player,type Ability,type PlayerHost,type PlayerEvent} from '../game/player';
import {UNDER_NEGATIVE_LAYOUT as L,UNDER_NEGATIVE_ROOM,isAuthoredUnderNegative} from './negative-route';
import {FANN_DRAIN_LATCH} from './fann-drain';
import {runNegativeInput} from './negative-input';
import type {RoomDef} from './room';
/** Actual native Player/Input/production actor and dynamic collider; old latch
 * is independently required by the graph. Preview never writes a receipt. */
export function replayNegative(def:RoomDef,map:Tilemap,ab:Set<Ability>):boolean{
 if(!isAuthoredUnderNegative(def)||def.secret!==true||!ab.has('double')||map.solids.length!==0)return false;
 const actors=def.ents?.filter(e=>e.type==='underNegativeTrial')??[];
 if(actors.length!==1||actors[0]?.x!==L.control[0]||actors[0]?.y!==L.control[1])return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{[FANN_DRAIN_LATCH]:1},visited:[UNDER_NEGATIVE_ROOM]};
 let writes=0,unsafe=false;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!negativeTrialMounted(p))return false;
 const actor=new UnderNegativeTrial(p),host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:(e:PlayerEvent)=>{if(e==='deep'||e==='drown'||e==='hazard')unsafe=true;}};
 const [sx,sy]=L.control;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask:number)=>{p.time++;input.feed(mask);player.update(host);actor.update(p);
  return !unsafe&&player.x>=0&&player.y>=0&&player.x+player.body.w<=map.pw&&player.bottom<=map.ph&&!map.solidRect(player.x,player.y,player.body.w,player.body.h)&&!map.spikeHit(player.x,player.y,player.body.w,player.body.h);};
 return runNegativeInput({player,actor,step})&&actor.earned&&actor.reversedWitness&&actor.boardedWitness&&actor.landingWitness&&writes===0&&!Object.hasOwn(save.flags,'design:discover_x_negative')&&player.onGround&&player.bottom===L.far[2]*TILE;
}
