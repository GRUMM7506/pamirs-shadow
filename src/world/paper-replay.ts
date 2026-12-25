import {TILE} from '../config';
import {Input} from '../engine/input';
import type {Tilemap} from '../engine/tilemap';
import {FannPaperTrial,paperTrialMounted} from '../game/entities/fann-paper-trial';
import type {Play} from '../game/play';
import {Player,type Ability,type PlayerHost,type PlayerEvent} from '../game/player';
import {FANN_PAPER_LAYOUT as L,FANN_PAPER_ROOM,isAuthoredFannPaper} from './paper-route';
import {runPaperInput} from './paper-input';
import type {RoomDef} from './room';
/** Native grounded lamp turn, clear physical ray, carried page and lower bolt.
 * The graph checks the three real historical keys independently. */
export function replayPaper(def:RoomDef,map:Tilemap,ab:Set<Ability>=new Set()):boolean{
 if(!isAuthoredFannPaper(def)||def.secret!==true||map.solids.length!==0)return false;
 const actors=def.ents?.filter(e=>e.type==='fannPaperTrial')??[];
 if(actors.length!==1||actors[0]?.x!==L.control[0]||actors[0]?.y!==L.control[1])return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:['leopard'],flags:{hisor_watch_kept:1,h_ledger_witnessed:1},visited:[FANN_PAPER_ROOM]};
 let writes=0,unsafe=false;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,time:0,roomTime:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!paperTrialMounted(p))return false;
 const actor=new FannPaperTrial(p),host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:(e:PlayerEvent)=>{if(e==='deep'||e==='drown'||e==='hazard')unsafe=true;}};
 const [sx,sy]=L.control;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask:number)=>{p.time++;p.roomTime++;input.feed(mask);player.update(host);actor.update(p);return !unsafe&&player.x>=0&&player.y>=0&&player.x+player.body.w<=map.pw&&player.bottom<=map.ph&&!map.solidRect(player.x,player.y,player.body.w,player.body.h)&&!map.spikeHit(player.x,player.y,player.body.w,player.body.h);};
 return runPaperInput({player,actor,step})&&actor.earned&&actor.alignedWitness&&actor.carryWitness&&writes===0&&!Object.hasOwn(save.flags,'design:discover_k_paper')&&player.onGround&&player.bottom===(L.latch[1]+1)*TILE;
}
