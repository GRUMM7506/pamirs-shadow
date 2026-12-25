export const TRACK_SLED_SPEED=5;
export const TRACK_WINDOW_PX=32;
export const TRACK_BOARD_TICKS=180;
export const TRACK_FLIGHT_TICKS=72;
export const TRACK_WORDS={
  ru:{
    start:'Отпустить сани',board:'Встань на сани, пока они у упора.',
    riding:'Платформа набирает ход. Следи за флажком у разворота.',
    early:'Слишком рано. Внизу ловчая сеть; поднимись к рычагу.',
    late:'Сани уже идут назад. Внизу сеть; повтори от рычага.',
    miss:'Не достал до уступа. Сеть держит; попробуй ещё раз.',
    released:'Отрыв! Держи направление к дальней кромке.',
    opened:'Ты достал до крепления — настил разложился.',
    read:'Прочитать метку саней',
    done:'Обратные сани никогда не ехали пустыми: на них везли письма тех, кто оставался зимовать наверху. Даже в метель дома ждали вестей.',
  },
  tg:{
    start:'Чанаро раҳо кун',board:'То чана назди такягоҳ аст, ба он баро.',
    riding:'Чана суръат мегирад. Ба байрақчаи гардиш нигоҳ кун.',
    early:'Хеле барвақт. Поён тӯри эҳтиётӣ ҳаст; ба фишанг баргард.',
    late:'Чана аллакай бармегардад. Поён тӯр ҳаст; аз фишанг боз кӯшиш кун.',
    miss:'Ба канор нарасидӣ. Тӯр нигоҳ медорад; боз кӯшиш кун.',
    released:'Ҷудо шудӣ! Ба канори дур ҳаракат кун.',
    opened:'Ба пайванд расидӣ — тахта боз шуд.',
    read:'Нишонаи чанаро бихон',
    done:'Чанаи бозгашт ҳеҷ гоҳ холӣ намерафт: бо он номаҳои касонеро мебурданд, ки зимистон дар боло мемонданд. Ҳатто дар тӯфон дар хона мунтазири хабар буданд.',
  },
  en:{
    start:'Release the sled',board:'Board the sled while it is at its stop.',
    riding:'The sled is gaining speed. Watch the flag by the turn.',
    early:'Too early. There is a catch net below; climb back to the lever.',
    late:'The sled is already coming back. Use the net and retry from the lever.',
    miss:'You missed the ledge. The net will hold you; try again.',
    released:'Off the sled! Hold towards the far edge.',
    opened:'You reached the fastening. The deck has unfolded.',
    read:'Read the sled mark',
    done:'The returning sled never travelled empty. It carried letters from those who wintered up here. Even in a blizzard, someone at home was waiting for news.',
  },
} as const;
