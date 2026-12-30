import {TILE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {kilnEndReflectorFrame,kilnEndRayFrame,kilnEndNicheFrame,kilnEndAmuletFrame} from '../../gfx/ruins-kiln-end';
import {kilnRoadEarned} from '../../story/expedition-kiln-road-route';
import {kilnEndPaid} from '../../story/expedition-kiln-end-route';
import {RIM_KILN_END_ROOM,RIM_KILN_END_RECEIPT,RIM_KILN_END_LAYOUT as L,isAuthoredRimKilnEnd} from '../../world/kiln-rim-end-route';
import {WARM_CLAY_ID} from '../amulets';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
import {kilnRayClear} from './rim-kiln-road-trial';
const cream='#e5d1ad',center=(x:number)=>(x+.5)*TILE;
const words={ru:{open:'Оба отражения встретились.',read:'Осмотреть тёплую глину',done:'Тёплая глина. Свет хватит дольше.'},tg:{open:'Ҳар ду инъикос ба ҳам расиданд.',read:'Гили гармро бин',done:'Гили гарм. Рӯшноӣ дертар мемонад.'},en:{open:'Both reflections met.',read:'Inspect the warm clay',done:'Warm Clay. Light lasts longer.'}} as const;
export function kilnEndTrialMounted(p:Pick<Play,'def'|'map'>){if(!isAuthoredRimKilnEnd(p.def))return false;
 for(const [x,y] of [L.mark,L.claim,L.crystal,...L.reflectors])if(p.map.raw(x,y)!==T.EMPTY)return false;
 for(const [x,y] of [L.mark,L.claim,L.crystal])if(p.map.raw(x,y-1)!==T.EMPTY||p.map.raw(x,y+1)!==T.SOLID)return false;
 const [t,b]=L.baffleRows;for(const x of [...L.backs,...L.fins])for(let y=t;y<=b;y++)if(p.map.raw(x,y)!==T.SOLID)return false;
 const [cx,cy,cb]=L.nicheCover;for(let y=cy;y<=cb;y++)if(p.map.raw(cx,y)!==T.EMPTY)return false;
 for(const [l,r,f] of L.treads)for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.ONEWAY)return false;
 for(let x=L.ledge[0];x<=L.ledge[1];x++)if(p.map.raw(x,L.ledge[2])!==T.SOLID)return false;return true;
}
export class RimKilnEndTrial extends Entity{
 readonly cover:Solid;private hold=0;private opened=false;private done=false;private beam:[boolean,boolean]=[false,false];private sx=0;private sy=0;
 get holdTicks(){return this.hold;}get nicheOpen(){return !this.cover.active;}get rays(){return this.beam as readonly[boolean,boolean];}get earned(){return this.done;}
 constructor(p:Play){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;const [x,t,b]=L.nicheCover;
  this.cover={x:x*TILE,y:t*TILE,w:TILE,h:(b-t+1)*TILE,active:!(kilnEndPaid(p.save)&&p.save.amulets.includes(WARM_CLAY_ID)),oneWay:false,dx:0,dy:0};p.map.solids.push(this.cover);
 }
 private valid(p:Play){return kilnEndTrialMounted(p)&&kilnRoadEarned(p.save)&&Array.isArray(p.save.abilities)&&p.save.abilities.includes('light');}
 private supported(p:Play,f:number){const q=p.player;if(!q.onGround||q.body.vy<0||q.state!=='normal'||q.inWater||q.bottom!==f*TILE||!q.body.onGround(p.map))return false;for(let x=q.x;x<q.x+q.body.w;x++)if(p.map.at(x,q.bottom)!==T.SOLID)return false;return true;}
 private mark(p:Play){const q=p.player;return this.supported(p,13)&&Math.abs(q.cx-center(L.mark[0]))<=9&&Math.abs(q.body.vx)<.35&&p.input.axisX()===0&&p.input.axisY()===0;}
 private claim(p:Play){const q=p.player;return this.supported(p,8)&&Math.abs(q.cx-center(L.claim[0]))<=20&&Math.abs(q.body.vx)<.8;}
 override update(p:Play){if(!kilnEndTrialMounted(p)||p.modal)return;const q=p.player,w=words[p.game.settings.lang],paid=kilnEndPaid(p.save);
  this.sx=q.cx+q.facing*3;this.sy=q.cy+2;const effective=this.valid(p)&&p.lighting&&p.input.down('light')&&p.light>0&&q.state==='normal';
  this.beam=L.reflectors.map(([x,y])=>effective&&Math.hypot(center(x)-this.sx,center(y)-this.sy)<=150&&kilnRayClear(p,this.sx,this.sy,center(x),center(y))) as [boolean,boolean];
  if(p.deathT||p.respawnT||q.state==='dead'||q.state==='hurt'){this.hold=0;this.beam=[false,false];return;}
  if(this.cover.active){this.hold=this.mark(p)&&this.beam[0]&&this.beam[1]?this.hold+1:0;if(this.hold>=18){this.cover.active=false;this.opened=true;p.toastMsg(w.open,cream);}}
  if(this.claim(p)&&!this.cover.active&&p.input.pressed('up')){if(paid||this.done){p.input.consume();p.toastMsg(w.done,cream);return;}if(!this.opened||!this.valid(p))return;p.input.consume();this.done=true;if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_KILN_END_ROOM)&&!paid){p.save.flags[RIM_KILN_END_RECEIPT]=1;if(!p.save.amulets.includes(WARM_CLAY_ID)){p.save.equipped=p.save.equipped.filter(id=>id!==WARM_CLAY_ID);p.save.amulets.push(WARM_CLAY_ID);}p.autosave();}p.toastMsg(w.done,cream);}
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){const cx=this.x-x,cy=this.y-y;for(const i of [0,1] as const){const [rx,ry]=L.reflectors[i];kilnEndReflectorFrame(c,center(rx)-cx,center(ry)-cy,i===0?1:-1,this.beam[i],Math.min(1,this.hold/18));kilnEndRayFrame(c,this.sx-cx,this.sy-cy,center(rx)-cx,center(ry)-cy,this.beam[i]);}const s=this.cover;kilnEndNicheFrame(c,s.x-cx,s.y-cy,s.w,s.h,Math.min(1,this.hold/18),s.active);const bx=center(L.claim[0])-cx,by=(L.claim[1]+1)*TILE-cy,paid=kilnEndPaid(p.save)||this.done;kilnEndAmuletFrame(c,bx,by,this.opened&&!p.save.amulets.includes(WARM_CLAY_ID),paid);if(this.claim(p)&&!s.active)prompt(p,bx,by-40,words[p.game.settings.lang].read);}
}
