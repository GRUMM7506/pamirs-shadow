import type { SaveData } from '../game/save';
import type { Lang } from '../game/settings';
import type { Line } from '../ui/dialog';
import { THRESHOLD } from '../world/panjakent-threshold';
import { local } from './lost-address';
import { courtLetterResolved } from './expedition-court';
import { templeLampSolved } from './expedition-temple';
import { SOGD_DAYLIGHT, SOGD_RAIL, SOGD_SHUTTERS } from '../world/sogd-shutters';
import { marketMeasureStage, SOGD_MARKET } from './expedition-market';
import { CRYPT, cryptLampCount, cryptLampsSolved } from '../world/crypt-lamps';
import { BRONZE_ROOM, bronzeAlreadyWon, bronzeWestReady, CISTERN_ROOM, CLOTH_ROOM, EDICT_ROOM, GATE_INSIDE_ROOM, NAMES_ROOM, RUIN_DROP_ROOM, WEST_GATE_ROOM } from '../world/bronze-route';
import { SOGD_EDICT } from '../world/sogd-edict';
import { SOGD_CLOTH } from '../world/sogd-cloth';
import { WING_SHRINE_ROOM } from '../world/wing-shrine';
import { FANN_MAZE_ROOM } from '../world/fann-maze';
import { FANN_ROOTS_ROOM } from '../world/fann-roots';
import { FANN_ASCENT_ROOM } from '../world/fann-ascent';
import { FANN_DRAIN_ROOM } from '../world/fann-drain';
import { FANN_SIPHON_ROOM, siphonUnlocked } from '../world/fann-siphon';
import { FANN_BELLOWS_ROOM } from '../world/fann-bellows';
import { FANN_DARK_ROOM, darkWon } from '../world/fann-dark';
import { FANN_WELL_ROOM, hasFannPassage } from '../world/fann-well';
import { FANN_ECHO_ROOM, FANN_ECHO_FLAG } from '../world/fann-echo';
import { FANN_GALLERY_ROOM } from '../world/fann-gallery';
import { CRYSTAL_ROOM } from '../world/crystal-route';
import { CAVE_MOUTH_ROOM } from '../world/cave-mouth';
import { namesCopy } from './expedition-names';
import { namesMissing, publicNames } from '../world/sogd-names';
import { SOGD_PUBLIC } from '../world/sogd-evacuation';

export const THRESHOLD_KEEPER = 'panjakent_keeper';
const roles = [
  THRESHOLD_KEEPER, THRESHOLD_KEEPER, 'hero', THRESHOLD_KEEPER, 'hero',
] as const;

const scenes = {
  ru: [
    'Писарь считал только тех, кто уже вышел. Поэтому на табличке у башни и написали: «Покинут без потерь».',
    'Моя сестра осталась внутри. Я стоял вот здесь и ждал отметки, вместо того чтобы открыть дверь.',
    'А теперь её можно открыть изнутри?',
    'Я переставил петли. Сейчас закреплю защёлку, чтобы створку не закусило.',
    'Оставь открытой. Если там ещё кто-то есть, пусть выйдет сам.',
  ],
  tg: [
    'Мирзо танҳо онҳоеро мешумурд, ки берун баромада буданд. Барои ҳамин назди бурҷ навиштанд: «Бе талафот тарк шуд».',
    'Хоҳарам дарун монд. Ман ҳамин ҷо ба ҷойи кушодани дар мунтазири аломати мирзо истодам.',
    'Акнун дарро аз дарун кушодан мумкин?',
    'Ман ҳалқаҳои дарро кӯчондам. Ҳоло маҳкамкунакро устувор мекунам, то дар банд намонад.',
    'Кушода мон. Агар дарун боз касе бошад, бигзор худаш барояд.',
  ],
  en: [
    'The clerk only counted the people who got out. That is why the sign by the tower says “Abandoned without loss.”',
    'My sister was still inside. I stood right here waiting for the clerk’s mark instead of opening the door.',
    'Can someone open it from the inside now?',
    'I moved the hinges. I’ll set the catch so the door won’t jam.',
    'Leave it open. If anyone is still in there, let them walk out on their own.',
  ],
} as const;

export function thresholdWitnessLines(lang: Lang): Line[] {
  return scenes[lang].map((text, i) => {
    const who = roles[i]!;
    return { who, text, speakerName: who === 'hero' ? thresholdWords[lang].courier : thresholdWords[lang].keeper };
  });
}

export const thresholdWords = {
  ru: {
    keeper: 'Смотритель', courier: 'Курьер', lift: 'Створка поднялась. Теперь поговори со смотрителем у двери.',
    before: 'Встань на медную педаль и стой, пока створка не поднимется.',
    finish: 'Защёлка закреплена. Верхняя решётка к Колокольне открыта.',
    hallFinish: 'Защёлка закреплена. К колоннам — вниз, к Колокольне — через верхнюю решётку.',
    courtFinish: 'Защёлка закреплена. Внизу открыты ходы в Колонный зал и жилой Двор.',
    hold: 'СТОЙ НА ПЕДАЛИ', latch: 'НЕ ЗАКРЫВАТЬ', talk: 'Поговорить со смотрителем',
  },
  tg: {
    keeper: 'Посбон', courier: 'Паёмрасон', lift: 'Дар боло рафт. Акнун назди дар бо посбон суҳбат кун.',
    before: 'Рӯи педали мисин ист, то дар боло равад.',
    finish: 'Маҳкамкунак устувор шуд. Панҷараи боло ба Зангхона боз аст.',
    hallFinish: 'Маҳкамкунак устувор шуд. Ба сутунҳо поён, ба Зангхона аз панҷараи боло рав.',
    courtFinish: 'Маҳкамкунак устувор шуд. Роҳҳои поён ба толор ва ҳавлии истиқоматӣ бозанд.',
    hold: 'РӮИ ПЕДАЛ ИСТ', latch: 'НАБАНДЕД', talk: 'Бо посбон суҳбат кун',
  },
  en: {
    keeper: 'Watchkeeper', courier: 'Courier', lift: 'The door is up. Speak to the watchkeeper by the door.',
    before: 'Stand on the copper pedal until the door rises.',
    finish: 'The catch is set. The upper grate to the Bell Chamber is open.',
    hallFinish: 'The catch is set. Go down to the pillars, or take the upper grate back to the Bell Chamber.',
    courtFinish: 'The catch is set. The lower ways to the Pillared Hall and the living court are open.',
    hold: 'STAND ON THE PEDAL', latch: 'LEAVE OPEN', talk: 'Speak to the watchkeeper',
  },
} as const;

const yardGoal = (room: string, ru: string, tg: string, en: string) =>
  ({ zone: 'ruins' as const, room, text: local(ru, tg, en) });

