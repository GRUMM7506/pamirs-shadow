export const MOOR_FARE_ARM_TICKS=120;
export const MOOR_ROPE_SPEED=1.8;
export const MOOR_DRIFT_SPEED=.72;
export const MOOR_SETTLE_TICKS=42;
export const MOOR_WORDS={
  ru:{
    fare:'Попутная лодка: 6 монет',fareReady:'Рейс стоит 6 монет. Пройди на посадку; {up} здесь отменяет.',
    cancelFare:'Отменить посадку',fareCancel:'Посадка отменена. Монеты остались у тебя.',fareNeed:'Для этого причала нужен двойной прыжок.',
    farePoor:'Для этого необязательного рейса нужно 6 монет. Нижний проход бесплатный.',
    farePaid:'Попутный рейс: 6 монет. Возврат по нижнему причалу бесплатный.',
    start:'Ослабить трос',ready:'Трос готов. Встань на подвесную доску.',
    drifting:'Лодку несёт к синей ленте. С троса спрыгни на среднюю сваю.',
    catch:'Подхватить конец',caught:'Конец пойман. Удерживай {up}, пока лодка не уляжется у сваи.',
    hold:'Придержать лодку',early:'Конец ещё не у синей ленты.',late:'Конец уже прошёл синюю ленту.',needRide:'Сначала спрыгни с подвесной доски на сваю.',
    missed:'Конец ускользнул. Лодка вернётся по страховочному тросу.',slip:'Узел ослаб. Попробуй снова с ближайшей опоры.',
    retry:'Подпустить лодку снова',read:'Осмотреть синюю ленту',
    plain:'На синей ленте имя ребёнка, который ждал отца с реки. Лодочник оставлял свет у сваи до последней переправы.',
    receipt:'Расписка с хлопковой пристани пригодилась: груз цел. Лодочник привязал синюю ленту не за плату, а чтобы ребёнок знал, что отец вернулся.',
  },
  tg:{
    fare:'Қаиқи гузаро: 6 танга',fareReady:'Сафар 6 танга аст. Ба ҷойи саворшавӣ рав; {up} дар ин ҷо бекор мекунад.',
    cancelFare:'Саворшавиро бекор кун',fareCancel:'Саворшавӣ бекор шуд. Тангаҳо назди туст.',fareNeed:'Барои ин соҳил ҷаҳиши дукарата лозим аст.',
    farePoor:'Барои ин сафари ихтиёрӣ 6 танга лозим. Роҳи поён ройгон аст.',
    farePaid:'Сафар: 6 танга. Бозгашт аз соҳили поён ройгон аст.',
    start:'Тросро суст кун',ready:'Трос омода аст. Ба тахтаи овезон баро.',
    drifting:'Қаиқ ба сӯи лентаи кабуд меравад. Аз трос ба сутуни миёна ҷаҳ.',
    catch:'Нӯги ресмонро бигир',caught:'Нӯг гирифта шуд. {up}-ро нигоҳ дор, то қаиқ назди сутун ором шавад.',
    hold:'Қаиқро нигоҳ дор',early:'Нӯги ресмон ҳанӯз назди лентаи кабуд нест.',late:'Нӯги ресмон аз лентаи кабуд гузаштааст.',needRide:'Аввал аз тахтаи овезон ба сутун ҷаҳ.',
    missed:'Нӯг аз даст рафт. Қаиқ бо троси эҳтиётӣ бармегардад.',slip:'Гиреҳ суст шуд. Аз такягоҳи наздик боз кӯшиш кун.',
    retry:'Қаиқро боз наздик кун',read:'Лентаи кабудро аз назар гузарон',
    plain:'Дар лентаи кабуд номи кӯдакест, ки падарро аз дарё интизор буд. Қаиқрон то гузаргоҳи охирин назди сутун чароғ мегузошт.',
    receipt:'Расиди соҳили пахта ба кор омад: бор солим аст. Қаиқрон лентаи кабудро на барои пул, балки барои он баст, ки кӯдак аз бозгашти падар огоҳ шавад.',
  },
  en:{
    fare:'Passing boat: 6 coins',fareReady:'The crossing costs 6 coins. Walk to boarding; {up} here cancels.',
    cancelFare:'Cancel boarding',fareCancel:'Boarding cancelled. You kept your coins.',fareNeed:'This dock needs Double Jump.',
    farePoor:'This optional boat costs 6 coins. The lower passage is free.',
    farePaid:'Passing boat: 6 coins. The lower dock is free on the way back.',
    start:'Release the cable',ready:'The cable is ready. Step onto the suspended board.',
    drifting:'The boat is drifting towards the blue ribbon. Drop from the cable onto the middle pile.',
    catch:'Take the loose end',caught:'You caught the line. Hold {up} until the boat rests beside the pile.',
    hold:'Hold the boat',early:'The loose end has not reached the ribbon yet.',late:'The loose end has passed the ribbon.',needRide:'First drop from the suspended board onto the pile.',
    missed:'The end slipped away. The boat will return on its safety line.',slip:'The knot slackened. Try again from the nearest support.',
    retry:'Let the boat approach again',read:'Inspect the blue ribbon',
    plain:'The blue ribbon bears the name of a child who waited for their father from the river. The boatman left a light at the pile until the last crossing.',
    receipt:'The cotton pier receipt was useful: the cargo is safe. The boatman tied the blue ribbon not for payment, but so the child would know their father had returned.',
  },
} as const;
