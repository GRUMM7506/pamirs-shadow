import { isClassic95 } from '../world/classic-profile';
import { whereNext as classicGoal } from './classic95-wherenext';
import { tugaiReturnLeg,tugaiReturnWords } from '../story/expedition-tugai-return-guidance';
import {isAuthoredPamirCamp} from '../world/pamir-camp-route';
import { HISOR_THRONE_ROOM,isAuthoredHisorThrone } from '../world/expedition-hisor-throne';
import { hisorShadowWon } from '../world/hisor-throne-combat';
import { HISOR_THRONE_HATCH,hisorThroneHatchPaired,hisorThroneReady } from '../game/hisor-throne-ending';
import { HISOR_DUNGEON_ROOM,isAuthoredHisorDungeon } from '../world/expedition-hisor-dungeon';
import { HISOR_HALL_ROOM,HISOR_HALL_OPEN,hisorHallDungeonReady,hisorHallLampCount,isAuthoredHisorHall } from '../world/expedition-hisor-hall';
import { HISOR_OPEN_LEDGER_ROOM,isAuthoredHisorOpenLedger } from '../world/expedition-hisor-ledger';
import { HISOR_TOWER_ROOM,isAuthoredHisorTower } from '../world/expedition-hisor-tower';
import { HISOR_WALL_ROOM,isAuthoredHisorWall } from '../world/expedition-hisor-wall';
import { HISOR_WATCH_CHANGE_KEPT,HISOR_WATCH_CHANGE_ROOM,isAuthoredHisorWatchChange } from '../world/expedition-hisor-watch-change';
import { HISOR_SEAL_TRIAL_ROOM,HISOR_SEAL_TRIAL_READ } from '../world/expedition-hisor-seal-test';
import { HISOR_GATE_ALLEY,HISOR_GATE_ROOM,hisorSixWon,isLinkedHisorFace } from '../world/expedition-hisor-gate';
import { FANN_MAZE_ROOM } from '../world/fann-maze';
import { FANN_ROOTS_ROOM } from '../world/fann-roots';
import { FANN_ASCENT_ROOM } from '../world/fann-ascent';
import { FANN_DRAIN_ROOM } from '../world/fann-drain';
import { FANN_SIPHON_ROOM } from '../world/fann-siphon';
import { FANN_BELLOWS_ROOM } from '../world/fann-bellows';
import { FANN_DARK_ROOM } from '../world/fann-dark';
import { FANN_WELL_ROOM } from '../world/fann-well';
import { FANN_ECHO_ROOM } from '../world/fann-echo';
import { FANN_GALLERY_ROOM } from '../world/fann-gallery';
import { addressRoute, firstBusRoute, local } from '../story/lost-address';
import { floatGoal, roadGoal } from '../story/varzob';
import { cityRoute } from '../game/city-route';
import { atlas, expedition } from '../world/expedition-mode';
import { expeditionLakeGoal } from '../story/expedition-lake-route';
import { expeditionThresholdGoal } from '../story/expedition-threshold';
import { expeditionWestGoal } from '../story/expedition-west-route';
import { getRoom } from '../world/world';
import { SOGD_EVACUATION_LEGACY, SOGD_PUBLIC } from '../world/sogd-evacuation';
import { THRESHOLD, THRESHOLD_LEGACY } from '../world/panjakent-threshold';
import { afterwatchCopy, afterwatchGoal, canSeeAfterwatch } from '../game/afterwatch';
import { getLang } from './i18n';
import { HISOR_LEDGER as HL, HISOR_LEDGER_LEGACY } from '../world/hisor-ledger';
import { PAMIR_RETURN as R, PAMIR_RETURN_LEGACY } from '../world/pamir-return';
/** «Куда идти»: следующий шаг песни — святилище или страж — без спойлеров. Для журнала и карты. */
import type { Ability } from '../game/player';
import type { SaveData } from '../game/save';
import type { BOSS_IDS } from '../game/completion';
import { FRESCO_IDS, SONG, songCount } from '../game/lore';
import { priceEndingPending, priceEndingReadiness } from '../game/price-ending';
import { ROAD, ROAD_LEGACY } from '../world/road-to-varzob';
import { WATCH_ROUTE as W, WATCH_ROUTE_LEGACY } from '../world/pamir-watch-route';
import { CLIFF, UPPER_BEACON } from '../world/varzob-cliff';
import { LAKE_GUIDE as GUIDE } from '../world/lake-guide';
import type { ZoneId } from '../world/zones';

interface Step {
  zone: ZoneId;
  /** Комната цели: на карте над ней мерцает метка. */
  room: string;
  ability?: Ability;
  boss?: (typeof BOSS_IDS)[number];
}

/** Порядок песни: дары и стражи зона за зоной. */
const SONG_STEPS: Step[] = [
  { zone: 'city', room: 'c_shrine', ability: 'dash' },
  { zone: 'city', room: 'c_boss', boss: 'serpent' },
  { zone: 'varzob', room: 'v_gorge', ability: 'pogo' },
  { zone: 'varzob', room: 'v_bridge', boss: 'dev' },
  { zone: 'varzob', room: 'v_wall', ability: 'wall' },
  { zone: 'lake', room: 'l_cave', ability: 'swim' },
  { zone: 'lake', room: 'l_deep', boss: 'nahang' },
  { zone: 'ruins', room: 'r_shrine', ability: 'light' },
  { zone: 'ruins', room: 'r_boss', boss: 'bronze' },
  { zone: 'caves', room: 'k_shrine', ability: 'double' },
  { zone: 'caves', room: 'k_boss', boss: 'dark' },
  { zone: 'pamir', room: 'p_shrine', ability: 'hook' },
  { zone: 'pamir', room: 'p_peak', boss: 'leopard' },
  { zone: 'hisor', room: 'h_throne', boss: 'shadow' },
];

export interface NextGoal {
  zone: ZoneId;
  text: string;
  /** More room in the journal so local route and return cues both fit. */
  detailed?: true;
  /** Комната цели; null — песня допета, цели на карте нет. */
  room: string | null;
}

