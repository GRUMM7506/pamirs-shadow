import {TILE} from '../config';
import {Input} from '../engine/input';
import type {Tilemap} from '../engine/tilemap';
import {TugaiWhisperTrial,whisperTrialMounted} from '../game/entities/tugai-whisper-trial';
import type {Play} from '../game/play';
import {Player,type Ability,type PlayerHost,type PlayerEvent} from '../game/player';
import {TUGAI_WHISPER_LAYOUT as L,TUGAI_WHISPER_ROOM,isAuthoredTugaiWhisper} from './whisper-route';
import {runWhisperInput} from './whisper-input';
import type {RoomDef} from './room';
/** True native Player/Input, body/head water membership and local actor.
 * No durable receipt is injected or persisted by the graph witness. */
export function replayWhisper(def:RoomDef,map:Tilemap,ab:Set<Ability>):boolean{
 if(!isAuthoredTugaiWhisper(def)||def.secret!==true||!ab.has('double')||!ab.has('swim')||map.solids.length!==0)return false;
 const actors=def.ents?.filter(e=>e.type==='tugaiWhisperTrial')??[];
 if(actors.length!==1||actors[0]?.x!==L.root[0]||actors[0]?.y!==L.root[1])return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{},visited:[TUGAI_WHISPER_ROOM]};
 let writes=0,unsafe=false;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,time:0,roomTime:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!whisperTrialMounted(p))return false;
 const actor=new TugaiWhisperTrial(p),host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:(e:PlayerEvent)=>{if(e==='deep'||e==='drown'||e==='hazard')unsafe=true;}};
 const [sx,sy]=L.root;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask:number)=>{p.time++;p.roomTime++;input.feed(mask);player.update(host);actor.update(p);
  return !unsafe&&player.x>=0&&player.y>=0&&player.x+player.body.w<=map.pw&&player.bottom<=map.ph&&!map.solidRect(player.x,player.y,player.body.w,player.body.h)&&!map.spikeHit(player.x,player.y,player.body.w,player.body.h);};
 return runWhisperInput({player,actor,map,step})&&actor.earned&&actor.quietWitness&&actor.farWitness&&actor.underWitness&&actor.crossingWitness&&writes===0&&
 !Object.hasOwn(save.flags,'design:discover_t_whisper')&&player.onGround&&player.bottom===(L.fence[1]+1)*TILE;
}
