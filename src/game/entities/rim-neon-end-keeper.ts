import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {atlas,expedition} from '../../world/expedition-mode';
import {RIM_NEON_END_LAYOUT as L} from '../../world/neon-rim-end-route';
import {drawNeonEndKeeper,NEON_END_KEEPER_ID,NEON_END_KEEPER_FACE} from '../../gfx/expedition-city-neon-end';
import {registerFace} from '../../gfx/portraits';
import {DialogModal,registerSpeaker} from '../../ui/dialog';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
import {neonEndMounted,localNeonEndVisit,neonEndGrounded} from './rim-neon-end';
const words={
 ru:{name:'Чайханщик',talk:'Поговорить',text:'Посмотри на ту крышу. В окне до сих пор горит свет. Не знаю, кто там, но мне нравится думать, что кто-то уже вернулся домой. Чай горячий. Садись.'},
 tg:{name:'Чойхоначӣ',talk:'Суҳбат кардан',text:'Ба он бом нигар. Дар тиреза то ҳол чароғ фурӯзон аст. Намедонам он ҷо кӣ аст. Шояд касе аллакай ба хона баргашта бошад. Чой гарм аст. Бишин.'},
 en:{name:'Tea keeper',talk:'Talk',text:'Look at that roof. A light is still burning in the window. I do not know who is there, but I like to think someone has come home. The tea is hot. Sit down.'},
} as const;
let registered=false;
export function neonEndKeeperMounted(p:Pick<Play,'def'|'map'>){const[x,y]=L.host,a=p.def.ents?.filter(e=>e.type==='rimNeonEndKeeper')??[];return neonEndMounted(p)&&a.length===1&&a[0]?.x===x&&a[0]?.y===y&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export class NeonEndKeeper extends Entity{
 readonly id=NEON_END_KEEPER_ID;
 talking=false;
 constructor(){super();this.w=18;this.h=32;this.x=(L.host[0]+.5)*TILE-9;this.y=(L.host[1]+1)*TILE-32;if(!registered){registerFace(NEON_END_KEEPER_ID,NEON_END_KEEPER_FACE,'#c38a6e');registerSpeaker(NEON_END_KEEPER_ID,'Чайханщик','#c38a6e',.85);registered=true;}}
 private near(p:Play){return expedition&&!atlas&&!p.rush&&localNeonEndVisit(p)&&neonEndKeeperMounted(p)&&neonEndGrounded(p)&&Math.abs(p.player.cx-this.cx)<30;}
 override update(p:Play){if(p.modal||!this.near(p)||!p.input.pressed('up'))return;p.input.consume();const w=words[p.game.settings.lang];this.talking=true;p.modal=new DialogModal([{who:NEON_END_KEEPER_ID,speakerName:w.name,text:w.text,silent:true}],()=>{this.talking=false;});}
 override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number){if(!neonEndKeeperMounted(p))return;drawNeonEndKeeper(c,x+this.w/2,y+this.h,p.time);if(!p.modal&&this.near(p))prompt(p,x+9,y-12,words[p.game.settings.lang].talk);}
}
