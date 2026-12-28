import type {QuestDef} from '../game/quests';
import type {SaveData} from '../game/save';
import type {RouteGuidanceMode} from '../game/route-guidance';
import {getLang} from '../ui/i18n';
import {getRoom} from '../world/world';
import {atlas,expedition} from '../world/expedition-mode';
import {boundaries,type RoomDef} from '../world/room';
import {previewPassages} from '../world/preview-passages';
import {isAuthoredBats,isAuthoredVadimSomon} from '../world/bats-vadim';
import {isAuthoredTrailMarks} from '../world/marks-chalk';
import {isAuthoredTrailFault} from '../world/trail-fault-rim';
import {isAuthoredTrailMirror} from '../world/trail-mirror-ray';
import {isAuthoredTrailRope} from '../world/trail-rope-fixture';
import {FANN_TRAIL as F} from '../world/fann-trail';
import {legacyStoryReceipt} from './expedition-errand-state';
import {VADIM_WORDS} from './expedition-vadim';

type Lookup=(id:string)=>RoomDef|undefined;
const at=(r:RoomDef,n:RoomDef,gate?:string)=>Array.from(boundaries(r)).some(b=>
  previewPassages(r,n,b.i+b.dx,b.j+b.dy).some(g=>gate===undefined||g.length===1&&g[0]===gate));
const paired=(a:RoomDef,b:RoomDef,gate?:string)=>at(a,b,gate)&&at(b,a,gate);
// Room definitions are replaced, not patched in-place, by the authored world index.
// Cache only the default live lookup: pause draws several quest rows each frame.
let cachedRooms:readonly (RoomDef|undefined)[]|undefined;
let cachedResult=false;
export function fannJournalLinked(lookup:Lookup=getRoom):boolean {
  const bats=lookup('k_bats'),marks=lookup('k_trail_marks'),fault=lookup('k_trail_fault'),
    mirror=lookup('k_trail_mirror'),rope=lookup('k_trail_rope'),somon=lookup('c_teahouse');
  const rooms=[bats,marks,fault,mirror,rope,somon];
  if(lookup===getRoom&&cachedRooms?.every((r,i)=>r===rooms[i]))return cachedResult;
  const linked=!!bats&&isAuthoredBats(bats)&&!!marks&&isAuthoredTrailMarks(marks)&&!!fault&&isAuthoredTrailFault(fault)&&
    !!mirror&&isAuthoredTrailMirror(mirror)&&!!rope&&isAuthoredTrailRope(rope)&&
    !!somon&&isAuthoredVadimSomon(somon)&&
    (bats.ents??[]).some(e=>e.type==='npc'&&e.id==='spelunker')&&
    paired(bats,marks)&&paired(marks,fault)&&paired(fault,mirror)&&paired(mirror,rope)&&paired(rope,marks,F.rope);
  if(lookup===getRoom){cachedRooms=rooms;cachedResult=linked;}
  return linked;
}
const proof=[F.chalk,F.rim,F.aligned,F.rope] as const;
export function fannJournalProgress(s:Pick<SaveData,'flags'>):[number,number] {
  // q=2 is the historical authoritative finished receipt, including a migrated old archive.
  if(s.flags[F.quest]===2)return [4,4];
  if(s.flags[F.quest]!==1)return [0,4];
  let n=0;
  while(n<proof.length&&legacyStoryReceipt(s.flags[proof[n]!]))n++;
  return [n,4];
}
const hints={
 ru:{
  chalk:['На старой схеме едва заметны две насечки.','Камни с мелом к западу от Мышиного зала.','У старой стрелки на Камнях с мелом направь чароғ на насечки, не прерывая свет.'],
  rim:['Две насечки прочитаны; нужно понять, держит ли сухой край.','Сверь схему с сухим краем Обвала.','На Обвале освети насечки и ступи с мокрого скола на сухую опору.'],
  mirror:['Сухой край проверен. Какая из меток показывает путь?','Под Обвалом — зеркало и три отражения.','Спустись к зеркалу. Поверни его и проверь отражённый луч чароғом на двух насечках.'],
  rope:['Двойная насечка найдена, но запасной путь ещё не закреплён.','В шахте за Камерой отражений нужна верёвка.','Поднимись к скобам в Шахте обратной верёвки и закрепи верёвку.'],
  bats:['Верёвка закреплена. Осталось рассказать Вадиму.','Вадим ждёт в Мышином зале.','Поднимись через верхний ход к Камням с мелом и вернись к Вадиму в Мышиный зал.'],
  somon:['Верёвка закреплена. Осталось рассказать Вадиму.','Вадим теперь у самовара в чайхане Сомон.','Через верхний ход вернись к Камням с мелом, затем найди Вадима в чайхане Сомон в Душанбе.'],
 },
 tg:{
  chalk:['Дар нақшаи кӯҳна ду нишонаи камранг ҳаст.','Сангҳои нишондор дар ғарби Толори кӯршапаракҳо.','Назди тирчаи кӯҳнаи сангҳо чароғро ба ду нишона равона кун ва рӯшноиро хомӯш накун.'],
  rim:['Ду нишона хонда шуд; бояд устувории канори хушкро фаҳмид.','Нақшаро бо канори хушки сангрезӣ бисанҷ.','Дар сангрезӣ нишонаҳоро равшан куну аз шикофи тар ба такягоҳи хушк қадам мон.'],
  mirror:['Канори хушк санҷида шуд. Кадом нишона роҳи дурустро нишон медиҳад?','Зери сангрезӣ оина ва се инъикос ҳаст.','Назди оина фаро. Онро тоб дода, шуоъи инъикосшударо бар ду нишона бисанҷ.'],
  rope:['Ду нишона ёфт шуд, аммо роҳи эҳтиётӣ ҳанӯз мустаҳкам нест.','Дар нақби паси толори инъикос ресмон лозим аст.','Дар нақби ресмон ба чангаки боло баро ва ресмонро маҳкам кун.'],
  bats:['Ресмон маҳкам шуд. Ба Вадим хабар додан монд.','Вадим дар Толори кӯршапаракҳо мунтазир аст.','Аз роҳи боло ба сангҳои нишондор баро ва назди Вадим ба Толори кӯршапаракҳо баргард.'],
  somon:['Ресмон маҳкам шуд. Ба Вадим хабар додан монд.','Вадим акнун назди самовори чойхонаи Сомон аст.','Аз роҳи боло ба сангҳо баргард; сипас Вадимро дар чойхонаи Сомони Душанбе ёб.'],
 },
 en:{
  chalk:['Two faint notches remain on the old sketch.','The chalk stones west of the Bat Hall.','At the old arrow on the chalk stones, keep the lamp shining on the notches.'],
  rim:['Both notches are recorded; is the dry edge sound?','Check the sketch against the dry edge in the Rockfall.','At the Rockfall, light the notches and step from the damp split onto the dry support.'],
  mirror:['The dry edge holds. Which mark points to a way out?','Below the Rockfall there is a mirror with three reflections.','Descend to the mirror. Turn it and use the lamp to check the reflected beam against the paired notches.'],
  rope:['The paired mark is found, but the spare route is not yet secured.','The shaft beyond the Reflection Chamber needs a rope.','Climb to the cleats in the Return Rope Shaft and secure the rope.'],
  bats:['The rope is secure. Vadim still needs to hear what happened.','Vadim is waiting in the Bat Hall.','Take the upper way to the chalk stones and return to Vadim in the Bat Hall.'],
  somon:['The rope is secure. Vadim still needs to hear what happened.','Vadim is now by the samovar in Somon tea-house.','Return through the chalk stones, then find Vadim in Somon tea-house in Dushanbe.'],
 },
} as const;
function fannStage(s:SaveData):keyof typeof hints.en{
 const [n]=fannJournalProgress(s);
 return n===0?'chalk':n===1?'rim':n===2?'mirror':n===3?'rope':(legacyStoryReceipt(s.flags['boss:dark'])||s.bosses.includes('dark'))?'somon':'bats';
}
const reportAction={ru:'Расскажи Вадиму о закреплённой верёвке и дослушай его ответ.',
 tg:'Ба Вадим дар бораи ресмони маҳкамшуда хабар деҳ ва ҷавобашро то охир гӯш кун.',
 en:'Tell Vadim about the secured rope and hear him out.'} as const;
