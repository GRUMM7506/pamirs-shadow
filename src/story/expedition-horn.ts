import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';

export const HORN_CALLED='a_horn_called';
export const HORN_SIGNAL={speed:4,upperRange:64,lowerRange:192,fade:12,lambSpeed:2.25} as const;
export function hornCalled(s:Pick<SaveData,'flags'>):boolean{return s.flags[HORN_CALLED]===1;}

export const HORN_WORDS={
  ru:{call:'Позвать ягнёнка',inspect:'Посмотреть на ягнёнка',high:'Зов здесь глохнет о скалу. Ягнёнок внизу его не слышит.',
    low:'Здесь звук проходит вдоль тропы. Ягнёнок прислушался.',blocked:'Камень заслонил зов.',
    done:'Ягнёнок добрался до ограды. Умед говорил: лучше самому спуститься, чем звать издалека.',
    note:'Теперь ягнёнок спокойно ждёт у ограды.'},
  tg:{call:'Барраро ҷеғ задан',inspect:'Ба барра нигаристан',high:'Садо дар ин ҷо ба санг бармехӯрад. Барра дар поён онро намешунавад.',
    low:'Дар ин ҷо садо аз пайроҳа мегузарад. Барра гӯш медиҳад.',blocked:'Санг пеши садоро гирифт.',
    done:'Барра ба панҷара расид. Умед мегуфт: ба ҷойи ҷеғ задан аз дур, беҳтараш худат поён бирав.',
    note:'Акнун барра ором назди панҷара мунтазир аст.'},
  en:{call:'Call the lamb',inspect:'Look at the lamb',high:'The rock muffles the call here. The lamb below cannot hear it.',
    low:'The call carries along the trail here. The lamb is listening.',blocked:'The rock stopped the call.',
    done:'The lamb reached the pen. Umed used to say it is better to walk down yourself than call from afar.',
    note:'The lamb waits quietly beside the pen now.'},
} as const satisfies Readonly<Record<Lang,Record<'call'|'inspect'|'high'|'low'|'blocked'|'done'|'note',string>>>;
