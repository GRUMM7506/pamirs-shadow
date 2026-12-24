export const COTTON_ROLL_SPEED=1.85;
export const COTTON_PULL_SPEED=2.1;
export const COTTON_CRANE_SPEED=5.5;
export const COTTON_WORDS={
  ru:{
    release:'Отпустить тюк',rolling:'Тюк покатился. Перехвати его на сухом выступе перед водой.',
    catch:'Перехватить тюк',early:'Тюк ещё не у перевязи.',late:'Тюк уже прошёл перевязь.',caught:'Тюк пойман. Удерживай {up}, чтобы подтянуть его на полку.',
    pull:'Тянуть тюк',miss:'Тюк ушёл к воде. Кран вернёт его на ближнюю полку.',
    slipped:'Перевязь ослабла. Кран вернёт тюк; попробуй снова с ближней полки.',
    retry:'Отпустить с ближней полки',ready:'Тюк снова на сухой полке. Можно попробовать ещё раз.',
    read:'Осмотреть расписку',
    done:'Тюк цел. На расписке: «За сохранённый груз». Когда вернётся лодочник, покажу ему эту расписку.',
  },
  tg:{
    release:'Тойро раҳо кун',rolling:'Той ғелид. Пеш аз об онро дар барҷастагии хушк бигир.',
    catch:'Тойро бигир',early:'Той ҳанӯз ба банд нарасидааст.',late:'Той аз банд гузаштааст.',caught:'Той гирифта шуд. {up}-ро нигоҳ дор, то онро ба токча кашӣ.',
    pull:'Тойро каш',miss:'Той ба сӯи об рафт. Борбардор онро ба токчаи наздик бармегардонад.',
    slipped:'Банд суст шуд. Борбардор тойро бармегардонад; аз токчаи наздик боз кӯшиш кун.',
    retry:'Аз токчаи наздик раҳо кун',ready:'Той боз дар токчаи хушк аст. Метавонӣ аз нав кӯшиш кунӣ.',
    read:'Расидро аз назар гузарон',
    done:'Той солим аст. Дар расид: «Барои бори ҳифзшуда». Вақте қаиқрон баргардад, ин расидро ба ӯ нишон медиҳам.',
  },
  en:{
    release:'Release the bale',rolling:'The bale is rolling. Catch it on the dry ledge before the water.',
    catch:'Catch the bale',early:'The bale has not reached the sling yet.',late:'The bale has passed the sling.',caught:'You caught the bale. Hold {up} to haul it onto the shelf.',
    pull:'Haul the bale',miss:'The bale went towards the water. The crane will return it to the near shelf.',
    slipped:'The sling has slackened. The crane will return the bale; try again from the near shelf.',
    retry:'Release from the near shelf',ready:'The bale is back on the dry shelf. Try again.',
    read:'Inspect the receipt',
    done:'The bale is safe. The receipt reads: "For safeguarding the cargo." I will show this receipt when the boatman returns.',
  },
} as const;
