import { npcPlace } from '../game/lore';
import type { SaveData } from '../game/save';
import { local } from './lost-address';
import { ROAD } from '../world/road-to-varzob';
import { getLang } from '../ui/i18n';

export function roadGoal(s: SaveData) {
  const f = s.flags;
  if (!f[ROAD.brief]) return { step:0, room:'v_foot', text:local(
    'С Телебашни поднимись к автобусу 04. Спроси Насибу о фонаре.',
    'Аз бурҷ ба автобуси 04 баро. Аз Насиба дар бораи чароғ пурс.',
    'Climb above the TV tower to bus 04. Ask Nasiba about the lamp.') };
  if (!f[ROAD.signal]) return { step:1, room:'v_road_transfer', text:local(
    'Иди под навесы слева. С каретки прыгни вправо к рычагу флага.',
    'Аз чап зери соябонҳо рав. Аз аробача ба рост сӯи фишанг ҷаҳ.',
    'Go left under the awnings. Jump right from the lift to the flag lever.') };
  if (!f[ROAD.done]) return { step:2, room:'v_foot', text:local(
    'Вернись к Насибе. Проверь, виден ли флаг от автобуса.',
    'Ба назди Насиба баргард. Оё парчам аз автобус намоён аст?',
    'Return to Nasiba. Can she see the flag from the bus?') };
  return { step:3, room:null, text:local('Насиба открыла обратный рейс.', 'Роҳи бозгашт кушода шуд.', 'The return bus is running.') };
}

export function floatReturn(s:SaveData){
  return npcPlace(s,'baliqchi')?.room==='l_pier'?{room:'l_pier',text:local(
    'Ҳамид перебрался на озеро. Верни ему синий поплавок на Пирсе.',
    'Ҳамид ба кӯл кӯчидааст. Шиновараки кабудро дар Бандар ба ӯ баргардон.',
    'Hamid has moved to the lake. Take the blue float to him on the Pier.')}:{room:'v_camp',text:local(
    'Верни синий поплавок Ҳамиду у костра на стоянке.',
    'Шиновараки кабудро ба Ҳамид дар назди оташ баргардон.', 'Take the blue float back to Hamid by the campfire.')};
}
export function floatGoal(s: SaveData) {
  const f=s.flags;
  if(f.v_float_delivered>0)return {step:5,room:null,text:local('Поплавок сына снова у Ҳамида.', 'Шиновараки писар боз дар дасти Ҳамид аст.', 'Hamid has his boy’s float back.')};
  if(f.v_float_line>0)return {step:4,...floatReturn(s)};
  if(!(f['talk:expedition:float']>0)&&npcPlace(s,'baliqchi')?.room==='l_pier')return {step:2,room:'l_pier',text:local(
    'Ҳамид уехал из Варзоба чинить Пирс на Искандеркуле. Там его и ищи.',
    'Ҳамид аз Варзоб барои таъмири Бандари Искандаркӯл рафтааст. Ӯро ҳамон ҷо биҷӯ.',
    'Hamid left Varzob to mend the pier at Iskandarkul. Look for him there.')};
  if (!s.abilities.includes('pogo')) return {step:0,room:'v_gorge',text:local(
    'Справа от остановки, над осыпью, возьми Звонкий клинок.',
    'Аз тарафи рости истгоҳ теғи зангдорро бигир.', 'Take the ringing blade above the scree east of the bus.')};
  if (!f.v_river_sluice) return {step:1,room:'v_gorge',text:local(
    'Перелети через шипы. Ударь сверху по грузу перед решёткой.',
    'Аз хорҳо гузашта, аз боло ба санги назди панҷара бизан.', 'Cross the spikes and strike down on the weight by the gate.')};
  if (!f['talk:expedition:float'] && !f.v_float_line) return {step:2,room:'v_camp',text:local(
    'За заслонкой спустись к костру. Там ждёт Ҳамид.',
    'Паси панҷара назди оташ фаро. Ҳамид он ҷост.', 'Beyond the gate, drop to Hamid’s fire.')};
  return {step:3,room:'v_spray',text:local(
    'Поднимись через Камнепад к Реке. За Водопадом ударь по катушке.',
    'Аз Сангрез ба дарё баро. Паси шаршара ба ғалтак бизан.', 'Climb through the rockfall to the river. Hit the reel beyond the falls.')};
}

