import type {SaveData} from './save';
import type {Lang} from './settings';
import {cliffGuidance,guidanceLocale,routeGuidanceMode} from './route-guidance';
import {CLIFF as C} from '../world/varzob-cliff';

export interface CliffGaugeState {
  waterLow:boolean|null;
  cable:'slack'|'moving'|'held';
  secured:boolean;
  hatchOpen:boolean;
  reliable:boolean;
}

const readableFlag=(v:unknown):boolean=>v===undefined||(typeof v==='number'&&Number.isFinite(v)&&v>=0);
const positive=(v:unknown):boolean=>typeof v==='number'&&Number.isFinite(v)&&v>0;

/** The old physical step and catch use truthiness; the upper gate uses
 * positive proof. Report these separately rather than 'repairing' a slot.
 * The water ruler follows the actual sluice, never Dev or a downstream
 * crossing receipt, even when a historical deck is legitimately raised. */
export function cliffGaugeState(flags:SaveData['flags'],taut:boolean):CliffGaugeState {
  const sluice=flags[C.sluice],brace=flags[C.braced],crossing=flags[C.crossing];
  const secured=!!crossing,hatchOpen=positive(crossing);
  return {
    waterLow:readableFlag(sluice)?positive(sluice):null,
    cable:secured||brace?'held':taut&&sluice?'moving':'slack',
    secured,hatchOpen,
    reliable:readableFlag(sluice)&&readableFlag(brace)&&readableFlag(crossing),
  };
}
export const GAUGE_WORDS={
  ru:{unknown:'Уровень неясен',raised:'Настил поднят',uncertain:'Показания не подтверждают состояние прохода.',high:'Вода выше риски',low:'Вода ниже риски',slack:'Трос провис',moving:'Трос натянут',held:'Скоба держит трос',
    loose:'Настил не закреплён',secure:'Настил закреплён',read:'Прочитать мерку',note:'Мерка ничего не переключает.'},
  tg:{unknown:'Сатҳи об норавшан аст',raised:'Тахтаҳо боло шудаанд',uncertain:'Нишонҳо ҳолати гузаргоҳро тасдиқ намекунанд.',high:'Об аз нишона болотар',low:'Об аз нишона поёнтар',slack:'Таноб суст аст',moving:'Таноб таранг аст',held:'Чангак танобро медорад',
    loose:'Тахтаҳо маҳкам нестанд',secure:'Тахтаҳо маҳкаманд',read:'Нишонҳоро бихон',note:'Асбоб фақат нишон медиҳад.'},
  en:{unknown:'Water level uncertain',raised:'Deck raised',uncertain:'The readings do not confirm access through the hatch.',high:'Water above mark',low:'Water below mark',slack:'Cable slack',moving:'Cable taut',held:'Catch holds cable',
    loose:'Deck unsecured',secure:'Deck secured',read:'Read gauge',note:'The gauge only measures.'},
} as const satisfies Record<Lang,Record<string,string>>;

export function cliffGaugeLabels(state:CliffGaugeState,lang:Lang):readonly[string,string,string] {
  const w=GAUGE_WORDS[lang];
  return [state.waterLow===null?w.unknown:state.waterLow?w.low:w.high,w[state.cable],state.secured?(state.hatchOpen?w.secure:w.raised):w.loose];
}

export function cliffGaugeMessage(s:Pick<SaveData,'flags'|'abilities'|'routeGuidance'>,taut:boolean,lang:Lang):string {
  const state=cliffGaugeState(s.flags,taut),mode=routeGuidanceMode(s.routeGuidance);
  const measures=cliffGaugeLabels(state,lang).join('. ')+'. '+GAUGE_WORDS[lang].note;
  // Imported malformed flags can lock a physical piece without opening
  // the corresponding gate. Never normalize this into advice to cross.
  if(!state.reliable)return measures+' '+GAUGE_WORDS[lang].uncertain;
  if(mode==='explore')return measures;
  // The mechanical stopper actually accepts a held catch even in an older
  // slot whose unrelated ability/sluice flag is absent. Don't send that
  // player back to collect an ability the stopper does not require.
  if(state.cable==='held'&&!state.secured){
    return measures+' '+guidanceLocale(lang,mode==='help'?
      ['У стопора справа нажми «Закрепить настил».',
       'Назди боздори рост «Тахтаҳоро маҳкам кун»-ро интихоб кун.',
       'Use the right-hand stopper to secure the deck.']:
      ['Гнездо стопора ещё пусто.','Ҷойи боздор ҳанӯз холист.','The retaining socket is still empty.']);
  }
  const extra=cliffGuidance(s,state.cable==='moving',mode,lang);
  return extra?measures+' '+extra:measures;
}
