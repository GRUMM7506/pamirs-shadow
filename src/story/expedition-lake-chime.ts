export const CHIME_SPEED=4;
export const CHIME_WORDS={
  ru:{
    tune:'Повернуть трубку',test:'Проверить отклик',read:'Прочитать сигнал',
    adjusted:'Трубка повернулась в следующую выемку. Посмотри, куда направлено устье.',
    launched:'Два импульса пошли от берегов. Дождись отзыва.',
    miss:'Отклик оборвался. Поверни трубки к отметкам на воде и проверь снова.',
    interrupted:'Сигнал прерван. У пристани можно повторить.',
    matched:'Оба отзыва дошли. Сигнал с пристани принят.',
    done:'Пристань посылала этот знак перед темнотой. На другом берегу ждали ответа: не все могли вернуться домой засветло.',
  },
  tg:{
    tune:'Лӯларо гардон',test:'Акси садоро санҷ',read:'Аломатро бихон',
    adjusted:'Лӯла ба чуқурии навбатӣ гардонд. Бубин, ки даҳонаш ба куҷо равона аст.',
    launched:'Ду мавҷ аз соҳилҳо рафт. Ҷавобро интизор шав.',
    miss:'Акси садо қатъ шуд. Лӯлаҳоро ба нишонаҳои рӯи об равона кун ва боз санҷ.',
    interrupted:'Аломат қатъ шуд. Дар назди истгоҳ боз санҷидан мумкин аст.',
    matched:'Ҳар ду мавҷи ҷавоб расид. Аломати истгоҳи қаиқ қабул шуд.',
    done:'Истгоҳи қаиқ пеш аз торикӣ ин аломатро мефиристод. Дар соҳили дигар ҷавобро интизор мешуданд: на ҳама пеш аз торикӣ ба хона мерасиданд.',
  },
  en:{
    tune:'Turn the tube',test:'Test the echo',read:'Read the signal',
    adjusted:'The tube turned to its next notch. Look where its mouth points.',
    launched:'Two pulses have left the banks. Wait for the reply.',
    miss:'The echo broke off. Aim the tubes at the marks on the water and test again.',
    interrupted:'The signal was interrupted. Try again at the landing.',
    matched:'Both replies reached the landing. Signal received.',
    done:'The landing sent this signal before nightfall. Across the lake someone waited for a reply: not everyone could get home before dark.',
  },
} as const;