/** Exact City approach stays useful when more Hisor rooms are built. */
function hisorGateGoal(s: SaveData, current: string): NextGoal | null {
  if (atlas || !hisorSixWon(s.flags, s.bosses) ||
      !isLinkedHisorFace(getRoom(HISOR_GATE_ROOM)) || !isLinkedHisorFace(getRoom(HISOR_GATE_ALLEY))) return null;
  if (current === HISOR_GATE_ROOM) return { zone: 'hisor', room: HISOR_GATE_ROOM, detailed: true,
    text: local('Проверь сигнальное окно и отдохни у самовара. Обратно в Переулок — вправо.',
      'Равзанаи ишораро бин ва назди самовор дам гир. Ба кӯчаи танг аз рост баргард.',
      'Check the signal window and rest at the samovar. The Alley is back to the right.') };
  if (current === HISOR_GATE_ALLEY) return { zone: 'hisor', room: HISOR_GATE_ROOM,
    text: local('Ворота Хисора слева по сухому проходу.',
      'Дарвозаи Ҳисор дар чап, аз гузаргоҳи хушк.',
      'Take the dry passage left to Hisor Gate.') };
  if (current === 'c_market') return { zone: 'city', room: HISOR_GATE_ALLEY, detailed: true,
    text: local('Из Ночного рынка влево, в Переулок. Ворота Хисора — дальше слева.',
      'Аз Бозори шабона ба чап, ба кӯчаи танг рав. Дарвозаи Ҳисор пештар аз чап аст.',
      'Leave the Night Market to the left for the Alley. Hisor Gate is farther left.') };
  if (current === 'c_roof') return { zone: 'city', room: 'c_market', detailed: true,
    text: local('С Крыш спустись через люк справа в Ночной рынок. Оттуда налево, в Переулок.',
      'Аз даричаи рости Бомҳо ба Бозори шабона фуро. Аз он ҷо ба чап, ба кӯчаи танг рав.',
      'Drop through the hatch on the right of the Rooftops into the Night Market. Go left from there to the Alley.') };
  if(current.startsWith('h_')||s.visited.includes(HISOR_GATE_ROOM))return null;
  const tugai=tugaiReturnLeg(s,current,getRoom);
  if(tugai)return {zone:tugai.next.zone,room:tugai.next.id,detailed:true,text:local(...tugaiReturnWords(tugai,'help'))};
  return { zone: 'city', room: 'c_roof', detailed: true,
    text: local('Вернись в Душанбе на Крыши. Оттуда через Ночной рынок и Переулок — к Воротам Хисора.',
      'Ба Бомҳои Душанбе баргард. Аз Бозори шабона ва кӯчаи танг ба Дарвозаи Ҳисор рав.',
      'Return to the Rooftops in Dushanbe. Go through the Night Market and the Alley to Hisor Gate.') };
}

