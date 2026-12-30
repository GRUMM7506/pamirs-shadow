import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import type {Line} from '../ui/dialog';
import {clayImprintKnown} from './expedition-clay';
import {dyeCopyKnown} from './expedition-dye';
import {stoneRestLines} from './expedition-stone';

export type RestPrints='none'|'clay'|'lining'|'both';

export function restPrints(s:Pick<SaveData,'flags'>):RestPrints{
  const clay=clayImprintKnown(s),lining=dyeCopyKnown(s);
  return clay?(lining?'both':'clay'):(lining?'lining':'none');
}

export const REST_WORDS={
  ru:{
    seat:'Присесть',hero:'Курьер',host:'Беседка',
    note:'На краю стола истёрта круглая отметина. «Сначала взвесь пустую чашу. Заррина».',
    none:'Двое придвинули скамью к столу. С этого края им обоим было видно коромысло.',
    clay:'На глине запомнились две ладони. Полную чашу легче было поставить на весы вдвоём.',
    lining:'На оттиске подкладки остался двойной шов. С ним край не натирал плечо тому, кто нёс воду.',
    both:'На чаше следы двух ладоней, на подкладке двойной шов. Здесь гончар и Заррина взвешивали пустую чашу: воду считали отдельно, чтобы носильщик не платил за глину.',
  },
  tg:{
    seat:'Нишастан',hero:'Қосид',host:'Айвон',
    note:'Дар лаби миз изи гирди фарсуда мондааст. «Аввал косаи холиро баркаш. Заррина».',
    none:'Ду кас харакро назди миз овардаанд. Аз ин тараф ҳар ду шоҳини тарозуро медиданд.',
    clay:'Дар гил изи ду кафи даст дар хотирам монд. Косаи пурро ду кас осонтар рӯи тарозу мегузоштанд.',
    lining:'Дар нақши астар ду дарз мондааст. Лаби он китфи обкашро намесоид.',
    both:'Дар коса изи ду каф, дар астар ду дарз мондааст. Ин ҷо кулол ва Заррина косаи холиро бармекашиданд: обро алоҳида ҳисоб мекарданд, то обкаш пули гилро надиҳад.',
  },
  en:{
    seat:'Sit for a moment',hero:'Courier',host:"Potter's Shelter",
    note:'A ring is worn into the table. "Weigh the empty bowl first. Zarrina."',
    none:'Two people pulled the bench up to the table. From this side both could see the balance beam.',
    clay:'I remember the two palms in the clay. It took two people to set the full bowl on the scales.',
    lining:"The lining copy shows a double seam. The edge would not chafe the water carrier's shoulder.",
    both:'Two palms on the bowl, a double seam on the lining. The potter and Zarrina weighed the empty bowl here. They counted the water separately so the carrier would not pay for the clay.',
  },
} as const satisfies Readonly<Record<Lang,Record<RestPrints|'seat'|'hero'|'host'|'note',string>>>;

export function restReading(s:Pick<SaveData,'flags'>,lang:Lang):Line[]{
  const words=REST_WORDS[lang];
  return [
    {who:'potterNote',speakerName:words.host,text:words.note,silent:true},
    {who:'hero',speakerName:words.hero,text:words[restPrints(s)],silent:true},
    ...stoneRestLines(s,lang,words.host,words.hero),
  ];
}