export function nasibaCall(s: SaveData, lang: string = getLang()) {
  const local = (ru: string, tg: string, en: string) => lang === 'tg' ? tg : lang === 'en' ? en : ru;
  const f=s.flags;
  const hero = (text:string)=>({ who:'hero',text });
  const driver = (text:string)=>({ who:'nasiba',text });
  if (f[ROAD.done]) return [driver(local(
    'Смотри в зеркало. Даже отсюда видно, как флаг трепещет. Успею затормозить.',
    'Ба оина нигар. Аз ин ҷо ҳам парчамро мебинам. Барои бозистодан вақт мерасад.',
    'Look in the mirror. I can see that flag fluttering all the way from here. Plenty of time to brake.'))];
  if (f[ROAD.signal]) return [
    hero(local('С этой стороны видно?', 'Аз ин тараф намоён аст?', 'Can you see it from here?')),
    driver(local('Вижу. И мальчишку под ним. Я всё думала, он со мной в город просится.',
      'Ҳа. Писаракро ҳам мебинам. Гумон мекардам, ки ӯ ҳам ба шаҳр рафтан мехоҳад.',
      'Yes. And the boy underneath it. I thought he wanted a ride into town.')),
    driver(local('А он ждал, когда я развернусь. Мама у него в ночную работает. Ей же тоже домой надо.',
      'Ӯ мунтазир буд, ки ман баргардам. Модараш шаб кор мекунад. Ӯ ҳам бояд ба хона расад.',
      'He was waiting for me to turn around. His mum works nights. She needs a ride home too.')),
    driver(local('Подниму шлагбаумы. Если ищешь Манижу, спроси Ҳамида у реки. Он этим рейсом сына встречает.',
      'Роҳро мекушоям. Манижаро аз Ҳамиди лаби дарё пурс. Ӯ писарашро аз ҳамин автобус пешвоз мегирад.',
      'I’ll raise the barriers. Ask Hamid by the river about Manizha. He meets his son off this bus.')),
  ];
  if (f[ROAD.brief]) return [driver(local('Под навесами налево. Рычаг над кареткой, на дальнем краю.',
    'Аз зери соябонҳо ба чап рав. Фишанг дар канори дур аст.', 'Left under the awnings. The lever is across from the top of the lift.'))];
  return [
    hero(f['talk:expedition:fare'] ? local('Из «Сомона» видно, как вы открываете дверь у фонаря. Манижа там садилась?',
      'Аз «Сомон» дидам, ки назди чароғ дарро мекушоед. Манижа он ҷо савор мешуд?',
      'From Somon I saw you open the doors by the lamp. Was that Manizha’s stop?') :
      local('На Площади под рекламой проступило имя. Манижа. Знаете её?', 'Дар майдон номи Манижаро дидам. Мешиносед?', 'I saw Manizha’s name under the ad in the Square. Do you know her?')),
    driver(local('Она мне эту четвёрку на стекле вывела. Изнутри, задом наперёд. Я всё боялась, перепутает.',
      'Ин чорро ӯ аз дарун чаппа рӯи шиша навишт. Метарсидам, ки хато мекунад.',
      'She painted that four on my windscreen. Backwards, from inside. I was sure she’d get it wrong.')),
    driver(local('А вчера у фонаря я открыла дверь и забыла, кого жду. На обратном пути чуть мимо не проехала.',
      'Дирӯз назди чароғ дарро кушодаму фаромӯш кардам, ки киро интизорам. Ҳангоми бозгашт қариб гузашта рафтам.',
      'Yesterday I opened the doors at the lamp and forgot who I was waiting for. Nearly drove right past on the way back.')),
    hero(local('А если отметить поворот с обеих сторон?', 'Агар гардишро аз ҳар ду тараф нишон диҳем?', 'What if we mark the turn from both sides?')),
    driver(local('На старой дороге остался дневной флаг. Иди влево под навесами, я из кабины посмотрю.',
      'Дар роҳи кӯҳна парчам мондааст. Ба чап зери соябонҳо рав. Ман аз автобус нигоҳ мекунам.',
      'There’s a day flag on the old road. Go left under the awnings. I’ll watch from the cab.')),
  ];
}
