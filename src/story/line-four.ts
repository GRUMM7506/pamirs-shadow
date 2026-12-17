import type { SaveData } from '../game/save';

type Exchange = [speaker: 'seda' | 'hero' | 'signmaker', ru: string, tg: string, en: string][];
const story = {
  desk: [
    [
      'seda',
      'На четвёртой два звонка. Потом тишина. Ты на крыше трубку брал?',
      'Аз хати чорум ду бор занг заданд. Баъд хомӯшӣ. Дар бом ту гӯширо бардоштӣ?',
      'Two rings on line four. Then silence. Was that you who picked up on the roof?',
    ],
    [
      'hero',
      'Да. Я спросил, где он. В ответ два раза стукнули. Дай мне послушать на коммутаторе.',
      'Ҳа. Пурсидам, ки ӯ куҷост. Дар ҷавоб ду бор тақ-тақ карданд. Бимон аз коммутатор гӯш кунам.',
      'Yes. I asked where he was. Two knocks, that was all. Let me listen at the switchboard.',
    ],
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
      'Слышу. Подойду к твоему окну.',
      'Мешунавам. Назди тирезаат меоям.',
      'I can. I’ll come round to your window.',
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
      'Четвёртая впервые за ночь молчит. Почему ты всё ещё у аппарата?',
      'Хати чорум бори аввал имшаб хомӯш аст. Чаро ҳанӯз назди дастгоҳӣ?',
      'Line four is quiet for the first time tonight. Why are you still here?',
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
      'Это мастер вывесок. Руки заняты, он каблуком по трубе бьёт. А у меня в журнале уже стоит «не найден».',
      'Ин устои лавҳаҳост. Дастҳояш банд, бо пошна ба қубур мезанад. Дар дафтари ман аллакай «ёфт нашуд» навиштаанд.',
      'It’s the sign maker. His hands are full. He’s knocking on the pipe with his heel. The log already says “not found”.',
    ],
    [
      'hero',
      'Дай трубку. Слышите меня? Я спущусь к вам. Пока я иду, держите пружину.',
      'Гӯширо деҳ. Маро мешунавед? Наздатон мефароям. То расиданам пружинаро нигоҳ доред.',
      'Give me the phone. Can you hear me? I’m coming down. Hold that spring until I get there.',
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
      'Тяга на упоре. Отпускайте по одному.',
      'Фишанг маҳкам аст. Як-як сар диҳед.',
      'The crank is locked. Let go one finger at a time.',
    ],
    [
      'signmaker',
      'Уф… На площади вывески друг за друга зацепились. Если услышишь мой стук оттуда, это уже они.',
      'Уф… Дар майдон лавҳаҳо ба ҳам печиданд. Агар аз он ҷо тақ-тақи маро шунавӣ, ин кори онҳост.',
      'Whew… The signs in the square have tangled together. If you hear my knocking down there, that’s them.',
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
  if (flags['boss:serpent']) return 'square';
  if (flags.c_caller_met) return 'safe';
  if (flags.c_dispatch_done) return 'held';
  return flags.c_dispatch_called ? 'pickedUp' : 'desk';
}
