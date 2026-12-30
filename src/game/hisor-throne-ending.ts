import { HISOR_THRONE_LAYOUT,HISOR_THRONE_PROOF,isAuthoredHisorThrone } from '../world/expedition-hisor-throne';
import { HISOR_GATE_LAYOUT,isAuthoredHisorGate } from '../world/expedition-hisor-gate';
import type { EntDef,RoomDef } from '../world/room';
import type { Line } from '../ui/dialog';
import { SONG,trueEnding } from './lore';
import { PRICE_FINALE,isPriceEnding,type PriceEnding } from './price-ending';
import type { SaveData } from './save';
import type { Lang } from './settings';

export const HISOR_THRONE_READY='hisor_finale_ready';
export const HISOR_THRONE_HATCH='h_hatch';
export const HISOR_THRONE_LEVER=[54,11] as const;
export const HISOR_THRONE_POST_ENTS:readonly EntDef[]=[
  {type:'hisorThroneKeeper',x:HISOR_THRONE_LAYOUT.keeper.entity[0],y:HISOR_THRONE_LAYOUT.keeper.entity[1]},
  {type:'hisorThroneHatchLever',x:HISOR_THRONE_LEVER[0],y:HISOR_THRONE_LEVER[1]},
];

export function hisorThroneHatchPaired(throne:RoomDef,gate:RoomDef|undefined):boolean {
  if(!isAuthoredHisorThrone(throne)||!gate||!isAuthoredHisorGate(gate)||
    gate.x!==throne.x+1||gate.y+gate.h!==throne.y)return false;
  const faces=[[throne,HISOR_THRONE_LAYOUT.gateRoof],[gate,HISOR_GATE_LAYOUT.throne]] as const;
  return faces.every(([room,[l,r,y]])=>room.rows[y]?.slice(l,r+1)==='.'.repeat(r-l+1));
}

export function hisorThronePostBossAccess(s:Pick<SaveData,'flags'|'bosses'>):boolean {
  return HISOR_THRONE_PROOF.every(flag=>(s.flags[flag]??0)>0)&&
    ((s.flags['boss:shadow']??0)>0||s.bosses.includes('shadow'));
}

export function hisorThroneReady(s:Pick<SaveData,'flags'|'bosses'>):boolean {
  return hisorThronePostBossAccess(s)&&(s.flags[HISOR_THRONE_READY]??0)>0;
}

export function hisorThroneDawn(s:SaveData) {
  const lines=SONG.filter(line=>(s.flags['song:'+line.id]??0)>0).length;
  const witness=trueEnding(s)||((s.flags['sogd_public:open']??0)>0&&(s.flags.lake_names_restored??0)>0);
  return {lines,total:SONG.length,witness,ready:lines===SONG.length&&witness};
}

export function hasHisorThroneEnding(s:Pick<SaveData,'ending'|'flags'>):boolean {
  // An imported completed ledger is read-only even if its old credits
  // string was stripped. Keep its original bytes rather than inventing one.
  return !!s.ending||(s.flags.hisor_finale_chosen??0)>0||
    ['plain','true','duty','defer','dawn'].some(id=>(s.flags['ending:'+id]??0)>0);
}

export function canChooseHisorThroneEnding(s:SaveData,id:PriceEnding):boolean {
  return isPriceEnding(id)&&!hasHisorThroneEnding(s)&&hisorThroneReady(s)&&(id!=='dawn'||hisorThroneDawn(s).ready);
}

const names={
  khurshed:['Хуршед','Хуршед','Khurshed'],
  bobo:['Сафар','Сафар','Safar'],
  hero:['Курьер','Хаткаш','Courier'],
} as const;
export const HISOR_THRONE_KHURSHED='hisor_final_keeper';
const reveal=[
  ['khurshed',
    'Слышишь? Без песни свет ломится в каждый дом. Я держал обод, чтобы он не сорвался в город.',
    'Мешунавӣ? Бе суруд нур ба ҳар хона медарояд. Ҳалқаро нигоҳ доштам, то нур ба шаҳр нарезад.',
    'Hear that? Without the song, the light rushes into every home. I held the rim so it would not break loose into the city.'],
  ['bobo',
    'Я оставил лампу на крыше. Думал, если не вернусь, моя смена так и не начнётся.',
    'Чароғро рӯи бом мондам. Фикр кардам, агар барнагардам, навбати ман сар намешавад.',
    'I left the charogh on the roof. I thought that if I stayed away, my watch would never begin.'],
  ['khurshed',
    'Я всё прислушивался. Потом перестал отличать твои шаги от голосов за ободом.',
    'Гӯш мекардам. Баъд қадамҳои туро аз овозҳои паси ҳалқа фарқ карда натавонистам.',
    'I kept listening. After a while I could no longer tell your footsteps from the voices behind the rim.'],
  ['hero',
    'В книге приёма нет подписи. Я не стал заполнять строку за вас.',
    'Дар дафтари қабул имзо нест. Сатрро ба ҷойи шумо пур накардам.',
    'There was no signature in the arrival book. I left the line blank for you.'],
  ['bobo',
    'Так и оставь. Лампу можешь вручить мне. А подпись и смена — мои. Захочешь выйти — у лестницы рукоять.',
    'Ҳамин тавр мон. Чароғро ба ман супурда метавонӣ. Имзову навбат аз они мананд. Барои баромадан, дастак назди зина аст.',
    'Leave it blank. You can hand me the charogh. The signature and the watch are mine to take. The handle by the stairs will let you out.'],
] as const;

