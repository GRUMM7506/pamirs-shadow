import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {UNDER_LAMP_ROOM} from '../world/under-lamp-route';

export const UNDER_LAMP_LETTER='x_lamp_letter';
export const UNDER_LAMP_HALL_SLATE=[34,10] as const;
export const UNDER_LAMP_TIMING={warning:40,travel:164,brake:34,quiet:12,halfWidth:29} as const;
export function underLampLetterEarned(s:Pick<SaveData,'flags'|'visited'>):boolean{
  return s.flags[UNDER_LAMP_LETTER]===1&&Array.isArray(s.visited)&&s.visited.includes(UNDER_LAMP_ROOM);
}
export const UNDER_LAMP_WORDS={
  ru:{
    start:'Пустить прожектор',repeat:'Повторить проход',cancel:'Остановить прожектор',read:'Осмотреть букву',
    wait:'Стой у отметки, пока просвет не двинется.',
    moving:'Двигайся в просвете. Под разрывом есть страховка.',
    early:'Прожектор ещё не тронулся. Можно начать заново.',
    miss:'Просвет ушёл. Вернись к ручке для новой попытки.',
    brake:'У мелового края отпусти движение.',
    done:'На миг проступила буква Т. Такая плита осталась в старом зале.',
    again:'Буква уже отозвалась. Новый проход ничего не изменил.',
    hall:'Проступила одна буква: Т. Пока лишь начало надписи.',
  },
  tg:{
    start:'Прожекторро ба кор андохтан',repeat:'Гузарро такрор кардан',cancel:'Прожекторро боздоштан',read:'Ба ҳарф нигаристан',
    wait:'Назди нишона ист, то равзана ба ҳаракат дарояд.',
    moving:'Дар дохили равзана ҳаракат кун. Зери фосила тӯри муҳофизатӣ ҳаст.',
    early:'Прожектор ҳанӯз ба ҳаракат надаромад. Аз нав сар кардан мумкин аст.',
    miss:'Равзана дур шуд. Барои кӯшиши нав ба назди дастак баргард.',
    brake:'Назди хатти бӯр ҳаракатро бас кун.',
    done:'Як лаҳза ҳарфи Т намудор шуд. Чунин лавҳа дар толори кӯҳна монда буд.',
    again:'Ҳарф аллакай намудор шудааст. Гузари нав чизеро дигар накард.',
    hall:'Як ҳарф намудор шуд: Т. Ҳоло фақат оғози навишта аст.',
  },
  en:{
    start:'Start spotlight',repeat:'Repeat the crossing',cancel:'Stop spotlight',read:'Look at the letter',
    wait:'Stand by the mark until the aperture starts to move.',
    moving:'Stay inside the aperture. There is a safety net below the gap.',
    early:'The spotlight has not moved yet. You can start again.',
    miss:'The aperture moved away. Return to the handle to try again.',
    brake:'Release movement at the chalk mark.',
    done:'For a moment the letter T appeared. A slate like this remains in the old hall.',
    again:'The letter already appeared. The new crossing changed nothing.',
    hall:'A single letter appeared: T. Only the beginning of an inscription, for now.',
  },
} as const satisfies Readonly<Record<Lang,Record<'start'|'repeat'|'cancel'|'read'|'wait'|'moving'|'early'|'miss'|'brake'|'done'|'again'|'hall',string>>>;
