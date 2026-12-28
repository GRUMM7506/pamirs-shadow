import type {QuestDef} from '../game/quests';
import type {SaveData} from '../game/save';
import type {RouteGuidanceMode} from '../game/route-guidance';
import {getLang} from '../ui/i18n';
import {getRoom} from '../world/world';
import {atlas,expedition} from '../world/expedition-mode';
import type {RoomDef} from '../world/room';
import {SHARIF_ARCH_ROOM,SHARIF_ARCH_LAYOUT as A} from '../world/sharif-arch-route';
import {SHARIF_SHOP_ROOM,SHARIF_SHOP_LAYOUT as S} from '../world/sharif-shop-route';
import {SHARIF_BOOT as B,sharifBootProof} from './expedition-sharif-boot';
import {SHARIF_FAMILY_CALL as CALL,SHARIF_SHOP_WORDS} from './expedition-sharif-shop';
import {sharifShopPairLinked,sharifShopOpened} from './expedition-sharif-shop-receipt';
import {sharifShopCheckpointReady} from './expedition-sharif-shop-checkpoint';
type Lookup=(id:string)=>RoomDef|undefined;
let cache:readonly [RoomDef|undefined,RoomDef|undefined]|undefined;let cached=false;
export function sharifJournalLinked(lookup:Lookup=getRoom):boolean{
 const arch=lookup(SHARIF_ARCH_ROOM),shop=lookup(SHARIF_SHOP_ROOM);
 if(lookup===getRoom&&cache?.[0]===arch&&cache?.[1]===shop)return cached;
 const result=sharifJournalMounted(arch,shop);
 if(lookup===getRoom){cache=[arch,shop];cached=result;}
 return result;
}
function sharifJournalMounted(arch:RoomDef|undefined,shop:RoomDef|undefined):boolean{
 if(!arch||!shop||!sharifShopPairLinked(arch,shop,'west')||!sharifShopPairLinked(arch,shop,'east'))return false;
 const [x,y]=S.workbench,actor=(shop.ents??[]).filter(e=>e.type==='sharifWorkshop'),start=(shop.ents??[]).filter(e=>e.type==='start');
 if(actor.length!==1||actor[0]?.x!==x||actor[0]?.y!==y||shop.rows[y-1]?.[x]!=='.'||shop.rows[y]?.[x]!=='.'||shop.rows[y+1]?.[x]!=='#')return false;
 const [sx,sy]=S.start;if(start.length!==1||start[0]?.x!==sx||start[0]?.y!==sy||shop.rows[sy-1]?.[sx]!=='.'||shop.rows[sy]?.[sx]!=='.'||shop.rows[sy+1]?.[sx]!=='#')return false;
 const [l,r,f]=A.board;for(let i=l;i<r;i++)if(arch.rows[f]?.[i]!=='='||arch.rows[f-1]?.[i]!=='.'||arch.rows[f-2]?.[i]!=='.')return false;
 return true;
}
function shopRooted(s:SaveData){return Array.isArray(s.visited)&&s.visited.includes(SHARIF_ARCH_ROOM)&&sharifShopCheckpointReady(s,getRoom(SHARIF_SHOP_ROOM),getRoom(SHARIF_ARCH_ROOM));}
function heard(s:SaveData){return Array.isArray(s.visited)&&s.visited.includes(SHARIF_ARCH_ROOM)&&sharifBootProof(s.flags[B.heard]);}
export function sharifJournalProgress(s:SaveData):[number,number]{
 if(!shopRooted(s)||!sharifBootProof(s.flags[B.fixed]))return [0,3];
 if(!sharifBootProof(s.flags[B.tested]))return [1,3];
 return [sharifBootProof(s.flags[CALL])?3:2,3];
}
function enabled(){return expedition&&!atlas&&sharifJournalLinked();}
export const SHARIF_JOURNAL_COPY={
 ru:{title:'Чей шаг',done:'выполнено',of:'из',active:'в пути',rewardLabel:'Итог:',reward:'Починенный каблук',
  after:'Шариф починил каблук. Старый каблук теперь подпирает телефон, а Шариф учится показывать внучке не потолок.',
  find:['Каблук стучит по доскам. Кто услышал его снизу?','По соседству работает сапожник.','От досок вернись к скамье в Арке. Пройди верхние уступы к восточному входу сапожной и поговори с Усто Шарифом.'],
  visit:['Мастерская рядом. У Шарифа можно попросить помощи.','Вернись к верстаку Усто Шарифа.','Спустись в сапожную открытым западным ходом. У верстака поговори с Шарифом до конца.'],
  test:['Правый каблук больше не шатается. Как теперь звучит шаг?','Проверь каблук на досках над сапожной.','Выйди на запад в помещение над сапожной. Поднимись к доскам и пройдись по ним обычным шагом.'],
  report:['Шаг звучит иначе. Шариф ещё не слышал его вблизи.','Вернись к Шарифу в сапожную.','Спустись к открытому западному входу сапожной и дослушай разговор с Шарифом.'],
 },
 tg:{title:'Қадами кист?',done:'иҷро шуд',of:'аз',active:'дар роҳ',rewardLabel:'Натиҷа:',reward:'Пошнаи таъмиршуда',
  after:'Шариф пошнаро таъмир кард. Пошнаи кӯҳна телефонро нигоҳ медорад. Шариф меомӯзад, ки ба наберааш сақфро нишон надиҳад.',
  find:['Пошна ба тахтаҳо тақ мезанад. Кӣ онро аз поён шунид?','Дар наздикӣ мӯзадӯз кор мекунад.','Аз тахтаҳо ба назди нишастгоҳ баргард. Аз зинаҳои боло ба даромадгоҳи шарқии мӯзадӯзхона рав ва бо Усто Шариф суҳбат кун.'],
  visit:['Устохона наздик аст. Аз Шариф ёрӣ пурсидан мумкин.','Ба назди мизи кори Усто Шариф баргард.','Аз гузаргоҳи кушодаи ғарбӣ ба мӯзадӯзхона фаро. Суҳбатро бо Шариф то охир гӯш кун.'],
  test:['Пошнаи рост дигар намеҷунбад. Акнун садои қадам чӣ хел аст?','Пошнаро дар тахтаҳои болои мӯзадӯзхона бисанҷ.','Ба ғарб, ба болои мӯзадӯзхона баро. Ба тахтаҳо боло раву бо қадами одӣ аз рӯяшон бигзар.'],
  report:['Садои қадам дигар шуд. Шариф ҳанӯз онро аз наздик нашунидааст.','Ба назди Шариф ба мӯзадӯзхона баргард.','Ба гузаргоҳи кушодаи ғарбии мӯзадӯзхона фаро ва суҳбати Шарифро то охир гӯш кун.'],
 },
 en:{title:'Whose step?',done:'complete',of:'of',active:'in progress',rewardLabel:'Outcome:',reward:'Repaired heel',
  after:'Sharif fixed the heel. The old heel props up his phone, and he is learning not to show his granddaughter the ceiling.',
  find:['A heel rattles on the boards. Who heard it below?','A bootmaker works nearby.','Return from the boards to the bench above the shop. Follow the upper ledges to the east entrance and talk to Usto Sharif.'],
  visit:['The workshop is nearby. Sharif may be able to help.','Return to Usto Sharif at his workbench.','Descend through the open west passage into the workshop. Hear Sharif out at his workbench.'],
  test:['The right heel no longer wobbles. How does the step sound now?','Test the heel on the boards above the workshop.','Leave west for the room above the shop. Climb to the boards and walk across them normally.'],
  report:['The step sounds different. Sharif has yet to hear it up close.','Return to Sharif in the workshop.','Descend to the open west entrance and finish the conversation with Sharif.'],
 }
} as const;
function sharifStage(s:SaveData):'find'|'visit'|'test'|'report'{
 const n=sharifJournalProgress(s)[0];
 return n===2?'report':n===1?'test':sharifShopOpened(s.flags)?'visit':'find';
}
const localAction={
 ru:{visit:'У верстака попроси Шарифа починить каблук.',test:'Поднимись к доскам и пройдись по ним обычным шагом.',report:'Дослушай разговор с Шарифом у верстака.'},
 tg:{visit:'Назди мизи корӣ аз Шариф хоҳиш кун, ки пошнаро таъмир кунад.',test:'Ба тахтаҳо боло раву бо қадами одӣ аз рӯяшон бигзар.',report:'Суҳбати назди мизи кори Шарифро то охир гӯш кун.'},
 en:{visit:'Ask Sharif at his workbench to repair the heel.',test:'Climb to the boards and walk across them normally.',report:'Hear Sharif out at the workbench.'},
} as const;
export function sharifJournalGuidance(s:SaveData,room:string,mode:RouteGuidanceMode):string|null{
 if(mode==='explore'||!enabled()||(!heard(s)&&sharifJournalProgress(s)[0]===0)||sharifJournalProgress(s)[0]===3)return null;
 if(room!==SHARIF_ARCH_ROOM&&room!==SHARIF_SHOP_ROOM)return null;
 const stage=sharifStage(s),lang=getLang(),words=SHARIF_JOURNAL_COPY[lang][stage];
 if(stage==='find'&&(room!==SHARIF_ARCH_ROOM||!s.abilities.includes('double')))return null;
 if(mode==='hints')return words[1];
 if((stage==='visit'||stage==='report')&&room===SHARIF_SHOP_ROOM||stage==='test'&&room===SHARIF_ARCH_ROOM)return localAction[lang][stage];
 return words[2];
}
export const EXPEDITION_SHARIF_JOURNAL:QuestDef={
 id:'boot',giver:'sharif',
 get name(){return SHARIF_JOURNAL_COPY[getLang()].title;},
 known:s=>enabled()&&(heard(s)||sharifJournalProgress(s)[0]>0),
 done:s=>enabled()&&sharifJournalProgress(s)[0]===3,
 progress:sharifJournalProgress,
 hint:s=>{
  const w=SHARIF_JOURNAL_COPY[getLang()],n=sharifJournalProgress(s)[0];
  if(n===3)return w.after;
  if(!heard(s)&&n===0)return w.title;
  const words=w[sharifStage(s)];
  return words[0]+' '+words[1];
 },
 get after(){return SHARIF_JOURNAL_COPY[getLang()].after;},
 get reward(){return SHARIF_JOURNAL_COPY[getLang()].reward;},
};
export function sharifJournalUi(){const lang=getLang();return {...SHARIF_JOURNAL_COPY[lang],giver:SHARIF_SHOP_WORDS[lang].names.sharif};}
