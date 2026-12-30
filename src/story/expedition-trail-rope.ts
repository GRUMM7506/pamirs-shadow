import {routeGuidanceMode} from '../game/route-guidance';
import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {FANN_TRAIL as F} from '../world/fann-trail';
import {isAuthoredTrailMarks} from '../world/marks-chalk';
import {previewPassages} from '../world/preview-passages';
import {isAuthoredTrailMirror} from '../world/trail-mirror-ray';
import {isAuthoredTrailRope} from '../world/trail-rope-fixture';
import {getRoom} from '../world/world';

export const TRAIL_ROPE_COPY={
  ru:{
    room:'Шахта обратной верёвки',
    tie:'Закрепить верёвку', touchTie:'Стик вверх: закрепить',
    waiting:'Сначала нужен проверенный луч на двух насечках.',
    fixed:'Верёвка закреплена на двух скобах.',
    opening:'Верёвка закреплена. Верхняя решётка поднимается.',
    approach:'Верёвка у креплений в шахте за Камерой отражений ещё не закреплена.',
    marks:'Верхний ход ведёт к Камням с мелом. Вадим ждёт в Мышином зале.',
    somon:'Верхний ход ведёт к Камням с мелом. Вадим теперь у самовара в Сомоне.',
    viaMirror:'Верёвка закреплена, но верхний ход закрыт. Назад можно через Камеру отражений.',
  },
  tg:{
    room:'Нақби ресмони бозгашт',
    tie:'Ресмонро маҳкам кардан', touchTie:'Фишанг боло: маҳкам кун',
    waiting:'Аввал шуоъро ба ду нишона расонда санҷ.',
    fixed:'Ресмон ба ду чангак маҳкам шуд.',
    opening:'Ресмон маҳкам шуд. Панҷараи боло баланд мешавад.',
    approach:'Ресмони назди чангаки нақби паси Толори инъикос ҳанӯз маҳкам нашудааст.',
    marks:'Роҳи боло ба сангҳои нишондор мебарад. Вадим дар Толори кӯршапаракҳо интизор аст.',
    somon:'Роҳи боло ба сангҳои нишондор мебарад. Вадим ҳоло назди самовори Сомон аст.',
    viaMirror:'Ресмон маҳкам шуд, вале роҳи боло баста аст. Аз Толори инъикос баргаштан мумкин.',
  },
  en:{
    room:'Return-rope shaft',
    tie:'Secure the rope', touchTie:'Stick up: secure rope',
    waiting:'First check that the beam hits both notches.',
    fixed:'The rope is fixed to both cleats.',
    opening:'The rope is fixed. The upper grille is lifting.',
    approach:'The rope in the shaft beyond the Reflection Chamber is still loose.',
    marks:'The upper passage leads to the chalk stones. Vadim is in the Bat Hall.',
    somon:'The upper passage leads to the chalk stones. Vadim is now by the samovar in Somon.',
    viaMirror:'The rope is fixed, but the upper passage is blocked. Return through the Reflection Chamber.',
  },
} as const;

/** Do not mistake an atlas placeholder, unilateral cut or additionally gated hole for a return. */
export function ropeMarksLinked():boolean {
  const rope=getRoom('k_trail_rope'),marks=getRoom('k_trail_marks');
  if(!rope||!isAuthoredTrailRope(rope)||!marks||!isAuthoredTrailMarks(marks))return false;
  const own=(g:string[])=>g.length===1&&g[0]===F.rope;
  return previewPassages(rope,marks,1,0).some(own)&&previewPassages(marks,rope,0,2).some(own);
}

export function trailRopeJournal(s:SaveData,lang:Lang):string|null {
  const rope=getRoom('k_trail_rope'),mirror=getRoom('k_trail_mirror');
  if(!rope||!isAuthoredTrailRope(rope)||!mirror||!isAuthoredTrailMirror(mirror))return null;
  const viaMirror=(s.flags[F.aligned]??0)>0&&previewPassages(rope,mirror,-1,1).length>0;
  const mode=routeGuidanceMode(s.routeGuidance),copy=TRAIL_ROPE_COPY[lang];
  if((s.flags[F.rope]??0)>0){
    if(mode==='explore')return copy.fixed;
    if(ropeMarksLinked())return s.flags['boss:dark']?copy.somon:copy.marks;
    return viaMirror?copy.viaMirror:copy.fixed;
  }
  if(viaMirror)return mode==='explore'?copy.room:copy.approach;
  return null;
}
