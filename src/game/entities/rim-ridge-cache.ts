import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {ridgeCacheWoolFrame,ridgeCacheTokenFrame} from '../../gfx/varzob-ridge-cache';
import {ridgeCacheLinked,ridgeCachePaid,ridgeCacheDiscovered} from '../../story/expedition-ridge-cache-route';
import {ridgeAllows} from '../../story/expedition-ridge-route';
import {RIM_RIDGE_CACHE_ROOM,RIM_RIDGE_CACHE_RECEIPT,RIM_RIDGE_CACHE_LAYOUT as L,isAuthoredRimRidgeCache} from '../../world/ridge-cache-route';
import {RIM_RIDGE_ROOM,isAuthoredRimRidge} from '../../world/ridge-route';
import {getRoom} from '../../world/world';
import type {RoomDef} from '../../world/room';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
const words={
 ru:{hint:'Шерсть за крюком, а царапины обрываются у шва.',grip:'Крюк пошевелился. Шов дрогнул.',claim:'Осмотреть овечью метку',paid:'Пастушья метка. +35 монет.',done:'Пастушья метка уже найдена.'},
 tg:{hint:'Пашм паси чангол аст, харошҳо назди дарз қатъ мешаванд.',grip:'Чангол ҷунбид. Дарз ларзид.',claim:'Нишони гӯсфандро бин',paid:'Нишони чӯпон. +35 танга.',done:'Нишони чӯпон аллакай ёфт шуд.'},
 en:{hint:'Wool behind the hook; scratches end at the seam.',grip:'The hook moved. The seam trembled.',claim:'Inspect the sheep mark',paid:'Shepherd token. +35 coins.',done:'The shepherd token has been found.'}
} as const;
const center=(x:number)=>(x+.5)*TILE,cream='#e5d1ad';
export function ridgeCacheSeamMounted(p:Pick<Play,'def'|'map'>,cache:RoomDef|undefined=getRoom(RIM_RIDGE_CACHE_ROOM)){if(!isAuthoredRimRidge(p.def)||!ridgeCacheLinked(cache,p.def))return false;const [x,t,b]=L.grip;for(let y=t;y<=b;y++)if(p.map.raw(x,y)!==T.SOLID)return false;return true;}
export function ridgeCacheClaimMounted(p:Pick<Play,'def'|'map'>,road:RoomDef|undefined=getRoom(RIM_RIDGE_ROOM)){const [x,y]=L.claim;return isAuthoredRimRidgeCache(p.def)&&ridgeCacheLinked(p.def,road)&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export class RimRidgeCacheSeam extends Entity{
 private grip=0;private launch=0;private origin=0;
 get gripTicks(){return this.grip;}get launchTicks(){return this.launch;}
 get gateReady(){return this.launch>0&&this.launch<=50;}
 canCross(p:Play){const q=p.player;return this.gateReady&&ridgeAllows(p.save)&&!q.onGround&&q.state==='normal'&&q.body.vx<0&&this.origin-q.cx>=3.5*TILE&&q.cx<=31*TILE;}
 constructor(private readonly replayCache?:RoomDef){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 private contact(p:Play){const q=p.player,[x,t,b]=L.grip,edge=q.x+q.body.w;return q.wallDir===1&&!q.onGround&&q.state==='normal'&&Math.abs(edge-x*TILE)<=2&&q.y+4<(b+1)*TILE&&q.bottom-4>t*TILE&&p.map.solidRect(edge,q.y+4,2,q.body.h-8);}
 reset(){this.launch=this.grip=0;}
 recordWallJump(p:Play,x:number,y:number,dir:number){const q=p.player;if(ridgeCacheSeamMounted(p,this.replayCache)&&ridgeAllows(p.save)&&this.grip>=4&&dir===-1&&p.input.pressed('jump')&&p.input.axisX()===-1&&q.body.vy<0&&this.contact(p)&&x===q.x+q.body.w&&y===q.cy){this.launch=1;this.origin=q.cx;this.grip=0;p.toastMsg(words[p.game.settings.lang].grip,cream);}else this.reset();}
 override update(p:Play){const q=p.player;if(!ridgeCacheSeamMounted(p,this.replayCache)||!ridgeAllows(p.save)||p.deathT||p.respawnT||q.state!=='normal'){this.reset();return;}if(this.launch){if(++this.launch>50||q.onGround&&q.body.vy>=0)this.reset();return;}this.grip=this.contact(p)&&p.input.axisX()===1?this.grip+1:0;if(Math.abs(q.cx-center(L.control[0]))<=18&&q.onGround&&p.input.pressed('up')){p.input.consume();p.toastMsg(words[p.game.settings.lang].hint,cream);}}
 override render(c:CanvasRenderingContext2D,_p:Play,x:number,y:number){const cx=this.x-x,cy=this.y-y;ridgeCacheWoolFrame(c,35*TILE-cx,10.5*TILE-cy,-1,this.gateReady?'launch':this.grip?'grip':'idle',this.gateReady?this.launch/50:Math.min(1,this.grip/4));}
}
export class RimRidgeCacheClaim extends Entity{
 readonly entered:boolean;private done=false;
 get earned(){return this.done;}
 constructor(p:Play,private readonly replayRoad?:RoomDef){super();this.x=L.claim[0]*TILE;this.y=L.claim[1]*TILE;this.entered=p.ridgeCacheArrival;}
 private at(p:Play){const q=p.player;return ridgeCacheClaimMounted(p,this.replayRoad)&&q.state==='normal'&&q.onGround&&q.body.vy>=0&&q.bottom===(L.claim[1]+1)*TILE&&Math.abs(q.cx-center(L.claim[0]))<=18&&Math.abs(q.body.vx)<.8&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 override update(p:Play){if(!this.at(p)||p.modal||!p.input.pressed('up'))return;const w=words[p.game.settings.lang];if(ridgeCachePaid(p.save)||this.done){p.input.consume();p.toastMsg(w.done,cream);return;}if(!this.entered)return;p.input.consume();this.done=true;if(p.slot>=0&&!p.disposablePreview&&ridgeCacheDiscovered(p.save)&&!ridgeCachePaid(p.save)){p.save.flags[RIM_RIDGE_CACHE_RECEIPT]=1;p.save.coins+=35;p.autosave();}p.toastMsg(w.paid,cream);}
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){const cx=x+TILE/2,fy=y+TILE,paid=ridgeCachePaid(p.save)||this.done;ridgeCacheTokenFrame(c,cx,fy,this.entered||paid,paid);if(this.at(p)&&(this.entered||paid))prompt(p,cx,fy-40,words[p.game.settings.lang].claim);}
}
