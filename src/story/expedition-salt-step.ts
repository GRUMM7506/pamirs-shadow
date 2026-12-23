import type {Lang} from '../game/settings';

/** A local account, not a quest receipt or a route instruction. */
export const SALT_STUDY_WORDS={
  ru:{read:'Прочитать зарубки',
    account:'Мешок скользил вместе с нами. Мы оставили край шершавым, чтобы перехватить ношу.'},
  tg:{read:'Хатҳои кандашударо хондан',
    account:'Халта ҳамроҳи мо мелағжид. Канорро ноҳамвор мондем, то борро боз маҳкам гирем.'},
  en:{read:'Read the notches',
    account:'The sack slid with us. We left this edge rough so we could get a better grip.'},
} as const satisfies Readonly<Record<Lang,Record<'read'|'account',string>>>;
