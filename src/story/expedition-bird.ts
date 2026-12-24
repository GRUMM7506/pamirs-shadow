import type {Lang} from '../game/settings';
export const BIRD_QUIET=45;
export const BIRD_WAIT=90;
export const BIRD_RETURN=48;
export const BIRD_WORDS={
  ru:{watch:'Понаблюдать за птицей',view:'Посмотреть на озеро',calm:'Птица расправила перья. Внизу белая лодка и верёвка у причала.',
    startled:'Птица вспорхнула. Дай ей немного места.',returning:'Птица вернулась на ветку.',
    viewQuiet:'Отсюда видна белая лодка. На причале кто-то придерживает свободный конец верёвки.',viewPlain:'Белая лодка качается у причала. Отсюда лица не разглядеть.'},
  tg:{watch:'Ба паранда нигоҳ кардан',view:'Ба кӯл нигоҳ кардан',calm:'Паранда парҳояшро кушод. Дар поён қаиқи сафед ва таноби назди бандар аст.',
    startled:'Паранда парид. Каме аз он дуртар ист.',returning:'Паранда ба шох баргашт.',
    viewQuiet:'Аз ин ҷо қаиқи сафед намоён аст. Касе дар бандар нӯги озоди танобро нигоҳ доштааст.',viewPlain:'Қаиқи сафед назди бандар меҷунбад. Аз ин ҷо рӯйро шинохта намешавад.'},
  en:{watch:'Watch the bird',view:'Look at the lake',calm:'The bird smooths its feathers. Below, a white boat and a rope by the pier.',
    startled:'The bird flew off. Give it some space.',returning:'The bird returned to the branch.',
    viewQuiet:'You can see the white boat. Someone at the pier holds the loose end of a rope.',viewPlain:'A white boat rocks by the pier. Faces are too distant to recognise.'},
} as const satisfies Readonly<Record<Lang,Record<'watch'|'view'|'calm'|'startled'|'returning'|'viewQuiet'|'viewPlain',string>>>;
