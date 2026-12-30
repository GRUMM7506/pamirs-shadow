import {TILE} from '../config';
import {BIT,Input} from '../engine/input';
import type {Tilemap} from '../engine/tilemap';
import {PamirTrackTrial,trackTrialMounted} from '../game/entities/pamir-track-trial';
import type {Play} from '../game/play';
import {Player,type Ability,type PlayerEvent,type PlayerHost} from '../game/player';
import {PAMIR_TRACK_LAYOUT as L,isAuthoredPamirTrack} from './pamir-track-route';
import type {RoomDef} from './room';

/** A validator edge is licensed only by this actual local runtime replay.
 * The input starts at the real grounded control and ends at the real
 * grounded far marker, with the native sled having carried the courier
 * and the native deck having unfolded. No coordinates, contacts or
 * proof flags are injected during the run. */
export function replayTrackSled(def:RoomDef,map:Tilemap,ab:Set<Ability>,wind=0):boolean {
  if(!isAuthoredPamirTrack(def)||!ab.has('hook')||map.solids.length!==0||
    def.ents?.filter(e=>e.type==='pamirTrackTrial'&&e.x===L.control[0]&&e.y===L.control[1]).length!==1||
    def.ents?.filter(e=>e.type==='pamirTrackTrial').length!==1)return false;
  const player=new Player(),input=new Input();
  const p={def,map,player,input,hp:5,deathT:0,respawnT:0,modal:null,
    game:{settings:{lang:'en'}},toastMsg:()=>{}} as unknown as Play;
  if(!trackTrialMounted(p))return false;
  const trial=new PamirTrackTrial(p);
  const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>wind,
    event:(e:PlayerEvent,x:number,y:number)=>{if(e==='jump')trial.recordTakeoff(p,x,y);}};
  const [sx,sy]=L.control;
  player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
  let safe=true;
  const step=(value:number,ticks=1)=>{
    for(let i=0;i<ticks&&safe;i++){
      input.feed(value);player.update(host);trial.update(p);
      safe=player.x>=0&&player.y>=0&&player.x+player.body.w<=map.pw&&player.bottom<=map.ph&&
        !player.inWater&&!map.solidRect(player.x,player.y,player.body.w,player.body.h)&&
        !map.spikeHit(player.x,player.y,player.body.w,player.body.h);
    }
  };
  const until=(ok:()=>boolean,ticks:number,value=0)=>{
    for(let i=0;i<ticks&&safe&&!ok();i++)step(value);
    return safe&&ok();
  };
  step(4);
  if(!safe||!player.onGround||player.bottom!==(sy+1)*TILE)return false;
  step(BIT.up);step(0);
  if(trial.phase!=='ready'||!until(()=>trial.phase==='outbound',80,BIT.right))return false;
  if(!until(()=>player.cx-trial.sledX>=46,50,BIT.right))return false;
  step(0);
  if(!until(()=>player.cx>=31.5*TILE,90))return false;
  step(BIT.right,3);
  if(!safe||!trial.windowOpen)return false;
  step(BIT.right|BIT.jump);
  if(!trial.released)return false;
  step(BIT.right|BIT.jump,27);
  if(!until(()=>trial.deckOpen,80,BIT.right)||trial.rideDistance<6*TILE)return false;
  const [mx,my]=L.marker;
  if(!until(()=>player.cx>=(mx+.25)*TILE,150,BIT.right))return false;
  step(0,9);
  return safe&&trial.deckOpen&&trial.deck.active&&player.onGround&&
    Math.floor(player.cx/TILE)===mx&&player.bottom===(my+1)*TILE;
}
