import {TILE} from '../config';
import {Input} from '../engine/input';
import type {Tilemap} from '../engine/tilemap';
import {RuinsCoinTrial,coinTrialMounted} from '../game/entities/ruins-coin-trial';
import type {Play} from '../game/play';
import {Player,type Ability,type PlayerHost,type PlayerEvent} from '../game/player';
import {COIN_ENTRY_FLAGS} from '../story/expedition-coin-route';
import {RUINS_COIN_LAYOUT as L,RUINS_COIN_ROOM,isAuthoredRuinsCoin} from './coin-route';
import {runCoinInput} from './coin-input';
import type {RoomDef} from './room';

/** Native local replay with real production cage and actual Player/Input.
 * The graph separately proves all four historically authored flags. */
export function replayCoin(def:RoomDef,map:Tilemap,ab:Set<Ability>):boolean{
 if(!isAuthoredRuinsCoin(def)||def.secret!==true||map.solids.length!==0)return false;
 const actors=def.ents?.filter(e=>e.type==='ruinsCoinTrial')??[];
 if(actors.length!==1||actors[0]?.x!==L.pickup[0]||actors[0]?.y!==L.pickup[1])return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:Object.fromEntries(COIN_ENTRY_FLAGS.map(k=>[k,1])),visited:[RUINS_COIN_ROOM]};
 let writes=0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,time:0,deathT:0,respawnT:0,modal:null,
  game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!coinTrialMounted(p))return false;const actor=new RuinsCoinTrial(p);
 let unsafe=false;
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:(e:PlayerEvent,x:number,y:number)=>{
  if(e==='deep'||e==='drown'||e==='hazard')unsafe=true;
  if(e==='jump')actor.recordTakeoff(p,x,y);else if(e==='djump'||e==='walljump'||e==='dash'||e==='blink'||e==='hook'||e==='hazard'||e==='pogo')actor.recordInterruption(p);
 }};
 const [sx,sy]=L.measures[0];player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask:number)=>{p.time++;input.feed(mask);player.update(host);actor.update(p);
  return !unsafe&&player.x>=0&&player.y>=0&&player.x+player.body.w<=map.pw&&player.bottom<=map.ph&&
   !map.solidRect(player.x,player.y,player.body.w,player.body.h)&&!map.spikeHit(player.x,player.y,player.body.w,player.body.h);};
 return runCoinInput({player,actor,step})&&actor.earned&&actor.loaded&&actor.checked.every(Boolean)&&actor.alignedWitness&&actor.launchWitness&&writes===0&&
  !Object.hasOwn(save.flags,'design:discover_r_coin')&&player.onGround&&player.bottom===L.ledge[2]*TILE;
}
