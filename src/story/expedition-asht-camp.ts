import {ASHT_SALT_LAYOUT,isAuthoredAshtSalt} from '../world/asht-salt-route';
import {ASHT_CAMP_LAYOUT,isAuthoredAshtCamp} from '../world/asht-camp-route';
import {type RoomDef} from '../world/room';
import type {Talk} from '../game/lore';
import type {Lang} from '../game/settings';

export const ASHT_CAMP_WORDS = {
  ru:{name:'Умед',hero:'Курьер',talk:'Поговорить',trough:'Осмотреть поилку',dry:'Поилка сухая. На дне остались следы копыт.',wet:'В поилку из жёлоба течёт пресная вода.',heart:'+1 сердце',coins:'+45 монет',quest:'Вода для тех, кто вернулся',accepted:'Новое поручение',done:'Поручение выполнено'},
  tg:{name:'Умед',hero:'Қосид',talk:'Суҳбат кардан',trough:'Обхӯраро дидан',dry:'Обхӯра хушк аст. Дар тагаш изи сум мондааст.',wet:'Аз нова ба обхӯра оби ширин мерезад.',heart:'+1 дил',coins:'+45 танга',quest:'Об барои баргаштагон',accepted:'Супориши нав',done:'Супориш иҷро шуд'},
  en:{name:'Umed',hero:'Courier',talk:'Talk',trough:'Check the trough',dry:'The trough is dry. Hoof prints mark the bottom.',wet:'Fresh water runs from the spout into the trough.',heart:'+1 heart',coins:'+45 coins',quest:'Water for Those Who Returned',accepted:'New errand',done:'Errand completed'},
} as const;

const SCENES = {
  first:{
    ru:[['umed','Садись ближе к чайнику. Только за ручку не берись, она горячая.'],['hero','Что ты считаешь?'],['umed','Ягнят. Я недосчитался пятерых. Если встретишь, просто коснись: обратно они дорогу знают.']],
    tg:[['umed','Наздики чойник шин. Дастаашро нагир, гарм аст.'],['hero','Чиро мешуморӣ?'],['umed','Барраҳоро. Панҷто намерасад. Агар онҳоро ёбӣ, даст расон: роҳи бозгаштро медонанд.']],
    en:[['umed','Sit by the kettle. Mind the handle. It is hot.'],['hero','What are you counting?'],['umed','Lambs. Five are missing. If you find one, just touch it. They know their way home.']],
  },
  flock:{
    ru:[['umed','Все пять! Кудряш тоже. Я его по шагам узнал.'],['umed','Мама оставила тебе сердце. Сказала, кто собирает чужую отару, и своё сердце не растеряет.']],
    tg:[['umed','Ҳар панҷто омаданд! Ҷингила ҳам. Аз қадамҳояш шинохтам.'],['umed','Модарам ин дилро барои ту мондааст. Гуфт, касе ки рамаи каси дигарро ҷамъ мекунад, дили худашро гум намекунад.']],
    en:[['umed','All five! Curly too. I knew those footsteps.'],['umed','Mum left you a heart. She says anyone who brings another flock home will not lose their own.']],
  },
  offer:{
    ru:[['umed','Мама доверила мне открыть воду. Я уронил чеку, и рукоять больше не держится.'],['hero','Куда упала?'],['umed','В солёную чашу Оқсукон. Пресная вода в отдельной цистерне; в озере только чека. Поможешь?']],
    tg:[['umed','Модарам гуфт обро кушоям. Мехча афтид, даста дигар намеистад.'],['hero','Ба куҷо афтид?'],['umed','Ба кӯли шӯри Оқсукон. Оби ширин дар обанбори ҷудост. Дар кӯл фақат мехча ҳаст. Ёрӣ медиҳӣ?']],
    en:[['umed','Mum trusted me to open the water. I dropped the pin and the handle will not stay up.'],['hero','Where did it fall?'],['umed','In the salt basin at Oqsukon. Fresh water is in a separate cistern. Only the pin is in the lake. Will you help?']],
  },
  report:{
    ru:[['hero','В поилку пошла пресная вода. Рассол остался в озере.'],['umed','Я хотел починить кран и ничего маме не говорить.'],['hero','А теперь?'],['umed','Попрошу маму показать, как чинят кран. Вот её пиала, уже налил. Как придёт, всё расскажу сам.']],
    tg:[['hero','Ба обхӯра оби ширин расид. Оби шӯр дар кӯл монд.'],['umed','Мехостам ҷумакро таъмир кунам ва ба модарам чизе нагӯям.'],['hero','Ҳоло чӣ?'],['umed','Аз модарам мепурсам, ки таъмири ҷумакро нишон диҳад. Ин пиёлаи ӯст. Биёяд, худам ҳамаашро мегӯям.']],
    en:[['hero','Fresh water reached the trough. The brine stayed in the lake.'],['umed','I wanted to fix the tap without telling Mum.'],['hero','And now?'],['umed','I will ask her to show me how to mend it. That\'s her cup. When she gets here, I will tell her myself.']],
  },
  waiting:{
    ru:[['umed','Поилка ещё сухая. Подожду здесь, у чайника.']],
    tg:[['umed','Обхӯра ҳанӯз хушк аст. Ҳамин ҷо, назди чойник, мунтазир мешавам.']],
    en:[['umed','The trough is still dry. I will wait here by the kettle.']],
  },
  settled:{
    ru:[['umed','Странно: когда поилка стояла сухая, я боялся, что мама придёт. А теперь прислушиваюсь к шагам.']],
    tg:[['umed','Вақте обхӯра хушк буд, аз омадани модарам метарсидам. Ҳоло ба садои қадамҳояш гӯш медиҳам.']],
    en:[['umed','When the trough was dry, I dreaded Mum coming home. Now I listen for her footsteps.']],
  },
  rest:{
    ru:[['umed','Шерсть с плетня соберу на нитки. Бабушка говорит, у нас ничего не пропадает. Чай будешь?']],
    tg:[['umed','Пашми панҷараро барои ресидан ҷамъ мекунам. Бибиам мегӯяд, мо чизеро зоеъ намекунем. Чой мехӯрӣ?']],
    en:[['umed','I will spin the wool caught on the fence. Gran says we never waste anything. Fancy some tea?']],
  },
} satisfies Record<string,Record<Lang,Talk>>;

