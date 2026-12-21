import type {Talk} from '../game/lore';
import type {Lang} from '../game/settings';
import {isAuthoredBats} from '../world/bats-vadim';
import {previewPassages} from '../world/preview-passages';
import {getRoom} from '../world/world';

export const VADIM_WORDS={
  ru:{name:'Спелеолог Вадим',hero:'Курьер',talk:'Поговорить',quest:'Две насечки',newQuest:'Новое поручение',doneQuest:'Поручение выполнено',
    recorded:'Схема у тебя. Западный проход в Мышином зале пока закрыт камнем.',
    after:'Вадим исправил схему: запасной путь впервые отметила Мавлуда.', reward:'65 монет',
  },
  tg:{name:'Ғоршинос Вадим',hero:'Паёмрасон',talk:'Суҳбат кардан',quest:'Ду нишона',newQuest:'Супориши нав',doneQuest:'Супориш иҷро шуд',
    recorded:'Нақша дар дастат аст. Роҳи ғарбии Толори кӯршапаракҳо ҳоло сангпӯш аст.',
    after:'Вадим нақшаро ислоҳ кард: роҳи эҳтиётиро аввал Мавлуда нишон дода буд.', reward:'65 танга',
  },
  en:{name:'Vadim the caver',hero:'Courier',talk:'Talk',quest:'Two notches',newQuest:'New errand',doneQuest:'Errand complete',
    recorded:'You have the survey sketch. Rock still seals the west passage in the Bat Hall.',
    after:'Vadim corrected the sketch: Mavluda was the first to mark the spare route.', reward:'65 coins',
  },
} as const;

export const vadimWestLinked=():boolean=>{
  const room=getRoom('k_bats'),west=getRoom('k_trail_marks');
  return !!room&&isAuthoredBats(room)&&!!west&&previewPassages(room,west,-1,1).length>0;
};

const T={
  ru:{
    first:[['spelunker','Я считал мышей, а они считали, сколько раз я за день забываю поесть. По-моему, они выиграли.'],['hero','Ты давно здесь?'],['spelunker','На три дня спускался. Теперь по вторникам жду, что сверху крикнут обедать. Сегодня тоже ждал.']],
    below:[['spelunker','Под светляками что-то стучит, как сердце. Я крикнул туда «эй».'],['spelunker','Оно отозвалось моим голосом, каким он был до спуска. Я больше не кричал.']],
    light:[['spelunker','Мел на сыром камне почти исчез. Обычной лампой вижу только старые стрелки. Пока не бери мою схему: она однажды уже подвела людей.']],
    offer:[['spelunker','По моей схеме люди пошли к короткому выходу. У воды пришлось кричать им, чтобы повернули: обвал сделал тропу тупиком.'],['hero','А две царапины у стрелки?'],['spelunker','Это Мавлуда мелом ставила метки. Я крупные стрелки срисовал, а её насечки пропустил. Возьми схему; западный проход пока в камне.']],
    letter:[['hero','Вадим, письмо от мамы.'],['spelunker','«Вадик, в пещере сыро. Ты надел шапку?»'],['spelunker','Не надел. Не говори ей. Три недели под землёй, тьма, обвалы. А страшно всё равно маму.']],
    done:[['hero','Верёвка держится. На опорах по две насечки.'],['spelunker','Их оставила Мавлуда. В отчёте я написал «нашёл запасной лаз». Она шла сзади, подавала мне мел. А вела всё равно она.'],['spelunker','В новой копии будет «маршрут Мавлуды». А это тебе за верёвку и за то, что вернулся.']],
    tea:[['spelunker','Мама велела держать шапку под рукой. Теперь не спорю.']],
    idle:[['spelunker','Схему держи сложенной. У этого камня вода любит забираться даже в карманы.']],
  },
  tg:{
    first:[['spelunker','Ман кӯршапаракҳоро мешумурдам, онҳо бошанд, мешумурданд, ки чанд бор хӯрданро фаромӯш мекунам. Ба фикрам, онҳо бурданд.'],['hero','Чанд вақт боз ин ҷоӣ?'],['spelunker','Ба се рӯз. Ҳоло ҳар сешанбе интизорам, ки аз боло ба хӯрок ҷеғ зананд. Имрӯз ҳам мунтазир шудам.']],
    below:[['spelunker','Поёни кирмҳои шабтоб чизе мисли дил метапад. Садо задам: «Ҳой!»'],['spelunker','Садои худам баргашт, ҳамон садое, ки пеш аз фаромадан доштам. Дигар фарёд назадам.']],
    light:[['spelunker','Бӯр дар санги намнок қариб нест шудааст. Бо чароғи одӣ фақат тирчаҳои кӯҳнаро мебинам. Нақшаро ҳоло нагир: одамонро як бор ба хато бурда буд.']],
    offer:[['spelunker','Одамон бо нақшаи ман роҳи кӯтоҳро пеш гирифтанд. Назди об онҳоро садо задам, ки баргарданд: роҳро сангрезӣ баста буд.'],['hero','Ин ду хатчаи назди тирча чӣ?'],['spelunker','Мавлуда бо бӯр нишон мемонд. Ман тирчаҳои калонро кашидам, хатчаҳои ӯро не. Нақшаро гир; роҳи ғарбӣ ҳоло сангпӯш аст.']],
    letter:[['hero','Вадим, мактуб аз модарат.'],['spelunker','«Вадик, ғор нам аст. Кулоҳатро пӯшидӣ?»'],['spelunker','Не. Ба ӯ нагӯ. Се ҳафта зери замин, торикӣ, сангрезӣ. Вале аз модарам ҳанӯз метарсам.']],
    done:[['hero','Ресмон мустаҳкам аст. Дар пояҳо дутоӣ нишона ҳаст.'],['spelunker','Онҳоро Мавлуда монда буд. Дар ҳисобот навиштам, ки роҳи эҳтиётиро худам ёфтам. Вай аз пасам мерафт ва бӯр медод, вале роҳбалад худи ӯ буд.'],['spelunker','Дар нусхаи нав «роҳи Мавлуда» менависам. Ин барои ресмон ва барои он ки баргаштӣ.']],
    tea:[['spelunker','Модарам гуфт, ки кулоҳро назди даст монам. Дигар баҳс намекунам.']],
    idle:[['spelunker','Нақшаро қат карда мон. Аз ин санг об ҳатто ба ҷайбат медарояд.']],
  },
  en:{
    first:[['spelunker','I counted bats. They counted how many times I forgot to eat. I think they won.'],['hero','How long have you been down here?'],['spelunker','I came for three days. Now on Tuesdays I wait for someone up top to call me to lunch. I waited today, too.']],
    below:[['spelunker','Something below the glow-worms beats like a heart. I shouted “Hey!”'],['spelunker','My own voice came back, the voice I had before I went down. I didn’t shout again.']],
    light:[['spelunker','The chalk has almost washed off the rock. A plain lamp shows only the old arrows. Leave my sketch for now. It already sent people the wrong way once.']],
    offer:[['spelunker','People used my sketch to take the short way out. I had to shout after them at the water. A rockfall had turned the path into a dead end.'],['hero','What are the two scratches by the arrow?'],['spelunker','Mavluda made chalk marks. I copied the big arrows and missed her notches. Take the sketch. Rock still seals the west passage.']],
    letter:[['hero','Vadim, a letter from your mum.'],['spelunker','“Vadim, it’s damp in caves. Did you put your hat on?”'],['spelunker','I didn’t. Don’t tell her. Three weeks underground, darkness, rockfalls, and it’s still Mum I’m scared of.']],
    done:[['hero','The rope holds. Two notches on every support.'],['spelunker','Mavluda left them. My report says I found the spare way. She walked behind and passed me the chalk. She was still the one leading.'],['spelunker','The new copy will say “Mavluda’s route.” This is for the rope, and for coming back.']],
    tea:[['spelunker','Mum told me to keep my hat handy. I don’t argue anymore.']],
    idle:[['spelunker','Keep the sketch folded. Water off that rock gets inside your pockets, too.']],
  },
} satisfies Record<Lang,Record<string,Talk>>;

