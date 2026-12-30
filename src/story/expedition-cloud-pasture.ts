import type {Lang} from '../game/settings';

/** Only what can be seen from this high pasture, not a new quest or key. */
export const CLOUD_PASTURE_WORDS={
  ru:{look:'Посмотреть вниз',view:'Сквозь облака виден дым Коша. Кто-то внизу уже ставит чайник. Пора возвращаться.'},
  tg:{look:'Ба поён нигаристан',view:'Аз миёни абрҳо дуди қӯш намоён аст. Касе дар поён аллакай чойникро рӯи оташ мегузорад. Вақти бозгашт аст.'},
  en:{look:'Look down',view:'Smoke from the sheep camp shows through the clouds. Someone below is already putting the kettle on. Time to go back.'},
} as const satisfies Readonly<Record<Lang,Record<'look'|'view',string>>>;
