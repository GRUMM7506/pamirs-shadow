import {TILE} from '../config';
import {Input} from '../engine/input';
import type {Tilemap} from '../engine/tilemap';
import {Anchor} from '../game/entities/items';
import {PamirMailbagTrial,mailbagTrialMounted} from '../game/entities/pamir-mailbag-trial';
import type {Play} from '../game/play';
import {Player,type Ability,type PlayerHost,type PlayerEvent} from '../game/player';
import {PAMIR_MAILBAG_LAYOUT as L,PAMIR_MAILBAG_ROOM,isAuthoredPamirMailbag} from './mailbag-route';
import {runMailbagInput} from './mailbag-input';
import type {RoomDef} from './room';
/** Actual native Player/Input/anchor, production postal actor and actual
 * deployed one-way receiving bridge. The old Leopard flag is independently
 * proved by the validator graph. Preview cannot persist a new receipt. */
export function replayMailbag(def:RoomDef,map:Tilemap,ab:Set<Ability>):boolean{
 if(!isAuthoredPamirMailbag(def)||def.secret!==true||!ab.has('hook')||map.solids.length!==0)return false;
 const actors=def.ents?.filter(e=>e.type==='pamirMailbagTrial')??[],records=def.ents?.filter(e=>e.type==='anchor')??[];
 if(actors.length!==1||actors[0]?.x!==L.control[0]||actors[0]?.y!==L.control[1]||records.length!==1)return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:['leopard'],flags:{},visited:[PAMIR_MAILBAG_ROOM]};
 let writes=0,unsafe=false;
 const anchors=records.map(e=>new Anchor(e.x,e.y)),p={def,map,player,input,save,ents:anchors,slot:-1,disposablePreview:true,hp:5,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!mailbagTrialMounted(p))return false;
 const actor=new PamirMailbagTrial(p),host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>anchors.map(e=>({x:e.cx,y:e.cy,active:true})),current:()=>0,wind:()=>0,
  event:(e:PlayerEvent,x:number,y:number)=>{if(e==='deep'||e==='drown'||e==='hazard')unsafe=true;
   if(e==='jump')actor.recordTakeoff(p,x,y);else if(e==='hook')actor.recordHook(p,x,y);
   else if(e==='djump'||e==='dash'||e==='walljump'||e==='blink'||e==='pogo'||e==='hazard')actor.recordInterruption(p);}};
 const [sx,sy]=L.control;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask:number)=>{p.time++;input.feed(mask);player.update(host);actor.update(p);
  return !unsafe&&player.x>=0&&player.y>=0&&player.x+player.body.w<=map.pw&&player.bottom<=map.ph&&!map.solidRect(player.x,player.y,player.body.w,player.body.h)&&!map.spikeHit(player.x,player.y,player.body.w,player.body.h);};
 return runMailbagInput({player,actor,step,aim:()=>player.aimAnchor(host)})&&actor.earned&&actor.launchWitness&&actor.hookWitness&&actor.popWitness&&actor.releaseWitness&&actor.bridgeWitness&&actor.landingWitness&&writes===0&&
 !Object.hasOwn(save.flags,'design:discover_p_mailbag')&&player.onGround&&player.bottom===L.ledge[2]*TILE;
}
