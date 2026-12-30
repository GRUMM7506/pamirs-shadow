import { TUGAI_CITY_RETURN_GATE,tugaiCityPair,tugaiCityLinked,tugaiCityReturnAllowed } from '../world/tugai-city-return';
import {LAKE_DOOR_ROOM,isAuthoredLakeDoor} from '../world/lake-door';
import {STAIRS_ROOM} from '../world/expedition-home-stairs';
import {WATERLINE_ROCK_ROOM} from '../world/expedition-waterline-rock';
import {lakeDoorAllows,lakeDoorLinked} from './expedition-lake-door-route';
import {FANN_WAVES_ROOM,isAuthoredFannWaves} from '../world/fann-waves';
import {fannWavesLinked} from './expedition-fann-waves-route';
import {FANN_CHAIN_ROOM,isAuthoredFannChain} from '../world/fann-chain';
import {FANN_BUCKET_ROOM} from '../world/fann-bucket';
import {chainLinked} from './expedition-fann-chain-route';
import {FANN_PIPE_ROOM,isAuthoredFannPipe} from '../world/fann-pipe';
import {pipeAllows,pipeLinked} from './expedition-fann-pipe-route';
import {FANN_TOOLS_ROOM,isAuthoredFannTools} from '../world/fann-tools';
import {toolsAllows,toolsLinked} from './expedition-fann-tools-route';
import {FANN_SUMP_ROOM,isAuthoredFannSump} from '../world/fann-sump';
import {FANN_BELLOWS_ROOM} from '../world/fann-bellows';
import {sumpAllows,sumpLinked} from './expedition-fann-sump-route';
import { isSurveyCampRule,surveyCampPasses } from '../world/survey-camp-seam';
import { SURVEY as SIGHTS } from '../world/tugai-survey';
import { PAMIR_SCREE_GATE,pamirScreeUnlocked } from '../world/expedition-pamir-scree';
import { OBSERVATORY_PEAK_GATE } from '../world/expedition-observatory';
import { OBSERVATORY as OBS } from '../world/observatory';
import { pamirLeopardWon } from '../world/expedition-pamir-peak';
import { PAMIR_RETURN as PR } from '../world/pamir-return';
import { RELIEF_DONE_FLAG } from '../world/expedition-relief-winch';
import { RELIEF_ROPE_FLAG } from '../world/expedition-relief-ledge';
import { HOOK_SHRINE_GATE, hookShrineUnlocked } from '../world/expedition-hook-shrine';
import { isWatchGullyRule, watchGullyPasses } from '../world/watch-gully-seam';
import { TURN_REAR_FLAG } from '../world/expedition-turn-platform';
import { shelterSailUnlocked, STONE_SHELTER_SAIL_GATE } from '../world/expedition-stone-shelter';
import type { SaveData } from '../game/save';
import { FANN_SIPHON_ROOM, FANN_SIPHON_GATE, siphonUnlocked } from '../world/fann-siphon';
import { previewPassages } from '../world/preview-passages';
import { boundaries, ownsCell, type RoomDef } from '../world/room';
import { local } from './lost-address';

type Words = [ru:string,tg:string,en:string];
type Step = [room:string, ...text:Words];
type Stop = { next: readonly Step[]; back: Step; wait?: [flag:string,...text:Words]; permission?: string; followUp?: [flag:string, after:string, ...text:Words]; forwardAfter?: string };

import { WATCH_ROUTE as W } from '../world/pamir-watch-route';