const LINKED={
  ru:'Это насечки Мавлуды. Возьми схему, но сверяй её с тем, что увидишь на камне.',
  tg:'Ин нишонаҳои Мавлудаанд. Нақшаро гир, аммо бо нишонаҳои рӯи санг бисанҷ.',
  en:'Those notches are Mavluda’s. Take the sketch, but check it against the marks on the rock.',
} as const;

export function vadimLines(kind:keyof typeof T.ru,lang:Lang,linked=false):Talk {
  const lines=T[lang][kind];
  if(kind==='offer'&&linked)return [...lines.slice(0,-1),['spelunker',LINKED[lang]]];
  return lines;
}

export function vadimSongLines(lang:Lang,canon:Talk):Talk {
  if(lang==='ru') return canon;
  return lang==='tg'?[
    ['spelunker','Офтоб! Фаромӯш карда будам, ки чӣ қадар баланд садо медиҳад.'],
    ['spelunker','Медонӣ, он ҷо чӣ метапид? Сояҳое, ки касе онҳоро нахонд. Як ҷо ҷамъ шуданд, то танҳо набошанд. Ман ҳам дар боло нишаста, худро танҳо мепиндоштам.'],
    ['spelunker','Вақте он ором шуд, чакидани об сурудро тамом кард: «Соя фақат касест, ки дар рӯшноӣ фаромӯшаш карданд». Акси садоро навиштам.'],
    ['spelunker','Ба модарам занг задам. Чил дақиқа дар бораи кулоҳ. Ҳоло назди самовор мемонам: Сафар ба роҳ мебарояд, оташро бояд нигоҳ дошт.'],
  ]:[
    ['spelunker','Sunlight! I’d forgotten how loud it was.'],
    ['spelunker','Know what was beating down there? Shadows no one had called for. They huddled so it wouldn’t hurt as much. All that time I sat overhead, thinking I was the only one hiding.'],
    ['spelunker','After it fell quiet, the dripping finished the song: “A shadow is only someone forgotten in the light.” The echo kept repeating it. I wrote it down.'],
    ['spelunker','I called Mum. Forty minutes about the hat. Now I mind the samovar. Safar will be on the road soon, and I’ve learned to look after a fire.'],
  ];
}