export function whereNext(s: SaveData, currentRoom?: string): NextGoal {
  if (isClassic95()) return classicGoal(s);
  if (expedition) {
    const here=currentRoom??s.room,watch=getRoom(HISOR_WATCH_CHANGE_ROOM);
    const watchLinked=!!watch&&isAuthoredHisorWatchChange(watch);
    const wall=getRoom(HISOR_WALL_ROOM),wallLinked=!!wall&&isAuthoredHisorWall(wall);
    const tower=getRoom(HISOR_TOWER_ROOM),towerLinked=!!tower&&isAuthoredHisorTower(tower);
    const ledger=getRoom(HISOR_OPEN_LEDGER_ROOM),ledgerLinked=!!ledger&&isAuthoredHisorOpenLedger(ledger);
    const hall=getRoom(HISOR_HALL_ROOM),hallLinked=!!hall&&isAuthoredHisorHall(hall);
    const dungeon=getRoom(HISOR_DUNGEON_ROOM),dungeonLinked=!!dungeon&&isAuthoredHisorDungeon(dungeon);
    const throne=getRoom(HISOR_THRONE_ROOM),throneLinked=!!throne&&isAuthoredHisorThrone(throne);
    // Once the ending was chosen the coda has priority over replay, and over
    // earlier chapters. At the throne preserve the actual paired hatch/lever route.
    if (!atlas && canSeeAfterwatch(s)) {
      const gate = getRoom(HISOR_GATE_ROOM);
      if (gate?.ents?.filter(e => e.type === 'hisorAfterwatch').length === 2) {
        const coda = afterwatchGoal(s, here);
        if (coda && here === HISOR_THRONE_ROOM && throneLinked && throne) {
          if (hisorThroneHatchPaired(throne, gate)) {
            if ((s.flags[HISOR_THRONE_HATCH] ?? 0) > 0)
              return { zone: 'hisor', room: HISOR_GATE_ROOM, detailed: true, text: local(
                'Через открытый люк над скобами поднимись к Воротам. Там можно закончить знак стража.',
                'Аз даричаи кушода болои зинаҳо ба Дарвоза баро. Нишонаи посбонро он ҷо ба анҷом мерасонӣ.',
                'Climb through the open hatch above the treads to the Gate. The guard\'s sign is there.') };
            if (hisorThroneReady(s))
              return { zone: 'hisor', room: HISOR_GATE_ROOM, detailed: true, text: local(
                'У лестницы подними засов люка к Воротам. Наверху ждёт знак стража.',
                'Назди зина засоваки даричаи Дарвозаро бардор. Нишонаи посбон дар болост.',
                'Lift the hatch bolt by the stairs to the Gate. The guard\'s sign awaits above.') };
          }
          // Imported endings may not have the authored hatch proof; use the old exit.
          return { zone: 'hisor', room: HISOR_DUNGEON_ROOM, detailed: true, text: local(
            'Люк к Воротам закрыт. Через нижнюю галерею вернись в Подземелье, затем к Воротам.',
            'Даричаи Дарвоза баста аст. Аз долони поён ба Зиндон ва сипас ба Дарвоза баргард.',
            'The Gate hatch is closed. Take the lower gallery back to the Dungeon, then return to the Gate.') };
        }
        if (coda) return { zone: 'hisor', room: HISOR_GATE_ROOM, detailed: true, text: coda };
        if (here === HISOR_GATE_ROOM) return { zone: 'hisor', room: null, detailed: true, text: afterwatchCopy('finished', getLang()) };
      }
    }
    if(!atlas && hisorSixWon(s.flags,s.bosses) && getRoom(HISOR_SEAL_TRIAL_ROOM)){
      if(here===HISOR_GATE_ROOM&&throneLinked&&(s.flags[HISOR_THRONE_HATCH]??0)>0)
        return {zone:'hisor',room:HISOR_THRONE_ROOM,detailed:true,text:local(
          'Люк к Тронному залу открыт. От самовара налево и вниз через решётки.','Даричаи Толори тахт кушода аст. Аз самовор ба чапу поён аз панҷараҳо.','The Throne Hall hatch is open. Go left from the samovar and down the grates.')};
      if(here===HISOR_THRONE_ROOM&&throneLinked){
        if(!hisorShadowWon(s))return {zone:'hisor',room:HISOR_THRONE_ROOM,detailed:true,text:local(
          'По скобам вверх к широкому тронному настилу. До входа на арену можно спуститься обратно через Подземелье.',
          'Аз зинаҳо ба саҳни васеи тахт боло баро. Пеш аз майдон ба Зиндон баргаштан мумкин.',
          'Climb the treads to the wide throne floor. Before stepping into the arena you can go back through the Dungeon.')};
        if(s.ending){
          const open=(s.flags[HISOR_THRONE_HATCH]??0)>0;
          return {zone:'hisor',room:open?HISOR_GATE_ROOM:HISOR_DUNGEON_ROOM,detailed:true,text:open?local(
            'Исход сохранён. Открытый люк к Воротам — над скобами. Нижняя галерея ведёт в Подземелье.',
            'Анҷом сабт шуд. Даричаи кушода ба Дарвоза болои зинаҳост. Долони поён ба Зиндон мебарад.',
            'The ending is saved. The open hatch to the Gate is above the treads. The lower gallery leads to the Dungeon.'):
          local('Исход сохранён. Назад можно спуститься через нижнюю галерею в Подземелье.',
            'Анҷом сабт шуд. Аз долони поён ба Зиндон баргаштан мумкин.',
            'The ending is saved. The lower gallery leads back to the Dungeon.')};
        }
        return {zone:'hisor',room:HISOR_THRONE_ROOM,detailed:true,text:hisorThroneReady(s)?local(
          'Сафар ждёт у обода. Можешь отложить разговор; рукоять у лестницы открывает обратный люк.',
          'Сафар назди ҳалқа мунтазир аст. Суҳбатро ба баъд гузор; дастак назди зина даричаи бозгаштро мекушояд.',
          'Safar waits at the rim. You can postpone the conversation; the handle by the stairs opens the return hatch.'):local(
          'Тень пала. Подойди к ободу справа и выслушай Хуршеда и Сафара. Решение останется за тобой и за ними.',
          'Соя афтод. Ба ҳалқаи рост раву ба Хуршед ва Сафар гӯш деҳ. Қарор ба ту ва ба онҳо мемонад.',
          'Shadow has fallen. Hear Khurshed and Safar at the rim to the right. The decision is still yours and theirs.')};
      }
      if(here===HISOR_GATE_ROOM)return {zone:'hisor',room:HISOR_SEAL_TRIAL_ROOM,detailed:true,text:local(
        'От самовара вправо к настилу, затем вверх к пробному затвору. Свет для подъёма не нужен.',
        'Аз самовор ба рост то тахтасанг, сипас ба боло назди оббанди озмоишӣ. Барои баромадан нур лозим нест.',
        'From the samovar, go right to the treads and climb to the trial seal. The climb needs no Light.')};
      if(here===HISOR_SEAL_TRIAL_ROOM)return (s.flags[HISOR_SEAL_TRIAL_READ]??0)>0
        ? watchLinked ? {zone:'hisor',room:HISOR_WATCH_CHANGE_ROOM,detailed:true,text:local(
          'След прочитан. Поднимись по двум уступам слева к Посту. К самовару можно спуститься по настилам.',
          'Пай хонда шуд. Аз ду зинаи чап ба посгоҳ баро. Аз тахтаҳо назди самовор фуромадан мумкин.',
          'You read the trace. Climb the two steps on the left for the Watch Post. The treads lead back to the samovar.')}
        : {zone:'hisor',room:HISOR_GATE_ROOM,detailed:true,text:local(
          'След прочитан. Дальнейший ход в камне; к самовару спустись по настилам.',
          'Пай хонда шуд. Роҳи пеш дар санг аст; аз зинаҳо назди самовор фуро.',
          'You read the trace. Stone blocks the way ahead; descend the treads to the samovar.')}
        : {zone:'hisor',room:HISOR_SEAL_TRIAL_ROOM,detailed:true,text:local(
          'Приоткрой затвор. После отклика удерживай Свет у борозды до метки и отпусти, не сходя с места.',
          'Оббандро каме кушо. Пас аз ҷавоб нурро назди ҷӯяк то нишона нигоҳ дору бе ҷунбиш сар деҳ.',
          'Open the trial seal a crack. Hold Light by the groove until the mark lights up, then release without moving.')};
      if(here===HISOR_WATCH_CHANGE_ROOM&&watchLinked){
        if((s.flags[HISOR_WATCH_CHANGE_KEPT]??0)>0)return wallLinked
          ? {zone:'hisor',room:HISOR_WALL_ROOM,detailed:true,text:local(
            'Сафар принял пост. К Стене — вниз через настилы слева. Пробный затвор остаётся справа.',
            'Сафар навбатро қабул кард. Сӯи Девор аз тахтаҳои чап поён фуро. Оббанди озмоишӣ аз рост аст.',
            'Safar has taken the watch. Drop through the left treads for the Wall. The Trial Seal remains to the right.')}
          : {zone:'hisor',room:HISOR_SEAL_TRIAL_ROOM,detailed:true,text:local(
          'Сафар принял пост. Дальше камень; обратный ход к пробному затвору справа.',
          'Сафар навбатро қабул кард. Пеш санг аст; роҳи бозгашт ба оббанди озмоишӣ аз рост аст.',
          'Safar has taken the watch. Stone blocks the way ahead; return to the Trial Seal on the right.')};
        return {zone:'hisor',room:HISOR_WATCH_CHANGE_ROOM,detailed:true,text:local(
          'У обода слева поговори с Сафаром. Останься рядом, пока он не возьмётся обеими руками.',
          'Назди ҳалқаи чап бо Сафар суҳбат кун. То ҳалқаро бо ду даст нагирад, назди ӯ бимон.',
          'Talk to Safar at the left rim. Stay nearby until he has both hands on it.')};
      }
      if(here===HISOR_WALL_ROOM&&wallLinked)return towerLinked
        ? {zone:'hisor',room:HISOR_TOWER_ROOM,detailed:true,text:local(
          'Башня слева. Подъём к Посту остаётся у скоб. За туром справа прохода нет.',
          'Бурҷ аз чап аст. Роҳи боло ба посгоҳ назди чангакҳо мемонад. Аз тур ба рост роҳ нест.',
          'Tower is to the left. The treads still lead to the Post. There is no way east past the cairn.')}
        : {zone:'hisor',room:HISOR_WALL_ROOM,detailed:true,text:local(
        'Пережди бросок беркута под сводом. Тур с отметками справа; назад к Посту налево и вверх по скобам.',
        'Зери тоқча аз ҳамлаи уқоб паноҳ гир. Нишони сангин аз рост; ба посгоҳ аз чапу боло баргард.',
        'Wait out the eagle under the overhang. The cairn is to the right; return left and climb the treads to the Post.')};
      if(here===HISOR_DUNGEON_ROOM&&dungeonLinked&&throneLinked&&(s.flags[HISOR_WATCH_CHANGE_KEPT]??0)>0)
        return {zone:'hisor',room:HISOR_THRONE_ROOM,detailed:true,text:local(
          'К Тронному залу вправо по сухой галерее. Фреска и водозабор необязательны.',
          'Ба Толори тахт аз долони хушк ба рост. Нақш ва обгир ихтиёрӣ ҳастанд.',
          'Take the dry gallery right to the Throne Hall. Both the fresco and the intake are optional.')};
      if(here===HISOR_DUNGEON_ROOM&&dungeonLinked)return {zone:'hisor',room:HISOR_DUNGEON_ROOM,detailed:true,text:local(
        'К фреске вправо по сухой галерее. Водозабор необязателен. Дальше камень; назад в Зал налево.',
        'Ба нақш аз толори хушк ба рост рав. Обгир ихтиёрӣ аст. Пеш санг; ба Толор аз чап баргард.',
        'Take the dry gallery right to the fresco. The intake is optional. Stone blocks the east; the Hall is left.')};
      if(here===HISOR_HALL_ROOM&&hallLinked){
        if(dungeonLinked&&hisorHallDungeonReady(s.flags))return {zone:'hisor',room:HISOR_DUNGEON_ROOM,detailed:true,text:local(
          'Три чаши горят, запись сверена. К Подземелью — по скобам вниз и вправо за каменное ребро.',
          'Се коса фурӯзон аст, сабт муқоиса шуд. Ба Зиндон аз зинаҳо поён ва паси теғаи санг ба рост рав.',
          'Three bowls are lit and the record was witnessed. Take the treads down and turn right past the stone rib.')};
        if((s.flags[HISOR_HALL_OPEN]??0)>0)return {zone:'hisor',room:(s.flags[HL.done]??0)>0?HISOR_HALL_ROOM:HISOR_OPEN_LEDGER_ROOM,detailed:true,
          text:(s.flags[HL.done]??0)>0?local(
            'Все чаши горят. Дальше камень; на западе верхний люк в Башню, нижний в Архив.',
            'Ҳамаи косаҳо фурӯзонанд. Пеш санг аст; дар ғарб даричаи боло ба Бурҷ ва поён ба Бойгонӣ мебарад.',
            'All bowls are lit. Stone blocks the way ahead; the west roof hatch leads to the Tower, the lower grate to the Archive.'):
          dungeonLinked?local('Все чаши горят. Для прохода сверяй книги у стола в Архиве. Туда ведёт западная решётка в полу.',
            'Ҳамаи косаҳо фурӯзонанд. Барои гузаштан назди мизи Бойгонӣ китобҳоро муқоиса кун. Панҷараи ғарбӣ ба он мебарад.',
            'All bowls are lit. Compare the books at the Archive desk to open the passage. Use the west floor grate.'):
          local('Все чаши горят. Для свидетельства вернись в Архив через нижнюю решётку на западе. Дальше камень.',
            'Ҳамаи косаҳо фурӯзонанд. Барои шоҳидӣ аз панҷараи поёнии ғарбӣ ба Бойгонӣ баргард. Пеш санг аст.',
            'All bowls are lit. Return through the west floor grate to witness the books in the Archive. Stone blocks the way ahead.')};
        const n=hisorHallLampCount(s.flags);
        return {zone:'hisor',room:HISOR_HALL_ROOM,detailed:true,text:s.abilities.includes('light')?local(
          `Чаши ${n}/3: две наверху, третья под каменным ребром. У каждой стой и удерживай Свет. Кристалл у западных люков.`,
          `Косаҳо ${n}/3: дуто боло, сеюм зери теғаи санг. Назди ҳар яке истода, Нурро нигоҳ дор. Булӯр назди даричаҳои ғарбӣ аст.`,
          `Bowls ${n}/3: two above, a third below the stone rib. Stand by each and hold Light. The crystal is near the west hatches.`):
          local('Чашам нужна способность Свет. Верхний люк слева ведёт к Башне, нижняя решётка — в Архив.',
            'Барои косаҳо қобилияти Нур лозим аст. Даричаи болои чап ба Бурҷ, панҷараи поён ба Бойгонӣ мебарад.',
            'The bowls require the Light ability. The upper west hatch leads to the Tower, and the floor grate to the Archive.')};
      }
      if(here===HISOR_TOWER_ROOM&&towerLinked&&hallLinked&&((s.flags[HL.done]??0)>0||(s.flags[HISOR_WATCH_CHANGE_KEPT]??0)<=0))
        return {zone:'hisor',room:HISOR_HALL_ROOM,detailed:true,text:local(
          'Тёмный зал под средней шахтой. Нижняя западная решётка ведёт не туда. На Крепостную стену — вправо.',
          'Толори торик зери чоҳи миёна аст. Панҷараи поёнии ғарбӣ ба он намебарад. Девори қалъа аз рост аст.',
          'Dark Hall is below the middle shaft. The west floor grate is a different route. The Fortress Wall is right.')};
      if(here===HISOR_TOWER_ROOM&&towerLinked)return ledgerLinked&&(s.flags[HISOR_WATCH_CHANGE_KEPT]??0)>0
        ? {zone:'hisor',room:HISOR_OPEN_LEDGER_ROOM,detailed:true,text:local(
          'Пережди выпад рыцаря. В Архив — вниз через скобы на западе. На Крепостную стену — вправо.',
          'Аз зарбаи савора гузар. Ба Бойгонӣ аз чангакҳои ғарб поён; ба Девори қалъа аз рост.',
          'Wait out the knight. Take the west treads down to the Archive. The Fortress Wall is right.')}
        : {zone:'hisor',room:HISOR_TOWER_ROOM,detailed:true,text:local(
        'На западе плита поддаётся с востока, за ней камень. Пережди выпад рыцаря; к Стене — направо.',
        'Лавҳаи ғарб аз шарқ мешиканад, паси он санг аст. Зарбаи савораро интизор шав; роҳи Девор аз рост.',
        'Strike the west plate from the east; there is solid stone behind it. Wait out the knight’s lunge. The Wall is right.')};
      if(here===HISOR_OPEN_LEDGER_ROOM&&ledgerLinked)return (s.flags[HL.done]??0)>0
        ? hallLinked ? {zone:'hisor',room:HISOR_HALL_ROOM,detailed:true,text:local(
          'Строка осталась открытой. В Тёмный зал — по восточным скобам наверх. К Башне отдельный западный люк.',
          'Сатр холӣ монд. Ба Толори торик аз зинаҳои шарқӣ боло. Даричаи ҷудои ғарбӣ ба Бурҷ мебарад.',
          'The line was left open. Climb the east treads to the Dark Hall. A separate west hatch leads to the Tower.')}
        : {zone:'hisor',room:HISOR_TOWER_ROOM,detailed:true,text:local(
          'Строка осталась открытой. Дальше камень; к Башне по сухим скобам наверх.',
          'Сатр холӣ монд. Роҳи пеш санг аст; ба Бурҷ аз чангакҳои хушк баро.',
          'The line was left open. Stone blocks the way ahead; climb the dry treads back to the Tower.')}
        : {zone:'hisor',room:HISOR_OPEN_LEDGER_ROOM,detailed:true,text:local(
          'Прочти приказы наверху и книгу приёма внизу справа. Затем сверяй их у стола слева.',
          'Фармонҳоро боло ва китоби қабулро поён аз рост бихон. Баъд назди мизи чап муқоиса кун.',
          'Read the orders upstairs and arrivals downstairs on the right. Then compare them at the desk on the left.')};
    }
    const hisor = hisorGateGoal(s, currentRoom ?? s.room);
    if (hisor) return hisor;
    // In either newly opened room, the local task is more useful than a
    // city side job or the last checkpoint. On a Lake room, keep Lake goals.
    if (!atlas && currentRoom === 'v_wall' && (s.flags['boss:dev'] || s.bosses.includes('dev'))) {
      if (!s.abilities.includes('wall')) return { zone: 'varzob', room: 'v_wall',
        text: local('Возьми знак скоб на нижней сухой полке.',
          'Нишони чангакҳоро аз рафи хушки поён гир.',
          'Take the bronze mark on the lower dry shelf.') };
      if (!s.visited.includes('v_pass')) return { zone: 'varzob', room: 'v_pass',
        text: local('Со знаком скоб поднимись к верхнему люку Расщелины.',
          'Бо нишони чангакҳо ба даричаи болоии Шикоф баро.',
          'With the bronze mark, climb to the upper hatch of the Fissure.') };
    }
    if (!atlas && currentRoom === 'v_pass') return (s.flags[UPPER_BEACON] ?? 0) > 0
      ? { zone: 'lake', room: 'l_shore', text: local('Фонарь горит. К Берегу через решётку слева.',
        'Чароғ фурӯзон аст. Аз панҷараи чап ба Соҳил рав.',
        'The beacon is lit. Take the left grille to the Shore.') }
      : { zone: 'varzob', room: 'v_spring', text: local('Справа, у Горячего ключа, можно передохнуть и поговорить с Чашмой.',
        'Дар тарафи рост, назди Чашмаи гарм, дам гир ва бо Чашма суҳбат кун.',
        'Head right to the Hot Spring to rest and speak with Chashma.') };
    if (!atlas && currentRoom === 'v_spring') {
      if (s.flags[UPPER_BEACON]) return { zone: 'varzob', room: 'v_pass',
        text: local('Фонарь горит. Иди влево на Перевал, затем через левую решётку к Берегу.',
          'Чароғ фурӯзон аст. Ба чап ба Ағба рав, сипас аз панҷараи чап ба Соҳил.',
          'The beacon is lit. Go left to the Pass, then through its left grille to Shore.') };
      return !s.flags['song:water']
        ? { zone: 'varzob', room: 'v_spring', text: local('Чашма ждёт на сухом берегу перед тёплой водой.',
          'Чашма дар соҳили хушк, пеш аз оби гарм, мунтазир аст.',
          'Chashma is on the dry bank before the warm pool.') }
        : { zone: 'varzob', room: s.visited.includes('v_upper_channel') ? 'v_pass' : 'v_upper_channel',
          text: s.visited.includes('v_upper_channel')
            ? local('К Перевалу — по сухой тропе влево. К верхнему стоку — по полкам вверх.',
              'Ба Ағба аз пайроҳаи хушки чап рав. Ба новаи боло аз рафҳо баро.',
              'Follow the dry path left for the Pass or the shelves up to the channel.')
            : local('У Верхнего стока прыгни с каменной полки на доски, затем ещё раз в проём.',
              'Дар Новаи боло аз рафи сангин ба тахтаҳо ҷаҳ, сипас ба даҳона.',
              'At the upper channel, jump from the stone ledge onto the boards, then up again through the hatch.') };
    }
    if (!atlas && currentRoom === 'v_upper_channel') return s.flags[UPPER_BEACON]
      ? { zone: 'varzob', room: 'v_spring',
        text: local('К Чашме — вниз сквозь доски у скоб. На Перевале открыта левая решётка.',
          'Ба Чашма аз тахтаҳои назди чангакҳо фуро. Панҷараи чапи Ағба боз аст.',
          'Drop through the boards by the brackets to Chashma. The Pass’s left grille is open.') }
      : { zone: 'varzob', room: 'v_upper_beacon',
        text: local('Два отскока от стен ведут к правому выходу и верхнему фонарю.',
          'Ду ҷаҳиш аз деворҳо ба баромади рост ва чароғи боло мебаранд.',
          'Two wall kicks lead to the right exit and the upper beacon.') };
    if (!atlas && currentRoom === 'v_upper_beacon') return s.flags[UPPER_BEACON]
      ? { zone: 'varzob', room: 'v_top',
        text: local('Решётка на Перевале открыта. Спустись сквозь средние доски к Орлиным скалам.',
          'Панҷараи Ағба боз аст. Аз тахтаҳои миёна ба Сангҳои уқоб фуро.',
          'The Pass grille is open. Drop through the middle boards for Eagle Crags.') }
      : { zone: 'varzob', room: 'v_upper_beacon',
        text: local('Поднимись к линзе. Действие: «Зажечь фонарь».',
          'Ба назди линза баро. Амал: «Чароғро фурӯзон кун».',
          'Climb to the lens and choose “Light the beacon.”') };
    if (!atlas && currentRoom === 'v_top') return { zone: 'varzob', room: 'v_spring',
      text: local('К Горячему ключу — налево по верхней галерее. К уступам беркута — вниз.',
        'Ба Чашмаи гарм аз гузаргоҳи боло ба чап рав. Ба рафҳои уқоб фуро.',
        'Take the upper gallery left to the Spring, or drop to the eagle ledges.'),
    };
    const west = !atlas ? expeditionWestGoal(s, currentRoom, getRoom) : null;
    if (west) return west;
    const threshold = !atlas ? expeditionThresholdGoal(s, currentRoom, !!getRoom('r_threshold_yard'), !!getRoom('r_hall1'), !!getRoom('r_shrine'), !!getRoom('r_court'), !!getRoom('r_temple'), !!getRoom('r_sogd_rail'), !!getRoom('r_sogd_daylight'), !!getRoom('r_market'), !!getRoom('r_crypt'), !!getRoom('r_boss'), !!getRoom('r_deep'), !!getRoom('r_sogd_edict'), !!getRoom('r_sogd_cloth'), !!getRoom('r_sogd_gate_top'), !!getRoom('r_sogd_gate_inside'), !!getRoom('r_sogd_cistern'), !!getRoom('r_sogd_names'), !!getRoom('k_entry'), !!getRoom('k_crystal'), !!getRoom('k_shrine'), !!getRoom(FANN_MAZE_ROOM), !!getRoom(FANN_ROOTS_ROOM), !!getRoom(FANN_ASCENT_ROOM), !!getRoom(FANN_GALLERY_ROOM), !!getRoom(FANN_ECHO_ROOM), !!getRoom(FANN_WELL_ROOM), !!getRoom(FANN_DARK_ROOM), !!getRoom(FANN_DRAIN_ROOM), !!getRoom(FANN_SIPHON_ROOM), !!getRoom(FANN_BELLOWS_ROOM)) : null;
    if (threshold) return threshold;
    const lake = !atlas ? expeditionLakeGoal(s, currentRoom, !!getRoom('r_stair'), !!getRoom('r_watch')) : null;
    if (lake) return lake;
    const main = cityRoute(s);
    const current = main.room ? main : addressRoute(s);
    const city = current.room ? current : firstBusRoute(s);
    if (city.room && !s.visited.includes('v_foot')) return { zone: 'city', room: city.room, text: city.text };
    const road = roadGoal(s);
    const next = road.room ? road : floatGoal(s);
    if (!next.room && city.room) return { zone: 'city', room: city.room, text: city.text };
    if (!next.room && !s.flags[CLIFF.crossing]) return { zone: 'varzob', room: 'v_cliff', text: s.flags[CLIFF.braced]
      ? local('На Обрыве закрепи настил у стопора справа от скобы.', 'Дар Ҷарӣ тахтаҳоро бо фишанги тарафи рост маҳкам кун.', 'At the cliff, secure the deck by the lock right of the catch.')
      : local('От нижней полки Водопада иди вправо к Обрыву. Ударь сверху по левому устою, затем по бегущей скобе.',
        'Аз рафи поёни Шаршара ба рост ба Ҷарӣ рав. Аввал ба такягоҳи чап, сипас ба чангаки равон аз боло бизан.',
        'Go right from the lower falls shelf. Strike down on the left anchor, then on the moving catch.') };
    if (!next.room && s.flags[CLIFF.crossing] && !s.visited.includes('v_ledge')) {
      return { zone: 'varzob', room: 'v_ledge',
        text: local('Настил закреплён. По правым полкам Обрыва поднимись к верхней решётке и прыгни в проём.',
          'Тахтаҳо маҳкам шуданд. Аз рафҳои рости Ҷар ба панҷараи боло бирас ва аз миёна ҷаҳ.',
          'The deck is secure. Climb the right-hand ledges at the Cliff and jump through the upper hatch.') };
    }
    if (!next.room && s.flags[CLIFF.crossing] && s.visited.includes('v_ledge') &&
        !s.flags['boss:dev'] && !s.bosses.includes('dev')) {
      return { zone: 'varzob', room: 'v_bridge',
        text: local('На Карнизе поднимись по доскам к левому выходу. На мосту шаг за метку начнёт бой с Девом.',
          'Дар Карниз аз тахтаҳо ба баромади чап баро. Аз нишонаи пул гузарӣ, ҷанг бо Дев сар мешавад.',
          'Climb the Cornice boards to the left exit. Crossing the deck marker starts Dev’s fight.') };
    }
    if (!next.room && (s.flags['boss:dev'] || s.bosses.includes('dev'))) {
      if (!s.abilities.includes('wall')) return { zone: 'varzob', room: 'v_wall',
        text: local('За Мостом иди влево, к знаку скоб в Расщелине.',
          'Аз Пул ба чап, ба нишони чангакҳо дар Шикоф рав.',
          'Beyond the Bridge, head left to the bronze mark in the Fissure.') };
      if (!s.visited.includes('v_pass')) return { zone: 'varzob', room: 'v_pass',
        text: local('Со знаком скоб поднимись к верхней решётке Расщелины.',
          'Бо нишони чангакҳо ба панҷараи болоии Шикоф баро.',
          'With the bronze mark, climb to the upper hatch of the Fissure.') };
    }
    return { zone: 'varzob', room: next.room, text: next.text };
  }
  const coda = afterwatchGoal(s, currentRoom ?? s.room);
  if (coda) return { zone: 'hisor', room: 'h_gate', text: coda };
  if (priceEndingPending(s)) {
    const { lines, total } = priceEndingReadiness(s);
    return { zone: 'hisor', room: 'h_throne', text: `Решение у печати. Песня: ${lines}/${total}. Можно вернуться.` };
  }
  for (const st of SONG_STEPS) {
    if (st.ability) {
      if (st.ability === 'pogo' && !s.abilities.includes('pogo') && !s.flags[ROAD.done] && !ROAD_LEGACY.some((id) => s.visited.includes(id))) {
        if (!s.flags[ROAD.brief]) return { zone: 'varzob', room: 'v_foot', text: 'Насиба ждёт на остановке над Телебашней. Дорогу пока не открыли.' };
        if (!s.flags[ROAD.signal]) return { zone: 'varzob', room: 'v_road_transfer', text: 'Под навесами налево. Переедь на канатной площадке и подними дорожный флажок.' };
        return { zone: 'varzob', room: 'v_foot', text: 'Вернись к Насибе на Подножие: дневной флажок уже виден.' };
      }
      if (st.ability === 'swim' && !s.abilities.includes('swim') && !s.flags[UPPER_BEACON] &&
          !s.flags['boss:nahang'] && !s.bosses.includes('nahang')) {
        if (s.visited.includes('v_upper_channel') || s.visited.includes('v_upper_beacon'))
          return { zone: 'varzob', room: 'v_upper_beacon', text: 'От Горячего ключа вверх и вправо по Каналу стока. Зажги фонарь над ущельем: он откроет дорогу к озеру.' };
        return { zone: 'varzob', room: 'v_spring', text: 'Дорога к озеру пока закрыта. У Горячего ключа взберись по стене к верхнему фонарю.' };
      }
      if (st.ability === 'hook' && !s.abilities.includes('hook') && !s.flags[W.ready] && !s.flags['boss:leopard']
          && !s.bosses.includes('leopard') && !WATCH_ROUTE_LEGACY.some((id) => s.visited.includes(id))) {
        if (!s.flags[W.clear]) return { zone: 'pamir', room: 'p_watch_gully', text: 'С Ветреного уступа иди вправо. Сбей лёд со стопора ударом сверху.' };
        if (!s.flags[W.call]) return { zone: 'pamir', room: 'p_watch_board', text: 'Вызови Мадину по трубе у журнала дежурных.' };
        return { zone: 'pamir', room: 'p_watch_board', text: 'Поднимись к ручке заслонки. Потом вернись на Ветреный уступ и поднимись к святилищу.' };
      }
      if (st.ability === 'light' && !s.abilities.includes('light') && !s.flags[THRESHOLD.witnessed] && !THRESHOLD_LEGACY.some((id) => s.visited.includes(id))) {
        if (!['r_stair', 'r_watch', 'r_threshold_yard'].some((id) => s.visited.includes(id)))
          return { zone: 'lake', room: 'l_tunnel', text: 'Из Катера в Подводный ход. Верхний поток влево, к Ступеням.' };
        return { zone: 'ruins', room: 'r_threshold_yard', text: 'Со Ступеней налево мимо башни. Смотритель ждёт во Дворе порога.' };
      }
      // Бронзовый страж ещё не открывает восточный выход из Зала имён.
      if (st.ability === 'double' && !s.flags[SOGD_PUBLIC]
          && !(s.flags['boss:dark'] || s.bosses.includes('dark'))
          && !SOGD_EVACUATION_LEGACY.some((id) => {
            if(!s.visited.includes(id))return false;
            const room=id==='p_camp'&&!atlas?getRoom(id):undefined;
            return !room||!isAuthoredPamirCamp(room);
          })) {
        if (!s.flags['sogd_edict:open'])
          return { zone: 'ruins', room: 'r_sogd_edict', text: expedition && !atlas && getRoom('r_sogd_edict')
            ? local('С Провала налево. В нижней палате держи Свет у печати.',
              'Аз Чуқурӣ ба чап рав. Дар толори поён назди мӯҳр Нурро нигоҳ дор.',
              'Go left from the Drop. In the lower hall, hold Light at the seal.')
            : 'С Провала налево. Посвети на приказ в Палате печатей.' };
        if (!atlas && getRoom('r_sogd_edict') && !getRoom('r_sogd_cloth')) return {
          zone: 'ruins', room: 'r_sogd_edict',
          text: local('Приказ можно перечитать в Палате печатей. Путь дальше на запад ещё закрыт.',
            'Фармонро дар Толори мӯҳрҳо дубора хондан мумкин. Роҳи ғарбӣ ҳанӯз баста аст.',
            'You can reread the order in the Hall of Seals. The onward way west is still sealed.'),
        };
        if (!s.flags['sogd_cloth:open'])
          return { zone: 'ruins', room: 'r_sogd_cloth', text: expedition && !atlas && getRoom('r_sogd_cloth')
            ? local('Обойди раму и держи Свет изнутри.', 'Аз гирди чорчӯба гузар ва аз дарун Нурро нигоҳ дор.', 'Go round the frame and hold Light on its inner side.')
            : 'В Красильных сводах поднимись к полотну и посвети на него.' };
        if (!atlas && getRoom('r_sogd_cloth') && !getRoom('r_sogd_gate_top')) return {
          zone: 'ruins', room: 'r_sogd_cloth',
          text: local('Обе записи прочитаны. Западный выход пока закрыт.',
            'Ҳар ду навишта хонда шуданд. Роҳи ғарбӣ ҳоло баста аст.',
            'You read both accounts. The west exit is still sealed.'),
        };
        if (!atlas && getRoom('r_sogd_gate_top') && !getRoom('r_sogd_gate_inside')) return {
          zone: 'ruins', room: 'r_sogd_gate_top',
          text: local('Из Сводов налево к Западным воротам. Доска висит над засовом.',
            'Аз Тоқҳо ба чап, ба Дарвозаи ғарбӣ рав. Лавҳа болои занҷирак аст.',
            'Go left from the Vaults to the West Gate. The board hangs over the bolt.'),
        };
        if (!atlas && getRoom('r_sogd_gate_inside') && !getRoom('r_sogd_cistern')) return {
          zone: 'ruins', room: 'r_sogd_gate_inside',
          text: local('С нижней площадки ворот спустись в люк водоносов. Обратно — по тем же настилам.',
            'Аз саҳни поён ба даричаи обкашон фуро. Аз ҳамон тахтаҳо баргард.',
            'Take the hatch from the lower landing at the gate. The same boards lead back.'),
        };
        if (!s.visited.some((id) => id === 'r_sogd_gate_inside' || id === 'r_sogd_cistern' || id === 'r_sogd_names'))
          return { zone: 'ruins', room: 'r_sogd_gate_top', text: 'Из Красильных сводов налево, под Западные ворота.' };
        return { zone: 'ruins', room: 'r_sogd_names', text: 'В Зале имён посвети на обе записи у дальней решётки.' };
      }
      if (s.abilities.includes(st.ability)) continue;
      return { zone: st.zone, room: st.room, text: 'Здесь ждёт святилище и новый дар. На карте цель мерцает золотом.' };
    }
    if (st.boss && (s.flags['boss:' + st.boss] || s.bosses.includes(st.boss))) continue;
    if (st.boss === 'dev') {
      if (!s.flags[CLIFF.crossing]) {
        if (!s.flags[CLIFF.sluice]) return { zone: 'varzob', room: 'v_gorge', text: 'Отведи воду ударом сверху по заслонке в Камнепаде.' };
        if (!s.flags[CLIFF.braced]) return { zone: 'varzob', room: 'v_cliff', text: 'На Обрыве ударь сверху сначала по левому устою, затем по бегущей скобе.' };
        return { zone: 'varzob', room: 'v_cliff', text: 'Настил закреплён. С правого уступа Обрыва поднимайся к мосту.' };
      }
      return { zone: 'varzob', room: 'v_bridge', text: 'С Обрыва поднимись справа на Карниз. С Карниза прыгни на левый уступ и иди влево к Мосту Дева.' };
    }
    if (st.boss === 'serpent' && s.flags.c_dispatch_done && !s.flags.c_caller_met && !s.visited.includes('c_boss'))
      return { zone: 'city', room: 'c_last_call', text: 'От Окна диспетчерской иди вправо через Коммутатор. Мастер ещё в будке.' };
    if (st.boss === 'dark' && !s.flags.fann_echo_addressed)
      return { zone: 'caves', room: 'k_fann_echo', text: 'Камера отзвука — слева от Корней гор.' };
    if (st.boss === 'leopard') {
      if (!s.flags.pamir_relief_done) {
        return s.flags.pamir_rope_set
          ? { zone: 'pamir', room: 'p_relief_winch', text: 'На Канатной станции подними дозорного лебёдкой.' }
          : { zone: 'pamir', room: 'p_relief_ledge', text: 'На Карнизе страховки зацепи золотое кольцо.' };
      }
      // Старый визит обходит только ворота донесения, не ворота спасения.
      if (!s.flags[R.sent] && !PAMIR_RETURN_LEGACY.some((id) => s.visited.includes(id)))
        return { zone: 'pamir', room: 'p_return_vane', text: s.flags[R.raised]
          ? 'На Сигнальном выступе прочти ответ в верхнем оконце.'
          : 'Потяни красное кольцо нитью света. Оно за станцией.' };
    }
    if (st.boss === 'shadow' && !s.visited.some((id) => id.startsWith('h_'))) {
      const route = s.visited.includes('c_roof') ? '«В путь»: Крыши. Вниз в Переулок и налево.' : 'В Душанбе: с Крыш вниз, затем налево.';
      return { zone: 'city', room: 'c_alley', text: route };
    }
    if (st.boss === 'shadow' && expedition && !atlas && isLinkedHisorFace(getRoom(HISOR_GATE_ROOM)) && !getRoom('h_seal_test'))
      return { zone:'hisor',room:HISOR_GATE_ROOM,text:local(
        'У Ворот Хисора проверь сигнальное окно и отдохни у самовара. Дальше проход пока закрыт. В Переулок — вправо.',
        'Назди Дарвозаи Ҳисор равзанаи ишораро бин ва назди самовор дам гир. Роҳи пеш ҳоло баста аст. Ба кӯчаи танг аз рост баргард.',
        'At Hisor Gate, check the signal window and rest at the samovar. The way ahead is still closed. Return to the Alley to the right.') };
    if (st.boss === 'shadow' && s.flags[R.sent] && !s.bosses.includes('shadow') &&
        !s.flags[HL.done] && !HISOR_LEDGER_LEGACY.some((id) => s.visited.includes(id))) {
      if (!s.flags.hisor_watch_kept)
        return { zone: 'hisor', room: 'h_seal_test', text: 'От Ворот Хисора поднимись к пробному затвору. Сафар ждёт дальше у поста.' };
      return { zone: 'hisor', room: 'h_open_ledger', text: 'Из Тёмного зала иди влево в Архив открытой смены. Сверь обе книги у стола.' };
    }
    if (st.boss === 'nahang') {
      if (s.bosses.includes('nahang')) continue;
      if (s.flags[GUIDE.done]) return { zone: 'lake', room: 'l_deep', text: 'Белый флажок поднят. Оба спуска в Глубину открыты.' };
      if (!s.flags[GUIDE.line]) return { zone: 'lake', room: 'l_guide_inlet', text: 'Зебо ждёт в Бухте, слева от Пещеры пловца.' };
      if (!s.flags[GUIDE.bell]) return { zone: 'lake', room: 'l_guide_bell', text: 'Нырни слева от Зебо. Звонок за Раздвоенным потоком.' };
      return { zone: 'lake', room: 'l_guide_inlet', text: 'К Зебо за флажком. Нижний поток несёт в Бухту.' };
    }
    return {
      zone: st.zone,
      room: st.room,
      text: st.boss === 'shadow' ? 'Шесть стражей спят. Тень ждёт на троне крепости.' : 'Страж этой зоны ещё не спит. За ним — дорога дальше.',
    };
  }
  const verses = songCount(s);
  if (verses < SONG.length || s.frescoes.length < FRESCO_IDS.length)
    return { zone: 'city', room: null, text: `Песня: ${verses}/${SONG.length}. Фрески: ${s.frescoes.length}/${FRESCO_IDS.length}. Можно вернуться.` };
  return { zone: 'tugai', room: null, text: 'Всё главное найдено. Остались тайники, поручения и стражи вне песни.' };
}