export function expeditionThresholdGoal(s: SaveData, room: string | undefined, yardBuilt: boolean, hallBuilt: boolean, shrineBuilt = false, courtBuilt = false, templeBuilt = false, railBuilt = false, daylightBuilt = false, marketBuilt = false, cryptBuilt = false, bronzeBuilt = false, ruinDropBuilt = false, edictBuilt = false, clothBuilt = false, westGateBuilt = false, gateInsideBuilt = false, cisternBuilt = false, namesBuilt = false, mouthBuilt = false, crystalBuilt = false, wingsBuilt = false, mazeBuilt = false, rootsBuilt = false, ascentBuilt = false, galleryBuilt = false, echoBuilt = false, wellBuilt = false, darkBuilt = false, drainBuilt = false, siphonBuilt = false, bellowsBuilt = false) {
  if (!yardBuilt) return null;
  const f = s.flags;
  const won = (f['boss:nahang'] ?? 0) > 0 || s.bosses.includes('nahang');
  const witnessed = (f[THRESHOLD.witnessed] ?? 0) > 0;
  const edictOpen = (f[SOGD_EDICT.flag] ?? 0) > 0;
  const clothOpen = (f[SOGD_CLOTH.flag] ?? 0) > 0;
  const siphonOpen = siphonBuilt && siphonUnlocked(s);
  if (bellowsBuilt && room === FANN_BELLOWS_ROOM) return {zone:'caves' as const,room:FANN_SIPHON_ROOM,text:local(
    'Ударь вниз по левой мембране и с отскока по правой. Если сорвёшься, снизу ловит сетка. В Сифон можно уйти направо.',
    'Ба мембранаи чап аз боло зарба зан ва аз ҷаҳиш ба росташ. Тур туро медорад. Сифон дар тарафи рост аст.',
    'Strike down on the left membrane, then bounce onto the right. The net catches a miss. The Siphon is to the right.')};
  if (bellowsBuilt && siphonOpen && room === FANN_SIPHON_ROOM && !s.visited.includes(FANN_BELLOWS_ROOM))
    return {zone:'caves' as const,room:FANN_BELLOWS_ROOM,text:local(
      'Пережди встречную струю на сухом клюве. За отметкой уровня воды слева сухая выработка ведёт к Мехам.',
      'Дар минқори хушк гузаштани ҷараёни муқобилро интизор шав. Паси аломати сатҳи об роҳи хушки чап ба Насос меравад.',
      'Wait for the opposing flow on the dry beak. Past the water-level mark, the dry passage left leads to the Bellows.')};
  if (siphonBuilt && room === FANN_SIPHON_ROOM) return {zone:'caves' as const,room:FANN_DRAIN_ROOM,text:local(
    'У сухого клюва дождись попутной струи. Обратно в Отвод — двойным прыжком в люк над правыми настилами.',
    'Назди минқори хушк ҷараёни ҳамсамтро интизор шав. Ба Шохоб аз даричаи болои тахтаҳои рост бо ду ҷаҳиш баргард.',
    'Wait for the flow at the dry beak. To return to the Drain, double-jump into the hatch above the right platforms.')};
  if (drainBuilt && room === FANN_DRAIN_ROOM) {
    if (siphonOpen) return {zone:'caves' as const,room:FANN_SIPHON_ROOM,text:local(
      'Проплыви под каменным ребром вправо. За сухой скамьёй спускайся по шахте к нижнему люку.',
      'Аз зери теғи санг ба рост шино кун. Паси хараки хушк аз нақб ба даричаи поён фуро.',
      'Swim right beneath the rock lip. Past the dry bench, take the shaft to the lower hatch.')};
    if (!s.abilities.includes('swim')) return {zone:'caves' as const,room:FANN_WELL_ROOM,text:local(
      'Глубже нужен дар пловца. Сухой путь назад к Колодцу ведёт по настилам наверх.',
      'Барои оби чуқур ҳунари шиновар лозим аст. Аз тахтаҳои боло ба Чоҳ баргард.',
      'Deep water needs the swimming gift. The dry boards lead back up to the Well.')};
    return {zone:'caves' as const,room:FANN_WELL_ROOM,text:local(
      'Под каменным ребром справа есть воздух. Оба дальних хода пока под камнем; назад плыви под тем же ребром.',
      'Аз паси теғи санг дар рост ҳаво ҳаст. Роҳҳои дур маҳкаманд; аз зери ҳамон санг баргард.',
      'There is air past the rock lip on the right. Stone seals both far passages; swim back under the same lip.')};
  }
  if (darkBuilt && room === FANN_DARK_ROOM) {
    if (darkWon(f,s.bosses)) return {zone:'caves' as const,room:FANN_ROOTS_ROOM,text:local(
      'Вернись налево в Корни гор. На сухой галерее снова слышен отзвук.',
      'Ба чап, ба Решаҳои кӯҳ баргард. Дар гузаргоҳи хушк боз акси садо меояд.',
      'Return left to Mountain Roots. The dry gallery carries an echo again.')};
    return {zone:'caves' as const,room:FANN_DARK_ROOM,text:local(
      'За меткой на полу начнётся бой. До неё можно уйти налево; удар по кристаллу вернёт Свет.',
      'Паси нишонаи фарш ҷанг сар мешавад. То нишона ба чап баргард; зарба ба булӯр нур медиҳад.',
      'The fight starts past the floor mark. Before it you can leave to the left; strike the crystal to regain Light.')};
  }
  if (wellBuilt && room === FANN_WELL_ROOM) {
    if (!publicNames(f)) return yardGoal(NAMES_ROOM,
      'Сперва нужно огласить имена в Зале.',
      'Аввал номҳоро дар Толор бихон.',
      'Read the names aloud in the Hall first.');
    if (!hasFannPassage(f, s.bosses)) return { zone: 'caves' as const, room: FANN_ECHO_ROOM, text: local(
      'Отзвук ещё не дошёл до Колодца. Вернись к резонатору.',
      'Акси садо ҳанӯз ба Чоҳ нарасидааст. Ба резонатор баргард.',
      'The echo has not reached the Well yet. Return to the resonator.') };
    if (siphonOpen && drainBuilt) return {zone:'caves' as const,room:FANN_DRAIN_ROOM,text:local(
      'В Отвод ведёт люк внизу Колодца. К сломанному трапу по-прежнему можно подняться справа.',
      'Даричаи поёни Чоҳ ба Шохоб мебарад. Аз рост ҳанӯз ба нардбони шикаста баромадан мумкин.',
      'The hatch at the bottom of the Well leads to the Drain. The right climb still leads to the broken ladder.')};
    return { zone: 'caves' as const, room: FANN_ASCENT_ROOM, text: local(
      'К сломанному трапу ведёт подъём справа. Западный ход возвращает в Камеру отзвука.',
      'Аз роҳи рост ба нардбони шикаста боло баро. Роҳи ғарбӣ ба Ҳуҷраи акси садо бармегардад.',
      'Climb on the right to the broken ladder. The west passage returns to the Echo Chamber.') };
  }
  if (echoBuilt && room === FANN_ECHO_ROOM) {
    if (!publicNames(f)) return yardGoal(NAMES_ROOM,
      'Сперва нужно огласить имена в Зале.',
      'Аввал номҳоро дар Толор бихон.',
      'Read the names aloud in the Hall first.');
    if (wellBuilt && hasFannPassage(f, s.bosses)) return { zone: 'caves' as const, room: FANN_WELL_ROOM, text: local(
      'За решёткой направо Колодец ответа. Через него можно вернуться к сломанному трапу.',
      'Паси панҷара, аз рост, Чоҳи ҷавоб аст. Аз он ба нардбони шикаста баргаштан мумкин.',
      'The Answer Well is right past the grille. It leads back to the broken ladder.') };
    if ((f[FANN_ECHO_FLAG] ?? 0) > 0) return { zone: 'caves' as const, room: FANN_ECHO_ROOM, text: local(
      'Свет показал следы. Дальний ход пока за камнем; в Галерею ведут настилы слева.',
      'Нур изҳоро намоён кард. Роҳи дур ҳанӯз паси санг аст; аз тахтаҳои чап ба Нигористон баргард.',
      'Light revealed the tracks. Rock still blocks the far passage; take the boards left back to the Gallery.') };
    return { zone: 'caves' as const, room: FANN_ECHO_ROOM, text: local(
      'У резонатора вспомни три отзвука Галереи. Поворот меняет, кому дойдёт свет, а не его силу.',
      'Назди резонатор се акси садои Нигористонро ба ёд ор. Бо гардондан нур ба каси дигар мерасад, на қавитар мешавад.',
      "Recall the Gallery's three echoes. Turning the dial changes who receives the light, not its strength.") };
  }
  if (galleryBuilt && room === FANN_GALLERY_ROOM) {
    if (!publicNames(f)) return yardGoal(NAMES_ROOM,
      'Сперва нужно огласить имена в Зале.',
      'Аввал номҳоро дар Толор бихон.',
      'Read the names aloud in the Hall first.');
    if (echoBuilt && !hasFannPassage(f, s.bosses))
      return { zone: 'caves' as const, room: FANN_ECHO_ROOM, text: local(
        'Прислушайся у фонаря, двери и верстака. В Камеру отзвука ведёт нижний люк левее верстака.',
        'Назди чароғ, дар ва миз гӯш кун. Даричаи поён аз чапи миз ба Ҳуҷраи акси садо мебарад.',
        'Listen by the lamp, the door and the bench. The hatch left of the bench leads to the Echo Chamber.') };
    return { zone: 'caves' as const, room: FANN_GALLERY_ROOM, text: local(
      'Прислушайся у фонаря, у двери и у верстака внизу. Назад в Шахту ведёт сухой проход справа.',
      'Назди чароғ, дар ва мизи поён гӯш кун. Роҳи хушки рост ба Нақб мебарад.',
      'Listen by the lamp, the door and the bench below. The dry passage right leads back to the Mine.') };
  }
  if (ascentBuilt && room === FANN_ASCENT_ROOM) {
    if (!publicNames(f)) return yardGoal(NAMES_ROOM,
      'Сперва нужно огласить имена в Зале.',
      'Аввал номҳоро дар Толор бихон.',
      'Read the names aloud in the Hall first.');
    if (wellBuilt && hasFannPassage(f, s.bosses)) return { zone: 'caves' as const, room: FANN_ROOTS_ROOM, text: local(
      'К Корням гор иди направо по сухому ярусу. Нижний люк возвращает в Колодец.',
      'Ба Решаҳои кӯҳ аз роҳи хушки рост рав. Люки поён ба Чоҳ бармегардонад.',
      'Take the dry level right to Mountain Roots. The lower hatch leads back to the Well.') };
    if (!s.abilities.includes('double')) return { zone: 'caves' as const, room: FANN_ROOTS_ROOM, text: local(
      'Для верхней полки нужны Крылья. Обратно в Корни гор — направо по сухому трапу.',
      'Барои рафи боло Болҳо лозиманд. Аз роҳи хушки рост ба Решаҳои кӯҳ баргард.',
      'The upper shelf needs the Wings. For Mountain Roots, follow the dry boards right.') };
    if (galleryBuilt) return { zone: 'caves' as const, room: FANN_GALLERY_ROOM, text: local(
      'Второй прыжок делай за краем навеса. С верхней полки иди налево к старым фонарям.',
      'Ҷаҳиши дувумро пас аз канори болопӯш кун. Аз рафи боло ба тарафи чароғҳои кӯҳна, ба чап рав.',
      'Double jump past the edge of the overhang, then go left along the upper shelf to the old lamps.') };
    return { zone: 'caves' as const, room: FANN_ASCENT_ROOM, text: local(
      'Второй прыжок делай за краем навеса. Промах ловит нижний настил; к Корням гор — направо.',
      'Ҷаҳиши дувумро пас аз канори болопӯш кун. Тахтаҳои поён туро медоранд. Решаҳои кӯҳ аз ростанд.',
      'Wait until you clear the overhang for the second jump. The lower boards catch you. Mountain Roots is right.') };
  }
  if (rootsBuilt && room === FANN_ROOTS_ROOM) {
    if (!publicNames(f)) return yardGoal(NAMES_ROOM,
      'Сперва нужно огласить имена в Зале.',
      'Аввал номҳоро дар Толор бихон.',
      'Read the names aloud in the Hall first.');
    if (siphonOpen && drainBuilt && wellBuilt) return {zone:'caves' as const,room:FANN_WELL_ROOM,text:local(
      'Прислушайся у плит левее самовара. Дальше к Сифону: через Шахту сломанного трапа вниз в Колодец.',
      'Назди сангҳои чапи самовор гӯш кун. Баъд ба Сифон: аз Нақби нардбони шикаста ба Чоҳ фуро.',
      'Listen by the slabs left of the samovar. For the Siphon, descend from the Broken Stair Mine into the Well.')};
    if (darkBuilt && darkWon(f,s.bosses)) return {zone:'caves' as const,room:FANN_ROOTS_ROOM,text:local(
      'После боя прислушайся у плит в сухой галерее, левее самовара.',
      'Пас аз ҷанг аз чапи самовор, назди сангҳои гузаргоҳи хушк гӯш кун.',
      'After the fight, listen by the slabs in the dry gallery left of the samovar.')};
    if (darkBuilt && hasFannPassage(f,s.bosses)) return {zone:'caves' as const,room:FANN_DARK_ROOM,text:local(
      'Отдохни у самовара, затем иди направо. Отзвук открыл восточную решётку к Сердцу тьмы.',
      'Назди самовор дам гир, баъд ба рост рав. Акси садо панҷараи шарқии Дили торикиро кушод.',
      'Rest at the samovar, then head right. The echo opened the east grille to the Heart of Darkness.')};
    if (s.saveId !== FANN_ROOTS_ROOM) return { zone: 'caves' as const, room: FANN_ROOTS_ROOM, text: local(
      'В сухой галерее можно отдохнуть у самовара. К Развилке ведут настилы под верхним люком.',
      'Дар гузаргоҳи хушк назди самовар дам гир. Аз тахтаҳо ба даричаи боло ва Дуроҳа баро.',
      'The dry gallery has a samovar. The boards under the roof hatch lead back to the Fork.') };
    if (ascentBuilt && wingsBuilt && !s.abilities.includes('double')) return { zone: 'caves' as const, room: FANN_MAZE_ROOM, text: local(
      'За Крыльями сначала поднимись по настилам справа от самовара, в Развилку.',
      'Барои Болҳо аввал аз тахтаҳои рости самовар ба Дуроҳа баро.',
      'For the Wings, climb the boards to the right of the samovar and return to the Fork first.') };
    if (ascentBuilt) return { zone: 'caves' as const, room: FANN_ASCENT_ROOM, text: local(
      'Шахта сломанного трапа — налево по сухой галерее. Восточная арка закрыта.',
      'Шахтаи тахтаи шикаста аз роҳи хушки чап аст. Тоқи шарқӣ баста аст.',
      'The dry gallery left leads to the Broken Stair Mine. The east arch is sealed.') };
    return { zone: 'caves' as const, room: FANN_MAZE_ROOM, text: local(
      'Восточная арка закрыта. Чтобы вернуться в Развилку, поднимись через люк над настилами.',
      'Тоқи шарқӣ баста аст. Барои бозгашт ба Дуроҳа аз тахтаҳо ба даричаи боло баро.',
      'The east arch is sealed. Climb the boards and exit through the roof hatch to the Fork.') };
  }
  if (mazeBuilt && room === FANN_MAZE_ROOM) {
    if (!publicNames(f)) return yardGoal(NAMES_ROOM,
      'Сперва нужно огласить имена в Зале.',
      'Аввал номҳоро дар Толор бихон.',
      'Read the names aloud in the Hall first.');
    if (wingsBuilt && !s.abilities.includes('double')) return { zone: 'caves' as const, room: WING_SHRINE_ROOM, text: local(
      'К алтарю Крыльев — вправо, мимо знака с пером. Уступы слева служат обычной лестницей.',
      'Ба қурбонгоҳи Болҳо аз назди нишонаи пар ба рост рав. Рафҳои чап зинаҳои одӣ ҳастанд.',
      'For the Wings, go right past the feather mark. The ledges on the left work as ordinary steps.') };
    if (rootsBuilt && !s.visited.includes(FANN_ROOTS_ROOM)) return { zone: 'caves' as const, room: FANN_ROOTS_ROOM, text: local(
      'Спустись по правым настилам. Нижний люк слева ведёт к Корням гор.',
      'Аз тахтаҳои рост фуро. Даричаи поёнии чап ба Решаҳои кӯҳ мебарад.',
      'Take the boards down on the right. The lower hatch on the left leads to Mountain Roots.') };
    if (crystalBuilt) return { zone: 'caves' as const, room: CRYSTAL_ROOM, text: local(
      'К полке у пера запрыгни с настила двойным прыжком. Верхний люк ведёт к кристаллам, правый проход — к Крыльям.',
      'Аз рӯи тахта бо ду ҷаҳиш ба рафи назди нишонаи пар баро. Даричаи боло ба булӯрҳо, роҳи рост ба Болҳо мебарад.',
      'Double jump from the boards to the feather shelf. The roof hatch leads to the crystals; the right passage to the Wings.') };
  }
  if (wingsBuilt && room === WING_SHRINE_ROOM) {
    if (!publicNames(f)) return yardGoal(NAMES_ROOM,
      'Для Крыльев нужно оглашение имён в Зале. Старые записи не заменяют оглашение.',
      'Барои Болҳо хондани номҳо дар Толор лозим аст. Навиштаҳои кӯҳна онро иваз намекунанд.',
      'The Wings need the public reading in the Hall. Archived accounts are not the reading.');
    if (!s.abilities.includes('double')) return { zone: 'caves' as const, room: WING_SHRINE_ROOM, text: local(
      'Одним прыжком поднимись на плиту и встань у Крыльев.',
      'Бо як ҷаҳиш ба санг баро ва назди Болҳо биист.',
      'Jump once onto the plinth and stand by the Wings.') };
    if (mazeBuilt) return { zone: 'caves' as const, room: FANN_MAZE_ROOM, text: local(
      'В Развилку ведёт сухой проход налево, под верхним люком. На полке справа можно потренировать второй прыжок.',
      'Аз роҳи хушки чап, зери даричаи боло, ба Дуроҳа рав. Дар рафи рост ҷаҳиши дувумро машқ кун.',
      'Take the dry passage left below the roof hatch to the Fork. The shelf on the right is for practising the second jump.') };
    return { zone: 'caves' as const, room: CRYSTAL_ROOM, text: local(
      'Можешь сделать второй прыжок на учебной полке. Назад ведёт верхний люк слева.',
      'Дар рафи машқ дубора ҷаҳ. Даричаи бозгашт аз чап, дар болост.',
      'Try the second jump on the practice ledge. The roof hatch on the left leads back.') };
  }
  if (crystalBuilt && room === CRYSTAL_ROOM && wingsBuilt && publicNames(f) && !s.abilities.includes('double'))
    return { zone: 'caves' as const, room: WING_SHRINE_ROOM, text: local(
      'Под восточной штольней открыт люк к Крыльям. К нему ведут настилы справа.',
      'Зери нақби шарқӣ даричаи Болҳо боз аст. Аз тахтаҳои рост фуро.',
      'The hatch to the Wings is open below the east drift. Take the boards down on the right.') };
  if (mazeBuilt && crystalBuilt && room === CRYSTAL_ROOM && s.abilities.includes('double'))
    return { zone: 'caves' as const, room: CAVE_MOUTH_ROOM, text: local(
      'К самовару — налево по сухому ходу. Нижние настилы в западной штольне ведут в Развилку.',
      'Ба самовар аз роҳи хушки чап рав. Тахтаҳои поёни нақби ғарбӣ ба Дуроҳа мебаранд.',
      'The dry passage left leads to the samovar. The lower boards in the west drift lead to the Fork.') };
  if (crystalBuilt && room === CRYSTAL_ROOM) return { zone: 'caves' as const, room: CAVE_MOUTH_ROOM, text: local(
    'Отблеск виден у верхнего настила. Дальше пока камень; к самовару вернись налево.',
    'Дурахш дар назди тахтаи боло дида мешавад. Роҳи пеш баста аст; ба самовор аз чап баргард.',
    'Look for the glint by the upper board. The way ahead is sealed; return left to the samovar.') };
  if (mouthBuilt && room === CAVE_MOUTH_ROOM) {
    if (crystalBuilt && s.saveId === CAVE_MOUTH_ROOM)
      return { zone: 'caves' as const, room: CRYSTAL_ROOM, text: local(
        'Спустись по правым настилам и иди дальше по нижней тропе к кристаллам.',
        'Аз тахтаҳои рост фуро ва бо роҳи поён ба сӯйи булӯрҳо рав.',
        'Take the boards down on the right and follow the lower path toward the crystals.') };
    const text = s.saveId === CAVE_MOUTH_ROOM
      ? local('К Залу имён можно вернуться налево. Верхний люк ведёт обратно в Провал.',
        'Ба Толори номҳо аз чап баргард. Даричаи боло ба Чуқурӣ мебарад.',
        'Return to the Hall of Names on the left. The roof hatch leads back to the Drop.')
      : local('Отдохни у самовара и сохранись. Оба обратных пути открыты.',
        'Назди самовар дам гир ва бозиро захира кун. Ҳар ду роҳи бозгашт бозанд.',
        'Rest and save at the samovar. Both return paths are open.');
    return s.saveId === CAVE_MOUTH_ROOM ? { zone: 'ruins' as const, room: NAMES_ROOM, text }
      : { zone: 'caves' as const, room: CAVE_MOUTH_ROOM, text };
  }
  if (namesBuilt && room === NAMES_ROOM) {
    if (publicNames(f) && mouthBuilt) return { zone: 'caves' as const, room: CAVE_MOUTH_ROOM, text: local(
      'Правая решётка открыта. За сухим проходом к пещерам стоит самовар.',
      'Панҷараи рост боз аст. Паси роҳи хушк ба ғорҳо самовар ҳаст.',
      'The right grille is open. A samovar waits past the dry cave entrance.') };
    if (publicNames(f)) return yardGoal(CISTERN_ROOM,
      'Имена проявились. Вернись налево во Двор: там открыт люк в Красильные своды.',
      'Номҳо намудор шуданд. Ба ҳавлӣ аз чап баргард: даричаи Тоқҳои рангрезӣ боз аст.',
      'The names have appeared. Return left to the court: the hatch to the Dyeing Vaults is open.');
    const need = namesMissing(f);
    if (need) {
      const key = need === 'edict' ? 'orderMissing' : need === 'cloth' ? 'clothMissing' : 'bothMissing';
      return yardGoal(need === 'cloth' ? CLOTH_ROOM : EDICT_ROOM, namesCopy.ru[key], namesCopy.tg[key], namesCopy.en[key]);
    }
    return s.abilities.includes('light') ? yardGoal(NAMES_ROOM,
      'Оба свидетельства на месте. Поднимись к доскам имён и держи Свет у лампы.',
      'Ҳар ду шаҳодат ҳастанд. Ба назди лавҳаҳои номҳо боло баро ва Нурро нигоҳ дор.',
      'Both accounts are here. Climb to the boards and hold Light by the lamp.')
      : yardGoal('r_shrine', namesCopy.ru.noLight, namesCopy.tg.noLight, namesCopy.en.noLight);
  }
  if (cisternBuilt && room === CISTERN_ROOM) return publicNames(f) ? yardGoal(CLOTH_ROOM,
    'Люк слева открыт: по настилам можно подняться в Красильные своды.',
    'Даричаи чап боз аст: аз тахтаҳо ба Тоқҳои рангрезӣ боло баро.',
    'The hatch on the left is open. Climb the boards to the Dyeing Vaults.') : namesBuilt ? yardGoal(NAMES_ROOM,
    'В Зал имён ведёт сухой проход направо. Назад под ворота можно вернуться налево.',
    'Роҳи хушки рост ба Толори номҳо мебарад. Ба зери дарвоза аз чап баргард.',
    'The dry passage on the right leads to the Hall of Names. Return left to go under the gate.') : yardGoal(GATE_INSIDE_ROOM,
    'Восточная арка заложена. Назад под ворота — налево по сухому проходу.',
    'Тоқи шарқиро бо санг бастаанд. Аз роҳи хушк ба чап, зери дарвоза баргард.',
    'The east arch is bricked up. Take the dry passage left, back under the gate.');
  if (gateInsideBuilt && room === GATE_INSIDE_ROOM) return cisternBuilt ? yardGoal(CISTERN_ROOM,
    'Осмотри створки изнутри. Потом иди направо по сухому проходу во Двор водоносов.',
    'Табаҳои дарвозаро аз дарун бин. Пас бо роҳи хушк ба рост, ба Ҳавлии обкашон рав.',
    'Look at the inner face of the gates. The dry passage to the right leads to the Water Carriers’ Court.') : yardGoal(WEST_GATE_ROOM,
    'Осмотри створки с этой стороны. Наружу можно вернуться по настилам к верхнему люку.',
    'Табаҳои дарвозаро аз ин тараф бин. Аз тахтаҳо то даричаи боло ба берун баргард.',
    'Look at the gates from this side. The boards lead back up to the hatch and the outside.');
  if (westGateBuilt && room === WEST_GATE_ROOM) return gateInsideBuilt ? yardGoal(GATE_INSIDE_ROOM,
    'На нижней площадке открыт люк водоносов. Спустись, чтобы увидеть ворота изнутри.',
    'Даричаи обкашон дар саҳни поён боз аст. Фуро, то дарвозаро аз дарун бинӣ.',
    'The water carriers’ hatch is open on the lower landing. Go down to see the inside of the gate.') : f[SOGD_PUBLIC] ? yardGoal(WEST_GATE_ROOM,
    'Вернись к наружной доске у ворот. Дорога назад в Своды открыта на востоке.',
    'Ба лавҳаи беруни дарвоза баргард. Роҳи бозгашт ба Тоқҳо аз шарқ боз аст.',
    'Read the board again on the outside of the gate. The east way back to the Vaults is open.') : yardGoal(WEST_GATE_ROOM,
    'Сверь свидетельства с доской над засовом. Нижний ход ещё закрыт; в Своды — направо.',
    'Шаҳодатҳоро бо лавҳаи болои занҷирак бисанҷ. Роҳи поён баста аст; ба Тоқҳо аз рост баргард.',
    'Compare the accounts with the board above the bolt. The lower way is still closed; the Vaults are east.');
  if (clothBuilt && room === CLOTH_ROOM) {
    if (clothOpen) return !edictOpen && edictBuilt ? yardGoal(EDICT_ROOM,
      'Полотно прочитано. За приказом вернись направо, в нижнюю Палату печатей.',
      'Навиштаи рӯи матоъ хонда шуд. Барои фармон аз рост ба Толори мӯҳрҳо баргард.',
      'You read the cloth. Return east to the lower Hall of Seals for the decree.') : westGateBuilt ? yardGoal(WEST_GATE_ROOM,
      'Обе записи прочитаны. Поднимись по настилам и иди налево к Западным воротам.',
      'Ҳар ду навишта хонда шуданд. Аз тахтаҳо боло баро ва ба Дарвозаи ғарбӣ аз чап рав.',
      'You read both accounts. Climb the boards and go left to the West Gate.') : yardGoal(EDICT_ROOM,
      'Обе записи прочитаны. Западный выход пока закрыт. Назад в Палату можно вернуться направо.',
      'Ҳар ду навишта хонда шуданд. Роҳи ғарбӣ ҳоло баста аст. Ба Толор аз рост баргард.',
      'You read both accounts. The west exit is still sealed; return east to the Hall of Seals.');
    if (!s.abilities.includes('light')) return yardGoal(shrineBuilt ? 'r_shrine' : EDICT_ROOM,
      'Полотно требует дара чароға. Восточный проход остаётся открытым.',
      'Барои матоъ нури чароғ лозим аст. Роҳи шарқӣ боз мемонад.',
      'The cloth needs the charog’s Light. The east passage stays open.');
    return yardGoal(CLOTH_ROOM,
      'Обойди раму и удерживай Свет с внутренней стороны полотна.',
      'Аз гирди чорчӯба гузар ва аз тарафи дарунии матоъ Нурро нигоҳ дор.',
      'Go round the frame and hold Light on the inner side of the cloth.');
  }
  if (edictBuilt && room === EDICT_ROOM) {
    if (edictOpen) return clothBuilt ? yardGoal(CLOTH_ROOM,
      clothOpen ? 'Обе записи прочитаны. В Красильные своды — через верхнюю западную арку.' :
        'Приказ прочитан. Поднимись к западной арке: за ней ещё одно свидетельство.',
      clothOpen ? 'Ҳар ду навишта хонда шуданд. Ба Тоқҳои рангрезӣ аз тоқи болои ғарбӣ рав.' :
        'Фармон хонда шуд. Ба тоқи ғарбӣ баро: паси он боз як шаҳодат ҳаст.',
      clothOpen ? 'You read both accounts. The upper west arch leads to the Dyeing Vaults.' :
        'You read the decree. Climb to the west arch for the second account.') : yardGoal(RUIN_DROP_ROOM,
      'Приказ можно перечитать у печати. Западный выход ещё закрыт; направо по настилам — в Провал.',
      'Фармонро назди мӯҳр дубора хондан мумкин. Роҳи ғарбӣ баста аст; ба Чуқурӣ аз рост баргард.',
      'Read the order again at the seal. The west exit is still closed; climb back east to the Drop.');
    if (!s.abilities.includes('light')) return yardGoal(shrineBuilt ? 'r_shrine' : RUIN_DROP_ROOM,
      'Печать требует дара чароға. В Провал можно вернуться через восточную арку.',
      'Ба мӯҳр нури чароғ лозим аст. Аз тоқчаи шарқӣ ба Чуқурӣ баргард.',
      'The seal needs the charog’s Light. The east arch brings you back to the Drop.');
    return yardGoal(EDICT_ROOM,
      'Спустись по настилам к приказу. Стой перед печатью и держи Свет, пока не проступят слова.',
      'Аз тахтаҳо назди фармон фуро. Пеши мӯҳр Нурро нигоҳ дор, то навиштаҳо намудор шаванд.',
      'Go down the boards to the order. Stand at the seal and hold Light until the words appear.');
  }
  if (ruinDropBuilt && room === RUIN_DROP_ROOM && mouthBuilt && publicNames(f)) return {
    zone: 'caves' as const, room: CAVE_MOUTH_ROOM, text: local(
      'Нижний люк в выработке открыт. Спустись по правым настилам; внизу короткий путь к самовару.',
      'Даричаи поён дар кон боз аст. Аз тахтаҳои рост фуро: поён роҳ ба самовар кӯтоҳ аст.',
      'The lower hatch in the workings is open. Take the right boards down for the shortcut to the samovar.') };
  if (ruinDropBuilt && room === RUIN_DROP_ROOM) return edictBuilt && (!edictOpen || clothBuilt && !clothOpen) ? yardGoal(EDICT_ROOM,
    'Западная арка открыта. К приказу в Палате печатей — налево по сухой галерее.',
    'Тоқи ғарбӣ боз аст. Барои дидани фармон аз галереяи хушк ба чап рав.',
    'The west arch is open. Follow the dry gallery left to the order in the Hall of Seals.') : yardGoal(BRONZE_ROOM,
    'Нижний проход закрыт. В Зал стража можно подняться по настилам к верхнему люку.',
    'Роҳи поён баста аст. Ба Толори посбон аз тахтаҳо то даричаи боло баро.',
    'The lower way is sealed. Climb the platforms to the upper opening to return to the Guardian’s hall.');
  if (bronzeBuilt && room === BRONZE_ROOM) {
    if (bronzeAlreadyWon(f, s.bosses)) return ruinDropBuilt ? yardGoal(RUIN_DROP_ROOM,
      'Страж повержен. За ареной иди направо, к открытому спуску в Провал.',
      'Посбон мағлуб шуд. Аз майдон гузашта, ба рост рав: роҳи фуромад ба Чуқурӣ боз аст.',
      'The Guardian has fallen. Go right beyond the arena to the open descent into the Drop.') : yardGoal(CRYPT.room,
      'Страж повержен. К Склепу — через западную дверь. Спуск за ареной пока закрыт.',
      'Посбон мағлуб шуд. Аз дари ғарбӣ ба Оромгоҳ баргард. Роҳи поён ҳоло баста аст.',
      'The Guardian has fallen. The west door returns to the Crypt. The descent beyond the arena is still sealed.');
    if (!s.abilities.includes('light')) return yardGoal(shrineBuilt ? 'r_shrine' : CRYPT.room,
      'Сердце стража открывает свет чароға. Без дара можно уйти на запад через Склеп.',
      'Дили посбон дар нури чароғ намоён мешавад. Бе нур аз ғарб ба Оромгоҳ баргард.',
      'Charog Light exposes the Guardian’s heart. Without the gift, retreat west through the Crypt.');
    return yardGoal(BRONZE_ROOM,
      'Войди на арену, когда готов. Держи Свет рядом со стражем, затем ударь открытое сердце.',
      'Вақте омодаӣ, ба майдон даро. Назди посбон нурро нигоҳ дор, баъд ба дили кушода бизан.',
      'Enter the arena when ready. Hold Light near the Guardian, then strike the exposed heart.');
  }
  if (cryptBuilt && room === CRYPT.room) {
    if (bronzeBuilt && bronzeWestReady(f)) return yardGoal(BRONZE_ROOM,
      'Лампы и ставни открыли восточную дверь. В Зал стража — направо за внутренней решёткой.',
      'Чароғакҳо ва даричаҳо дари шарқиро кушоданд. Ба Толори посбон аз паси панҷара ба рост рав.',
      'Both lamps and the shutters opened the east door. Go right past the inner grille to the Guardian.');
    if (cryptLampsSolved(f)) {
      if (!f[SOGD_SHUTTERS]) return yardGoal(SOGD_DAYLIGHT,
        'Обе лампы горят. Для дальнейшего пути нужны дневные ставни. На Рынок — через верхний люк.',
        'Ҳар ду чароғак фурӯзонанд. Барои роҳи пеш даричаҳои рӯшноӣ лозиманд. Ба Бозор аз боло баргард.',
        'Both lamps are lit. The onward route also needs the daylight shutters. The upper hatch returns to the Market.');
      return yardGoal(SOGD_MARKET,
        'Обе лампы горят. Внутри решётка открыта; верхний люк ведёт на Рынок.',
        'Ҳар ду чароғак фурӯзонанд. Панҷараи дарунӣ боз аст; даричаи боло ба Бозор мебарад.',
        'Both lamps are lit. The inner grille is open; the upper hatch returns to the Market.');
    }
    if (!s.abilities.includes('light')) return yardGoal(shrineBuilt ? 'r_shrine' : SOGD_MARKET,
      'Лампы требуют света чароға. На Рынок можно подняться через верхний люк.',
      'Чароғакҳо нури чароғ мехоҳанд. Ба Бозор аз даричаи боло баргард.',
      'The lamps need the charog’s Light. The upper hatch returns to the Market.');
    return cryptLampCount(f) ? yardGoal(CRYPT.room,
      'Одна лампа уже горит. Найди вторую на другом ярусе и поднеси свет.',
      'Як чароғак фурӯзон аст. Дуюмашро дар ошёнаи дигар ёфта, нурро наздик кун.',
      'One lamp is already lit. Find the one on the other level and bring Light close.')
      : yardGoal(CRYPT.room,
        'Зажги обе лампы. Подойди к каждой отдельно и удерживай Свет.',
        'Ҳар ду чароғакро фурӯзон кун: ба ҳар кадом наздик шаву нурро нигоҳ дор.',
        'Light both lamps. Approach each one separately and keep holding Light.');
  }
  if (marketBuilt && room === SOGD_MARKET) {
    const stage = marketMeasureStage(s);
    if (cryptBuilt && stage !== 'return') return yardGoal(CRYPT.room,
      'В Склеп ведёт нижний люк на западе. Эталон Заррины для спуска не нужен.',
      'Даричаи поёнии ғарбӣ ба Оромгоҳ мебарад. Меъёри Заррина барои фуромад шарт нест.',
      'The lower west hatch leads to the Crypt. Zarrina’s standard weight is not needed to enter.');
    if (stage === 'offer' || stage === 'return') return yardGoal(SOGD_MARKET,
      'Заррина ждёт у весов в крытом ряду. С ней можно поговорить у прилавка.',
      'Заррина назди тарозу дар растаи пӯшида интизор аст. Назди пештахта бо ӯ суҳбат кун.',
      'Zarrina is at the scales in the covered row. Speak to her at the stall.');
    if (stage === 'no-light') return yardGoal(shrineBuilt ? 'r_shrine' : 'r_court',
      'Заррина даст эталон, когда будет свет чароға. Во Двор можно подняться и сейчас.',
      'Заррина баъди гирифтани нури чароғ меъёрро медиҳад. Ба Ҳавлӣ ҳоло ҳам баромадан мумкин.',
      'Zarrina can lend the standard after you find Light. You can climb back to the Court now.');
    if (f[SOGD_SHUTTERS]) return yardGoal(SOGD_DAYLIGHT,
      'В Шахту дневного окна — через западный выход. Во Двор ведёт верхний люк.',
      'Ба Чоҳи рӯшноӣ аз баромади ғарбӣ рав. Даричаи боло ба Ҳавлӣ мебарад.',
      'The west exit leads to the Daylight Shaft. The upper hatch returns to the Court.');
    return yardGoal('r_court',
      'Дневные ставни закрыты, но верхний люк во Двор открыт. Эталон не нужен для возврата.',
      'Даричаҳои рӯшноӣ бастаанд, аммо роҳ аз даричаи боло ба Ҳавлӣ боз аст.',
      'The daylight shutters are closed, but the upper hatch to the Court is open.');
  }
  if (daylightBuilt && room === SOGD_DAYLIGHT) {
    if (marketBuilt && f[SOGD_SHUTTERS]) return yardGoal(SOGD_MARKET,
      'После открытия ставней иди направо на Согдийский рынок. Галерея по-прежнему наверху.',
      'Пас аз кушодани даричаҳо ба бозори Суғд ба рост рав. Роҳи Равоқ ҳамоно дар боло аст.',
      'With the shutters open, go right to the Sogdian Market. The Gallery is still above.');
    if (!f[SOGD_RAIL]) return yardGoal(SOGD_RAIL,
      'Ставням нужен луч медной жилки. Противовес без него не отпустить.',
      'Барои даричаҳо нури рахи мис лозим аст. Бе нур вазна поён намефарояд.',
      'The shutters need light from the copper rail before the weight can be released.');
    if (f[SOGD_SHUTTERS]) return yardGoal(SOGD_RAIL,
      'Ставни открыты. В Галерею возвращаются по ступеням к верхней решётке.',
      'Даричаҳо бозанд. Ба Равоқ аз зинаҳо то панҷараи боло баргард.',
      'The shutters are open. Climb the steps back to the upper grille for the Gallery.');
    return yardGoal(SOGD_DAYLIGHT,
      'Спустись к настенной рукояти и отпусти противовес. Дорога обратно открыта.',
      'Ба дастаки деворӣ фурову вазнаро сар деҳ. Роҳи бозгашт боз аст.',
      'Descend to the wall handle to release the counterweight. The way back stays open.');
  }
  if (railBuilt && room === SOGD_RAIL) {
    if (daylightBuilt && f[SOGD_RAIL]) return yardGoal(SOGD_DAYLIGHT,
      'За решёткой слева спустись в Шахту дневного окна. Храм остаётся справа.',
      'Пушти панҷараи чап ба Чоҳи рӯшноӣ фуро. Маъбад аз рост аст.',
      'Drop through the left grille into the Daylight Shaft. The Temple stays to the right.');
    if (f[SOGD_RAIL]) return yardGoal('r_temple',
      'Противовес поднят. В Храм можно вернуться направо; нижняя шахта пока за камнем.',
      'Вазна боло рафт. Ба Маъбад аз рост баргард; чоҳи поён ҳоло пушти санг аст.',
      'The counterweight is up. Return right to the Temple; the lower shaft is still sealed.');
    if (!s.abilities.includes('light')) return yardGoal(shrineBuilt ? 'r_shrine' : 'r_temple',
      'Для медной жилки нужен дар света. Обратно в Храм иди направо.',
      'Барои рахи мис бахшоиши нур лозим аст. Ба Маъбад аз рост баргард.',
      'The copper rail needs the gift of Light. Return right to the Temple.');
    return yardGoal(SOGD_RAIL,
      'Стой у правой чаши и держи Свет до розжига. Затем иди влево, не отпуская.',
      'Назди косаи рост исту нурро то фурӯзон шудан нигоҳ дор. Сипас ба чап рав.',
      'Hold Light at the right bowl until it ignites, then walk left without letting go.');
  }
  if (templeBuilt && room === 'r_temple') {
    if (railBuilt && templeLampSolved(s)) return yardGoal(SOGD_RAIL,
      'К медной жилке спустись по лестнице и иди налево. Двор остался наверху справа.',
      'Ба рахи мис аз зинаҳо фуро ва ба чап рав. Ҳавлӣ дар боло аз рост аст.',
      'Take the lower stairs left to the copper rail. The Court is still upstairs to the right.');
    if (templeLampSolved(s)) return yardGoal('r_court',
      'Внутренняя решётка поднята. Вернуться во Двор можно через восточную дверь.',
      'Панҷараи дарунӣ боло аст. Аз дари шарқӣ ба Ҳавлӣ баргард.',
      'The inner grille is up. The east door leads back to the Court.');
    if (s.abilities.includes('light')) return yardGoal('r_temple',
      'У храмовой лампы держи Свет. Прямая дорога обратно во Двор открыта.',
      'Назди чароғаки маъбад тугмаи нурро нигоҳ дор. Роҳи бозгашт ба Ҳавлӣ боз аст.',
      'Hold Light beside the temple lamp. The return to the Court stays open.');
    return yardGoal(shrineBuilt ? 'r_shrine' : 'r_court',
      'Нужен дар света из Святилища. Вернись на восток во Двор, затем в Колонный зал.',
      'Бахшоиши нур аз оташгоҳ лозим аст. Ба шарқ сӯи Ҳавлӣ, баъд ба толор баргард.',
      'You need the Shrine’s gift of Light. Return east to the Court, then the Pillared Hall.');
  }
  if (courtBuilt && room === 'r_court') {
    if (templeBuilt) return courtLetterResolved(s)
      ? yardGoal('r_temple',
        'К Храму огня поднимись по голубым столбам и иди налево. Колонный зал справа.',
        'Ба Хонаи оташ аз сутунҳои кабуд боло раву ба чап гард. Толор аз рост аст.',
        'Climb by the blue posts and head left for the Fire Temple. The Hall is to the right.')
      : yardGoal('r_temple',
        'К храму ведёт верхняя галерея налево. Письмо Зухры внизу можно забрать отдельно.',
        'Равоқи боло аз чап ба маъбад мебарад. Мактуби Зуҳро дар поён аст; гирифтани он шарт нест.',
        'The upper left gallery leads to the temple. Zuhra’s letter below is optional.');
    if (!courtLetterResolved(s)) return yardGoal('r_court',
      'Письмо Зухры можно забрать в нижней почтовой нише. Для выхода оно не нужно.',
      'Мактуби Зуҳро дар тоқчаи поён аст. Он барои баромадан лозим нест.',
      'Zuhra’s letter is in the lower mail alcove. You don’t need it to leave.');
    return yardGoal('r_hall1',
      'В Колонный зал — направо. Открытый верхний люк ведёт во Двор порога.',
      'Ба Толори сутундор ба рост рав. Даричаи боло ба Ҳавлии остона мебарад.',
      'The Pillared Hall is to the right. The upper hatch leads to the Threshold Court.');
  }
  if (shrineBuilt && room === 'r_shrine') {
    if (!s.abilities.includes('light')) return witnessed
      ? yardGoal('r_shrine',
        'Коснись чаши, чтобы зажечь чароғ. Обратный подъём в зал открыт и без света.',
        'Барои фурӯзон кардани чароғ ба коса даст расон. Роҳи боло ба толор бе нур ҳам боз аст.',
        'Touch the bowl to light the charogh. The climb back to the hall works without light.')
      : yardGoal('r_hall1',
        'Чаше ещё нужно свидетельство смотрителя. В зал можно вернуться через верхний проём.',
        'Барои коса ҳанӯз шаҳодати посбон лозим аст. Аз даричаи боло ба толор баргард.',
        'The bowl still needs the watchkeeper’s testimony. The upper opening returns to the hall.');
    return f['r_shrine_return:open']
      ? yardGoal('r_hall1',
        'Светильник открыл короткий подъём. Через верхний проём вернёшься в Колонный зал.',
        'Чароғак роҳи кӯтоҳи болоиро кушод. Аз гузаргоҳи боло ба Толори сутундор баргард.',
        'The lantern opened a short climb. The upper opening returns to the Pillared Hall.')
      : yardGoal('r_shrine',
        'Держи свет у настенного светильника. Обычный подъём в зал по-прежнему открыт.',
        'Назди чароғаки деворӣ нурро нигоҳ дор. Роҳи одии боло ба толор ҳам боз аст.',
        'Hold the light by the wall lantern. The ordinary climb back to the hall stays open.');
  }
  if (courtBuilt && room === 'r_hall1' && s.abilities.includes('light')) return yardGoal('r_court',
    'В жилой Двор иди через западную дверь зала. Верхний западный люк ведёт во Двор порога.',
    'Ба ҳавлии истиқоматӣ аз дари ғарбии толор рав. Даричаи боло ба Ҳавлии остона меравад.',
    'Use the hall’s west door for the living court. The upper west hatch returns to the Threshold Court.');
  if (shrineBuilt && room === 'r_hall1' && won && witnessed) return s.abilities.includes('light')
    ? yardGoal('r_hall1',
      'Чароғ зажжён. К Двору порога через верхний проём на западе. Храм пока закрыт.',
      'Чароғ фурӯзон аст. Ба Ҳавлии остона аз гузаргоҳи болои ғарб баргард. Маъбад ҳоло баста аст.',
      'The charogh is lit. The upper west opening returns to the Threshold Court. The temple is still closed.')
    : yardGoal('r_shrine',
      'От знака огня спустись в восточную шахту. Дар света для входа не нужен.',
      'Аз нишони оташ ба чоҳи шарқӣ фуро. Барои ворид шудан бахшоиши нур лозим нест.',
      'Descend the east shaft by the fire mark. You do not need light to enter.');
  if (hallBuilt && room === 'r_hall1') return yardGoal('r_hall1',
    'Шахта со знаком огня пока закрыта. К Двору порога можно подняться через западный верхний проём.',
    'Чоҳи нишони оташ ҳоло баста аст. Ба Ҳавлии остона аз гузаргоҳи болоии ғарбӣ баро.',
    'The fire-marked shaft is sealed. The upper west opening returns to the Threshold Court.');
  if (hallBuilt && won && witnessed) {
    if (room === 'r_stair') return yardGoal('r_hall1',
      'К Колонному залу спускайся через нижнюю шахту Ступеней. К башне — налево по верху.',
      'Ба Толори сутундор аз чоҳи поёнии Зинаҳо фуро. Ба бурҷ аз боло ба чап рав.',
      'Take the Steps’ lower shaft to the Pillared Hall. The upper left gallery leads to the tower.');
    if (room === 'r_watch') return yardGoal('r_hall1',
      'Колонный зал под башней. Спустись через нижний проём; к Двору порога — налево.',
      'Толори сутундор зери бурҷ аст. Аз гузаргоҳи поён фуро; Ҳавлии остона аз чап аст.',
      'The Pillared Hall is below the tower. Use the bottom opening. The Threshold Court is to the left.');
    if (courtBuilt && room === 'r_threshold_yard') return yardGoal('r_hall1',
      'Внизу два люка: к Колонному залу и в жилой Двор. Верхняя решётка ведёт к Колокольне.',
      'Поён ду дарича ҳаст: ба Толори сутундор ва ба ҳавлии истиқоматӣ. Панҷараи боло ба Зангхона мебарад.',
      'Two lower hatches lead to the Pillared Hall and the living court. The upper grate goes to the Bell Chamber.');
    if (room === 'r_threshold_yard') return yardGoal('r_hall1',
      'После разговора открыт нижний спуск в Колонный зал. Верхняя решётка ведёт к Колокольне.',
      'Пас аз суҳбат роҳи поён ба Толори сутундор боз аст. Панҷараи боло ба Зангхона мебарад.',
      'The conversation opened the lower descent to the Pillared Hall. The upper grate leads to the Bell Chamber.');
  }
  if (room === 'r_watch') return yardGoal('r_threshold_yard',
    'Во Двор порога ведёт нижний выход слева. Фреска осталась на верхней галерее.',
    'Ба Ҳавлии остона аз баромади чапи поён рав. Деворнигора дар гузаргоҳи боло аст.',
    'Take the lower left exit to the Threshold Court. The mural is on the upper gallery.');
  if (room !== 'r_threshold_yard') return null;
  if (!won) return yardGoal('r_watch',
    'Чтобы поднять створку, сначала победи Наҳанга. В башню — направо.',
    'Барои боло бурдани дар аввал Наҳангро мағлуб кун. Ба бурҷ аз рост баргард.',
    'Defeat Nahang before raising the door. The tower is to the right.');
  if (!f[THRESHOLD.lifted]) return yardGoal('r_threshold_yard',
    'Встань на медную педаль. Не сходи, пока створка не поднимется.',
    'Рӯи педали мисин ист. То дар боло наравад, поён нафаро.',
    'Stand on the copper pedal. Stay on it until the door rises.');
  if (!witnessed) return yardGoal('r_threshold_yard',
    'Створка поднята. Подойди к двери и поговори со смотрителем.',
    'Дар боло рафт. Ба назди дар бираву бо посбон суҳбат кун.',
    'The door is up. Go to the door and speak to the watchkeeper.');
  return yardGoal('r_watch',
    'К Колокольне — через верхнюю решётку. В башню — направо. Зал пока закрыт.',
    'Ба Зангхона аз панҷараи боло рав. Бурҷ аз рост аст. Толор ҳоло баста аст.',
    'The upper grate leads to the Bell Chamber. The tower is to the right. The hall is still closed.');
}
