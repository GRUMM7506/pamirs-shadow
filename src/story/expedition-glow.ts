import {FANN_ECHO_FLAG} from '../world/fann-echo';

/** Plain observations; only a genuine answer can make the live return offer appear. */
export const GLOW_CONTEXT={
  grate:{
    text:'Под решёткой слышно, как падает вода. Запор не поддаётся.',
    textTg:'Аз зери панҷара садои чак-чак меояд. Қулф кушода намешавад.',
    textEn:'Water drips below the grille. The latch is stuck.',
    unlessFlag:FANN_ECHO_FLAG,
  },
  echo:{
    text:'Решётка отозвалась. Внизу есть сухая полка, обратно можно подняться тем же ходом.',
    textTg:'Панҷара ҷавоб дод. Поён лабаи хушк ҳаст; аз ҳамин роҳ боло баргашта метавонӣ.',
    textEn:'The grille answered. There is a dry ledge below. Climb back the same way.',
    afterFlag:FANN_ECHO_FLAG,
  },
  east:{
    text:'Пока стоишь на этом берегу, можно вернуться в Грот. За левой чертой начинается бой.',
    textTg:'То дар ҳамин соҳил ҳастӣ, ба Ғор баргашта метавонӣ. Паси хати чап набард сар мешавад.',
    textEn:'You can climb back to the grotto from this bank. The fight begins past the left-hand mark.',
    afterFlag:FANN_ECHO_FLAG,
    unlessBoss:'dark',
  },
  eastWon:{
    text:'Решётка открыта. Отсюда наверх, в Светлячковый грот.',
    textTg:'Панҷара боз аст. Аз ин ҷо ба Ғори шабтобакҳо баро.',
    textEn:'The grille is open. This climb leads back to the Firefly Grotto.',
    afterFlag:FANN_ECHO_FLAG,
    afterBoss:'dark',
  },
} as const;
