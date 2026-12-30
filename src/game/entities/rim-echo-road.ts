import {ECHO_ROAD_ART,drawEchoFrameLight} from '../../gfx/expedition-under-echo-road';
import {TILE,MOVE} from '../../config';
import {T} from '../../engine/tilemap';
import {Entity} from '../entity';
import type {Play} from '../play';
import {Anchor,prompt} from './items';
import {kilnRayClear} from './rim-kiln-road-trial';
import {echoRoadAllows,echoRoadEarned} from '../../story/expedition-echo-road-route';
import {RIM_ECHO_ROAD_LAYOUT as L,RIM_ECHO_ROAD_ROOM,RIM_ECHO_ROAD_RECEIPT,isAuthoredRimEchoRoad} from '../../world/echo-rim-road-route';
type Span=readonly[number,number,number];
type Phase='idle'|'ready'|'hook'|'flight'|'landed'|'miss'|'earned';
const center=(x:number)=>(x+.5)*TILE,cream='#d8c9be';
export const echoRoadRing=(x:number,y:number)=>x===center(L.ring[0])&&y===center(L.ring[1]);
const words={
 ru:{hint:'Чароғ покажет неподвижный край.',ready:'Цельная рама удержит крюк.',miss:'Внизу есть сухой путь.',land:'Кадр замер. Осмотри край плёнки.',read:'Осмотреть край кадра',done:'Кадр пройден.'},
 tg:{hint:'Чароғ канори беҳаракатро нишон медиҳад.',ready:'Қоб чангакро нигоҳ медорад.',miss:'Дар поён роҳи хушк ҳаст.',land:'Кадр бозистод. Канори наворро бин.',read:'Канори кадрро бин',done:'Аз кадр гузаштӣ.'},
 en:{hint:'The lamp reveals the still edge.',ready:'The solid frame will hold the hook.',miss:'There is a dry route below.',land:'The frame is still. Inspect the film edge.',read:'Inspect the frame edge',done:'The frame has been crossed.'},
} as const;
function ground(p:Play,[l,r,f]:Span){const q=p.player;return q.state==='normal'&&!q.inWater&&q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
function hard(p:Pick<Play,'map'>,[l,r,f]:Span){for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
function mount(p:Pick<Play,'map'>,[x,y]:readonly[number,number]){return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function echoRoadMounted(p:Pick<Play,'def'|'map'>){
 if(!isAuthoredRimEchoRoad(p.def)||!mount(p,L.control)||!mount(p,L.read)||!hard(p,L.launch)||!hard(p,L.target))return false;
 for(let x=27;x<=30;x++){if(p.map.raw(x,2)!==T.SOLID)return false;for(let y=3;y<=7;y++)if(p.map.raw(x,y)!==T.EMPTY)return false;}
 return true;
}
export class RimEchoRoadTrial extends Entity{
 private mode:Phase='idle';private n=0;private samples=0;private lit=false;private hooked=false;private popped=false;private landed=false;private released=false;private hp=0;
 private hookSample:{distance:number;t:number;released:boolean}|null=null;
 get phase(){return this.mode;}get lightWitness(){return this.samples;}get shining(){return this.lit;}get hookWitness(){return this.hooked;}get hookReleased(){return this.popped;}get landingWitness(){return this.landed;}get earned(){return this.mode==='earned';}
 constructor(){super();this.x=L.control[0]*TILE;this.y=L.control[1]*TILE;}
 private valid(p:Play){if(!echoRoadMounted(p)||!echoRoadAllows(p.save)||!p.has('light')||!p.has('hook'))return false;const a=p.ents.filter(e=>e instanceof Anchor&&!e.dead);return a.length===1&&echoRoadRing(a[0]!.cx,a[0]!.cy);}
 private clear(mode:Phase='idle'){this.mode=mode;this.n=this.samples=0;this.lit=this.hooked=this.popped=this.landed=this.released=false;this.hookSample=null;}
 private fail(p:Play){if(this.mode==='idle'||this.mode==='miss'||this.earned)return;this.clear('miss');p.toastMsg(words[p.game.settings.lang].miss,cream);}
 ringReady(p:Play){return this.valid(p)&&this.mode==='ready';}
 recordHook(p:Play,x:number,y:number){const q=p.player;
 if(!this.ringReady(p)||!echoRoadRing(x,y)||q.state!=='hook'||q.hookT!==0||q.hookTarget?.x!==x||q.hookTarget.y!==y||!p.input.pressed('dash')||p.input.axisX()!==1||q.cx>=x){this.fail(p);return;}
 this.mode='hook';this.hooked=true;this.n=0;
 }
 recordInterruption(p:Play){this.fail(p);}
 private follow(p:Play){const q=p.player,ax=center(L.ring[0]),ay=center(L.ring[1]);
 if(q.state==='hook'){
  if(q.hookTarget?.x!==ax||q.hookTarget.y!==ay||q.hookT>50||(q.hookT>1&&p.input.pressed('dash'))){this.fail(p);return;}
  if(!p.input.down('dash'))this.released=true;
  this.hookSample={distance:Math.hypot(q.cx-ax,q.cy-ay),t:q.hookT,released:!p.input.down('dash')};return;
 }
 const a=this.hookSample;
 if(q.state!=='normal'||!a||a.distance>=10||a.t>=50||q.body.vy!==-MOVE.hookPop||q.stateT!==0||Math.hypot(q.cx-ax,q.cy-ay)>10||!this.released||!a.released||p.input.down('dash')){this.fail(p);return;}
 this.popped=true;this.mode='flight';this.hookSample=null;this.n=0;
 }
 private atRead(p:Play){return ground(p,L.target)&&Math.abs(p.player.cx-center(L.read[0]))<=18&&Math.abs(p.player.body.vx)<.8;}
 override update(p:Play){if(p.modal)return;
  if(!this.valid(p)||p.hp<=0||p.deathT||p.respawnT){this.clear();return;}const q=p.player,w=words[p.game.settings.lang];this.lit=false;
  if(this.atRead(p)&&(echoRoadEarned(p.save)||this.earned)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);return;}
  if(this.mode==='idle'||this.mode==='miss'||this.earned){
   const sx=q.cx+q.facing*3,sy=q.cy+2,tx=center(L.ring[0]),ty=center(L.ring[1]);
   this.lit=ground(p,L.launch)&&Math.abs(q.cx-center(L.control[0]))<=12&&Math.abs(q.body.vx)<.8&&q.facing===1&&p.input.down('light')&&p.lighting&&p.light>0&&Math.hypot(tx-sx,ty-sy)<=150&&kilnRayClear(p,sx,sy,tx,ty);
   this.samples=this.lit?this.samples+1:0;
   if(this.samples>=18){this.clear('ready');this.samples=18;this.lit=true;this.hp=p.hp;p.toastMsg(w.ready,cream);}return;
  }
  if(q.state==='hurt'||p.hp<this.hp){this.fail(p);return;}
  if(this.mode==='ready'){if(q.state!=='normal'||++this.n>120||q.cx<21*TILE||q.cx>24*TILE||q.bottom>11*TILE+1)this.fail(p);return;}
  if(this.mode==='hook'){this.follow(p);return;}
  if(this.mode==='flight'){if(q.state!=='normal'||++this.n>140){this.fail(p);return;}if(q.onGround&&q.body.vy>=0){if(this.hooked&&this.popped&&ground(p,L.target)){this.landed=true;this.mode='landed';this.n=0;p.toastMsg(w.land,cream);}else this.fail(p);}return;}
  if(this.mode==='landed'){
   if(!ground(p,L.target)||++this.n>600){this.fail(p);return;}
   if(this.atRead(p)&&p.input.pressed('up')){p.input.consume();this.mode='earned';this.samples=0;if(p.slot<0||p.disposablePreview)p.recordEchoPreviewApproach?.();if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_ECHO_ROAD_ROOM)&&!echoRoadEarned(p.save)){p.save.flags[RIM_ECHO_ROAD_RECEIPT]=1;p.autosave();}p.toastMsg(w.done,cream);}
  }
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!echoRoadMounted(p))return;
  const q=p.player;if(p.lighting&&p.light>0&&p.input.down('light')){
   c.save();c.translate(x-this.x,y-this.y);
   const sx=q.cx+q.facing*3,sy=q.cy+2;
   for(const m of ECHO_ROAD_ART.frames){const[l,t,r,b]=m.box,tx=m.anchor?center(m.anchor[0]):(l+r+1)*TILE/2,ty=m.anchor?center(m.anchor[1]):(t+b+1)*TILE/2;
    drawEchoFrameLight(c,p.def,m,p.time,(tx-sx)*q.facing>=0&&Math.hypot(tx-sx,ty-sy)<=150&&kilnRayClear(p,sx,sy,tx,ty));}
   c.restore();
  }
  const rx=center(L.read[0])-(this.x-x),ry=(L.read[1]+1)*TILE-(this.y-y);/* designer procedural frames, real beam/ring state; NO Anchor for fake */if(this.atRead(p)&&(this.landed||this.earned||echoRoadEarned(p.save))&&!p.modal)prompt(p,rx,ry-38,words[p.game.settings.lang].read);}
}
