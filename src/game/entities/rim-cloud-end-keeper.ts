import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {atlas,expedition} from '../../world/expedition-mode';
import {RIM_CLOUD_END_LAYOUT as L} from '../../world/cloud-rim-end-route';
import {drawCloudEndKeeper,CLOUD_END_KEEPER_ID,CLOUD_END_KEEPER_FACE} from '../../gfx/expedition-asht-cloud-end';
import {registerFace} from '../../gfx/portraits';
import {DialogModal,registerSpeaker} from '../../ui/dialog';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
import {cloudEndMounted,localCloudEndVisit,cloudEndGrounded} from './rim-cloud-end';
const words={
 ru:{name:'Чайханщик',talk:'Поговорить',text:'Соль оставляет на руках белые следы. Мыть их здесь нечем, зато гостю всегда найдётся немного воды. Не спеши: тот, кто дошёл пешком, заслужил горячий чай.'},
 tg:{name:'Чойхоначӣ',talk:'Суҳбат кардан',text:'Намак дар дастҳо изи сафед мегузорад. Барои шустан об кам аст, аммо ба меҳмон ҳамеша каме об мерасад. Шитоб накун: касе ки пиёда омад, сазовори чойи гарм аст.'},
 en:{name:'Tea keeper',talk:'Talk',text:'Salt leaves white traces on our hands. Water is scarce, but a guest will always find some. Take your time: anyone who arrived on foot deserves hot tea.'},
} as const;
let registered=false;
export function cloudEndKeeperMounted(p:Pick<Play,'def'|'map'>){const[x,y]=L.host,a=p.def.ents?.filter(e=>e.type==='rimCloudEndKeeper')??[];return cloudEndMounted(p)&&a.length===1&&a[0]?.x===x&&a[0]?.y===y&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export class CloudEndKeeper extends Entity{
 readonly id=CLOUD_END_KEEPER_ID;
 talking=false;
 constructor(){super();this.w=18;this.h=32;this.x=(L.host[0]+.5)*TILE-9;this.y=(L.host[1]+1)*TILE-32;if(!registered){registerFace(CLOUD_END_KEEPER_ID,CLOUD_END_KEEPER_FACE,'#c19a68');registerSpeaker(CLOUD_END_KEEPER_ID,'Чайханщик','#c19a68',.85);registered=true;}}
 private near(p:Play){return expedition&&!atlas&&!p.rush&&localCloudEndVisit(p)&&cloudEndKeeperMounted(p)&&cloudEndGrounded(p)&&Math.abs(p.player.cx-this.cx)<30;}
 override update(p:Play){if(p.modal||!this.near(p)||!p.input.pressed('up'))return;p.input.consume();const w=words[p.game.settings.lang];this.talking=true;p.modal=new DialogModal([{who:CLOUD_END_KEEPER_ID,speakerName:w.name,text:w.text,silent:true}],()=>{this.talking=false;});}
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!cloudEndKeeperMounted(p))return;drawCloudEndKeeper(c,x+this.w/2,y+this.h,p.time);if(!p.modal&&this.near(p))prompt(p,x+9,y-12,words[p.game.settings.lang].talk);}
}
