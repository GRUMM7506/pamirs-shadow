import {routeGuidanceMode} from '../game/route-guidance';
import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {FANN_TRAIL as F} from '../world/fann-trail';
import {isAuthoredTrailFault} from '../world/trail-fault-rim';
import {previewPassages} from '../world/preview-passages';
import {getRoom} from '../world/world';
import {CHALK_COPY} from './expedition-trail-marks';

export const RIM_COPY={
  ru:{
    room:'Обвал у штольни', pale:'В мокром сколе проступает мел', empty:'Чароғ погас',
    glimpse:'В свете виден мокрый скол и две насечки.',
    read:'Сухой край держит. Две насечки записаны.',
    approach:'Сверь схему Вадима с насечками у обвала.',
    logged:'Сухой край проверен. Ниже и выше проходы пока в камне. Назад можно через Камни с мелом.',
    known:'Сухой край проверен.',
  },
  tg:{
    room:'Сангрезӣ назди нақб', pale:'Дар шикофи тар изи бӯр ҳаст', empty:'Чароғ хомӯш шуд',
    glimpse:'Дар рӯшноӣ шикофи тар ва ду нишона намоёнанд.',
    read:'Канори хушк мустаҳкам аст. Ду нишона сабт шуд.',
    approach:'Нақшаи Вадимро бо нишонаҳои назди сангрезӣ бисанҷ.',
    logged:'Канори хушк санҷида шуд. Гузаргоҳҳои болову поён ҳоло сангпӯшанд. Аз сангҳои нишондор баргаштан мумкин.',
    known:'Канори хушк санҷида шуд.',
  },
  en:{
    room:'Rockfall by the mine', pale:'Chalk in the damp split', empty:'The lamp is out',
    glimpse:'The light picks out a wet split and two notches.',
    read:'The dry edge holds. Both notches are recorded.',
    approach:'Check Vadim’s sketch against the notches at the rockfall.',
    logged:'Dry edge checked. Rock still seals the ways above and below. You can return through the chalk stones.',
    known:'Dry edge checked.',
  },
} as const;

export function trailFaultJournal(s:SaveData,lang:Lang):string|null {
  const room=getRoom('k_trail_fault');
  if(!room||!isAuthoredTrailFault(room))return null;
  const mirror=getRoom('k_trail_mirror');
  if(mirror&&previewPassages(room,mirror,1,3).length)return null;
  const mode=routeGuidanceMode(s.routeGuidance),copy=RIM_COPY[lang];
  if((s.flags[F.rim]??0)>0)return mode==='explore'?copy.known:copy.logged;
  if((s.flags[F.chalk]??0)>0)return mode==='explore'?copy.room:copy.approach;
  return mode==='explore'?CHALK_COPY[lang].room:CHALK_COPY[lang].objective;
}
