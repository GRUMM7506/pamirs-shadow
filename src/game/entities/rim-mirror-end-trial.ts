import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {mirrorLensAmuletFrame} from '../../gfx/lake-mirror-end';
import {mirrorRoadEarned} from '../../story/expedition-mirror-road-route';
import {mirrorEndPaid} from '../../story/expedition-mirror-end-route';
import {RIM_MIRROR_END_ROOM,RIM_MIRROR_END_RECEIPT,RIM_MIRROR_END_LAYOUT as L,isAuthoredRimMirrorEnd} from '../../world/mirror-end-route';
import {QUIET_WATER_ID} from '../amulets';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Phase='idle'|'leap'|'clear'|'turned'|'double'|'landed'|'earned'|'miss';type Span=readonly[number,number,number];
const cream='#c6e1df',center=(x:number)=>(x+.5)*TILE;
const words={ru:{miss:'Нижняя полка страхует промах.',read:'Осмотреть амулет',readRecord:'Прочитать запись',done:'Тихая вода. Воздуха хватит дольше.'},tg:{miss:'Рафи поён аз хато нигоҳ медорад.',read:'Тӯморро бин',readRecord:'Сабтро хон',done:'Оби ором. Ҳаво дертар тамом мешавад.'},en:{miss:'The lower shelf catches a miss.',read:'Inspect the charm',readRecord:'Read the record',done:'Still Water. Air lasts longer.'}} as const;
export function mirrorEndTrialMounted(p:Pick<Play,'def'|'map'>){if(!isAuthoredRimMirrorEnd(p.def))return false;for(const [l,r,f] of [L.launch,L.roof,L.catch])for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;for(const [x,y] of [L.control,L.claim])if(p.map.raw(x,y)!==T.EMPTY||p.map.raw(x,y-1)!==T.EMPTY||p.map.raw(x,y+1)!==T.SOLID)return false;return true;}
export class RimMirrorEndTrial extends Entity{
 private mode:Phase='idle';private priorX=0;private priorY=0;private priorAvail=false;private priorVx=0;private minX=0;private elapsed=0;
 get phase(){return this.mode;}get earned(){return this.mode==='earned';}get clearanceWitness(){return ['clear','turned','double','landed','earned'].includes(this.mode);}get reverseWitness(){return ['turned','double','landed','earned'].includes(this.mode);}get doubleWitness(){return ['double','landed','earned'].includes(this.mode);}
 constructor(){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 sample(p:Play){const q=p.player;this.priorX=q.cx;this.priorY=q.bottom;this.priorAvail=q.doubleAvail;this.priorVx=q.body.vx;}
 private valid(p:Play){return mirrorEndTrialMounted(p)&&mirrorRoadEarned(p.save)&&Array.isArray(p.save.abilities)&&p.save.abilities.includes('double');}
 private support(p:Play,[l,r,f]:Span){const q=p.player;return q.onGround&&q.body.vy>=0&&q.state==='normal'&&!q.inWater&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private clear(p:Play){return p.player.x+p.player.body.w<=L.roof[0]*TILE;}
 private reset(mode:Phase='idle'){this.mode=mode;this.elapsed=0;this.minX=Infinity;}
 private fail(p:Play){this.reset('miss');p.toastMsg(words[p.game.settings.lang].miss,cream);}
 recordFirst(p:Play,x:number,y:number){if(!this.valid(p)||mirrorEndPaid(p.save)||this.earned)return;const q=p.player;if(!['idle','miss'].includes(this.mode)){this.fail(p);return;}if(q.onGround&&q.body.vy<0&&this.priorVx<0&&p.input.pressed('jump')&&p.input.axisX()===-1&&x===this.priorX&&y===this.priorY&&y===L.launch[2]*TILE&&q.cx>=63*TILE&&q.cx<64.6*TILE&&q.x+q.body.w>63*TILE){this.mode='leap';this.elapsed=0;this.minX=q.cx;}}
 recordSecond(p:Play,x:number,y:number){if(!this.valid(p)||!['leap','clear','turned'].includes(this.mode))return;const q=p.player;if(this.mode==='turned'&&this.clear(p)&&q.body.vy<0&&!q.onGround&&q.state==='normal'&&!q.inWater&&this.priorAvail&&!q.doubleAvail&&this.priorVx>0&&this.priorX>this.minX&&p.input.pressed('jump')&&p.input.axisX()===1&&x===this.priorX&&y===this.priorY&&q.bottom<=12*TILE){this.mode='double';this.elapsed=0;}else this.fail(p);}
 recordInterruption(p:Play){if(['leap','clear','turned','double','landed'].includes(this.mode))this.fail(p);}
 override update(p:Play){if(!mirrorEndTrialMounted(p)||p.modal)return;const q=p.player,w=words[p.game.settings.lang],read=this.support(p,L.ledge)&&Math.abs(q.cx-center(L.claim[0]))<=20&&Math.abs(q.body.vx)<.8;
  if(mirrorEndPaid(p.save)||this.earned){if(read&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}return;}
  if(!this.valid(p)||p.deathT||p.respawnT||q.state==='hurt'||q.state==='dead'){this.reset();return;}
  if(['leap','clear','turned'].includes(this.mode)){if(q.onGround&&q.body.vy>=0||q.inWater||++this.elapsed>75){this.fail(p);return;}if(q.cx<this.minX)this.minX=q.cx;if(this.mode==='leap'&&this.clear(p))this.mode='clear';if(this.mode==='clear'&&this.clear(p)&&q.cx>this.minX&&q.body.vx>0&&p.input.axisX()===1)this.mode='turned';return;}
  if(this.mode==='double'){if(++this.elapsed>90||q.inWater){this.fail(p);return;}if(q.onGround&&q.body.vy>=0){if(this.support(p,L.ledge))this.mode='landed';else this.fail(p);}return;}
  if(this.mode==='landed'){if(!this.support(p,L.ledge)){this.fail(p);return;}if(read&&p.input.pressed('up')){p.input.consume();this.mode='earned';if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_MIRROR_END_ROOM)&&!mirrorEndPaid(p.save)){p.save.flags[RIM_MIRROR_END_RECEIPT]=1;if(!p.save.amulets.includes(QUIET_WATER_ID)){p.save.equipped=p.save.equipped.filter(id=>id!==QUIET_WATER_ID);p.save.amulets.push(QUIET_WATER_ID);}p.autosave();}p.toastMsg(w.done,cream);}}
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){const rx=center(L.claim[0])-(this.x-x),ry=(L.claim[1]+1)*TILE-(this.y-y),paid=mirrorEndPaid(p.save)||this.earned;mirrorLensAmuletFrame(c,rx,ry,this.mode==='landed'&&!p.save.amulets.includes(QUIET_WATER_ID),paid);if(this.support(p,L.ledge)&&Math.abs(p.player.cx-center(L.claim[0]))<=20&&(this.mode==='landed'||paid))prompt(p,rx,ry-36,paid?words[p.game.settings.lang].readRecord:words[p.game.settings.lang].read);}
}
