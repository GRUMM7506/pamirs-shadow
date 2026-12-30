import { npcPlace } from '../game/lore';
import type { SaveData } from '../game/save';
import { getLang } from '../ui/i18n';

type Words = [ru: string, tg: string, en: string];
export function local(...words: Words) {
  const lang = getLang();
  return words[lang === 'tg' ? 1 : lang === 'en' ? 2 : 0];
}

// The hatch and the archive can be reached in either order.
const stops: [string, string, ...Words][] = [
  ['c_rating_start', 'c_night_yard', 'Из метро спустись к фонарщикам. В Ночном дворе звучит вызов терминала 04.',
    'Аз метро ба назди чароғбонҳо фаро. Терминали 04 дар ҳавлии шабона занг мезанад.', 'Descend from the metro. Follow the call from terminal 04 to the Night Yard.'],
  ['c_rating_report', 'c_rating_scan', 'Спустись под терминал. Сверь ленту у турникета.',
    'Аз зери терминал фаро. Наворро дар даромадгоҳ санҷ.', 'Climb down beneath the terminal. Check the turnstile tape.'],
  ['c_rating_gate', 'c_rating_ramp', 'Под турникетом перелети к рычагу между провалами.',
    'Аз зери даромадгоҳ ба фишанги байни ду чоҳ ҷаҳ.', 'Below the turnstile, dash to the lever between the pits.'],
  ['c_rating_wheel', 'c_rating_ramp', 'За второй ямой поверни колесо под аркой.',
    'Пас аз чоҳи дуюм чархи зери тоқро тоб деҳ.', 'Cross the second pit and turn the wheel under the arch.'],
  ['c_service_bridge_hatch', 'c_service_bridge', 'Поднимись на мост. На дальнем конце открой люк.',
    'Ба пул баро ва дар канори дур сарпӯшро кушо.', 'Climb to the bridge. Release the hatch at its far end.'],
  ['c_address_return', 'c_address_storehouse', 'Верни карточку внизу на складе под двором фонарщиков.',
    'Кортро ба анбори зери ҳавлии чароғбонҳо баргардон.', 'Return the card beneath the lamplighters’ yard.'],
];

export function addressRoute(s: SaveData, complete: (v:unknown)=>boolean = Boolean) {
  const missing = stops.filter(([flag]) => !complete(s.flags[flag]));
  const next = missing[0];
  return {
    step: stops.length - missing.length, total: stops.length,
    room: next?.[1] ?? null,
    text: next ? local(next[2], next[3], next[4]) : local(
      'На четвёртой линии снова отвечают. В доме № 4 горит свет.',
      'Хати чорум боз ҷавоб медиҳад. Дар хонаи 4 чароғ фурӯзон аст.',
      'Line four answers again. The lights are on at number four.'),
  };
}