export type AshtCampBeat=keyof typeof SCENES;
export const ashtCampLines=(beat:AshtCampBeat,lang:Lang,returned=0):Talk=>{
  if(beat!=='first'||returned===0)return SCENES[beat][lang];
  const lines:Talk=SCENES.first[lang].map(line=>[...line]);
  const left=Math.max(0,5-returned);
  lines[2]=['umed',({
    ru:left?`Разбежались пятеро. Уже вернулись: ${returned}. Жду ещё ${left}. Коснись ягнёнка — дорогу домой он знает.`:'Стадо пересчитал дважды. Все пятеро дома! Это ты их нашёл?',
    tg:left?`Панҷто гурехтанд. Баргаштанд: ${returned}. Боз ${left} барраро интизорам. Ба барра даст расон — роҳи хонаро медонад.`:'Рамаро ду бор шумурдам. Ҳар панҷто дар хонаанд! Ту онҳоро ёфтӣ?',
    en:left?`Five scattered. Back already: ${returned}. I’m waiting for ${left} more. Touch a lamb and it’ll find its way home.`:'I counted the flock twice. All five are home! Did you find them?',
  })[lang]];
  return lines;
};


export function ashtSaltLinked(camp:RoomDef|undefined,salt:RoomDef|undefined):boolean {
  if(!camp||!isAuthoredAshtCamp(camp)||!salt||!isAuthoredAshtSalt(salt))return false;
  const [left,first,last]=ASHT_CAMP_LAYOUT.salt;
  // Atlas d388/d390: west Camp upper face meets Salt's east lower face.
  const [right,lower,lastLower]=ASHT_SALT_LAYOUT.camp;
  return last-first===lastLower-lower&&
    (['pin','valve'] as const).every(part=>salt.ents?.some(e=>
      e.type==='ashtWater'&&e.part===part&&e.x===ASHT_SALT_LAYOUT[part][0]&&e.y===ASHT_SALT_LAYOUT[part][1]))&&
    Array.from({length:last-first+1},(_,i)=>i).every(i=>
      camp.rows[first+i]?.[left]==='.'&&salt.rows[lower+i]?.[right]==='.');
}

export const ASHT_CAMP_JOURNAL={
  flock:{ru:'Ягнята Ашта',tg:'Барраҳои Ашт',en:'The Lambs of Asht'},
  flockNow:{ru:'Умед ждёт остальных ягнят. У загона видно, сколько вернулось.',tg:'Умед барраҳои дигарро интизор аст. Шумораи баргаштагон назди оғил дида мешавад.',en:'Umed is waiting for the rest. The pen shows how many have come back.'},
  flockReady:{ru:'Все пятеро дома. Поговори с Умедом у чайника.',tg:'Ҳар панҷто ба хона омаданд. Назди чойник бо Умед суҳбат кун.',en:'All five are home. Talk to Umed by the kettle.'},
  flockDone:{ru:'Все пятеро вернулись к Умеду.',tg:'Ҳар панҷ барра назди Умед баргаштанд.',en:'All five lambs are back with Umed.'},
  still:{ru:'Поилка сухая. Умед ждёт в Коше.',tg:'Обхӯра хушк аст. Умед дар қӯш мунтазир аст.',en:'The trough is dry. Umed is waiting at the sheep camp.'},
  flowing:{ru:'Пресная вода дошла до загона. Поговори с Умедом у чайника.',tg:'Оби ширин ба оғил расид. Назди чойник бо Умед суҳбат кун.',en:'Fresh water reached the pen. Talk to Umed by the kettle.'},
  reported:{ru:'Умед решил попросить мать научить его чинить кран.',tg:'Умед мехоҳад аз модараш таъмири ҷумакро ёд гирад.',en:'Umed decided to ask his mother how to mend the tap.'},
} as const;
