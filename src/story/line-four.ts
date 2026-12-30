import type { SaveData } from '../game/save';

type Exchange = [speaker: 'seda' | 'hero' | 'signmaker', ru: string, tg: string, en: string][];
const story = {
  desk: [
    ['seda', 'Это ты ответил у терминала 04 на крыше? У меня тот вызов уже закрыт.',
      'Дар бом ту назди терминали 04 ҷавоб додӣ? Ин зангро аллакай бастаанд.',
      'Did you answer at terminal 04 on the roof? That call’s already been closed.'],
    ['hero', 'У него ставню заклинило. Я спросил, где он, а в трубке затрещало. Адреса я так и не услышал.',
      'Даричааш дармондааст. Пурсидам, ки куҷост. Аз гӯшак хиширрос омад. Суроғаашро нашунидам.',
      'His shutter’s stuck. I asked where he was, but all I got was static. I never heard the address.'],
    ['seda', 'Связь на крыше оборвалась, но номер линии остался на щите. Включи коммутатор: найду, откуда звонили, и вызову тебя на нижний терминал 04.',
      'Дар бом алоқа канда шуд, вале рақами хат дар лавҳа монд. Коммутаторро пайваст кун: мефаҳмам, ки аз куҷо занг заданд, ва ба терминали 04 дар поён занг мезанам.',
      'The line dropped up on the roof, but its number is still on my board. Connect the switchboard. I’ll trace the call and ring terminal 04 downstairs.'],
    ['hero', 'Держи. Я ему обещал, что приду.',
      'Нигоҳ дор. Ба ӯ ваъда додам, ки меоям.', 'Hold it. I promised him I’d come.'],
  ],
  walk: [
    ['hero', 'Рафик просил передать, что пойдёт домой пешком.',
      'Рафиқ гуфт, ки пиёда ба хона меравад.', 'Rafik says he’s walking home.'],
    ['seda', 'Тогда вычёркиваю его из утреннего рейса. Странно. Ещё одно место занято, а строчка пустая.',
      'Пас номашро аз рӯйхати мусофирони саҳар мегирам. Аҷиб. Боз як ҷой банд асту сатр холӣ.',
      'I’ll take him off the morning bus. Odd. Another seat is taken, but the line is blank.'],
    ['hero', 'На Площади под рекламой было имя. Манижа.',
      'Дар Майдон зери эълон номе буд. Манижа.', 'There was a name under the ad in the Square. Manizha.'],
    ['seda', 'На Телебашне слева стоит старый станок. Он продавит и нижний лист. Принеси мне оттиск.',
      'Дар тарафи чапи бурҷи телевизион дастгоҳи кӯҳна ҳаст. Нақш ба варақи поён ҳам мегузарад. Онро биёр.',
      'There’s an old press on the left in the TV tower. It marks the sheet underneath too. Bring me the print.'],
  ],
  printed: [
    ['hero', 'Рафик пошёл домой пешком. А я на Телебашне нашёл ленту с именем Манижи.',
      'Рафиқ пиёда ба хона рафт. Ман дар бурҷи телевизион навореро бо номи Манижа ёфтам.',
      'Rafik walked home. I found a strip with Manizha’s name at the TV tower.'],
    ['seda', 'Дай сюда. На просвет видишь? Снизу ещё один лист прилип.',
      'Ба ман деҳ. Ба рӯшноӣ нигоҳ кун. Аз таг боз як варақ часпидааст.',
      'Let me see. Hold it up to the light. There’s a second sheet stuck underneath.'],
  ],
  firstBus: [
    ['hero', 'Вот лента. «Манижа. Первый рейс». А внизу карандашом…',
      'Ана навор. «Манижа. Сафари аввал». Поён бо қалам…',
      'Here’s the strip. “Manizha. First bus.” And in pencil underneath…'],
    ['seda', '«У фонаря открой, даже если там никого». Почерк Насибы. Она водит этот автобус.',
      '«Назди чароғ дарро кушо, ҳатто агар касе набошад». Хати Насиба аст. Ӯ ронандаи автобус аст.',
      '“Open the doors at the lamp, even if nobody’s there.” Nasiba’s handwriting. She drives that bus.'],
    ['hero', 'Зачем ей записывать собственную остановку?',
      'Чаро истгоҳи худашро навиштааст?', 'Why write down her own stop?'],
    ['seda', 'Вчера я бы тоже сказала, что помню каждый звонок. Покажи ленту Сафару. Из его окна видно фонарь.',
      'Дирӯз ман ҳам мегуфтам, ки ҳар зангро дар ёд дорам. Наворро ба Сафар нишон деҳ. Аз тирезааш чароғ намоён аст.',
      'Yesterday I’d have sworn I remembered every call. Show Safar the strip. He can see the lamp from his window.'],
  ],
  pickedUp: [
    [
      'seda',
      'Держу четвёртую. Слышишь, как он дышит?',
      'Хати чорумро нигоҳ медорам. Нафасашро мешунавӣ?',
      'I’m holding line four. Can you hear him breathing?',
    ],
    [
      'hero',
      'Слышу. Отвечу у терминала внизу.',
      'Мешунавам. Дар поён назди терминал ҷавоб медиҳам.',
      'I can. I’ll answer at the terminal downstairs.',
    ],
  ],
  held: [
    [
      'seda',
      'В будке всё ещё стучат. Я оставила свет над наружной тягой.',
      'Дар дӯконача ҳанӯз тақ-тақ мекунанд. Болои фишанг чароғро даргирондам.',
      'Still knocking in the booth. I left the light on over the crank.',
    ],
    [
      'hero',
      'Вижу. Подниму ставню снаружи.',
      'Мебинам. Даричаро аз берун мебардорам.',
      'I see it. I’ll lift the shutter from outside.',
    ],
  ],
  safe: [
    [
      'seda',
      'Мастер у лестницы. Сам позвонил и попросил снять вызов.',
      'Усто назди зина аст. Худаш занг зад, гуфт, ки дигар ёрӣ лозим нест.',
      'He’s by the stairs. He called to say he’s safe.',
    ],
    [
      'hero',
      'Вот теперь можно. Я спущусь под чайхану.',
      'Акнун мешавад. Ман ба зери чойхона мефароям.',
      'Now we can close the call. I’ll head below the teahouse.',
    ],
  ],
  square: [
    [
      'seda',
      'Четвёртая впервые за ночь молчит. Почему ты всё ещё у терминала?',
      'Хати чорум бори аввал имшаб хомӯш аст. Чаро ҳанӯз назди терминалӣ?',
      'Line four is quiet for the first time tonight. Why are you still at the terminal?',
    ],
    [
      'hero',
      'На стекле осталось имя. Манижа. Запиши, пожалуйста.',
      'Дар шиша номе монд. Манижа. Лутфан, навис.',
      'There was a name on the glass. Manizha. Write it down, please.',
    ],
  ],
  window: [
    [
      'seda',
      'Алло, это Седа. Нашла его! Мастер вывесок бьёт каблуком по трубе. А у меня в журнале уже стоит «не найден».',
      'Ало, ман Седа. Ёфтам! Устои лавҳаҳо бо пошна ба қубур мезанад. Дар дафтари ман аллакай «ёфт нашуд» навиштаанд.',
      'Seda here. I found the sign maker. He’s knocking on the pipe with his heel. The log already says “not found”.',
    ],
    [
      'hero',
      'Соедини нас. Слышите меня? Держите ставню, я спускаюсь. Запущу привод снаружи.',
      'Моро пайваст кун. Маро мешунавед? Пардаро нигоҳ доред, ман мефароям. Муҳаррикро аз берун ба кор меандозам.',
      'Put me through. Can you hear me? Hold the shutter. I’m coming down to restart the motor from outside.',
    ],
    [
      'seda',
      'Дважды стукнул. Я запишу время. Распишется сам, когда выйдет.',
      'Ду бор тақ-тақ кард. Вақтро менависам. Вақте барояд, худаш имзо мекунад.',
      'Two knocks. I’ll put down the time. He can sign when he gets out.',
    ],
  ],
  tap: [
    ['hero', 'Если слышите, стукните!', 'Агар мешунавед, тақ-тақ кунед!', 'Knock if you can hear me!'],
    ['signmaker', 'Подожди. Ногу переставлю.', 'Ист. Поямро дигар кунам.', 'Wait. Let me shift my foot.'],
  ],
  booth: [
    [
      'signmaker',
      'Подержи ещё чуть-чуть. Пальцы не разгибаются.',
      'Каме дигар нигоҳ дор. Ангуштонам рост намешаванд.',
      'Hold it a little longer. I can’t straighten my fingers.',
    ],
    [
      'hero',
      'Привод держит ставню. Отпускайте по одному.',
      'Муҳаррик пардаро нигоҳ медорад. Як-як сар диҳед.',
      'The motor is holding the shutter. Let go one finger at a time.',
    ],
    [
      'signmaker',
      'Ты и правда пришёл… На площади вывески друг за друга зацепились. Если услышишь мой стук оттуда, это уже они.',
      'Ту дар ҳақиқат омадӣ… Дар майдон лавҳаҳо ба ҳам печиданд. Агар аз он ҷо тақ-тақи маро шунавӣ, ин кори онҳост.',
      'You really came… The signs in the square have tangled together. If you hear my knocking down there, that’s them.',
    ],
    [
      'hero',
      'Седа, он вышел. Оставь свет у лестницы. Он сам дойдёт.',
      'Седа, ӯ баромад. Чароғи назди зинаро хомӯш накун. Худаш мерасад.',
      'Seda, he’s out. Leave the stair light on. He can walk from here.',
    ],
  ],
} satisfies Record<string, Exchange>;

export function lineFour(scene: keyof typeof story, lang: string) {
  const column = lang === 'tg' ? 2 : lang === 'en' ? 3 : 1;
  return story[scene].map((row) => ({ who: row[0], text: row[column] }));
}

export function deskScene(flags: SaveData['flags']) {
  if (flags.c_house_lit && flags['talk:q_let_bobo']) {
    if (!flags.c_manizha_printed) return 'walk';
    return flags['talk:line4:walk'] ? 'firstBus' : 'printed';
  }
  if (flags['boss:serpent']) return 'square';
  if (flags.c_caller_met) return 'safe';
  if (flags.c_dispatch_done) return 'held';
  return flags.c_dispatch_called ? 'pickedUp' : 'desk';
}
