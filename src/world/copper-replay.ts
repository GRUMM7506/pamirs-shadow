import {TILE} from '../config';
import {Input} from '../engine/input';
import type {Tilemap} from '../engine/tilemap';
import {Anchor} from '../game/entities/items';
import {PamirCopperTrial,copperTrialMounted} from '../game/entities/pamir-copper-trial';
import type {Play} from '../game/play';
import {Player,type Ability,type PlayerHost,type PlayerEvent} from '../game/player';
import {PAMIR_COPPER_LAYOUT as L,PAMIR_COPPER_ROOM,isAuthoredPamirCopper,pamirCopperWind} from './copper-route';
import {OBSERVATORY} from './observatory';
import {runCopperInput} from './copper-input';
import type {RoomDef} from './room';
/** Actual production actor, native Player/Input/anchor and signed physical
 * wind. Old Leopard/shutter flags are independent graph prerequisites. */
export function replayCopper(def:RoomDef,map:Tilemap,ab:Set<Ability>):boolean{
 if(!isAuthoredPamirCopper(def)||def.secret!==true||!ab.has('hook')||map.solids.length!==0)return false;
 const actors=def.ents?.filter(e=>e.type==='pamirCopperTrial')??[],records=def.ents?.filter(e=>e.type==='anchor')??[];
 if(actors.length!==1||actors[0]?.x!==L.control[0]||actors[0]?.y!==L.control[1]||records.length!==1)return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:['leopard'],flags:{[OBSERVATORY.shutter]:1},visited:[PAMIR_COPPER_ROOM]};
 const actor=new PamirCopperTrial(),anchors=records.map(e=>new Anchor(e.x,e.y)),ents=[...anchors,actor];
 let writes=0,unsafe=false;
 const p={def,map,player,input,save,ents,slot:-1,disposablePreview:true,hp:5,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!copperTrialMounted(p))return false;
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>anchors.map(e=>({x:e.cx,y:e.cy,active:true})),current:()=>0,wind:()=>pamirCopperWind(player.cx,player.cy,p.time),
  event:(e:PlayerEvent,x:number,y:number)=>{if(e==='deep'||e==='drown'||e==='hazard')unsafe=true;
   if(e==='jump')actor.recordTakeoff(p,x,y);else if(e==='hook')actor.recordHook(p,x,y);
   else if(e==='djump'||e==='dash'||e==='walljump'||e==='blink'||e==='pogo'||e==='hazard')actor.recordInterruption(p);}};
 const [sx,sy]=L.control;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask:number)=>{p.time++;input.feed(mask);player.update(host);actor.update(p);
  return !unsafe&&player.x>=0&&player.y>=0&&player.x+player.body.w<=map.pw&&player.bottom<=map.ph&&!map.solidRect(player.x,player.y,player.body.w,player.body.h)&&!map.spikeHit(player.x,player.y,player.body.w,player.body.h);};
 return runCopperInput({player,actor,step,time:()=>p.time,aim:()=>player.aimAnchor(host)})&&actor.earned&&actor.launchWitness&&actor.hookWitness&&actor.popWitness&&actor.landingWitness&&writes===0&&
 !Object.hasOwn(save.flags,'design:discover_p_copper')&&player.onGround&&player.bottom===L.ledge[2]*TILE;
}