/** Help is requested separately and only at the relevant installed site. */
export function fannJournalGuidance(s:SaveData,room:string,mode:RouteGuidanceMode):string|null{
 if(mode==='explore'||s.flags[F.quest]!==1||!expedition||atlas||!fannJournalLinked())return null;
 const stage=fannStage(s),lang=getLang(),words=hints[lang][stage];
 if(stage==='bats'||stage==='somon'){
  const recipient=stage==='bats'?'k_bats':'c_teahouse';
  if(room===recipient)return mode==='help'?reportAction[lang]:words[1];
  return room==='k_trail_rope'?words[mode==='help'?2:1]:null;
 }
 const site={chalk:'k_trail_marks',rim:'k_trail_fault',mirror:'k_trail_mirror',rope:'k_trail_rope'}[stage];
 if(room!==site||!s.abilities.includes('light'))return null;
 return words[mode==='help'?2:1];
}
export const EXPEDITION_FANN_JOURNAL:QuestDef={
 id:'fann_trail',giver:'spelunker',
 get name(){return VADIM_WORDS[getLang()].quest;},
 known:s=>expedition&&!atlas&&fannJournalLinked()&&(s.flags[F.quest]===1||s.flags[F.quest]===2),
 done:s=>expedition&&!atlas&&fannJournalLinked()&&s.flags[F.quest]===2,
 progress:fannJournalProgress,
 hint:s=>{
  const lang=getLang();
  if(s.flags[F.quest]===2)return VADIM_WORDS[lang].after;
  // The card records the purpose and place, never the detailed requested action.
  if(s.flags[F.quest]!==1)return VADIM_WORDS[lang].quest;
  const words=hints[lang][fannStage(s)];
  return words[0]+' '+words[1];
 },
 get after(){return VADIM_WORDS[getLang()].after;},
 get reward(){return VADIM_WORDS[getLang()].reward;},
};
