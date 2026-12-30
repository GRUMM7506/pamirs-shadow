import { atlas, expedition } from '../world/expedition-mode';
import { CLIFF as C } from '../world/varzob-cliff';
import type { SaveData } from './save';
import type { Lang } from './settings';

export const ROUTE_GUIDANCE_MODES=['explore','hints','help'] as const;
export type RouteGuidanceMode=(typeof ROUTE_GUIDANCE_MODES)[number];

export function routeGuidanceMode(value:unknown):RouteGuidanceMode {
  return value==='explore'||value==='help'?value:'hints';
}

export function routeGuidanceEnabled(rush=false):boolean {
  return expedition&&!atlas&&!rush;
}

type Words=readonly [string,string,string];
export function guidanceLocale(lang:Lang,words:Words):string {
  return words[lang==='tg'?1:lang==='en'?2:0];
}

const WALL_NOTES={
  noPogo:[
    ['На железе видны следы ударов сверху. Неподалёку оставили знак для учеников.','Дар оҳан изи зарбаҳои боло дида мешавад. Наздик нишони омӯзиш ҳаст.','The iron bears marks from strikes above. A training mark was left nearby.'],
    ['Возьми дар удара вниз у знака в Камнепаде.','Дар Камнепад аз назди нишон қобилияти зарбаи поёнро бигир.','Learn the downward strike at the mark in the Rockfall.'],
  ],
  wet:[
    ['Трос уходит под воду и не может натянуться.','Таноб зери об меравад ва таранг шуда наметавонад.','The cable runs under water and cannot tighten.'],
    ['Вернись в Камнепад и ударь сверху по заслонке.','Ба Камнепад баргард ва ба дарвозаи об аз боло бизан.','Return to the Rockfall and strike down on the sluice gate.'],
  ],
  slack:[
    ['Когда трос натянут, скоба движется недолго. Сейчас трос провис.','Вақте таноб таранг аст, чангаки он каме ҳаракат мекунад. Ҳоло таноб овезон аст.','The catch moves briefly when the cable is taut. The cable hangs slack now.'],
    ['Ударь сверху по левому устою.','Ба такягоҳи чап аз боло бизан.','Strike down on the left anchor.'],
  ],
  moving:[
    ['Скоба уже движется: натяжение скоро спадёт.','Чангак аллакай ҳаракат мекунад: таноб ба зудӣ суст мешавад.','The catch is moving now. The tension will soon go.'],
    ['Пока трос натянут, ударь сверху по движущейся скобе.','То таноб таранг аст, ба чангаки равон аз боло бизан.','While the cable is taut, strike down on the moving catch.'],
  ],
  braced:[
    ['Скоба держит трос, но настил всё ещё не закреплён. Видно пустое гнездо стопора.','Чангак танобро нигоҳ медорад, вале тахтаҳо ҳанӯз маҳкам нестанд. Ҷойи боздор холӣ аст.','The catch holds the cable, but the deck is still loose. The retaining socket is empty.'],
    ['У стопора справа от скобы нажми «Закрепить настил».','Назди боздори тарафи рости чангак «Тахтаҳоро маҳкам кун»-ро интихоб кун.','At the stopper to the right of the catch, choose “Secure the deck.”'],
  ],
  secured:[
    ['Трос закреплён, верхняя решётка больше не держится на нём.','Таноб маҳкам аст; панҷараи боло дигар ба он такя надорад.','The cable is secure. It no longer holds the upper hatch shut.'],
    ['По правым полкам поднимись к открытой верхней решётке.','Аз рафҳои рост ба панҷараи кушодаи боло баро.','Climb the right-hand ledges to the open upper hatch.'],
  ],
} as const satisfies Record<string,readonly [Words,Words]>;

/** Authored local observations only. Never feed a generic walkthrough or a secret to this panel. */
export function cliffGuidance(s:Pick<SaveData,'flags'|'abilities'>,tension:boolean,mode:RouteGuidanceMode,lang:Lang):string|null {
  if(mode==='explore')return null;
  const state=s.flags[C.crossing]>0?'secured':!s.abilities.includes('pogo')?'noPogo':!(s.flags[C.sluice]>0)?'wet':
    s.flags[C.braced]>0?'braced':tension?'moving':'slack';
  return guidanceLocale(lang,WALL_NOTES[state][mode==='help'?1:0]);
}
