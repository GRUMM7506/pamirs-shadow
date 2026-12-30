import {TILE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {kilnCacheGlazeFrame,kilnCachePotterFrame} from '../../gfx/ruins-kiln-cache';
import {kilnRoadAllows} from '../../story/expedition-kiln-road-route';
import {kilnCacheDiscovered,kilnCachePaid} from '../../story/expedition-kiln-cache-route';
import {RIM_KILN_CACHE_ROOM,RIM_KILN_CACHE_RECEIPT,RIM_KILN_CACHE_LAYOUT as L,isAuthoredRimKilnCache} from '../../world/kiln-rim-cache-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
import {kilnRayClear} from './rim-kiln-road-trial';

const cream='#e5d1ad',center=(x:number)=>(x+.5)*TILE;
const words={
 ru:{hint:'Завиток глазури пересекает шов.',reveal:'В косом свете видны две съёмные плитки.',remove:'Снять плитку',removed:'Плитка снята.',read:'Прочитать запись гончара',note:'Печь держится на новых швах. Гончар оставил место для следующей заплаты.',done:'Новые швы держат печь. +45 монет.'},
 tg:{hint:'Печи сир аз болои дарз мегузарад.',reveal:'Дар рӯшноии моил ду сафоли ҷудошаванда аён шуд.',remove:'Сафолро бигир',removed:'Сафол гирифта шуд.',read:'Навиштаи кулолро хон',note:'Дарзҳои нав танӯрро нигоҳ медоранд. Кулол барои таъмири оянда ҷой гузошт.',done:'Дарзҳои нав танӯрро нигоҳ медоранд. +45 танга.'},
 en:{hint:'The glaze curl crosses a seam.',reveal:'Slanting light reveals two removable tiles.',remove:'Remove a tile',removed:'Tile removed.',read:'Read the potter record',note:'New seams hold the kiln. The potter left room for the next repair.',done:'New seams hold the kiln. +45 coins.'}
} as const;
export function kilnCacheTrialMounted(p:Pick<Play,'def'|'map'>){
 if(!isAuthoredRimKilnCache(p.def)||!p.def.secret)return false;
 for(const [x,y] of [L.control,L.remove,L.claim,L.crystal])if(p.map.raw(x,y)!==T.EMPTY||p.map.raw(x,y-1)!==T.EMPTY||p.map.raw(x,y+1)!==T.SOLID)return false;
 for(const [x,t,b] of L.panels){for(let y=t;y<=b;y++)if(p.map.raw(x,y)!==T.EMPTY||p.map.raw(x+1,y)!==T.EMPTY)return false;}
 const [x,t]=L.panels[0];const [, ,b]=L.panels[1];
 return p.map.raw(x,t-1)===T.SOLID&&p.map.raw(x,b+1)===T.SOLID;
}
export class RimKilnCacheTrial extends Entity{
 readonly slabs:readonly Solid[];
 private hold=0;private seen=false;private done=false;private beam:[boolean,boolean]=[false,false];
 get holdTicks(){return this.hold;}get revealed(){return this.seen;}get rays(){return this.beam as readonly[boolean,boolean];}get removedCount(){return this.slabs.filter(s=>!s.active).length;}get earned(){return this.done;}
 constructor(p:Play){
  super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;
  const restored=kilnCachePaid(p.save)&&kilnCacheDiscovered(p.save);
  this.slabs=L.panels.map(([x,t,b])=>({x:x*TILE,y:t*TILE,w:TILE,h:(b-t+1)*TILE,active:!restored,oneWay:false,dx:0,dy:0}));p.map.solids.push(...this.slabs);
 }
 private valid(p:Play){return kilnCacheTrialMounted(p)&&kilnRoadAllows(p.save);}
 private supported(p:Play){const q=p.player;if(!q.onGround||q.body.vy<0||q.state!=='normal'||q.inWater||q.bottom!==(L.control[1]+1)*TILE||!q.body.onGround(p.map))return false;for(let x=q.x;x<q.x+q.body.w;x++)if(p.map.at(x,q.bottom)!==T.SOLID)return false;return true;}
 private near(p:Play,x:number,r:number){return this.supported(p)&&Math.abs(p.player.cx-center(x))<=r&&Math.abs(p.player.body.vx)<.8;}
 override update(p:Play){
  if(!kilnCacheTrialMounted(p)||p.modal)return;
  const q=p.player,w=words[p.game.settings.lang],paid=kilnCachePaid(p.save)&&kilnCacheDiscovered(p.save);
  if(p.deathT||p.respawnT||q.state==='dead'||q.state==='hurt'){this.hold=0;this.beam=[false,false];return;}
  const sourceX=q.cx+q.facing*3,sourceY=q.cy+2;
  const effective=this.valid(p)&&p.lighting&&p.input.down('light')&&p.light>0&&q.state==='normal'&&q.facing===-1;
  this.beam=L.panels.map((_panel,i)=>{
   const tx=L.beamEdge[0]*TILE+1,ty=L.beamEdge[i+1]!*TILE;
   const dx=sourceX-tx,dy=sourceY-ty;
   return effective&&dx>=4*TILE&&dy>0&&dx>=1.5*dy&&Math.hypot(dx,dy)<=150&&kilnRayClear(p,sourceX,sourceY,tx,ty);
  }) as [boolean,boolean];
  if(!this.seen&&this.removedCount===0){
   this.hold=this.near(p,L.control[0],12)&&Math.abs(q.body.vx)<.35&&p.input.axisX()===0&&p.input.axisY()===0&&this.beam[0]&&this.beam[1]?this.hold+1:0;
   if(this.hold>=18){this.seen=true;p.toastMsg(w.reveal,cream);}
  }
  if(this.seen&&this.valid(p)&&this.near(p,L.remove[0],11)&&p.input.pressed('up')){
   const slab=this.slabs.find(s=>s.active);if(slab){p.input.consume();slab.active=false;p.toastMsg(w.removed,cream);return;}
  }
  if(this.removedCount!==2||!this.near(p,L.claim[0],18)||!p.input.pressed('up'))return;
  if(paid||this.done){p.input.consume();p.toastMsg(w.note,cream);return;}
  if(!this.seen||!this.valid(p))return;
  p.input.consume();this.done=true;
  if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_KILN_CACHE_ROOM)&&kilnCacheDiscovered(p.save)&&!kilnCachePaid(p.save)){
   p.save.flags[RIM_KILN_CACHE_RECEIPT]=1;p.save.coins+=45;p.autosave();p.toastMsg(w.done,cream);
  }else p.toastMsg(w.note,cream);
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){
  const cx=this.x-x,cy=this.y-y,w=words[p.game.settings.lang],paid=kilnCachePaid(p.save)&&kilnCacheDiscovered(p.save)||this.done;
  this.slabs.forEach((s,i)=>kilnCacheGlazeFrame(c,s.x-cx,s.y-cy,1,this.beam[i],!s.active,Math.min(1,this.hold/18)));
  const bx=center(L.claim[0])-cx,by=(L.claim[1]+1)*TILE-cy;
  kilnCachePotterFrame(c,bx,by,this.removedCount===2,paid);
  if(this.near(p,L.claim[0],18)&&this.removedCount===2)prompt(p,bx,by-40,w.read);
  else if(this.seen&&this.removedCount<2&&this.near(p,L.remove[0],11))prompt(p,center(L.remove[0])-cx,by-45,w.remove);
  else if(!this.seen&&!paid&&this.near(p,L.control[0],12))prompt(p,center(L.control[0])-cx,by-36,w.hint);
 }
}