const route: Record<string,Stop> = {
  k_siphon:{next:[['k_bellows',
    'Пережди струю на сухом клюве. За риской налево к Мехам. В Отвод — через люк справа.',
    'Ҷараёнро дар минқори хушк гузарон. Паси нишона ба чап, сӯи Дам. Шохоб аз люки рост аст.',
    'Wait on the dry beak. Past the mark, go left to the Bellows. The right hatch returns to the Drain.']],
    back:['k_fann_drain','В Отвод — двойным прыжком в люк над правыми настилами.',
      'Ба Шохоб аз люки болои тахтаҳои рост бо ду ҷаҳиш баргард.',
      'Double-jump into the hatch over the right boards to return to the Drain.']},
  k_bellows:{next:[['k_bucket','К Черпаку — налево по сухому ходу. В Сифон — направо. Мембраны не запирают дорогу.',
    'Ба Черпак аз роҳи хушки чап рав. Сифон дар рост аст. Пардаҳо роҳро намебанданд.',
    'Take the dry passage left to the Bucket. The Siphon is right. The membranes do not lock the route.']],
    back:['k_siphon','Ударь вниз по левой мембране, потом по правой. Обратно в Сифон — направо.',
      'Аз боло ба пардаи чап, сипас ба рост бизан. Ба Сифон аз рост баргард.',
      'Strike down on the left membrane, then the right. Head right to return to the Siphon.']},
  k_bucket:{next:[['k_lift','Поднимись на бадьях. С верхнего настила — налево по доскам к люку в Шахту.',
    'Бо бадяҳо баро. Аз рафи боло аз тахтаҳои чап ба люки Нақб рав.',
    'Ride the buckets up. From the upper deck, climb the boards on the left to the Shaft hatch.']],
    back:['k_bellows','По бадьям вниз, затем направо к Мехам.',
      'Бо бадяҳо поён рав, баъд ба рост, сӯи Дам.',
      'Ride the buckets down, then head right to the Bellows.']},
  k_lift:{permission:FANN_SIPHON_GATE,wait:['design:lift','Поднимись на клети и ударь по правой рукояти на средней полке. К Черпаку — люк внизу слева.',
    'Бо қафас баро ва дар рафи миёна ба дастаи рост бизан. Ба Черпак аз люки поёни чап баргард.',
    'Ride the cage and strike the right handle at the middle dock. The lower-left hatch returns to the Bucket.'],
    next:[['k_scale','На клети поднимись до верхней площадки. К Весам — в люк слева.',
      'Бо қафас ба майдони боло баро. Ба Тарозу аз люки чап рав.',
      'Ride the cage to the upper dock. Take the left hatch to the Scales.']],
    back:['k_bucket','К Черпаку — вниз на клети, потом в люк слева.',
      'Бо қафас поён рав, сипас ба Черпак аз люки чап.',
      'Ride the cage down, then use the left hatch to the Bucket.']},
  k_scale:{next:[['l_weight','После Весов поднимись на клетях и по правым доскам к Окнам водомера.',
    'Пас аз Тарозу бо қафасҳо ва тахтаҳои рост ба Оинаҳои обсанҷ баро.',
    'Past the Scales, use the lifts and the right boards to reach the Gauge Windows.']],
    back:['k_lift','К Шахте спускайся на клетях, до нижнего люка.',
      'Ба Нақб бо қафасҳо то люки поён фуро.',
      'Ride the lifts down to the lower hatch for the Shaft.']},
  l_weight:{permission:'design:lift',wait:['design:west','Всплыви у двух колоколов слева. Дальше вверх и вправо: у сухого окна потяни верёвку.',
    'Назди ду занги чап ба рӯйи об баро. Боло ва ба рост рав: назди тирезаи хушк ресмонро каш.',
    'Surface at the two bells on the left. Swim up and right, then pull the rope at the dry window.'],
    next:[['l_rock','Скоба поднята. С сухой полки поднимись по доскам в верхний люк.',
      'Чангак боло рафт. Аз рафи хушк аз тахтаҳо ба люки боло баро.',
      'The bracket is up. Climb the boards from the dry ledge to the upper hatch.']],
    back:['k_scale','Вниз через водомер. К Весам — через доски у нижнего люка.',
      'Аз обсанҷ поён рав. Ба Тарозу аз тахтаҳои назди люки поён баргард.',
      'Go down through the gauge. The boards at the lower hatch return to the Scales.']},
  l_rock:{next:[['l_spur','Справа от ватерлинии поднимись по сухим доскам к Гребню.',
    'Аз рости сатҳи об аз тахтаҳои хушк ба Теға баро.',
    'Climb the dry boards right of the waterline to the Spur.']],
    back:['l_weight','К Водомеру — через нижний люк слева.',
      'Ба обсанҷ аз люки поёни чап баргард.',
      'Take the lower-left hatch back to the Gauge.']},
  l_spur:{next:[['l_threads','Пережди порыв под камнем. За сухим ковшом иди направо к Сетям.',
    'Паси санг ором шудани шамолро интизор шав. Паси косаи хушк ба рост, сӯи Тӯрҳо рав.',
    'Wait out the gust behind the rock, then head right past the dry catch to the Nets.']],
    back:['l_rock','К Камню вернись через сухой ковш и нижний люк.',
      'Ба Санг аз косаи хушк ва люки поён баргард.',
      'Return through the dry catch and lower hatch to the Waterline Rock.']},
  l_threads:{next:[['l_crown','Пройди по низким поплавкам. Спустись по скобам и иди направо к Пристани.',
    'Аз шинокҳои паст гузар. Аз чангаҳо фуро ва ба рост, сӯи Бандар рав.',
    'Cross the low floats, drop down the rungs, then head right to the Upper Pier.']],
    back:['l_spur','Поднимись по скобам и вернись налево по поплавкам.',
      'Аз чангаҳо баро ва аз шинокҳо ба чап баргард.',
      'Climb the rungs and cross the floats left to the Spur.']},
  l_crown:{permission:'design:west',wait:['design:net','За краном доберись до лебёдки справа и опусти лестницу. Не перепрыгивай нижнюю страховку.',
    'Паси кран ба ғарғараи рост бирас ва нардбонро фурор. Аз такягоҳи поён нагузар.',
    'Past the crane, reach the right winch and lower the ladder. The lower platform catches a miss.'],
    next:[['l_beach','Лестница опущена. К Козырьку — направо с верхнего настила.',
      'Нардбон фаромад. Ба Соябон аз тахтаҳои боло ба рост рав.',
      'The ladder is down. The upper deck continues right to the Overlook.'],
      ['l_ladder','Лестница опущена. С нижней площадки спустись к старому Пирсу.',
        'Нардбон фаромад. Аз суфаи поён ба пирси кӯҳна фуро.',
        'The ladder is down. Descend to the old Pier from the lower landing.']],
    back:['l_threads','К Сетям — налево по настилу.',
      'Ба Тӯрҳо аз тахтаҳо ба чап баргард.',
      'Follow the deck left to the Nets.']},
  l_ladder:{next:[['l_pier','Старый Пирс под нижним люком. Назад к лебёдке ведут широкие доски слева.',
    'Пирси кӯҳна зери люки поён аст. Аз тахтаҳои васеи чап ба ғарғара баргард.',
    'The old Pier is below the lower hatch. Use the broad boards on the left to return to the winch.']],
    back:['l_crown','К Пристани можно подняться по доскам слева. Правый сброс только вниз.',
      'Ба Бандар аз тахтаҳои чап баро. Аз роҳи рости танг танҳо поён мефароянд.',
      'Climb the left-hand boards to the Upper Pier. The narrow right chute is down only.']},
  l_beach:{next:[['l_wheel','У крайнего окна спустись к скобам. По верхней скобе — направо к Колесу.',
    'Назди тирезаи охирин ба чангаҳо фуро. Аз чангаки боло ба рост, сӯи Чарх рав.',
    'Drop to the braces at the last window. Take the upper brace right to the Wheel.'],
    ['l_cliffs','Закреплённый канат ведёт вниз к Скалистому берегу.',
      'Аз таноби устувор ба Соҳили сангин фуро.',
      'The secured rope descends to the Rocky Shore.']],
    back:['l_crown','К Пристани — вверх по скобам, затем налево. Канат у крайнего окна можно закрепить ниже.',
      'Ба Бандар аз чангаҳо боло, баъд ба чап рав. Таноби назди тирезаи охиринро дар поён маҳкам кун.',
      'Climb the braces and head left to the Upper Pier. You can secure the rope below the last window.']},
  l_wheel:{next:[['v_roof','Дождись клети у нижней риски. С верхней полки иди направо по сухим перемычкам.',
    'Назди нишони поён қафасро интизор шав. Аз рафи боло аз пули хушк ба рост рав.',
    'Wait for the cage at the lower mark. From the upper dock, follow the dry bars to the right.']],
    back:['l_beach','Козырёк — слева от нижней площадки. Сверху спустись на той же клети.',
      'Соябон аз чапи майдони поён аст. Аз боло бо ҳамон қафас фуро.',
      'The Overlook is left of the lower dock. Ride the same cage down.']},
  v_roof:{next:[['v_ribs','За тихой шестернёй иди направо по верхнему настилу.',
    'Паси чархи дандонадори ором аз тахтаҳои боло ба рост рав.',
    'Past the idle gear, follow the upper deck to the right.']],
    back:['l_wheel','Путь дальше закрыт. За ремнями развернись: верхний настил налево ведёт к Колесу.',
      'Роҳи пеш баста аст. Паси тасмаҳо баргард: аз тахтаҳои чап ба Чарх рав.',
      'The way ahead is closed. Turn back past the belts and follow the upper deck left to the Wheel.']},
  v_ribs:{next:[['p_shelter','Поднимись по рёбрам, перепрыгни полог и держись правой снежной полки.',
    'Аз барҷастагиҳо боло баро, аз болои полог ҷаҳ ва аз рафи барфии рост рав.',
    'Climb the ribs, jump over the cloth and follow the snowy ledge right.']],
    back:['v_roof','К Мельнице спускайся по каменным уступам налево.',
      'Ба Осиёб аз барҷастагиҳои сангин ба чап фуро.',
      'For the Mill, take the stone ledges down to the left.']},
  p_shelter:{next:[['p_sail','От самовара спустись направо по снегу к парусу.',
    'Аз самовор аз барф ба рост, сӯи бодбон фуро.',
    'From the samovar, follow the snow down to the right toward the sail.']],
    back:['v_ribs','У самовара отдохни и посмотри на ленты. Парус пока закрыт; назад к Рёбрам — налево.',
      'Назди самовор дам гир ва ба наворҳо нигоҳ кун. Роҳи бодбон баста аст; ба Қабурғаҳо ба чап рав.',
      'Rest by the samovar and read the ribbons. The Sail is closed for now; the Ribs are to the left.']},
  p_sail:{next:[['p_whistle','Спустись по боковым скобам и держись правого хода под аркой. Свисток смены под нижним люком.',
    'Аз чангаҳои канорӣ фуро ва зери камонак ба рост рав. Ҳуштаки навбат зери даричаи поён аст.',
    'Descend the side braces and take the right path under the arch. The Shift Whistle is below the lower hatch.']],
    back:['p_shelter','Нижняя кромка ещё закрыта. К Навесу возвращайся вверх по скобам и через сухую складку налево.',
    'Лабаи поён ҳоло баста аст. Ба Паноҳ аз рафҳо боло, пас аз чини хушк ба чап баргард.',
    'The lower edge is still sealed. Climb the braces and return left through the dry fold to Shelter.']},
  p_whistle:{next:[['p_bowl','От свистка пройди под вторым свесом и спустись по скобам. К Чаше — направо.',
    'Аз ҳуштак зери соябони дуюм гузар ва аз чангаҳо фуро. Ба Коса аз рост рав.',
    'From the whistle, take the second overhang and climb down the braces. The Bowl is right.']],
    back:['p_sail','Люк к кошме — над левой сухой полкой. Вниз можно спуститься к наветренному склону и подняться обратно по скобам.',
      'Даричаи намад болои рафи хушки чап аст. Ба нишеби шамолхӯр фуро ва аз чангаҳо баргард.',
      'The Felt Sail hatch is above the left dry ledge. You can inspect the windward slope and climb back by the braces.']},
  p_bowl:{next:[['p_back','Прыгни над снежным языком и нажми рывок. Дозор за правым свесом.',
    'Аз болои забонаи барф ҷаҳу ҷаст зан. Дидбонгоҳ аз паси соябони рост аст.',
    'Jump over the tongue of snow, then tap Dash. The watch is past the right overhang.']],
    back:['p_whistle','К свистку ведёт западный ход. С нижней страховки можно подняться на обе кромки.',
      'Роҳи ғарбӣ ба ҳуштак мебарад. Аз чангаҳои поён ба ҳар ду лаба баромадан мумкин.',
      'The west passage returns to the whistle. The lower braces reach either lip.']},
  p_back:{next:[['p_turn','За флажками спустись по трём пролётам. Люк вниз — под фонарём.',
    'Паси байрақчаҳо аз се қатор чанга фуро. Даричаи поён зери чароғ аст.',
    'Descend the three runs beyond the flags. The lower hatch is under the lantern.']],
    back:['p_bowl','Нижний люк в камне. Назад по боковым скобам и налево у флажков.',
      'Даричаи поён дар санг аст. Аз чангаҳои паҳлуӣ боло ва назди байрақчаҳо ба чап рав.',
      'The lower hatch is sealed. Climb the side braces, then turn left at the flags to the Bowl.']},
  p_turn:{wait:[TURN_REAR_FLAG,'Внизу у настила нажми педаль с сухой полки. Люк обратно вверху справа.',
    'Поёни тахтафарш педалро аз рафи хушк зер кун. Даричаи бозгашт болои рост аст.',
    'Press the deck pedal from the dry ledge below. The return hatch is up and right.'],
    next:[['p_watch_board','Перейди опущенный настил. Пост дежурных слева.',
      'Аз тахтафарши поёншуда гузар. Посгоҳи навбатдорон дар чап аст.',
      'Cross the lowered deck. The Watch Board is to the left.']],
    back:['p_back','За настилом скала. К дозору поднимись по скобам, затем в люк справа.',
      'Паси тахтафарш санг аст. Ба посгоҳ аз чангаҳо боло ва ба даричаи рост рав.',
      'Rock seals the far end. Climb the braces and use the roof hatch to the right.']},
  p_watch_board:{wait:[W.call,'Вызови Мадину по трубе у журнала под навесом.',
    'Назди дафтар зери соябон Мадинаро аз қубур ҷеғ зан.',
    'Call Madina at the speaking tube by the ledger.'],
    permission:W.clear,
    followUp:[W.ready,W.call,'К рукояти поднимись по двум ступеням над журналом.',
      'Ба даста аз ду зинаи болои дафтар баро.',
      'Climb the two steps above the ledger to the handle.'],
    next:[['p_watch_gully','В Желоб — налево от журнала. На Оборотную площадку — направо.',
      'Ба нова аз чапи дафтар рав. Майдончаи бозгашт дар рост аст.',
      'The gully is left of the ledger. The Turn Platform is to the right.']],
    back:['p_turn','На Оборотную площадку — по полу направо.',
      'Ба майдончаи бозгашт аз фарши рост рав.',
      'Follow the floor right to the Turn Platform.']},
  p_watch_gully:{forwardAfter:W.ready,wait:[W.clear,'Чека под снежной меткой. Прыгни над ней и ударь вниз.',
    'Бандак зери нишони барф аст. Аз болояш ҷаҳ ва ба поён зарба зан.',
    'The pin is beneath the snow mark. Jump over it and strike down.'],
    next:[['p_wind','Ветреный уступ за нижним левым ходом.',
      'Лабаи бодхӯр паси роҳи поёни чап аст.','The lower-left passage leads to the Windy Ledge.']],
    back:['p_watch_board','К журналу и трубе — по верхней полке направо.',
      'Ба дафтар ва қубур аз рафи боло ба рост рав.',
      'Take the upper shelf right to the ledger and speaking tube.']},
  p_wind:{next:[['p_shrine','От верхней площадки по скобам над головой — к Святилищу крюка.',
    'Аз майдончаи боло бо чангаҳои болои сар ба зиёратгоҳ баро.',
    'Take the braces above the upper terrace to the Hook Shrine.']],back:['p_watch_gully','Дождись, пока ленты опадут. К Желобу спустись по скобам и иди направо.',
    'Таваққуфро интизор шав. Ба нова аз чангаҳо фуро, сипас ба рост рав.',
    'Wait for the ribbons to slacken. To return, descend the braces and go right to the Gully.']},
  p_shrine:{next:[['p_relief_ledge','От кольца святилища иди по сухому проходу направо, к страховке.',
    'Аз ҳалқаи зиёратгоҳ бо роҳи хушк ба рост, ба канори муҳофизатӣ рав.',
    'From the shrine ring, follow the dry passage right to the Relief Ledge.']],back:['p_wind','К Ветреному уступу — по скобам вниз, через тот же люк. Нить для возврата не нужна.',
    'Ба лабаи бодхӯр аз чангаҳо фуро ва аз ҳамон дарича гузар. Барои бозгашт Ришта лозим нест.',
    'Follow the braces down and take the same hatch back to the Windy Ledge. No Thread needed.']},
  p_relief_ledge:{next:[['p_relief_winch','Правые скобы ведут к открытому люку лебёдки.',
    'Чангаҳои рост ба даричаи кушодаи ғарғара мебаранд.',
    'Use the right braces to reach the open winch hatch.']],
    permission:'ab:hook',wait:[RELIEF_ROPE_FLAG,'На белой метке наведи Нить на кольцо и нажми рывок.',
      'Аз нишони сафед Риштаро ба ҳалқа равона кун ва ҷаст зан.',
      'At the pale mark, aim the Thread at the ring and press Dash.'],
    back:['p_shrine','Канат держится; люк лебёдки пока в породе. К святилищу можно вернуться налево.',
      'Таноб устувор аст; даричаи ғарғара ҳоло дар санг аст. Ба зиёратгоҳ ба чап баргард.',
      'The line holds, but the winch hatch is still sealed. Left returns to the shrine.']},
  p_relief_winch:{next:[['p_return_vane','После спасения по нижнему настилу направо, к Сигнальному выступу.',
    'Пас аз наҷот аз тахтаи поён ба рост, сӯи лабаи ишорадор рав.',
    'After the rescue, take the lower deck right to the Signal Ledge.'],
    ['p_relief_shelter','Поднимись по скобам над воротом и поверни влево, к Укрытию смены.',
      'Аз чангаҳои болои ғарғара баро ва ба чап, сӯи Паноҳгоҳи навбат гард.',
      'Climb the braces over the drum and turn left to the Relief Shelter.']],permission:RELIEF_ROPE_FLAG,
    wait:[RELIEF_DONE_FLAG,'Подойди к вороту. Начни подъём и останься рядом, пока салазки не встанут на настил.',
      'Ба ғарғара наздик шав. Чанаро бардор ва то ба тахта расиданаш аз назди ғарғара нарав.',
      'Start the winch and stay by the drum until the sled reaches the deck.'],
    back:['p_relief_ledge','Дозорный на настиле. К карнизу — через нижний люк слева.',
      'Дидбон дар майдонча аст. Ба лаба аз даричаи поёни чап баргард.',
      'The watchman is on the deck. The lower-left hatch returns to the ledge.']},
  p_return_vane:{next:[],permission:RELIEF_DONE_FLAG,
    wait:[PR.raised,'С кромки наведи Нить на красное кольцо и нажми рывок. Промах ловит сухая полка.',
      'Аз лаба Риштаро ба ҳалқаи сурх равона кун ва ҷаст зан. Рафи поён туро медорад.',
      'Aim the Thread at the red ring from the lip and press Dash. The lower ledge catches a miss.'],
    followUp:[PR.sent,PR.raised,'Полотно поднято. У правого оконца дождись ответа и запиши время.',
      'Парчам боло шуд. Назди равзанаи рост ҷавобро интизор шав ва вақтро навис.',
      'The cloth is up. Wait at the right window and record the time.'],
    back:['p_relief_winch','Хисор принял обе отметки. Назад к станции — по настилу влево.',
      'Ҳисор ҳар ду қайдро қабул кард. Аз тахта ба чап, сӯи истгоҳ баргард.',
      'Hisor accepted both entries. Follow the deck left to return to the station.']},
  p_relief_shelter:{forwardAfter:PR.sent,next:[['p_bridge','По верхнему настилу налево к Пропасти. Записка у печки необязательна.',
    'Аз тахтаи боло ба тарафи чап, сӯи Ҷарӣ рав. Хондани ёддошт ҳатмӣ нест.',
    'Take the upper deck left to the Chasm. The note by the stove is optional.']],
    back:['p_relief_winch','Печка и записка под настилом, заглянуть можно по желанию. На станцию — по верхнему настилу вправо.',
      'Печка ва ёддошт зери тахтаанд. Ба истгоҳ аз рӯи тахтаи боло ба рост баргард.',
      'The stove and note below are optional. Take the upper deck right to the station.']},
  p_bridge:{next:[['p_peak','Поднимись по трём кольцам. С настила прыгай в верхний люк.',
    'Бо се ҳалқа боло баро. Аз тахта ба даричаи боло ҷаҳ.',
    'Climb the three rings, then jump from the deck into the roof hatch.']],
    back:['p_relief_shelter','К Укрытию — по правым скобам вверх, затем направо.',
      'Ба Паноҳгоҳ аз чангаҳои рост боло, баъд ба рост рав.',
      'Climb the right braces and go right to return to the Shelter.']},
  p_peak:{next:[['p_star','Обсерватория справа, за открывшимся проходом.',
    'Расадхона аз паси гузаргоҳи кушода дар рост аст.',
    'The Observatory is right, through the opened passage.']],
    back:['p_bridge','К Пропасти вернись через люк под правой полкой.',
      'Ба Ҷарӣ аз даричаи зери рафи рост баргард.',
      'Return to the Chasm through the hatch below the right shelf.']},
  p_star:{next:[['p_star_eaves','Из купола вправо на Карниз, когда будешь готов к ветру.',
    'Аз гунбаз ба лабаи рост баро, вақте ки ба бод омода ҳастӣ.',
    'When you are ready for the wind, take the right side of the dome to the Eaves.']],
    back:['p_peak','Карниз пока в породе. На Пик можно вернуться влево без поручения.',
      'Лабаи гунбаз ҳоло дар санг аст. Ба Қулла аз чап бе супориш баргард.',
      'Rock still seals the eaves. You can return left to the Peak without the errand.']},
  p_scree:{next:[['t_basket','В почту ведёт нижний люк после кольца и скоб.',
      'Баъд аз ҳалқа ва чангаҳо даричаи поён ба почта мебарад.',
      'After the ring and braces, the lower hatch leads to the post.']],
    back:['p_turn','Почта за породой. Вернись через левый верхний люк: с сетки вверх по скобам.',
      'Почта паси санг аст. Аз тӯр бо чангаҳо боло ва аз даричаи чап баргард.',
      'The post is behind rock. Climb from the net to the left roof hatch to go back.']},
  t_basket:{next:[['t_survey_lookout','После задвижки иди налево к двум створам.',
      'Паси зулфин аз чап ба ду дидгоҳ рав.',
      'Past the latch, head left to the two sightlines.']],
    back:['p_scree','Сухая полка возвращает направо. Поднимись к люку по скобам над местом входа.',
      'Рафи хушк ба рост мебарад. Аз чангаҳои болои даромад ба дарича баро.',
      'Take the dry ledge right, then climb the braces above the entrance to the hatch.']},

  t_survey_lookout:{next:[['t_camp','Без карты: вниз по левым скобам и через западную калитку к Арзу.',
    'Бе харита: аз чангаҳои чап фуро ва аз даричаи ғарб назди Арзу рав.',
    'No map yet? Take the left braces down and the west gate to Arzu.']],
    back:['t_basket','К почте — по правым скобам вниз и направо. Запад и Иловая развилка пока за породой.',
      'Ба почта бо чангаҳои рост фуро ва ба рост рав. Ғарб ва Дуроҳаи лойолуд ҳоло паси санганд.',
      'Take the right braces down and go right to the post. Rock still seals the west and the Mudfork.']},
  t_camp:{next:[['t_survey_lookout','С картой спускайся по правым скобам к двум створам.',
    'Бо харита аз чангаҳои рост ба ду дидгоҳ фуро.',
    'With the map, take the right braces down to both sightlines.'],
    ['t_reeds','Из кордона по сухому настилу налево в Камышовое море, карта не нужна.',
      'Аз посгоҳ аз тахтафарши хушк ба чап, ба Баҳри қамиш рав. Харита лозим нест.',
      'Take the dry landing left from camp to the Reed Sea. No field map needed.']],
    back:['t_survey_lookout','Самовар доступен без карты. За картой к Арзу — налево вверх.',
      'Самовор бе харита дастрас аст. Барои харита ба чапу боло назди Арзу рав.',
      'Rest at the samovar without a map. Arzu is up the left steps.']},
  t_reeds:{next:[['t_edge','Западная калитка за сухими берегами. Для неё нужны Крылья.',
      'Даричаи ғарб паси соҳилҳои хушк аст; Болҳо даркоранд.','The west gate is past the dry banks; it requires Wings.']],
    back:['t_camp','Переход справа по сухим берегам. Если промахнёшься, поднимись с нижних досок.',
      'Роҳ аз соҳилҳои хушки рост аст. Агар ҷаҳиш нарасад, аз тахтаҳои поён боло баро.',
      'The right dry banks return to camp. If you miss a jump, climb back from the lower boards.']},
  t_edge:{next:[['c_underpass','Открытая служебная калитка слева ведёт в Подземный переход Душанбе.',
    'Даричаи хидматии кушода дар чап ба гузаргоҳи зеризаминии Душанбе мебарад.',
    'The open service shutter to the left leads to the Dushanbe Underpass.']],
    back:['t_reeds','С сухого берега поднимись к верхним жердям вторым прыжком; к камышам — направо.',
      'Аз соҳили хушк бо ҷаҳиши дуюм ба чӯбҳои боло баро ва ба қамиш аз рост рав.',
      'Double jump from the dry bank to the high poles and head right to the reeds.']},
  p_star_eaves:{next:[],
    back:['p_star','На Обсерваторию — влево. Если сорвался, держись нижнего настила до двух скоб.',
      'Ба Расадхона — ба чап. Агар афтодӣ, то ду чанга аз тахтафарши поён рав.',
      'The Observatory is left. If you fall, follow the lower deck back to the two braces.']},





};

