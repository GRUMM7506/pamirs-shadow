import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {routeGuidanceMode} from '../game/route-guidance';
import {FANN_TRAIL as F} from '../world/fann-trail';
import {isAuthoredTrailMarks} from '../world/marks-chalk';
import {previewPassages} from '../world/preview-passages';
import {getRoom} from '../world/world';

export const CHALK_COPY={
  ru:{
    room:'Камни с мелом',
    pale:'Бледные следы под старой стрелкой',
    empty:'Чароғ погас',
    read:'Под стрелкой две насечки: «К выходу».',
    objective:'Схема Вадима ведёт к камням с мелом.',
    logged:'Две насечки прочитаны. Западный проход остаётся камнем; назад можно через Мышиный зал.',
    known:'Две насечки прочитаны.',
  },
  tg:{
    room:'Сангҳои нишондор',
    pale:'Зери тирчаи кӯҳна изҳои камранг ҳастанд',
    empty:'Чароғ хомӯш шуд',
    read:'Зери тирча ду нишона: «Ба сӯи баромад».',
    objective:'Нақшаи Вадим ба сангҳои нишондор мебарад.',
    logged:'Ду нишона хонда шуд. Роҳи ғарбӣ ҳанӯз сангпӯш аст; аз Толори кӯршапаракҳо баргаштан мумкин.',
    known:'Ду нишона хонда шуд.',
  },
  en:{
    room:'Chalk stones',
    pale:'Faint marks below the old arrow',
    empty:'The lamp is out',
    read:'Two notches under the arrow: “For the way out.”',
    objective:'Vadim’s sketch leads to the chalk stones.',
    logged:'Two notches read. Rock still seals the west passage. You can return through the Bat Hall.',
    known:'Two notches read.',
  },
} as const;

/** Use live paired geometry, not atlas records or old flags, to promise the next seam. */
export function trailMarksJournal(s:SaveData,lang:Lang):string|null {
  const room=getRoom('k_trail_marks');
  if(!room||!isAuthoredTrailMarks(room))return null;
  const fault=getRoom('k_trail_fault');
  if(fault&&previewPassages(room,fault,-1,0).length)return null;
  const copy=CHALK_COPY[lang],seen=(s.flags[F.chalk]??0)>0;
  if(routeGuidanceMode(s.routeGuidance)==='explore')return seen?copy.known:copy.room;
  return seen?copy.logged:copy.objective;
}