export function hisorThroneExplanation(lang:Lang,hatchPaired=true):Line[] {
  const k=lang==='ru'?0:lang==='tg'?1:2;
  return reveal.map(([who,...line],i)=>({
    who:who==='khurshed'?HISOR_THRONE_KHURSHED:who,speakerName:names[who][k],text:!hatchPaired&&i===reveal.length-1
      ?['Так и оставь. Лампу можешь вручить мне. А подпись и смена — мои.',
        'Ҳамин тавр мон. Чароғро ба ман супурда метавонӣ. Имзову навбат аз они мананд.',
        'Leave it blank. You can hand me the charogh. The signature and the watch are mine to take.'][k]!
      :line[k],
  }));
}

type Copy=Record<'title'|'confirm'|'consider'|'back'|'return'|'save'|'yes'|'song'|'witness'|'present'|'missing'|'dawnLocked'|
  'talk'|'decide'|'replay'|'ready'|'handle'|'needTalk'|'opened',string>;
export const HISOR_THRONE_COPY:Readonly<Record<Lang,Copy>>={
  ru:{
    title:'У главной печати',confirm:'Подтвердить',consider:'Рассмотреть',back:'К решениям',return:'В игру',
    save:'Подтверждение сохранит этот финал.',yes:'Подтвердить',song:'Песня',witness:'Свидетельства',present:'есть',missing:'не хватает',
    dawnLocked:'Нужны семь строк и либо девять фресок, либо два свидетельства: из Зала имён и журнала Ситоры.',
    talk:'Выслушать хранителя',decide:'Подойти к Сафару',replay:'Повторить эпилог',
    ready:'Хранитель договорил. Можно вручить лампу или вернуться к лестнице.',handle:'Поднять засов люка',
    needTalk:'Сначала выслушай хранителя за ободом.',opened:'Люк к Воротам открыт. Поднимись по скобам у лестницы.',
  },
  tg:{
    title:'Назди муҳри асосӣ',confirm:'Тасдиқ',consider:'Баррасӣ',back:'Ба интихобҳо',return:'Ба бозӣ',
    save:'Бо тасдиқ ин анҷом сабт мешавад.',yes:'Тасдиқ',song:'Суруд',witness:'Шаҳодатҳо',present:'ҳаст',missing:'кам аст',
    dawnLocked:'Ҳафт мисраъ ва ё нӯҳ нақш, ё ҳар ду шаҳодат лозим: аз Толори номҳо ва дафтари Ситора.',
    talk:'Ба нигаҳбон гӯш деҳ',decide:'Назди Сафар рав',replay:'Охирсуханро такрор кун',
    ready:'Нигаҳбон суханашро тамом кард. Чароғро супор ё ба зина баргард.',handle:'Засови даричаро бардор',
    needTalk:'Аввал ба нигаҳбон паси ҳалқа гӯш деҳ.',opened:'Дарича ба Дарвоза кушод. Аз зинаҳои оҳанин боло баро.',
  },
  en:{
    title:'At the main seal',confirm:'Confirm',consider:'Consider',back:'Back to choices',return:'Return to play',
    save:'Confirm to save this ending.',yes:'Confirm',song:'Song',witness:'Witnesses',present:'present',missing:'missing',
    dawnLocked:'You need all seven lines and either nine frescoes or both witnesses: the Hall of Names and Sitora’s journal.',
    talk:'Hear out the keeper',decide:'Approach Safar',replay:'Replay the epilogue',
    ready:'The keeper has finished. Hand over the charogh or return to the stairs.',handle:'Lift the hatch bolt',
    needTalk:'First hear out the keeper beyond the rim.',opened:'The hatch to the Gate is open. Climb the iron treads by the stairs.',
  },
};