type RoomLookup = (room:string)=>RoomDef|undefined;
type Goal = {zone:RoomDef['zone'];room:string;text:string;detailed:true};

const passages = new WeakMap<RoomDef,WeakMap<RoomDef,string[][]>>();

/** Reuse actual paired, directed seam geometry. A registered neighbor is not an open passage. */
function gatesBetween(from:RoomDef,to:RoomDef):readonly string[][] {
  let pairs=passages.get(from);
  if(!pairs) passages.set(from,pairs=new WeakMap());
  const stored=pairs.get(to);
  if(stored)return stored;
  const gates:string[][]=[];
  for(const b of boundaries(from)){
    const i=b.i+b.dx,j=b.j+b.dy;
    if(ownsCell(to,from.x+i-to.x,from.y+j-to.y))gates.push(...previewPassages(from,to,i,j));
  }
  pairs.set(to,gates);
  return gates;
}

function canOpen(s:SaveData,gate:string):boolean {
  if(gate===TUGAI_CITY_RETURN_GATE)return tugaiCityReturnAllowed(s);
  if(isSurveyCampRule(gate))return surveyCampPasses(gate,key=>(s.flags[key]??0)>0);
  if(isWatchGullyRule(gate))return watchGullyPasses(gate,key=>(s.flags[key]??0)>0);
  if(gate===FANN_SIPHON_GATE)return siphonUnlocked(s);
  if(gate===STONE_SHELTER_SAIL_GATE)return shelterSailUnlocked(s);
  if(gate===HOOK_SHRINE_GATE)return hookShrineUnlocked(s);
  if(gate===PAMIR_SCREE_GATE)return pamirScreeUnlocked(s);
  if(gate===OBSERVATORY_PEAK_GATE)return pamirLeopardWon(s);
  if(gate.startsWith('all:'))return gate.slice(4).split(',').every(key=>canOpen(s,key.trim()));
  if(gate.startsWith('ab:'))return s.abilities.some(a=>a===gate.slice(3));
  return (s.flags[gate]??0)>0;
}

