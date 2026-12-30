import type { Lang } from '../game/settings';
import type { Line } from '../ui/dialog';

export const namesCopy = {
  ru: {
    cleanAsk: 'Ака, вы её опять на землю клали?',
    cleanReply: 'Синей стороной.',
    cleanClose: 'Вы с мамой сговорились. Я же с обеих сторон стираю.',
    again: 'Сестра моя… Дай ещё раз.',
    wheels: 'Я Фируза из-под колеса вытащил. Нас обоих уже давили. Я крикнул, чтоб закрыли.',
    kitchen: 'Она уже говорила вам на кухне. Вы мне ещё в чай варенья положили.',
    shoes: 'А моя сейчас туфли ищет. Слышите?',
    machine: 'Пусть больше не кладёт машинку на бок. У меня весь белый атлас был в масле.',
    canTell: 'Сама скажешь?',
    willTell: 'Про машинку скажу.',
    title: 'ИМЕНА', darya: 'Дарья', panjakent_keeper: 'Смотритель', zaynab: 'Зайнаб', robiya: 'Робия',
    orderMissing: 'За приказом вернись в Палату печатей, справа от Красильных сводов.',
    clothMissing: 'Полотно внизу в Красильных сводах. Вернись через двор и ход под воротами.',
    bothMissing: 'Нужны приказ из Палаты печатей и полотно из Красильных сводов.',
    readProof: 'Проверить свидетельства', proofTouch: 'Стик вверх: проверить записи',
    noLight: 'Нужен дар чароға из святилища', hold: 'Держи Свет ({light}) у лампы', touch: 'Держи кнопку с солнцем',
    read: 'Поговорить с Дарьей', readTouch: 'Стик вверх: говорить с Дарьей',
    opened: 'Имена проявились. Обратный люк открыт.',
    memory: 'Ака! Фируза вперёд посадили? Его же сзади укачивает!',
    behindDoor: 'Я узнаю, Зайнаб. Подожди, я сейчас.',
    herMother: 'Оча, ты дома. Это я, Дарья.',
    shade: 'Курьер, видишь полоску у двери? Заслони её.',
    covered: 'Подержи угол. Да за какой хочешь, она уже грязная.',
    alone: 'Я сама прикрою.',
    end: 'Ворота пусть будут открыты для всех. А это мамина дверь. Захочет выйти, откроет сама.',
    return: 'Ткань висит, окошко закрыто. Маму не зови, она сама выйдет, когда захочет.',
  },
  tg: {
    cleanAsk: 'Ака, боз онро рӯи замин гузоштед?',
    cleanReply: 'Тарафи кабудашро ба поён.',
    cleanClose: 'Шумо бо очам маслиҳат кардаед. Охир ман ҳар ду тарафашро мешӯям.',
    again: 'Хоҳарам… Боз як бор.',
    wheels: 'Фирӯзро аз таги чарх кашидам. Ҳар дуямонро зер мекарданд. Дод задам, ки банданд.',
    kitchen: 'Дар ошхонаатон ба шумо гуфта буд. Ба чойи ман ҳатто мураббо андохта будед.',
    shoes: 'Очаам ҳозир кафшҳояшро мекобад. Мешунавед?',
    machine: 'Дигар мошинаи дӯзандагиро паҳлу нахобонад. Ҳамаи атласи сафедам равғанӣ шуд.',
    canTell: 'Худатон мегӯед?',
    willTell: 'Дар бораи мошина мегӯям.',
    title: 'НОМҲО', darya: 'Дарё', panjakent_keeper: 'Посбон', zaynab: 'Зайнаб', robiya: 'Робия',
    orderMissing: 'Барои фармон ба Толори муҳрҳо баргард. Он аз Тоқҳои рангрезӣ ба рост аст.',
    clothMissing: 'Матоъ дар қисми поёни Тоқҳои рангрезист. Аз ҳавлӣ ва роҳи зери дарвоза баргард.',
    bothMissing: 'Фармон аз Толори муҳрҳо ва матоъ аз Тоқҳои рангрезӣ лозиманд.',
    readProof: 'Шаҳодатҳоро бисанҷ', proofTouch: 'Ба боло: навиштаҳоро бисанҷ',
    noLight: 'Нури чароғро аз маъбад бигир', hold: 'Назди чароғ Нурро ({light}) нигоҳ дор', touch: 'Тугмаи офтобро нигоҳ дор',
    read: 'Бо Дарё суҳбат кун', readTouch: 'Ба боло: бо Дарё суҳбат кун',
    opened: 'Номҳо намудор шуданд. Даричаи бозгашт кушода шуд.',
    memory: 'Ака! Фирӯзро пеш шинонданд? Охир дар қафо дилаш беҳузур мешавад!',
    behindDoor: 'Шинохтамат, Зайнаб. Сабр кун, ҳозир меоям.',
    herMother: 'Оча, шумо дар хонаед. Ин ман, Дарё.',
    shade: 'Эй қосид, рахи рӯи дарро мебинӣ? Пеши нурашро гир.',
    covered: 'Як гӯшаашро дор. Ҳар кадомашро гирӣ, фарқ надорад, аллакай чиркин аст.',
    alone: 'Худам пеши нурашро мегирам.',
    end: 'Дарвоза барои ҳама кушода монад. Ин дари очаи ман аст. Хоҳад, худаш мекушояд.',
    return: 'Матоъ овезон аст, тирезача баста. Очаро ҷеғ назан. Хоҳад, худаш мебарояд.',
  },
  en: {
    cleanAsk: 'Aka, did you put it on the ground again?',
    cleanReply: 'Blue side down.',
    cleanClose: 'You and Mum are in on it. I wash both sides, you know.',
    again: 'My sister… Let me hear her again.',
    wheels: 'I pulled Firuz out from under a wheel. We were both being crushed. I shouted for them to shut it.',
    kitchen: 'She already told you in your kitchen. You even put jam in my tea.',
    shoes: 'My mum is looking for her shoes right now. Do you hear her?',
    machine: 'Tell him not to lay the sewing machine on its side. It got oil all over my white satin last time.',
    canTell: 'Will you tell him yourself?',
    willTell: "I'll tell him about the sewing machine.",
    title: 'NAMES', darya: 'Darya', panjakent_keeper: 'Watchkeeper', zaynab: 'Zaynab', robiya: 'Robiya',
    orderMissing: 'Find the decree in the Hall of Seals, east of the Dyeing Vaults.',
    clothMissing: 'The cloth is below the Dyeing Vaults. Go back through the court and under the gate.',
    bothMissing: 'You need the decree from the Hall of Seals and the cloth from the Dyeing Vaults.',
    readProof: 'Check the evidence', proofTouch: 'Stick up: check the records',
    noLight: "You need the shrine's gift of Light", hold: 'Hold Light ({light}) by the lamp', touch: 'Hold the sun button',
    read: 'Speak to Darya', readTouch: 'Stick up: speak to Darya',
    opened: 'The names have appeared. The return hatch is open.',
    memory: 'Aka! Did they put Firuz up front? He gets carsick in the back!',
    behindDoor: "I know your voice, Zaynab. Wait, I'm coming.",
    herMother: "Ocha, you're home. It's me, Darya.",
    shade: 'Courier, see that line of light on the door? Block it.',
    covered: "Hold a corner. Any corner. It's dirty already.",
    alone: "I'll cover it myself.",
    end: "Leave the gates open to everyone. This is my mother's door. If she wants out, she'll open it herself.",
    return: "The cloth is up and the little window is shut. Don't call my mother. She'll come out when she wants to.",
  },
} as const;

type NamesLine = 'cleanAsk' | 'cleanReply' | 'cleanClose' | 'memory' | 'behindDoor' | 'herMother' |
  'again' | 'shade' | 'covered' | 'alone' | 'wheels' | 'kitchen' | 'shoes' | 'machine' |
  'canTell' | 'willTell' | 'end' | 'return';

export function namesLines(lang: Lang, ...keys: NamesLine[]): Line[] {
  const c = namesCopy[lang];
  return keys.map(key => {
    const who = key === 'memory' ? 'zaynab'
      : key === 'behindDoor' || key === 'machine' || key === 'willTell' ? 'robiya'
        : key === 'cleanReply' || key === 'again' || key === 'wheels' ? 'panjakent_keeper' : 'darya';
    // Robiya stays behind her own door. Dialogue must not expose a portrait.
    return { who, speakerName: c[who], text: c[key], silent: who === 'zaynab' || who === 'robiya' };
  });
}
