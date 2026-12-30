import type {SaveData} from '../game/save';
import {FANN_WAVES_ROOM} from '../world/fann-waves';
export const FANN_WAVES_ENGRAVING='k_waves_engraving';
export const FANN_WAVES_TIMING={warning:54,solid:96,fade:36,open:64,tell:30,lunge:23,recover:44,lampSpeed:1.65,returnSpeed:4} as const;
export function fannWavesEngraved(s:Pick<SaveData,'flags'|'visited'>):boolean{
  return s.flags[FANN_WAVES_ENGRAVING]===1&&Array.isArray(s.visited)&&s.visited.includes(FANN_WAVES_ROOM);
}
export const FANN_WAVES_WORDS={
  ru:{
    start:'Начать добровольное испытание',cancel:'Отбой — потянуть цепь',again:'Повторить испытание',read:'Прочитать гравировку',
    first:'Первый заход. Лампа тронулась; настил погаснет после предупреждения.',
    second:'Второй заход. Смотри на лампу и края настила.',
    abort:'Отбой. Настил вернулся, бой прекращён.',done:'На лампе проступила гравировка. Она возвращается к цепи.',
    closed:'Лампа ещё без гравировки или не вернулась к цепи.',
    name:'«Вахта окончена, когда вернулся последний». Эту лампу оставили за теми, кто задерживался, проверяя пустые штольни.',
  },
  tg:{
    start:'Оғози озмоиши ихтиёрӣ',cancel:'Бас — занҷирро каш',again:'Такрори озмоиш',read:'Хондани навишта',
    first:'Даври аввал. Чароғ ба ҳаракат омад; тахта баъди огоҳӣ хомӯш мешавад.',
    second:'Даври дуюм. Ба чароғу канори тахта нигоҳ кун.',
    abort:'Бас. Тахта баргашт ва ҷанг қатъ шуд.',done:'Дар чароғ навишта пайдо шуд. Чароғ ба назди занҷир бармегардад.',
    closed:'Чароғ ҳанӯз навишта надорад ё ба назди занҷир барнагаштааст.',
    name:'«Навбат вақте тамом мешавад, ки охирин кас баргардад». Ин чароғ барои касоне буд, ки роҳҳои холиро месанҷиданд.',
  },
  en:{
    start:'Begin optional trial',cancel:'Call off — pull the chain',again:'Repeat trial',read:'Read engraving',
    first:'First round. The lamp is moving; the boards fade after the warning.',
    second:'Second round. Watch the lamp and the board edges.',
    abort:'Called off. The boards returned; the fight is over.',done:'An engraving appeared on the lamp. It is returning to the chain.',
    closed:'The lamp has no engraving yet, or has not returned to the chain.',
    name:'A shift ends when the last worker returns. They left this lamp for those who stayed behind to check the empty tunnels.',
  },
} as const;