export function expeditionWestGoal(s:SaveData,room:string|undefined,lookup:RoomLookup):Goal|null {
  if(!room)return null;
  if(room===LAKE_DOOR_ROOM){
    const door=lookup(room),rock=lookup(WATERLINE_ROCK_ROOM),stairs=lookup(STAIRS_ROOM);
    if(!door||!isAuthoredLakeDoor(door))return null;
    const toRock=lakeDoorLinked(door,rock,'rock'),toStairs=lakeDoorLinked(door,stairs,'stairs');
    if(!toRock&&!toStairs)return null;
    return lakeDoorAllows(s)?{zone:'lake',room:toStairs?STAIRS_ROOM:WATERLINE_ROCK_ROOM,text:local(
      'К Лестнице — по нижней галерее направо. К Камню — вверх по доскам. Спальня — необязательная находка.',
      'Ба Зина аз гузаргоҳи поён ба рост рав. Ба Санг аз тахтаҳо боло баро. Хонаи хоб бозёфти ихтиёрӣ аст.',
      'The Stairs are through the lower gallery to the right. The Rock is up the boards. The bedroom is optional.'),detailed:true}
      :{zone:'lake',room:LAKE_DOOR_ROOM,text:local(
        'Оба прохода требуют внутреннего крючка дома и отдельного западного затвора.',
        'Ҳар ду гузаргоҳ чангаки даруни хона ва даричаи ҷудогонаи ғарбиро мехоҳанд.',
        'Both passages require the inside hook and the separate western shutter.'),detailed:true};
  }
  if(room===FANN_WAVES_ROOM){
    const waves=lookup(room),chain=lookup(FANN_CHAIN_ROOM),sump=lookup(FANN_SUMP_ROOM);
    if(!waves||!isAuthoredFannWaves(waves))return null;
    const west=fannWavesLinked(waves,chain,'chain'),east=fannWavesLinked(waves,sump,'sump');
    if(!west&&!east)return null;
    return {zone:'caves',room:west?FANN_CHAIN_ROOM:FANN_SUMP_ROOM,text:local(
      'Верхняя галерея ведёт налево к Цепи, направо к Затвору. Нижний бой необязателен; цепь у входа прекращает его.',
      'Гузаргоҳи боло аз чап ба Занҷир ва аз рост ба Дарвоза мебарад. Ҷанги поён ихтиёрӣ аст; занҷири даромад онро қатъ мекунад.',
      'The upper gallery leads left to the Chain and right to the Sluice. The lower fight is optional; the entrance chain calls it off.'),detailed:true};
  }
  if(room===FANN_CHAIN_ROOM){
    const chain=lookup(room),bucket=lookup(FANN_BUCKET_ROOM);
    if(!chain||!isAuthoredFannChain(chain)||!chainLinked(chain,bucket))return null;
    return {zone:'caves',room:FANN_BUCKET_ROOM,text:local(
      'К Черпаку — правым проходом верхней галереи. Нижняя лебёдка — необязательная находка.',
      'Ба Кафлез аз гузаргоҳи рости галереяи боло баргард. Чархи поён бозёфти ихтиёрӣ аст.',
      'The Bucket is through the right passage of the upper gallery. The lower winch is optional.'),detailed:true};
  }
  if(room===FANN_PIPE_ROOM){
    const pipe=lookup(room),tools=lookup(FANN_TOOLS_ROOM),siphon=lookup(FANN_SIPHON_ROOM);
    if(!pipe||!isAuthoredFannPipe(pipe))return null;
    const linkedTools=pipeLinked(pipe,tools,'tools'),linkedSiphon=pipeLinked(pipe,siphon,'siphon');
    if(!linkedTools&&!linkedSiphon)return null;
    if(!pipeAllows(s))return {zone:'caves',room:FANN_PIPE_ROOM,text:local(
      'Оба водосливных прохода требуют дара пловца. Скоба — отдельное испытание.',
      'Ҳар ду обрав ҳунари шиноварро металабанд. Чанга озмоиши ҷудогона аст.',
      'Both drains require the swimming gift. The bracket is a separate challenge.'),detailed:true};
    return {zone:'caves',room:linkedTools?FANN_TOOLS_ROOM:FANN_SIPHON_ROOM,text:local(
      'К Стеллажу — левой дверью нижней галереи. В Сифон — через мокрое верхнее устье. Высокая скоба необязательна.',
      'Ба Раф аз дари чапи гузаргоҳи поён. Ба Сифон аз даҳонаи тар дар боло. Чангаи баланд ихтиёрӣ аст.',
      'The Rack is through the lower gallery’s left door. The Siphon is through the wet upper mouth. The high bracket is optional.'),detailed:true};
  }
  if(room===FANN_TOOLS_ROOM){
    const tools=lookup(room),sump=lookup(FANN_SUMP_ROOM);
    if(!tools||!isAuthoredFannTools(tools)||!toolsLinked(tools,sump))return null;
    return toolsAllows(s)?{zone:'caves',room:FANN_SUMP_ROOM,text:local(
      'В Затвор шахтёров — налево из верхней галереи. Молотки и записка — необязательная находка.',
      'Ба Дарвозаи конканон аз гузаргоҳи боло ба чап рав. Болғаҳо ва ёддошт ихтиёрӣ ҳастанд.',
      'Return to the Miners’ Sluice through the left upper gallery. Hammers and note are optional.'),detailed:true}
      :{zone:'caves',room:FANN_TOOLS_ROOM,text:local(
        'Левый проход требует дара пловца. Молотки его не заменяют.',
        'Барои гузаргоҳи чап ҳунари шиновар лозим аст. Болғаҳо онро иваз намекунанд.',
        'The left passage requires the swimming gift. Hammers cannot replace it.'),detailed:true};
  }
  if(room===FANN_SUMP_ROOM){
    const sump=lookup(room),bellows=lookup(FANN_BELLOWS_ROOM);
    if(!sump||!isAuthoredFannSump(sump)||!sumpLinked(sump,bellows))return null;
    return sumpAllows(s)?{zone:'caves',room:FANN_BELLOWS_ROOM,text:local(
      'В Меха — через водослив в верхнем бассейне. Из нижней галереи вернись по сухим скобам.',
      'Ба Дам — аз обрави ҳавзи боло. Аз гузаргоҳи поён бо чангаҳои хушк баргард.',
      'The upper pool hatch returns to the Bellows. From the lower gallery, take the dry braces back up.'),detailed:true}
      :{zone:'caves',room:FANN_SUMP_ROOM,text:local(
        'Верхний водослив требует дара пловца. Запасная цепь не заменяет его.',
        'Барои обрави боло ҳунари шиновар лозим аст. Занҷири эҳтиётӣ онро иваз намекунад.',
        'The upper hatch requires the swimming gift. The spare chain does not replace it.'),detailed:true};
  }
  const from=lookup(room),stop=route[room];
  if(!from||!stop)return null;
  const go=([target,...text]:Step):Goal|null=>{
    const to=lookup(target);
    return to&&(!tugaiCityPair(from,to)||tugaiCityLinked(from,to))&&gatesBetween(from,to).some(keys=>keys.every(key=>canOpen(s,key)))
      ? {zone:to.zone,room:target,text:local(...text),detailed:true} : null;
  };
  const here=(...text:Words):Goal=>({zone:from.zone,room,text:local(...text),detailed:true});
  if(room==='p_turn'&&pamirScreeUnlocked(s)){
    const postal=go(['p_scree','С правого края Оборотной площадки спустись по скобам к левому почтовому люку.',
      'Аз канори рости майдонча бо чангаҳо ба даричаи чапи почта фуро.',
      'Take the right-hand braces down from the Turn Platform to the left mail hatch.']);
    if(postal)return postal;
  }
  if(stop.wait&&(!stop.permission||canOpen(s,stop.permission))&&(s.flags[stop.wait[0]]??0)<=0){
    const [, ...text]=stop.wait;
    return here(...text);
  }
  if(room==='p_watch_board'&&canOpen(s,W.call)&&!canOpen(s,W.ready))
    return here('От журнала поднимись по двум ступеням к рукояти.',
      'Аз дафтар бо ду зина ба назди даста баро.',
      'From the ledger, take the two stairs up to the handle.');
  if(room==='p_shrine'&&hookShrineUnlocked(s)&&!s.abilities.includes('hook'))
    return here('По сухим скобам вверх к алтарю. Для подъёма Нить не нужна.',
      'Бо чангаҳои хушк ба қурбонгоҳ баро. Барои боло рафтан Ришта лозим нест.',
      'Take the dry braces up to the altar. No Thread needed for the climb.');
  if(room==='p_relief_ledge'&&canOpen(s,RELIEF_DONE_FLAG)&&(!lookup('p_return_vane')||(canOpen(s,PR.sent)&&!lookup('p_relief_shelter')))&&stop.next.some(step=>go(step)))
    return here('Дозорный уже наверху. Налево к святилищу; правые скобы ведут обратно на станцию.',
      'Дидбон аллакай болост. Ба зиёратгоҳ — ба чап; чангаҳои рост ба истгоҳ мебаранд.',
      'The watchman is already up. Go left to the shrine, or take the right braces back to the station.');
  if(room==='p_peak'&&!pamirLeopardWon(s))
    return here('За снежной меткой начинается бой. До неё можно вернуться в Пропасть через люк.',
      'Набард паси нишонаи барф сар мешавад. Пеш аз он аз дарича ба Ҷарӣ баргард.',
      'The fight begins past the snow mark. You can take the hatch back before crossing it.');
  if(room==='t_camp'&&!canOpen(s,SIGHTS.quest))
    return here('Арзу у полевого стола наверху слева. Поговори с ней до конца, чтобы взять карту. Самовар доступен без поручения.',
      'Арзу назди мизи саҳроӣ, болои чап аст. Суҳбатро ба охир расон, то харита гирӣ. Самовор бе супориш дастрас аст.',
      'Arzu is at the field table up left. Finish the conversation to take the map. The samovar is open without the errand.');
  if(room==='t_survey_lookout'&&canOpen(s,SIGHTS.quest)){
    if(!canOpen(s,SIGHTS.bridge))return here('Проверь настил у нижнего створа, возле обнажённого корня.',
      'Тахтафаршро дар дидгоҳи поён, назди решаи намоён санҷ.',
      'Inspect the boards at the lower sightline by the exposed root.');
    if(!canOpen(s,SIGHTS.reeds))return here('Поднимись по скобам на вышку и проследи за птицей у камыша.',
      'Бо чангаҳо ба бурҷ баро ва парандаро назди қамиш бубин.',
      'Climb the braces to the tower and watch the bird by the reeds.');
    const retreat=go(['t_basket','Обе записи на карте. Развилка пока в породе; к почте — вниз по правым скобам.',
      'Ҳар ду сабт дар харитаанд. Дуроҳа ҳоло паси санг аст; ба почта аз чангаҳои рост фуро.',
      'Both observations are on the map. The Mudfork is still sealed; take the right braces down to the post.']);
    return retreat??go(['t_camp','Обе записи готовы. Развилка пока в породе; вернись на кордон через западную калитку.',
      'Ҳар ду сабт омодаанд. Дуроҳа ҳоло дар санг аст; аз даричаи ғарб ба посгоҳ баргард.',
      'Both observations are ready. The Mudfork is still sealed; take the west gate back to camp.'])??here(
        'Обе записи готовы. Следующий ход пока закрыт.',
        'Ҳар ду сабт омодаанд. Роҳи навбатӣ ҳоло баста аст.',
        'Both observations are ready. The onward passage is still sealed.');
  }
  if(room==='t_basket'&&s.abilities.includes('hook')&&!canOpen(s,'design:post'))
    return here('Потяни корзину Нитью, сядь в неё и дождись левого причала. Задвижка стоит сразу за причалом.',
      'Сабадро бо Ришта бикаш, ба он фуро ва то соҳили чап мунтазир шав. Зулфин паси соҳил аст.',
      'Pull the basket, land in it and ride to the left bank. The latch is just past the dock.');
  if(room==='p_star'&&pamirLeopardWon(s)&&s.abilities.includes('hook')&&s.abilities.includes('light')&&!canOpen(s,OBS.quest))
    return lookup('p_star_eaves')&&stop.next.some(step=>go(step))
      ? here('Поднимись к Фарходу под купол, разговор по желанию. Ступени справа ведут на Карниз; влево можно вернуться на Пик.',
        'Фарҳод зери гунбаз аст; суҳбат ихтиёрист. Зинаҳои рост ба лаба, роҳи чап ба Қулла мебарад.',
        'Farhod is under the dome if you want to talk. The right steps lead to the Eaves; go left to return to the Peak.')
      : here('По скобам поднимись к Фарходу. Выслушать его можно по желанию; выход на Пик слева.',
      'Бо чангаҳо назди Фарҳод баро. Гӯш додан ихтиёрӣ аст. Роҳи Қулла дар чап аст.',
      'Climb the braces to Farhod. Listening is optional; the Peak is to the left.');
  if(room==='p_bridge'&&!canOpen(s,PR.sent)){
    const back=go(['p_relief_shelter','Вернись в Укрытие, затем на станцию. Донесение записывают на Сигнальном выступе.',
      'Ба Паноҳгоҳ ва сипас ба истгоҳ баргард. Гузоришро дар лабаи ишора менависанд.',
      'Return through the Shelter to the station. Record the report at the Signal Ledge.']);
    if(back)return back;
  }
  if(stop.followUp&&(room!=='p_return_vane'||canOpen(s,RELIEF_DONE_FLAG))){
    const [flag,after,...text]=stop.followUp;
    if((s.flags[after]??0)>0&&(s.flags[flag]??0)<=0)return here(...text);
  }
  for(const step of !stop.forwardAfter||canOpen(s,stop.forwardAfter)?stop.next:[]){
    if(room==='p_relief_winch'&&step[0]==='p_return_vane'&&canOpen(s,PR.sent))continue;
    const goal=go(step);
    if(goal)return goal;
  }
  return go(stop.back)??here('Проход закрыт. Проверь условие у решётки.',
    'Гузаргоҳ баста аст. Шартро назди панҷара санҷ.',
    'The passage is closed. Check the requirement at the shutter.');
}