type EndingOption={action:string;consequence:string};
const otherOptions:Record<'tg'|'en',Record<PriceEnding,EndingOption>>={
  tg:{
    duty:{action:'Чароғро ба Сафар супор',consequence:'Сафар худаш қарор мекунад, ки навбатро қабул кунад. Муҳр мемонад, аммо хотира ба ҳама барнамегардад.'},
    defer:{action:'Даричаро банду бирав',consequence:'Нур паси муҳр мемонад. Имрӯз касе навбати Хуршедро намегирад.'},
    dawn:{action:'Якҷо суруд хон',consequence:'Суруд ва шаҳодатҳо хотираро ба онҳое бармегардонанд, ки худ ба пазируфтан омодаанд.'},
  },en:{
    duty:{action:'Hand the charogh to Safar',consequence:'Safar decides to take the watch. The seal will hold, but not everyone will get their memories back.'},
    defer:{action:'Close the shutter and leave',consequence:'The light stays behind the seal. No one relieves Khurshed today.'},
    dawn:{action:'Sing together',consequence:'The song and the witnesses return memories to those ready to welcome them.'},
  },
};

export function hisorThroneOptions(lang:Lang):Readonly<Record<PriceEnding,EndingOption>> {
  return lang==='ru'?PRICE_FINALE:otherOptions[lang];
}

const epilogues:Record<'tg'|'en',Record<PriceEnding,readonly string[]>>={
  tg:{
    duty:[
      'Вазифаи иҷрошуда',
      'Хаткаш чароғро назди борхат гузошт. «Инро супурда метавонам. Боқимондаашро худатон ҳал кунед».',
      'Сафар бо номи худаш имзо гузошт. «Ман навбатро мегирам. Вақте ба чой наздат биёям, навбатдор медонад, ки киро интизор шавад». Хуршед ҳалқаро ба ӯ дода, бори аввал нишаст.',
      'Дар Душанбе бандарро таъмир мекарданду овезаҳоро иваз. Баъзе номҳо ба ёд наомаданд. Аммо назди дарвоза дигар касе танҳо навбатдорӣ намекард.',
    ],
    defer:[
      'Як «баъд»-и дигар',
      'Хаткаш дасташро аз чароғ гирифт. Дарича баста шуд; ғавғои паси ҳалқа мисли барфи паси тиреза оҳиста шуд.',
      '«То тавонам, ки ӯро ҷавоб диҳам, мемонам, — гуфт Сафар. — Вале ин ҳанӯз ивази навбат нест». Муҳрро накушода, назди Хуршед пиалаи дуюмро гузошт.',
      'Субҳ шаҳр мисли пеш кор мекард. Баъзе дарҳо кушода шуданд; баъзеи дигар нафаҳмиданд, ки кӣ тақ-тақ кард. Дар борхат ҷое холӣ монд.',
    ],
    dawn:[
      'Субҳ',
      'Хаткаш чароғро рӯи санг гузошту суруд сар кард. Дар мисраи охир Сафар ба ӯ ҳамсадо шуд: «Дер боз интизор мондӣ. Ба хона рав. Ман инҷоям».',
      'Хуршед ангуштонашро кушод. Овозҳо на якбора, балки як-як аз ҳалқа гузаштанд, ҳар кадом ба тирезаи худ. Ҳар кӣ хост, кушод. Касе ба дари бастаи модари Дарё даст назад.',
      'Дар бандар одамонро бо номашон мехонданд. Дар Ҳисор ду кас чой менӯшиданд. Бори аввал дар чиҳил сол Хуршед ғайр аз посгоҳ хонае дошт, ки ба он баргардад.',
    ],
  },
  en:{
    duty:[
      'A duty fulfilled',
      'The courier put the charogh beside the delivery slip. "I can hand this over. The rest is for you to decide."',
      'Safar signed his own name. "I\'ll take the watch. When I come for tea, the next keeper will know whom to wait for." Khurshed handed him the rim and, for the first time, let himself sit down.',
      'In Dushanbe they repaired the pier and changed the signs. Some names were never remembered. But nobody kept watch at the gate alone anymore.',
    ],
    defer:[
      'Another "later"',
      'The courier drew back his hand. The shutter closed, and the sound behind the rim softened like snow beyond a window.',
      '"I\'ll stay until I can let him go," Safar said. "But this still isn\'t a change of watch." He set another bowl of tea in front of Khurshed without breaking the seal.',
      'By morning the city went on as before. Some doors opened. Others never learned who had knocked. There was still a blank on the delivery slip.',
    ],
    dawn:[
      'Dawn',
      'The courier put the charogh on the stone and began to sing. On the last line Safar joined in: "You\'ve waited long enough. Go home. I\'m here."',
      'Khurshed opened his fingers. The voices came through the rim one at a time, each to its own window. Whoever wanted to opened it. No one touched Darya\'s mother\'s closed door.',
      'At the pier they called people by name. In Hisor, two people drank tea. For the first time in forty years, the watch was not the only place Khurshed could return to.',
    ],
  },
};

export function hisorThroneEpilogue(id:PriceEnding,lang:Lang):readonly string[]{
  return lang==='ru'?[PRICE_FINALE[id].name,...PRICE_FINALE[id].lines]:epilogues[lang][id];
}
