import {TILE} from '../config';
import {Input} from '../engine/input';
import type {Tilemap} from '../engine/tilemap';
import {RuinsPalmTrial,palmTrialMounted} from '../game/entities/ruins-palm-trial';
import type {Play} from '../game/play';
import {Player,type Ability,type PlayerHost} from '../game/player';
import {RUINS_PALM_LAYOUT as L,RUINS_PALM_ROOM,isAuthoredRuinsPalm} from './palm-route';
import {runPalmInput} from './palm-input';
import type {RoomDef} from './room';

/** Actual native movement and production shadow projection. The fixed
 * lamp needs no reserve; the graph must separately own Light. */
export function replayPalm(def:RoomDef,map:Tilemap,ab:Set<Ability>):boolean{
 if(!isAuthoredRuinsPalm(def)||def.secret!==true||!ab.has('light')||map.solids.length!==0)return false;
 const actors=def.ents?.filter(e=>e.type==='ruinsPalmTrial')??[];
 if(actors.length!==1||actors[0]?.x!==L.stance[0]||actors[0]?.y!==L.stance[1])return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{},visited:[RUINS_PALM_ROOM]};
 let writes=0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,time:0,light:0,lighting:false,deathT:0,respawnT:0,modal:null,
  game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!palmTrialMounted(p))return false;const actor=new RuinsPalmTrial();
 let unsafe=false;
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:e=>{if(e==='deep'||e==='drown'||e==='hazard')unsafe=true;}};
 const [sx,sy]=L.control;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask:number)=>{p.time++;input.feed(mask);player.update(host);actor.update(p);
  return !unsafe&&player.x>=0&&player.y>=0&&player.x+player.body.w<=map.pw&&player.bottom<=map.ph&&
   !map.solidRect(player.x,player.y,player.body.w,player.body.h)&&!map.spikeHit(player.x,player.y,player.body.w,player.body.h);};
 return runPalmInput({player,actor,step})&&actor.earned&&actor.beamWitness&&actor.stableTicks===8&&writes===0&&
  !Object.hasOwn(save.flags,'design:discover_r_palm')&&player.onGround&&player.bottom===L.deck[2]*TILE;
}
