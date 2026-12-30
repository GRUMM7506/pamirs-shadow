import type { SaveData } from '../game/save';
import { local } from './lost-address';
import { CAISSON_ROOM } from '../world/expedition-pier-caissons';
import { SPILLWAY_ROOM } from '../world/expedition-pier-spillway';

const lakeRooms = new Set([
  'l_aqueduct', 'l_shallows', 'l_shore', 'l_cliffs', 'l_village', 'l_pier',
  'l_ruinsub', 'l_cave', 'l_reeds', 'l_reflect', 'l_guide_inlet', 'l_guide_current',
  'l_guide_bell', 'l_tunnel', 'l_wreck', 'l_deep',
]);

const goal = (room: string | null, ru: string, tg: string, en: string) =>
  ({ zone: 'lake' as const, room, text: local(ru, tg, en) });

const ruinsGoal = (room: string, ru: string, tg: string, en: string) =>
  ({ zone: 'ruins' as const, room, text: local(ru, tg, en) });

/** Journal and map use the room the player is in, not the room of their last samovar. */
export function expeditionLakeGoal(s: SaveData, room?: string, stepsBuilt = false, watchBuilt = false) {
  if (!room) return null;
  if (watchBuilt && room === 'r_watch') return s.frescoes.includes('ruins_watch')
    ? ruinsGoal('r_watch',
      'Порог во двор пока закрыт. К Ступеням возвращайся через верхний проход справа.',
      'Остонаи ҳавлӣ ҳоло баста аст. Ба Зинаҳо аз гузаргоҳи болоии рост баргард.',
      'The courtyard threshold is still closed. The upper right passage returns to the Steps.')
    : ruinsGoal('r_watch',
      'Осмотри фреску о двух хранителях огня в Дозорной башне.',
      'Дар Бурҷи дидбонӣ ба деворнигораи ду посбони оташ нигар.',
      'Look for the mural of the two firekeepers in the Watchtower.');
  if (stepsBuilt && room === 'r_stair' && watchBuilt) return ruinsGoal('r_watch',
    'По кирпичным уступам влево, к Дозорной башне. Колонный зал пока закрыт.',
    'Аз рафҳои хиштин ба чап, ба Бурҷи дидбонӣ рав. Толори сутундор ҳоло баста аст.',
    'Climb the brick ledges left to the Watchtower. The Pillared Hall is still closed.');
  if (stepsBuilt && room === 'r_stair') return ruinsGoal('r_stair',
    'Поднимись к глиняной башне. Обратно к Подводному ходу — через нижний проём справа.',
    'Ба бурҷи гилин баро. Ба Гузаргоҳи зериобӣ аз даричаи поёнии рост баргард.',
    'Climb towards the clay tower. Use the lower right opening to return to the Underwater Passage.');
  if (room === SPILLWAY_ROOM) return goal(CAISSON_ROOM,
    'Нижняя струя несёт к Кессонам. В правой чаше всплыви к проёму; под колпаком можно вдохнуть.',
    'Ҷараёни поён ба Кессонҳо мебарад. Дар ҳавзи рост ба сӯйи гузаргоҳ боло шино; зери тоқ нафас гир.',
    'The lower current leads back to the caissons. In the right basin, rise to the opening; the hood has air.');
  if (room === CAISSON_ROOM) return goal('l_wreck',
    'К Катеру — через верхний люк у первого воздушного кармана. Это боковая ветка.',
    'Ба Қаиқ аз даричаи болои назди нахустин паноҳгоҳи ҳавоӣ баргард. Ин шохаи ҷудогона аст.',
    'The upper hatch by the first air pocket returns to the wreck. This is a side branch.');
  if (!lakeRooms.has(room)) return null;
  const f = s.flags;
  const won = (f['boss:nahang'] ?? 0) > 0 || s.bosses.includes('nahang');
  if (watchBuilt && won && room === 'l_guide_current' && s.abilities.includes('swim')) return ruinsGoal('r_watch',
    'К башне — вниз через решётку под нижним воздушным колоколом. К Бухте — вправо вверху.',
    'Ба бурҷ аз панҷараи зери занги поёнии ҳавоӣ фуро. Халиҷ аз тарафи рости болост.',
    'For the Watchtower, dive below the lower air bell and through the grille. The Cove is upper right.');
  // This is a promised handover, not a new gate. After the actual pump receipt,
  // route to Saodat before the optional departure. Once the log is received,
  // the already-existing exits resume their ordinary guidance.
  if (stepsBuilt && won && (f.l_hold_drained ?? 0) > 0 &&
      (f['talk:expedition:trapped'] ?? 0) > 0 && !(f.l_boat_log > 0)) {
    if (room === 'l_wreck') return goal('l_wreck',
      'Насос сработал. Поговори с Саодат наверху: она обещала достать сумку Манижи.',
      'Насос кор кард. Дар боло бо Саодат гап зан: ӯ ваъда дод, ки халтаи Манижаро мегирад.',
      'The pump worked. Talk to Saodat above: she promised to fetch Manizha\'s bag.');
    if (room === 'l_deep' || room === 'l_tunnel') return goal('l_wreck',
      'Насос сработал. Вернись к Саодат в верхнюю рубку Катера.',
      'Насос кор кард. Ба назди Саодат, ба рубкаи болои Қаиқ баргард.',
      'The pump worked. Return to Saodat in the wreck\'s upper cabin.');
  }
  if (stepsBuilt) {
    if (won) {
      if (room === 'l_tunnel') return ruinsGoal('r_stair',
        'К ступеням Панжакента — через решётку слева внизу. Катер остаётся справа.',
        'Ба зинаҳои Панҷакент аз панҷараи чапи поён рав. Қаиқ дар рост аст.',
        'The Panjakent Steps are through the lower left grille. The wreck is still to the right.');
      if (room === 'l_wreck') return goal('l_tunnel',
        'К Панжакенту — нырни через люк и плыви налево под рубкой. Саодат наверху.',
        'Ба Панҷакент аз дарича ғӯта зану зери рубка ба чап шино кун. Саодат дар боло аст.',
        'For Panjakent, dive through the hatch and swim left under the cabin. Saodat is above.');
      if (room === 'l_deep') return goal('l_wreck',
        'К Панжакенту — налево через Катер. Насос остаётся на дальнем востоке.',
        'Ба Панҷакент аз Қаиқ ба чап рав. Насос дар шарқи дур аст.',
        'Go left through the wreck for Panjakent. The pump is still at the far east.');
    } else {
      if (room === 'l_deep' && (f.l_guide_done || f.l_hold_drained || f.l_boat_log)) return goal('l_deep',
        'Позови Наҳанга у троса под медным колоколом. Насос — дальше справа.',
        'Наҳангро назди ресмон зери занги мисин бихон. Насос аз тарафи рост аст.',
        'Call Nahang at the rope under the copper bell. The pump is farther right.');
      if (f.l_boat_log && room === 'l_tunnel') return goal('l_wreck',
        'Решётка к Панжакенту закрыта. За Наҳангом плыви вправо через Катер.',
        'Панҷараи Панҷакент баста аст. Ба назди Наҳанг аз Қаиқ ба рост шино кун.',
        'The Panjakent grille is shut. Swim right through the wreck to reach Nahang.');
      if (f.l_boat_log && room === 'l_wreck') return goal('l_deep',
        'Саодат в безопасности. Плыви вправо в Глубину, к колоколу Наҳанга.',
        'Саодат дар амон аст. Ба рост, ба Қаъри об назди занги Наҳанг шино кун.',
        'Saodat is safe. Swim right to Nahang’s bell in the Deep.');
    }
  }
  if (f.l_boat_log && !stepsBuilt) return goal(null,
    'Саодат спасена. Дальше путь пока закрыт. Обратно — через Пещеру или к Отмелям через Глубину.',
    'Саодат наҷот ёфт. Давоми роҳ ҳоло баста аст. Аз Ғор ё аз Қаъри об ба соҳил баргард.',
    'Saodat is safe. The next route is closed for now. Return through the Cave or via the Deep to the Shallows.');

  // The upper beacon shortcut or an older slot can reach the Cove without
  // the Aqueduct power flag. Nearby directions should describe its live
  // exits, not send a swimmer all the way back to the old approach.
  if (room === 'l_guide_inlet' && s.abilities.includes('swim')) {
    if (!f.l_guide_done) return goal('l_guide_current',
      'Из Бухты плыви влево к Раздвоенному потоку. Дыши под сухими сводами.',
      'Аз Халиҷ ба чап, ба Ҷараёни дугона шино кун. Зери тоқҳои хушк нафас гир.',
      'Swim left out of the Cove to the Split Current. Breathe under dry arches.');
    return goal('l_cave',
    'Из Бухты — направо в Пещеру пловца. После звонка там открыт нижний ход.',
    'Аз Халиҷ ба рост, ба Ғори шиновар рав. Пас аз занг гузаргоҳи поён кушода аст.',
    'Head right out of the Cove to the Cave. The bell opened the lower passage.');
  }

  if (f.l_hold_drained && room === 'l_shallows') return goal('l_deep',
    'Насос сработал. В Глубину теперь можно спуститься под западным щитом.',
    'Насос кор кард. Аз зери сипари ғарбӣ ба Қаъри об фуро.',
    'The pump is on. Drop below the western panel to the Deep.');
  if (f.l_hold_drained && (room === 'l_deep' || room === 'l_wreck')) return goal('l_wreck',
    room === 'l_wreck' ? 'Насос сработал. Поговори с Саодат в верхней рубке.' : 'Насос сработал. Вернись к Саодат в рубку Катера.',
    room === 'l_wreck' ? 'Насос кор кард. Дар рубкаи боло бо Саодат гап зан.' : 'Насос кор кард. Ба назди Саодат, ба рубкаи Қаиқ баргард.',
    room === 'l_wreck' ? 'The pump worked. Speak to Saodat in the upper cabin.' : 'The pump worked. Return to Saodat in the wreck’s cabin.');

  if (room === 'l_aqueduct') return goal('l_shallows',
    'От самовара влево к краю. Держи прыжок; рывок на вершине. Потом вверх к левому люку.',
    'Аз самовор ба чап, то лаба рав. Ҷаҳишро дор; дар боло ҷаҳиши тез кун. Сипас ба даричаи чап баро.',
    'Go left from the samovar to the edge. Hold Jump, then dash at the top. Climb to the left hatch.');
  if (!f.l_supply_live) return goal('l_shallows',
    'По каналу влево. Длинные пролёты — прыжок с рывком. Поднимись к щиту и ударь по рубильнику.',
    'Аз канал ба чап рав. Аз фосилаҳои дароз бо ҷаҳиши тез гузар. Ба сипар баро ва ба калид бизан.',
    'Head left along the channel. Jump and dash across the long gaps. Climb to the panel and strike the switch.');

  if (room === 'l_shallows') return goal('l_shore',
    'Питание есть. К Берегу — через верхний люк справа, не через нижнюю решётку.',
    'Барқ омад. Ба Соҳил аз даричаи болоии рост баро, на аз панҷараи поён.',
    'Power is on. Use the upper right hatch to the Shore, not the lower grate.');
  if (room === 'l_shore') return goal('l_cliffs',
    'С Берега держись сухих полок и иди влево, к Скалистому берегу.',
    'Дар Соҳил аз рафҳои хушк ба чап, ба соҳили санглох рав.',
    'Follow the dry shore ledges left to the Rocky Shore.');
  if (room === 'l_cliffs') return goal('l_village',
    'Влево через разломы. На средней полке приземлись: она вернёт рывок.',
    'Аз шикофҳо ба чап гузар. Ба рафи миёна нишин, то ҷаҳиши тез барқарор шавад.',
    'Cross the gaps to the left. Land on the middle ledge to recharge your dash.');

  if (!f.l_lantern_lit) return goal('l_village',
    'Фонарь в западной части Деревни. Бей по пускателю, когда стрелка на зелёном.',
    'Чароғ дар ғарби Деҳа аст. Вақте ақрабак дар сабз аст, ба калид бизан.',
    'The lantern is in west Village. Strike its switch when the pointer is green.');

  if (room === 'l_village') return goal('l_pier',
    'Красный фонарь горит. Через левую решётку Деревни иди на Пирс.',
    'Чароғи сурх фурӯзон аст. Аз панҷараи чапи Деҳа ба Бандар рав.',
    'The red lantern is lit. The Village’s left grate leads to the Pier.');
  if (room === 'l_pier') return goal('l_ruinsub',
    'На Пирсе вниз по широкой сухой лестнице к Гроту, не в узкий люк справа.',
    'Аз зинаи васеи хушки Бандар ба Ғорча фаро, на аз даричаи танги рост.',
    'Take the Pier’s broad dry stairs down to the Grotto, not the narrow right hatch.');
  if (room === 'l_ruinsub') return goal('l_cave',
    'В Гроте по сухим мосткам влево, к Пещере пловца.',
    'Дар Ғорча аз тахтаҳои хушк ба чап, ба Ғори шиновар рав.',
    'Follow the dry Grotto boards left towards the Swimmer’s Cave.');
  if (!s.abilities.includes('swim')) return goal('l_cave',
    'В Пещере пловца коснись чаши на сухой правой полке.',
    'Дар Ғори шиновар ба косаи рӯи рафи хушки рост даст расон.',
    'Touch the bowl on the dry right ledge in the Swimmer’s Cave.');
  if (room === 'l_reflect') return goal('l_reeds',
    'Из Второй луны — вниз через подводный проём к Камышам.',
    'Аз Моҳи дуюм ба поён, аз гузаргоҳи зериобӣ ба Қамишзор шино кун.',
    'From Second Moon, dive through the lower opening into the Reeds.');
  if (room === 'l_reeds') return goal('l_ruinsub',
    'Грот — влево вдоль настилов. Восточный ход возвращает к Отмелям.',
    'Ғорча аз чап, қад-қади тахтаҳост. Роҳи шарқӣ ба обҳои паст бармегардад.',
    'The Grotto is left along the boards. The eastern exit returns to the Shallows.');

  if (!f.l_guide_done) {
    if (room === 'l_cave') return goal('l_guide_inlet',
      'От чаши иди влево, в Бухту. Нижний люк откроется только после звонка.',
      'Аз назди коса ба чап, ба Халиҷ рав. Даричаи поён пас аз занг кушода мешавад.',
      'From the bowl, head left to the Cove. The lower hatch needs the bell signal.');
    if (room === 'l_guide_current') return goal('l_guide_bell',
      'К колоколу — в нижнем левом канале. Ищи боковой выход, не дно.',
      'Ба Занг аз канали поёнии чап рав. Баромад дар паҳлӯ аст, на дар қаъри об.',
      'The bell is through the lower left channel. Look for a side exit, not the bottom.');
    return goal('l_guide_bell',
      'В колокольне всплыви к рычагу. Ударь, когда язык колокола справа.',
      'Дар зангхона ба рӯи об, назди фишанг баро. Вақте забонак дар рост аст, бизан.',
      'Surface to the bell lever. Strike when the clapper swings right.');
  }

  if (room === 'l_guide_bell') return goal('l_guide_current',
    'Звонок прозвучал. Спустись к правому боковому выходу, обратно к Потоку.',
    'Занг садо дод. Ба баромади паҳлӯии рост, ба Ҷараён баргард.',
    'The bell has rung. Descend to the right-side exit back to the Current.');
  if (room === 'l_guide_current') return goal('l_guide_inlet',
    'Обратно в Бухту: плыви к верхнему выходу справа. Встречную струю обойди снизу.',
    'Ба Халиҷ баргард: ба баромади болоии рост шино кун. Ҷараёни муқобилро аз поён гузар.',
    'For the Cove, swim to the upper right exit. Go below the opposing jet.');
  if (room === 'l_cave') return goal('l_tunnel',
    'Спустись сквозь западный настил Пещеры. Нижний люк уже открыт.',
    'Аз тахтаҳои тарафи ғарбии Ғор фуро. Даричаи поён аллакай кушода аст.',
    'Drop through the boards on the Cave’s west side. The lower hatch is now open.');
  if (room === 'l_tunnel') return goal('l_wreck',
    'Плыви вправо к Катеру. По пути всплывай под каменные козырьки за воздухом.',
    'Ба рост, ба Қаиқ шино кун. Дар роҳ зери тоқҳои сангин нафас гир.',
    'Swim right to the wreck. Surface under rocky overhangs for air as you go.');
  if (room === 'l_wreck' && !f['talk:expedition:trapped']) return goal('l_wreck',
    'Саодат в верхней рубке Катера. Всплыви к ней под свод.',
    'Саодат дар рубкаи болоии Қаиқ аст. Наздаш ба рӯи об баро.',
    'Saodat is in the wreck’s upper cabin. Surface under its roof to reach her.');
  return goal('l_deep',
    'Насос на дальнем востоке Глубины. Держись воздушных колоколов и ударь по рукояти.',
    'Насос дар шарқи дури Қаъри об аст. Аз тоқҳои ҳаводор гузашта, ба фишанг бизан.',
    'The pump is far east in the Deep. Follow the air bells and strike its handle.');
}
