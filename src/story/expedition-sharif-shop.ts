import type {Lang} from '../game/settings';
import type {Line} from '../ui/dialog';
import {SHARIF_BOOT,sharifBootProof} from './expedition-sharif-boot';

export const SHARIF_FAMILY_CALL='fj_sharif_call';

type Speaker='sharif'|'hero'|'grandchild';
type Speech=readonly [Speaker,string];
interface ShopWords {
  names:Record<Speaker,string>;
  talk:string;
  waiting:string;
  done:string;
  heard:readonly Speech[];
  repair:readonly Speech[];
  family:readonly Speech[];
}

export const SHARIF_SHOP_WORDS:Record<Lang,ShopWords>={
  ru:{
    names:{sharif:'Усто Шариф',hero:'Курьер',grandchild:'Внучка'},
    talk:'Поговорить',waiting:'На досках наверху услышишь, как держится каблук.',
    done:'Телефон стоит на старом каблуке.',
    heard:[['hero','Вы слышали мой каблук наверху?'],['sharif','От него мне в чай стружка сыпалась.']],
    repair:[
      ['sharif','Дай правый ботинок.'],
      ['hero','Усто, у меня денег только на дорогу.'],
      ['sharif','Тогда прочти мне сообщение. Очки дома оставил.'],
      ['hero','«Бобо, у меня второй зуб выпал». И ещё семь фотографий.'],
      ['sharif','Семь? Я со вчера одну и ту же открываю.'],
      ['hero','Смахните вбок. Вот, следующая.'],
      ['hero','Усто, ботинок.'],
      ['sharif','А, да. Прижми вот здесь.'],
      ['sharif','Готово. Правый каблук больше не шатается.'],
    ],
    family:[
      ['hero','Меня теперь не слышно?'],['sharif','Слышно. Только теперь я тебя с остальными путаю.'],
      ['grandchild','Бобо, это он тебя научил?'],['sharif','Он. Смотри, какой молодой.'],
      ['grandchild','Бобо, ты потолок показываешь.'],
    ],
  },
  tg:{
    names:{sharif:'Усто Шариф',hero:'Хаткашон',grandchild:'Набера'},
    talk:'Суҳбат кардан',waiting:'Дар тахтаҳои боло мефаҳмӣ, ки пошна чӣ хел садо медиҳад.',
    done:'Телефон рӯи пошнаи кӯҳна меистад.',
    heard:[['hero','Садои пошнаамро аз боло шунидед?'],['sharif','Аз он ба чоям тароша рехт.']],
    repair:[
      ['sharif','Мӯзаи ростро деҳ.'],
      ['hero','Усто, пулам фақат ба роҳ мерасад.'],
      ['sharif','Пас ин паёмро бароям бихон. Айнакам дар хона монд.'],
      ['hero','«Бобо, дандони дуюмам афтод». Боз ҳафт акс.'],
      ['sharif','Ҳафтто? Аз дирӯз ҳамон як аксро мекушоям.'],
      ['hero','Ангуштатонро ба паҳлу кашед. Ана, акси навбатӣ.'],
      ['hero','Усто, мӯза.'],
      ['sharif','А, ҳа. Ин ҷоро маҳкам дор.'],
      ['sharif','Тайёр. Пошнаи рост дигар намеҷунбад.'],
    ],
    family:[
      ['hero','Акнун садои қадамамро намешунавед?'],['sharif','Мешунавам. Акнун туро бо дигарон омехта мекунам.'],
      ['grandchild','Бобо, ҳамин кас ба ту ёд дод?'],['sharif','Ҳа. Бин, чӣ қадар ҷавон аст.'],
      ['grandchild','Бобо, ту сақфро нишон дода истодаӣ.'],
    ],
  },
  en:{
    names:{sharif:'Usto Sharif',hero:'Courier',grandchild:'Granddaughter'},
    talk:'Talk',waiting:'Try the boards upstairs. You will hear how the heel holds.',
    done:'The phone rests on the old heel.',
    heard:[['hero','Did you hear my heel upstairs?'],['sharif','It shook shavings into my tea.']],
    repair:[
      ['sharif','Give me the right boot.'],
      ['hero','Usto, I only have enough money for the road.'],
      ['sharif','Then read me this message. I left my glasses at home.'],
      ['hero','"Bobo, I lost my second tooth." And seven photos.'],
      ['sharif','Seven? I have been opening the same one since yesterday.'],
      ['hero','Swipe sideways. See, the next one.'],
      ['hero','Usto, the boot.'],
      ['sharif','Ah, right. Hold it here.'],
      ['sharif','There. The right heel does not wobble now.'],
    ],
    family:[
      ['hero','Can you still hear me upstairs?'],['sharif','Yes. Only now I cannot tell you from the others.'],
      ['grandchild','Bobo, did he teach you?'],['sharif','He did. Look how young he is.'],
      ['grandchild','Bobo, you are showing me the ceiling.'],
    ],
  },
};

export function sharifShopDialogue(lang:Lang,phase:'repair'|'family',flags:Readonly<Record<string,number>>):Line[]{
  const words=SHARIF_SHOP_WORDS[lang];
  const lines=phase==='family'?words.family:sharifBootProof(flags[SHARIF_BOOT.heard])?[...words.heard,...words.repair]:words.repair;
  return lines.map(([who,text])=>({who,text,speakerName:words.names[who]}));
}
