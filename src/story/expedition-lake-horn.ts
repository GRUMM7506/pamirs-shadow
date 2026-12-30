import type {Lang} from '../game/settings';
export const LAKE_ECHO={move:120,pause:75,speed:4} as const;
export const LAKE_ECHO_WORDS={
  ru:{call:'Позвать в рупор',spinning:'Лопасть мешает отзвуку. Дождись, пока она остановится.',
    launched:'Зов пошёл к медной пластине.',miss:'Лопасть снова движется. Эхо прервано.',
    blocked:'Камень заслонил отзвук.',done:'Эхо вернулось. Проход к Колесу — за правой скобой.'},
  tg:{call:'Ба сур нидо кардан',spinning:'Парра ба акси садо халал мерасонад. То истоданаш интизор шав.',
    launched:'Садо ба лавҳаи мисин рафт.',miss:'Парра боз ба ҳаракат даромад. Акси садо қатъ шуд.',
    blocked:'Санг пеши акси садоро гирифт.',done:'Акси садо баргашт. Роҳ ба Чарх аз паси чангаки рост аст.'},
  en:{call:'Call through the horn',spinning:'The vane interrupts the echo. Wait until it stops.',
    launched:'The call travels to the copper plate.',miss:'The vane moves again. The echo was cut short.',
    blocked:'Rock stopped the echo.',done:'The echo returned. The way to the Wheel is beyond the right brace.'},
} as const satisfies Readonly<Record<Lang,Record<'call'|'spinning'|'launched'|'miss'|'blocked'|'done',string>>>;
