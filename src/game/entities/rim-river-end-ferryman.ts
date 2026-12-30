import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {atlas,expedition} from '../../world/expedition-mode';
import {RIM_RIVER_END_LAYOUT as L} from '../../world/river-rim-end-route';
import {drawRiverFerryman,RIVER_FERRY_ID,RIVER_FERRY_FACE} from '../../gfx/expedition-tugai-river-end';
import {registerFace} from '../../gfx/portraits';
import {DialogModal,registerSpeaker} from '../../ui/dialog';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
import {riverEndMounted,localVisit,grounded} from './rim-river-end';
const words={ru:{name:'Паромщик',talk:'Поговорить',text:'Последнюю переправу я не оставил. Когда река темнеет, путник ориентируется по огню. Пусть чайник не остывает: кто-нибудь ещё придёт.'},tg:{name:'Қаиқбон',talk:'Суҳбат кардан',text:'Ман гузаргоҳи охиринро тарк накардам. Вақте дарё торик мешавад, мусофир аз рӯи чароғ роҳ меёбад. Чойник сард нашавад: боз касе меояд.'},en:{name:'Ferryman',talk:'Talk',text:'I never left the last crossing. When the river goes dark, a traveller follows the light. Let the kettle stay warm: someone will still come.'}} as const;
let registered=false;
export function riverEndFerrymanMounted(p:Pick<Play,'def'|'map'>){const[x,y]=L.ferryman,a=p.def.ents?.filter(e=>e.type==='rimRiverEndFerryman')??[];return riverEndMounted(p)&&a.length===1&&a[0]?.x===x&&a[0]?.y===y&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export class RiverEndFerryman extends Entity{
 readonly id=RIVER_FERRY_ID;
 talking=false;
 constructor(){super();this.w=18;this.h=32;this.x=(L.ferryman[0]+.5)*TILE-9;this.y=(L.ferryman[1]+1)*TILE-32;if(!registered){registerFace(RIVER_FERRY_ID,RIVER_FERRY_FACE,'#c19a68');registerSpeaker(RIVER_FERRY_ID,'Паромщик','#c19a68',.85);registered=true;}}
 private near(p:Play){return expedition&&!atlas&&!p.rush&&localVisit(p)&&riverEndFerrymanMounted(p)&&grounded(p)&&Math.abs(p.player.cx-this.cx)<30;}
 override update(p:Play){if(p.modal||!this.near(p)||!p.input.pressed('up'))return;p.input.consume();const w=words[p.game.settings.lang];this.talking=true;p.modal=new DialogModal([{who:RIVER_FERRY_ID,speakerName:w.name,text:w.text,silent:true}],()=>{this.talking=false;});}
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!riverEndFerrymanMounted(p))return;drawRiverFerryman(c,x+this.w/2,y+this.h,p.time);if(!p.modal&&this.near(p))prompt(p,x+9,y-12,words[p.game.settings.lang].talk);}
}
