import { shelterSailUnlocked, STONE_SHELTER_SAIL_GATE } from '../world/expedition-stone-shelter';
import type { SaveData } from '../game/save';
import { FANN_SIPHON_GATE, siphonUnlocked } from '../world/fann-siphon';
import { previewPassages } from '../world/preview-passages';
import { boundaries, ownsCell, type RoomDef } from '../world/room';
import { local } from './lost-address';

type Words = [ru:string,tg:string,en:string];
type Step = [room:string, ...text:Words];
type Stop = { next: readonly Step[]; back: Step; wait?: [flag:string,...text:Words]; permission?: string };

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
  if(gate===FANN_SIPHON_GATE)return siphonUnlocked(s);
  if(gate===STONE_SHELTER_SAIL_GATE)return shelterSailUnlocked(s);
  if(gate.startsWith('all:'))return gate.slice(4).split(',').every(key=>canOpen(s,key.trim()));
  if(gate.startsWith('ab:'))return s.abilities.some(a=>a===gate.slice(3));
  return (s.flags[gate]??0)>0;
}

export function expeditionWestGoal(s:SaveData,room:string|undefined,lookup:RoomLookup):Goal|null {
  if(!room)return null;
  const from=lookup(room),stop=route[room];
  if(!from||!stop)return null;
  const go=([target,...text]:Step):Goal|null=>{
    const to=lookup(target);
    return to&&gatesBetween(from,to).some(keys=>keys.every(key=>canOpen(s,key)))
      ? {zone:to.zone,room:target,text:local(...text),detailed:true} : null;
  };
  const here=(...text:Words):Goal=>({zone:from.zone,room,text:local(...text),detailed:true});
  if(stop.wait&&(!stop.permission||canOpen(s,stop.permission))&&(s.flags[stop.wait[0]]??0)<=0){
    const [, ...text]=stop.wait;
    return here(...text);
  }
  for(const step of stop.next){
    const goal=go(step);
    if(goal)return goal;
  }
  return go(stop.back)??here('Проход закрыт. Проверь условие у решётки.',
    'Гузаргоҳ баста аст. Шартро назди панҷара санҷ.',
    'The passage is closed. Check the requirement at the shutter.');
}
