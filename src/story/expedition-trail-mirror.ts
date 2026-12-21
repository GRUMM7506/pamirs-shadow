import {routeGuidanceMode} from '../game/route-guidance';
import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {FANN_TRAIL as F} from '../world/fann-trail';
import {isAuthoredTrailMirror} from '../world/trail-mirror-ray';
import {previewPassages} from '../world/preview-passages';
import {getRoom} from '../world/world';
import {RIM_COPY} from './expedition-trail-fault';
import {CHALK_COPY} from './expedition-trail-marks';

export const TRAIL_MIRROR_COPY={
  ru:{
    room:'Камера отражений', turn:'Повернуть зеркало', test:'Проверить луч', empty:'Чароғ не горит',
    touchTurn:'Стик вверх: повернуть', touchTest:'Стик вверх: проверить луч', needLight:'Для луча нужен освоенный Свет.',
    turned:'Зеркало встало на упор.', missing:'Сначала нужны метки с Камней и сухой опоры у Обвала.',
    blocked:'Камень перекрывает отражение.', wet:'На мокром своде нет метки.',
    single:'Луч попал на одну насечку. Здесь тупик.',
    aligned:'Луч попал на две насечки. Положение зеркала отмечено.',
    approach:'Сверь отражение у зеркала с двумя насечками на схеме.',
    logged:'Положение зеркала отмечено. Боковые проходы пока в камне. Назад можно подняться к Обвалу.',
    known:'Положение зеркала отмечено.',
  },
  tg:{
    room:'Толори инъикос', turn:'Оинаро тоб додан', test:'Шуоъро санҷидан', empty:'Чароғ намесӯзад',
    touchTurn:'Фишанг боло: гардондан', touchTest:'Фишанг боло: санҷиш', needLight:'Барои шуоъ қобилияти Рӯшноӣ лозим аст.',
    turned:'Оина дар ҷойи нав истод.', missing:'Аввал нишонаҳои рӯи сангҳо ва канори хушки назди сангрезӣ лозиманд.',
    blocked:'Санг инъикосро мебандад.', wet:'Дар сақфи тар нишона нест.',
    single:'Шуоъ ба як нишона расид. Ин ҷо роҳи сарбаста аст.',
    aligned:'Шуоъ ба ду нишона расид. Ҷойи оина қайд шуд.',
    approach:'Инъикоси оинаро бо ду нишонаи нақша бисанҷ.',
    logged:'Ҷойи оина қайд шуд. Роҳҳои паҳлуӣ ҳоло сангпӯшанд. Ба назди сангрезӣ боло баргаштан мумкин.',
    known:'Ҷойи оина қайд шуд.',
  },
  en:{
    room:'Reflection chamber', turn:'Turn the mirror', test:'Check the beam', empty:'The lamp is out',
    touchTurn:'Stick up: turn', touchTest:'Stick up: check beam', needLight:'Learn Light before aiming the beam.',
    turned:'The mirror clicks into a stop.', missing:'First read the chalk marks and check the dry edge at the rockfall.',
    blocked:'Rock blocks the reflection.', wet:'The wet vault has no mark.',
    single:'The beam hits one notch. This is a dead end.',
    aligned:'The beam hits two notches. Mirror position recorded.',
    approach:'Check the mirror’s reflection against the two notches on the sketch.',
    logged:'Mirror position recorded. Rock still seals the side passages. Climb back to the rockfall.',
    known:'Mirror position recorded.',
  },
} as const;

export function trailMirrorJournal(s:SaveData,lang:Lang):string|null {
  const room=getRoom('k_trail_mirror');
  if(!room||!isAuthoredTrailMirror(room))return null;
  const rope=getRoom('k_trail_rope');
  if(rope&&previewPassages(room,rope,3,0).length)return null;
  const mode=routeGuidanceMode(s.routeGuidance),copy=TRAIL_MIRROR_COPY[lang];
  if((s.flags[F.aligned]??0)>0)return mode==='explore'?copy.known:copy.logged;
  if((s.flags[F.rim]??0)>0)return mode==='explore'?copy.room:copy.approach;
  if((s.flags[F.chalk]??0)>0)return mode==='explore'?RIM_COPY[lang].room:RIM_COPY[lang].approach;
  return mode==='explore'?CHALK_COPY[lang].room:CHALK_COPY[lang].objective;
}
