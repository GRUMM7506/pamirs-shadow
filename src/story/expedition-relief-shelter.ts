import type { Lang } from '../game/settings';

type ShelterWords=[ru:string,tg:string,en:string];
const words=(lang:Lang,copy:ShelterWords)=>copy[lang==='tg'?1:lang==='en'?2:0];

function makeCopy(lang:Lang) {
  const w=(...copy:ShelterWords)=>words(lang,copy);
  return {
    greeting:w(
      'Дозорный снимает рукавицы у печки. «Я думал, смена опять не придёт».',
      'Дидбон назди печка дастпӯшакҳояшро мекашад. «Гумон доштам, ки навбатдор боз намеояд».',
      'At the stove, the watchman takes off his gloves. “I thought the relief wouldn’t come again.”',
    ),
    prompt:w('Прочитать записку Сафара','Ёддошти Сафарро хондан','Read Safar’s note'),
    note:[
      {who:'hero',text:w(
        'В журнале старая записка рукой Сафара: «Я обещал, что на тропе будет свет. Но оставил чароғ на крыше».',
        'Дар дафтар ёддошти кӯҳна бо дасти Сафар аст: «Ваъда додам, ки пайроҳа равшан мемонад. Аммо чароғро дар бом гузоштам».',
        'There’s an old note in Safar’s hand: “I promised to light the trail. But I left the charog on the roof.”',
      )},
      {who:'bobo',text:w(
        '«Поднёс чароғ к щели. Из трёх домов сразу мама позвала меня ужинать. Я прикрутил фитиль».',
        '«Чароғро назди шикоф бурдам. Аз се хона якбора модарам маро ба хӯрок хонд. Пилтаро паст кардам».',
        '“I held the charog to the crack. From three houses at once, Mother called me to supper. I turned the wick down.”',
      )},
      {who:'bobo',text:w(
        '«Учитель стоял ко мне спиной. Стукнуло внизу. Я решил, он задвинул засов».',
        '«Устод пушташ ба ман истода буд. Аз поён садои тақ омад. Фикр кардам, ки ғалақаро баст».',
        '“My teacher had his back to me. Something knocked below. I thought he’d slid the bolt shut.”',
      )},
      {who:'hero',text:w(
        'А тут сбоку, мелко. Почти в сгибе.',
        'Ин ҷо дар канор бо хати майда навиштааст. Қариб рӯи қат.',
        'And here, in tiny letters. Almost in the fold.',
      )},
      {who:'bobo',text:w(
        '«А встать на его место всё равно боялся».',
        '«Ба ҷояш истоданро ба ҳар ҳол метарсидам».',
        '“I was still afraid to take his place.”',
      )},
      {who:'hero',text:w(
        'Под запиской новая строка, ещё мокрая: «Дозорный вернулся. Огонь не гасить, пока не придёт смена».',
        'Зери ёддошт сатри нав аст, сиёҳиаш ҳанӯз тар: «Дидбон баргашт. То омадани навбатдор оташро хомӯш накунед».',
        'The new line underneath is still wet: “The watchman is back. Keep the fire lit until the relief arrives.”',
      )},
    ],
  };
}

const copyByLang={ru:makeCopy('ru'),tg:makeCopy('tg'),en:makeCopy('en')};
export function reliefShelterCopy(lang:Lang){ return copyByLang[lang]; }