export function addressExchange(flag: string, s: SaveData) {
  if (!stops.some(([key]) => key === flag)) return;
  const lines = [];
  if (flag === 'c_rating_start') {
    lines.push(
      { who: 'rafik', text: local('Наконец-то! Из ночного ящика вернулись шесть писем. На всех одна пометка. «Дома нет».',
        'Ниҳоят! Аз қуттии шабона шаш нома баргашт. Ҳамаро бо як қайд баргардонданд. «Хона нест».',
        'Finally! Six letters from the night box. All six came back stamped “No such house”.') },
      { who: 'hero', text: local('Четвёртый дом? Я у его двери. Кто-то изнутри придерживает ручку.',
        'Хонаи чорум? Ман назди дараш ҳастам. Касе дастакро аз дарун доштааст.',
        'Number four? I’m at the door. Someone’s holding the handle from inside.') },
      { who: 'rafik', text: local('Дверь всё держат? Значит, ждут. Я останусь у ящика. Спустись через люк и проверь ленту у турникета.',
        'Дарро ҳанӯз доштаанд? Пас касеро интизоранд. Ман назди қуттии нома мемонам. Аз дарича фаро ва навори назди турникетро бин.',
        'Still holding the door? They must be waiting for someone. I’ll stay by the mailbox. Go down through the hatch and check the tape at the turnstile.') },
    );
  } else if (flag === 'c_rating_report') {
    lines.push({ who: 'hero', text: local('«Обход окончен». Завтрашним числом. Рафик, они уже решили, что завтра ты никого не застанешь.',
      '«Гардиш анҷом ёфт». Бо санаи фардо. Рафиқ, онҳо аллакай навиштаанд, ки фардо касеро намеёбӣ.',
      '“Round complete.” Dated tomorrow. Rafik, they’ve already decided nobody will be home.') });
  } else if (flag === 'c_address_return' && addressRoute(s).room) {
    lines.push({ who: 'hero', text: local('Карточка вошла в паз. Четвёрка на ней выведена той же краской, что и буквы мастера.',
      'Корт ба ҷояш даромад. Рақами чор бо ранги ҳарфҳои усто навишта шудааст.',
      'The card fits. The four is painted in the same ink as the sign maker’s letters.') });
  }
  if (!addressRoute(s).room) {
    lines.push(
      { who: 'rafik', text: local('Слышишь, как шуршит? Это я конверты по одному в щель просовываю. С той стороны их сразу берут.',
        'Хиширросро мешунавӣ? Лифофаҳоро як-як мегузаронам. Аз он тараф зуд мегиранд.',
        'Hear that rustle? I’m feeding the envelopes through one by one. Someone takes each one right away.') },
      { who: 'hero', text: local('Погоди. Шестое оставь у себя. Твоё имя на обороте.',
        'Ист. Шашумашро ба худат гир. Дар пушташ номи туст.',
        'Wait. Keep the sixth. Your name’s on the back.') },
      { who: 'rafik', text: local('А я всё думал, зачем они держат дверь… Скажи Седе, я сегодня пешком домой.',
        'Ман фикр мекардам, чаро дарро доштаанд… Ба Седа бигӯ, имрӯз пиёда ба хона меравам.',
        'I wondered why they were holding the door… Tell Seda I’m walking home tonight.') },
    );
  }
  return lines;
}

export function firstBusRoute(s: SaveData) {
  const f = s.flags;
  const stops = [
    ['talk:line4:walk', 'c_dispatch_room', local('Передай Седе за чайханой, что Рафик пошёл пешком.',
      'Ба Седа паси чойхона бигӯ, ки Рафиқ пиёда рафт.', 'Tell Seda behind the teahouse that Rafik walked home.')],
    ['c_manizha_printed', 'c_antenna', local('Из Святилища иди налево. Сними оттиск на дальнем карнизе Телебашни.',
      'Аз зиёратгоҳ ба чап рав. Дар бурҷи телевизион аз дастгоҳ нусха бигир.', 'Go left from the shrine. Use the press on the far ledge of the TV tower.')],
    ['talk:line4:firstBus', 'c_dispatch_room', local('Покажи Седе нижнюю копию с Телебашни.',
      'Нусхаи дуюмро ба Седа нишон деҳ.', 'Show Seda the carbon copy from the tower.')],
    ['talk:expedition:fare', npcPlace(s,'bobo')?.room??'c_teahouse', npcPlace(s,'bobo')?.room==='h_gate'?local(
      'Спроси Сафара у Ворот Хисора про окно «Сомона».',
      'Аз Сафар назди Дарвозаи Ҳисор дар бораи тирезаи «Сомон» пурс.',
      'Ask Safar at Hisor Gate about the window at Somon.'):local('Спроси Сафара, что видно из окна «Сомона».',
      'Аз Сафар пурс, ки аз тирезаи «Сомон» чӣ намоён аст.', 'Ask Safar what he can see from the window at Somon.')],
  ];
  const missing = stops.filter(([key]) => !f[key]);
  return {
    step: stops.length - missing.length, total: stops.length,
    room: missing[0]?.[1] ?? null,
    text: missing[0]?.[2] ?? local('Из окна «Сомона» виден фонарь у остановки. Манижа садится здесь.',
      'Аз тирезаи «Сомон» чароғи истгоҳ намоён аст. Манижа аз ҳамин ҷо савор мешавад.',
      'The stop lamp is visible from Somon. This is where Manizha boards.'),
  };
}
