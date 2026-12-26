import {courtCacheLinked} from '../../story/expedition-court-cache-route';
import {RIM_COURT_CACHE_LAYOUT as C} from '../../world/court-rim-cache-route';
import type {RoomDef} from '../../world/room';
import {TILE,MOVE} from '../../config';
import {T} from '../../engine/tilemap';
import {courtRoadBraceFrame} from '../../gfx/hisor-court-road';
import {courtRoadAllows,courtRoadEarned} from '../../story/expedition-court-road-route';
import {RIM_COURT_ROAD_ROOM,RIM_COURT_ROAD_RECEIPT,RIM_COURT_ROAD_LAYOUT as L,isAuthoredRimCourtRoad} from '../../world/court-rim-road-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {Anchor,prompt} from './items';
type Pos=readonly[number,number];type Span=readonly[number,number,number];
type Phase='idle'|'ready'|'first'|'first-flight'|'middle'|'second'|'second-flight'|'landed'|'earned'|'miss'|'retry-middle';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e8d5b0';
const rings=[L.first,L.second] as const;
const words={
 ru:{start:'Проверить крепление',ready:'Широкая полка под бойницами.',middle:'На камне можно сменить направление.',miss:'Внизу страховочная опора.',read:'Осмотреть отметку',done:'Кольца пройдены. Караул над садом.'},
 tg:{start:'Пайвандро бисанҷ',ready:'Зери тиркашҳо рафи васеъ ҳаст.',middle:'Рӯи санг самтро иваз кардан мумкин.',miss:'Поён такягоҳи эҳтиётӣ ҳаст.',read:'Нишонаро бин',done:'Аз ду ҳалқа гузаштӣ. Посбонӣ болои боғ.'},
 en:{start:'Test the fastening',ready:'A broad ledge below the loopholes.',middle:'Turn on the solid stone.',miss:'There is a safety ledge below.',read:'Inspect the mark',done:'Both rings crossed. The watch above the garden.'}
} as const;
function mount(p:Pick<Play,'map'>,[x,y]:Pos){return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
function hard(p:Pick<Play,'map'>,[l,r,f]:Span){for(let x=l;x<=r;x++)if(p.map.raw(x,f)!==T.SOLID)return false;return true;}
export function courtRoadMounted(p:Pick<Play,'def'|'map'>,cache?:RoomDef){
 if(!isAuthoredRimCourtRoad(p.def)||![L.control,L.stop,L.read].every(a=>mount(p,a))||![L.launch,L.middle,L.ledge,L.catch].every(a=>hard(p,a)))return false;
 const a=p.def.ents?.filter(e=>e.type==='anchor')??[];
 const linked=courtCacheLinked(cache,p.def);if(a.length!==(linked?3:2))return false;
 if(linked){const [rx,ry]=C.ring,[hx,hy]=C.ringRoof;if(rx!==hx||p.map.raw(hx,hy)!==T.SOLID||a.filter(e=>e.x===rx&&e.y===ry).length!==1)return false;for(let z=hy+1;z<=ry;z++)if(p.map.raw(rx,z)!==T.EMPTY)return false;}
 return rings.every(([x,y],i)=>{const [rx,roof]=i===0?L.firstRoof:L.secondRoof;
 if(rx!==x||p.map.raw(x,roof)!==T.SOLID||a.filter(e=>e.x===x&&e.y===y).length!==1)return false;
 for(let z=roof+1;z<=y;z++)if(p.map.raw(x,z)!==T.EMPTY)return false;return true;});
}
export class RimCourtRoadTrial extends Entity{
 private mode:Phase='idle';private first=false;private pop1=false;private middle=false;private stopped=false;private second=false;private pop2=false;private sample:{distance:number;t:number;released:boolean}|null=null;private buttonReleased=false;private elapsed=0;private hp=5;
 get phase(){return this.mode;}get firstWitness(){return this.first;}get firstReleased(){return this.pop1;}get middleWitness(){return this.middle;}get middleStopped(){return this.stopped;}get secondWitness(){return this.second;}get secondReleased(){return this.pop2;}get earned(){return this.mode==='earned';}
 constructor(private readonly cache?:RoomDef){super();this.x=center(L.control[0]);this.y=feet(L.control[1]);}
 private valid(p:Play){if(!courtRoadMounted(p,this.cache))return false;const a=p.ents.filter(e=>e instanceof Anchor&&!e.dead),actual=courtCacheLinked(this.cache,p.def)?[...rings,C.ring]:rings;return a.length===actual.length&&actual.every(([x,y])=>a.filter(e=>e.cx===center(x)&&e.cy===center(y)).length===1);}
 private allows(p:Play){return courtRoadAllows(p.save)&&p.has('hook');}
 private ground(p:Play,[l,r,f]:Span){const q=p.player;return q.state==='normal'&&!q.inWater&&q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1);}
 private near(p:Play,a:Pos,b:Span){return this.ground(p,b)&&Math.abs(p.player.cx-center(a[0]))<=18&&Math.abs(p.player.body.vx)<.8;}
 private clear(mode:Phase='idle'){this.mode=mode;this.first=this.pop1=this.middle=this.stopped=this.second=this.pop2=this.buttonReleased=false;this.elapsed=0;this.sample=null;}
 private fail(p:Play){if(this.mode==='idle'||this.mode==='earned'||this.mode==='miss'||this.mode==='retry-middle')return;if(this.middle&&this.pop1){this.mode='retry-middle';this.stopped=this.second=this.pop2=this.buttonReleased=false;this.sample=null;this.elapsed=0;}else this.clear('miss');p.toastMsg(words[p.game.settings.lang].miss,cream);}
 recordInterruption(p:Play){this.fail(p);}
 ringReady(p:Play,x:number,y:number){if(!this.valid(p)||!this.allows(p))return false;const i=this.mode==='ready'?0:this.mode==='middle'&&this.stopped?1:-1;if(i<0)return false;const [rx,ry]=rings[i as 0|1];return x===center(rx)&&y===center(ry);}
 recordHook(p:Play,x:number,y:number){if(!this.ringReady(p,x,y)){this.fail(p);return;}
 const q=p.player,i=this.mode==='ready'?0:1,bank=i===0?L.launch:L.middle,dir=i===0?1:-1;
 if(q.state!=='hook'||q.hookT!==0||q.hookTarget?.x!==x||q.hookTarget.y!==y||!p.input.pressed('dash')||p.input.axisX()!==dir||(x-q.cx)*dir<=0||q.cx<(bank[0]-1)*TILE||q.cx>(bank[1]+2)*TILE||q.bottom>bank[2]*TILE+1||q.bottom<(bank[2]-5)*TILE){this.fail(p);return;}
 if(i===0){this.first=true;this.mode='first';}else{this.second=true;this.mode='second';}this.sample=null;this.elapsed=0;this.buttonReleased=false;
 }
 private follow(p:Play,i:0|1){const q=p.player,[x,y]=rings[i],ax=center(x),ay=center(y);
 if(q.state==='hook'){if(q.hookTarget?.x!==ax||q.hookTarget.y!==ay||q.hookT>50||q.hookT>1&&p.input.pressed('dash')){this.fail(p);return;}if(!p.input.down('dash'))this.buttonReleased=true;this.sample={distance:Math.hypot(q.cx-ax,q.cy-ay),t:q.hookT,released:!p.input.down('dash')};return;}
 if(q.state!=='normal'||!this.sample||this.sample.distance>=10||this.sample.t>=50||q.body.vy!==-MOVE.hookPop||q.stateT!==0||Math.hypot(q.cx-ax,q.cy-ay)>10||!this.buttonReleased||!this.sample.released||p.input.down('dash')){this.fail(p);return;}
 if(i===0){this.pop1=true;this.mode='first-flight';}else{this.pop2=true;this.mode='second-flight';}this.elapsed=0;this.sample=null;
 }
 override update(p:Play){if(!this.valid(p)||p.hp<=0||p.deathT||p.respawnT){this.clear();return;}if(p.modal)return;
 const q=p.player,w=words[p.game.settings.lang],paid=courtRoadEarned(p.save)||this.earned;
 if(paid){if(this.near(p,L.read,L.ledge)&&p.input.pressed('up')){p.input.consume();p.toastMsg(w.done,cream);}return;}
 if(this.mode==='idle'||this.mode==='miss'){if(this.near(p,L.control,L.launch)&&p.input.pressed('up')&&this.allows(p)){p.input.consume();this.clear('ready');this.hp=p.hp;p.toastMsg(w.ready,cream);}return;}
 if(!this.allows(p)||q.state==='hurt'||p.hp<this.hp){this.clear('miss');return;}
 if(this.mode==='retry-middle'){if(this.ground(p,L.middle)){this.mode='middle';this.elapsed=0;}else if(this.near(p,L.control,L.launch)&&p.input.pressed('up')){p.input.consume();this.clear('ready');this.hp=p.hp;}return;}
 if(this.mode==='ready'||this.mode==='middle'){const bank=this.mode==='ready'?L.launch:L.middle;
 if(this.ground(p,bank)){this.elapsed=0;if(this.mode==='middle'&&this.near(p,L.stop,L.middle)&&!p.input.axisX())this.stopped=true;return;}
 if(q.state!=='normal'||q.onGround&&q.body.vy>=0||++this.elapsed>90||q.cx<(bank[0]-3)*TILE||q.cx>(bank[1]+3)*TILE)this.fail(p);return;}
 if(this.mode==='first'||this.mode==='second'){this.follow(p,this.mode==='first'?0:1);return;}
 if(this.mode==='first-flight'||this.mode==='second-flight'){if(q.state!=='normal'||++this.elapsed>120){this.fail(p);return;}if(q.onGround&&q.body.vy>=0){if(this.mode==='first-flight'&&this.pop1&&this.ground(p,L.middle)){this.middle=true;this.mode='middle';this.elapsed=0;p.toastMsg(w.middle,cream);}else if(this.mode==='second-flight'&&this.middle&&this.stopped&&this.pop2&&this.ground(p,L.ledge)){this.mode='landed';p.toastMsg(w.read,cream);}else this.fail(p);}return;}
 if(this.mode==='landed'){if(!this.ground(p,L.ledge)){this.fail(p);return;}if(this.near(p,L.read,L.ledge)&&p.input.pressed('up')){p.input.consume();this.mode='earned';if(p.slot>=0&&!p.disposablePreview&&p.save.visited.includes(RIM_COURT_ROAD_ROOM)&&!courtRoadEarned(p.save)){p.save.flags[RIM_COURT_ROAD_RECEIPT]=1;p.autosave();}p.toastMsg(w.done,cream);}}
 }
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!this.valid(p))return;const camX=this.x-x,camY=this.y-y,w=words[p.game.settings.lang],paid=courtRoadEarned(p.save)||this.earned;courtRoadBraceFrame(c,center(L.read[0])-camX,feet(L.read[1])-camY,paid);
 if(!p.modal&&this.allows(p)&&(this.mode==='idle'||this.mode==='miss'||this.mode==='retry-middle')&&this.near(p,L.control,L.launch))prompt(p,center(L.control[0])-camX,feet(L.control[1])-camY-45,w.start);
 if(!p.modal&&(paid||this.mode==='landed')&&this.near(p,L.read,L.ledge))prompt(p,center(L.read[0])-camX,feet(L.read[1])-camY-45,w.read);}
}
