import {TILE,MOVE} from '../../config';
import {T} from '../../engine/tilemap';
import {courtEndMirrorFrame,courtEndRayFrame,courtEndSignFrame,courtEndCharmFrame} from '../../gfx/hisor-court-end';
import {courtEndPaid,courtEndHasCharm} from '../../story/expedition-court-end-route';
import {courtRoadEarned} from '../../story/expedition-court-road-route';
import {RIM_COURT_END_ROOM,RIM_COURT_END_RECEIPT,RIM_COURT_END_LAYOUT as L,isAuthoredRimCourtEnd} from '../../world/court-rim-end-route';
import {COPPER_GLINT_ID} from '../amulets';
import {Entity} from '../entity';
import type {Play} from '../play';
import {Anchor,prompt} from './items';
import {kilnRayClear} from './rim-kiln-road-trial';
type Pos=readonly[number,number];type Span=readonly[number,number,number];
type Phase='idle'|'hook'|'flight'|'landed'|'earned'|'miss';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e8d5b0';
const point=([x,y]:Pos)=>[center(x),center(y)] as const;
const [sx,sy]=point(L.source),[mx,my]=point(L.mirror),[gx,gy]=point(L.glyph);
const unit=(x:number,y:number)=>{const d=Math.hypot(x,y);return [x/d,y/d] as const;};
const [ix,iy]=unit(mx-sx,my-sy),[ox,oy]=unit(gx-mx,gy-my);
const [nx,ny]=unit(ix-ox,iy-oy);
// Tangent angle of the actual plane which reflects source→mirror→glyph.
export const COURT_END_REFLECTION_ANGLE=Math.atan2(ny,nx)+Math.PI/2;
export const COURT_END_REST_ANGLE=COURT_END_REFLECTION_ANGLE+Math.PI/4;
export function courtEndOpticsClear(p:Pick<Play,'map'>,angle:number){
 if(!Number.isFinite(angle))return false;
 const normalX=-Math.sin(angle),normalY=Math.cos(angle),dot=ix*normalX+iy*normalY;
 const rx=ix-2*dot*normalX,ry=iy-2*dot*normalY;
 return Math.hypot(rx-ox,ry-oy)<1e-6&&kilnRayClear(p,sx,sy,mx,my)&&kilnRayClear(p,mx,my,gx,gy);
}
const words={
 ru:{read:'Осмотреть знак над ящиком',done:'Медный отблеск. Знак над ящиком прочитан.',note:'Под зеркалом стоит старый ящик.',miss:'Внизу сухая страховочная полка.'},
 tg:{read:'Нишонаи болои қуттиро бин',done:'Ҷилои мис. Нишонаи болои қуттӣ хонда шуд.',note:'Зери оина қуттии кӯҳна истодааст.',miss:'Поён рафи хушки эҳтиётӣ ҳаст.'},
 en:{read:'Inspect the mark above the chest',done:'Copper Glint. The mark above the chest is read.',note:'An old chest stands beneath the mirror.',miss:'There is a dry safety ledge below.'}
} as const;
function mount(p:Pick<Play,'map'>,[x,y]:Pos){return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
function hard(p:Pick<Play,'map'>,[l,r,f]:Span){for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
export function courtEndMounted(p:Pick<Play,'def'|'map'>){
 if(!isAuthoredRimCourtEnd(p.def)||![L.control,L.claim].every(a=>mount(p,a))||![L.launch,L.ledge,L.catch].every(a=>hard(p,a)))return false;
 const a=p.def.ents?.filter(e=>e.type==='anchor')??[],[rx,ry]=L.ring,[hx,hy]=L.ringRoof;
 if(a.length!==1||a[0]?.x!==rx||a[0]?.y!==ry||rx!==hx||p.map.raw(hx,hy)!==T.SOLID)return false;
 for(let y=hy+1;y<=ry;y++)if(p.map.raw(rx,y)!==T.EMPTY)return false;
 return [L.source,L.mirror,L.glyph].every(([x,y])=>p.map.raw(x,y)===T.EMPTY);
}
export class RimCourtEndTrial extends Entity{
 private mode:Phase='idle';private hooked=false;private popped=false;private landed=false;private sampled:{distance:number;t:number;released:boolean}|null=null;private buttonReleased=false;private priorLaunch=false;private elapsed=0;private hp=5;
 get phase(){return this.mode;}get hookWitness(){return this.hooked;}get hookReleased(){return this.popped;}get landingWitness(){return this.landed;}get mirrorTurned(){return this.popped;}get earned(){return this.mode==='earned';}
 constructor(){super();this.x=center(L.control[0]);this.y=feet(L.control[1]);}
 private valid(p:Play){if(!courtEndMounted(p))return false;const a=p.ents.filter(e=>e instanceof Anchor&&!e.dead);return a.length===1&&a[0]?.cx===center(L.ring[0])&&a[0]?.cy===center(L.ring[1]);}
 private allows(p:Play){return courtRoadEarned(p.save)&&Array.isArray(p.save.abilities)&&p.save.abilities.includes('hook')&&p.has('hook');}
 private ground(p:Play,[l,r,f]:Span){const q=p.player;return q.state==='normal'&&!q.inWater&&q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private ledgeContact(p:Play){const q=p.player,[l,r,f]=L.ledge;return q.state==='normal'&&!q.inWater&&q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private near(p:Play){return this.ground(p,L.ledge)&&Math.abs(p.player.cx-center(L.claim[0]))<=18&&Math.abs(p.player.body.vx)<.8;}
 private clear(mode:Phase='idle'){this.mode=mode;this.hooked=this.popped=this.landed=this.buttonReleased=false;this.sampled=null;this.priorLaunch=false;this.elapsed=0;}
 private fail(p:Play){if(this.mode==='hook'||this.mode==='flight'||this.mode==='landed'){this.clear('miss');p.toastMsg(words[p.game.settings.lang].miss,cream);}}
 sample(p:Play){this.priorLaunch=this.ground(p,L.launch);}
 angle(p:Play){return this.popped||courtEndHasCharm(p.save)?COURT_END_REFLECTION_ANGLE:COURT_END_REST_ANGLE;}
 revealed(p:Play){return this.valid(p)&&courtRoadEarned(p.save)&&(this.popped&&this.landed||courtEndHasCharm(p.save))&&courtEndOpticsClear(p,this.angle(p));}
 recordHook(p:Play,x:number,y:number){if(courtEndPaid(p.save)||this.earned||!this.valid(p)||!this.allows(p))return;const q=p.player;
 if((this.mode==='idle'||this.mode==='miss')&&this.priorLaunch&&q.state==='hook'&&q.hookT===0&&q.hookTarget?.x===x&&q.hookTarget.y===y&&x===center(L.ring[0])&&y===center(L.ring[1])&&q.cx<x&&p.input.axisX()===1&&p.input.pressed('dash')){this.mode='hook';this.hooked=true;this.sampled=null;this.buttonReleased=false;this.elapsed=0;this.hp=p.hp;}else this.fail(p);
 }
 recordInterruption(p:Play){this.fail(p);}
 private follow(p:Play){const q=p.player,ax=center(L.ring[0]),ay=center(L.ring[1]);if(q.state==='hook'){
  if(q.hookTarget?.x!==ax||q.hookTarget.y!==ay||q.hookT>50||q.hookT>1&&p.input.pressed('dash')){this.fail(p);return;}
  if(!p.input.down('dash'))this.buttonReleased=true;
  this.sampled={distance:Math.hypot(q.cx-ax,q.cy-ay),t:q.hookT,released:!p.input.down('dash')};return;}
 if(q.state!=='normal'||!this.sampled||this.sampled.distance>=10||this.sampled.t>=50||q.body.vy!==-MOVE.hookPop||q.stateT!==0||Math.hypot(q.cx-ax,q.cy-ay)>10||!this.buttonReleased||!this.sampled.released||p.input.down('dash')){this.fail(p);return;}
 this.popped=true;this.mode='flight';this.sampled=null;this.elapsed=0;
 }
 override update(p:Play){if(!this.valid(p)||p.hp<=0||p.deathT||p.respawnT){this.clear();return;}if(p.modal)return;const q=p.player,w=words[p.game.settings.lang];
 if(courtEndPaid(p.save)||this.earned){if(this.near(p)&&p.input.pressed('up')){p.input.consume();p.toastMsg(courtEndHasCharm(p.save)&&this.revealed(p)?w.done:w.note,cream);}return;}
 if(this.mode==='idle'||this.mode==='miss')return;if(!this.allows(p)||q.state==='hurt'||p.hp<this.hp){this.fail(p);return;}
 if(this.mode==='hook'){this.follow(p);return;}
 if(this.mode==='flight'){if(q.state!=='normal'||++this.elapsed>120){this.fail(p);return;}if(q.onGround&&q.body.vy>=0){if(this.hooked&&this.popped&&this.ledgeContact(p)){this.landed=true;this.mode='landed';}else this.fail(p);}return;}
 if(this.mode==='landed'){if(!this.ledgeContact(p)){this.fail(p);return;}if(this.near(p)&&this.revealed(p)&&p.input.pressed('up')){p.input.consume();this.mode='earned';if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_COURT_END_ROOM)&&!courtEndPaid(p.save)&&Array.isArray(p.save.amulets)&&Array.isArray(p.save.equipped)){p.save.flags[RIM_COURT_END_RECEIPT]=1;if(!p.save.amulets.includes(COPPER_GLINT_ID)){p.save.equipped=p.save.equipped.filter(id=>id!==COPPER_GLINT_ID);p.save.amulets.push(COPPER_GLINT_ID);}p.autosave();}p.toastMsg(w.done,cream);}}
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!this.valid(p))return;const camX=this.x-x,camY=this.y-y,w=words[p.game.settings.lang],revealed=this.revealed(p),paid=courtEndHasCharm(p.save)||this.earned;
 courtEndRayFrame(c,sx-camX,sy-camY,mx-camX,my-camY,gx-camX,gy-camY,revealed);courtEndMirrorFrame(c,mx-camX,my-camY,this.angle(p));courtEndSignFrame(c,gx-camX,gy-camY,revealed);
 const bx=center(L.claim[0])-camX,by=feet(L.claim[1])-camY;courtEndCharmFrame(c,bx,by,revealed&&!courtEndPaid(p.save)&&!p.save.amulets.includes(COPPER_GLINT_ID),paid);if(!p.modal&&this.near(p)&&(revealed||courtEndPaid(p.save)))prompt(p,bx,by-40,w.read);
 }
}
