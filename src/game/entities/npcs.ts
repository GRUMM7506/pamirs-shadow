import {T} from '../../engine/tilemap';
import {YARN_COPY,yarnCanOffer,yarnReady,yarnAccept,yarnFinish} from '../../story/expedition-yarn-quest';
import {ASHT_CAMP_LAYOUT} from '../../world/asht-camp-route';
import { isAuthoredMeasureMarket } from '../../world/market-measure';
import { LETTERS_OFFER, LETTERS_REPORT, freshLetterDelivery, freshLettersOffer, freshLettersReport,
  isRestoredLetterRecipient, letterReceipt, legacyLetterProof, lettersQuestName, restoredBibiLines, restoredLetterLines, restoredLetterSpeaker } from '../../story/expedition-rafik-letters';
import {clearErrandProof} from '../../story/expedition-errand-state';
import {GIFT_WORDS,millSpeaker,millTalk} from '../../story/expedition-mill-return';
import {WATERLINE,WATERLINE_DONE,WATERLINE_START,waterlineSpeaker,waterlineTalk} from '../../story/expedition-waterline';
import {CLOSET_UMED_LINES} from '../../story/expedition-asht-closet';
import {closetDiscovered} from '../../story/expedition-asht-closet-route';
import {ASHT_CAMP_WORDS,ashtCampLines,ashtSaltLinked} from '../../story/expedition-asht-camp';
import {isAuthoredAshtCamp} from '../../world/asht-camp-route';
import {ASHT_WATER as A,ASHT_WATER_ID} from '../../world/asht-water';
import {ASHT_BROTHER_ANSWERED,ASHT_BROTHER_INVITED,ASHT_BROTHER_INVITE_TALK,ASHT_BROTHER_REPLY_TALK,ASHT_FOLD_WORDS,ashtFoldLines,ashtKhurshedWon,type FoldBeat} from '../../story/expedition-asht-fold';
import {isAuthoredAshtFold} from '../../world/asht-fold-route';
import { STAR_BEACON_END, STAR_BEACON_OFFER } from '../../story/expedition-observatory-beacon';
import { OBSERVATORY as O } from '../../world/observatory';
import { STAR_SHUTTER_FARHOD } from '../../story/expedition-observatory-shutter';
import { observatoryBeaconLinked } from '../../world/observatory-shutter-route';
import {CAMP_REST_WORDS,campMadinaTalk,campZuhraTalk} from '../../story/expedition-pamir-camp';
import {isAuthoredRestCamp} from '../../world/pamir-camp-rest';
import {darkWon} from '../../world/fann-dark';
import {MADINA_LETTER_WORDS,madinaLetterLines} from '../../story/expedition-pamir-road';
import {MADINA_LETTER_REPORTED,MADINA_LETTER_TALK} from '../../world/pamir-road-letter';
import {pamirLeopardWon} from '../../world/expedition-pamir-peak';
import {GLOW_FRESCO,isAuthoredGlow} from '../../world/glow-canonical';
import { isAuthoredBats,isAuthoredVadimSomon } from '../../world/bats-vadim';
import { VADIM_WORDS,vadimLines,vadimSongLines,vadimWestLinked } from '../../story/expedition-vadim';
import { frescoClose, frescoProgress, frescoPrompt, frescoTranscription, frescoWindow, isAuthoredFrescoHall, isFrescoPairId } from '../../story/expedition-fresco';
import { isAuthoredExpeditionPier } from '../../world/expedition-diver';
import { expeditionFloodTalk } from '../../story/expedition-flood-record';
import { MILL_DRYING_ROOM,millDryingLinked } from '../../world/expedition-mill-drying';
import { MILL_DRIVE_BRAKE,MILL_DRIVE_LAYOUT,MILL_DRIVE_ROOM,isAuthoredMillDrive } from '../../world/expedition-mill-drive';
import { MILL_COUNTERWEIGHT_CLUTCH,MILL_COUNTERWEIGHT_ROOM,isAuthoredMillCounterweight } from '../../world/expedition-mill-counterweight';
import shoreStory from '../../../docs/first-journey/production/lake.json';
/** NPC, фрески и торговец. Фигурки и портреты собираются кодом из описаний в lore.ts. */
import { TILE, UI_H as VIEW_H, UI_W as VIEW_W } from '../../config';
import { fillFrame } from '../../ui/viewframe';
import { frescoCanvas } from '../../gfx/frescoes';
import { stallArt, STALL_CX, STALL_FY } from '../../gfx/stalls';
import { frameIndex, NPC_CX, NPC_FY, NPC_H, NPC_W, npcDetailFrame, npcSprite } from '../../gfx/npcsprites';
import { registerFace } from '../../gfx/portraits';
import { PK } from '../../gfx/particles';
import { drawText, wrapText } from '../../gfx/font';
import { sound } from '../../audio/sound';
import { Entity } from '../entity';
import type { Play } from '../play';
import { FRESCOES, LAMB_IDS, NPCS, SONG, songCount, rafikRoom, type FrescoDef, type Gift, type NpcDef, type Talk } from '../lore';
import { applyQuestGift, ITEM_NAMES, questTalk, questTitle, QUEST_TALKS } from '../quests';
import { prompt } from './items';
import { markLabel } from '../../ui/labels';
import { SHOPS } from '../amulets';
import { test } from '../../story/cond';
import { drawFrame, UI } from '../../ui/frame';
import type { Modal } from '../../ui/modal';
import { atlas, expedition } from '../../world/expedition-mode';
import { getRoom } from '../../world/world';
import { previewPassages } from '../../world/preview-passages';
import { MILL_SLUICE_ROOM,isAuthoredMillSluice } from '../../world/expedition-mill-sluice';
import { isAuthoredMillStore } from '../../world/expedition-mill-store';
import { OBSERVATORY_EAVES_ROOM } from '../../world/expedition-observatory-eaves';
import { isAuthoredObservatory,observatoryEavesOpen } from '../../world/expedition-observatory';
import { HISOR_GATE_LAYOUT, isAuthoredHisorGate } from '../../world/expedition-hisor-gate';
import { FIFTH_TALK } from '../../story/expedition-rating';
import { continuityLines, continuitySpeaker, gateConversation } from '../../story/expedition-conversation-memory';
import { expeditionConversation, expeditionQuestLines } from '../../story/expedition-dialogue';

let registered = false;
/** The playable city keeps its postal work; old mountain errands must not start here. */
function authoredObservatory(p:Play):boolean {
  return expedition&&!atlas&&!p.rush&&!!p.def&&isAuthoredObservatory(p.def);
}
function observatoryHasLiveBeacon():boolean {
  return observatoryBeaconLinked(getRoom('p_star_shutter'),getRoom('p_star_beacon'));
}
function authoredMadinaLetter(p:Play,id:string):boolean {
  return id==='alpinist'&&authoredObservatory(p)&&pamirLeopardWon(p.save);
}
function authoredCampNarrator(p:Play,id:string):boolean {
  if(!expedition||atlas||p.rush||!isAuthoredRestCamp(p.def))return false;
  return id==='alpinist'?!pamirLeopardWon(p.save):id==='bolo'&&darkWon(p.save.flags,p.save.bosses);
}
function authoredAshtUmed(p:Play,id:string):boolean {
  return id==='umed'&&expedition&&!atlas&&!p.rush&&!!p.def&&isAuthoredAshtCamp(p.def);
}
function ashtUmedTalk(p:Play,lang:'ru'|'tg'|'en'):ReturnType<typeof pickTalk> {
  const s=p.save,f=s.flags;
  const returned=LAMB_IDS.filter(id=>(f['lamb:'+id]??0)>0).length;const flock=returned===LAMB_IDS.length;
  const water=f[A.quest]??0,flowing=(f[A.flowing]??0)>0;
  const line=(beat:Parameters<typeof ashtCampLines>[0],key:string|null=null,gift?:Gift)=>
    ({lines:ashtCampLines(beat,lang,returned),key,gift,commitOnFinish:!!key});
  const quest=(id:string)=>QUEST_TALKS.umed?.find(t=>t.id===id)?.gift;
  if(water===1&&flowing)return line('report','talk:q_asht_water_done',quest('q_asht_water_done'));
  if((f['talk:u1']??0)<=0)return line('first','talk:u1');
  if(flock&&(f['lambs:reward']??0)<=0)
    return line('flock','talk:u3',NPCS.umed?.talks.find(t=>t.id==='u3')?.gift);
  if(!water&&!flowing&&s.abilities.includes('swim')&&ashtSaltLinked(p.def,getRoom('a_salt')))
    return line('offer','talk:q_asht_water_start',quest('q_asht_water_start'));
  if(closetDiscovered(s)&&s.visited.includes('a_closet'))return {lines:CLOSET_UMED_LINES[lang].map(([who,text])=>[who,text]),key:null};
  return line(flowing?'settled':water===1?'waiting':'rest');
}
function authoredFoldTea(p:Play,id:string):boolean {
  return id==='khurshed'&&expedition&&!atlas&&!p.rush&&!!p.def&&isAuthoredAshtFold(p.def)&&ashtKhurshedWon(p.save);
}
function authoredDavlat(p:Play,id:string):boolean {
  const r=p.def;
  return id==='chopon'&&expedition&&!atlas&&!p.rush&&r?.id==='p_kishlak'&&r.x===6&&r.y===2&&
    r.w===1&&r.h===2&&r.footprint?.join('/')==='1/1';
}
function ashtDavlatReplyReady(p:Play):boolean {
  const s=p.save,f=s.flags;
  return (f['talk:h1']??0)>0&&(f[ASHT_BROTHER_INVITED]??0)>0&&(f[ASHT_BROTHER_ANSWERED]??0)<=0&&
    !NPCS.chopon!.talks.some(t=>t.gift?.song==='wind'&&test(t.when,s)&&(!f['talk:'+t.id]||!f['song:wind']));
}
function foldedTea(p:Play,lang:'ru'|'tg'|'en'):ReturnType<typeof pickTalk> {
  const s=p.save,f=s.flags;
  const line=(beat:FoldBeat,key:string|null=null,flag?:string)=>
    ({lines:ashtFoldLines(beat,lang),key,gift:flag?{flag}:undefined,commitOnFinish:!!key});
  if((f['talk:kh1']??0)<=0)return line('tea','talk:kh1');
  if((f['talk:kh2']??0)<=0)return line('acknowledge','talk:kh2');
  if(f[A.quest]===2&&(f[ASHT_BROTHER_INVITED]??0)<=0&&(f[ASHT_BROTHER_ANSWERED]??0)<=0)
    return line('invite',ASHT_BROTHER_INVITE_TALK,ASHT_BROTHER_INVITED);
  if(((f['boss:shadow']??0)>0||s.bosses.includes('shadow'))&&(f['talk:kh3']??0)<=0)return line('namesake','talk:kh3');
  return line('quiet');
}
function authoredHalim(p:Play,id:string):boolean {
  return id==='halim'&&expedition&&!atlas&&!p.rush&&!!p.def&&isAuthoredMillStore(p.def);
}
function authoredSitora(p: Play, id: string): boolean {
  return id === 'sitora' && expedition && !atlas && !p.rush && !!p.def && isAuthoredExpeditionPier(p.def);
}
/** Разговор о ватерлинии записывается только после последней реплики. */
function waterlineCommit(p:Play,id:string,key:string|null):boolean {
  return (key===WATERLINE_START||key===WATERLINE_DONE)&&authoredSitora(p,id);
}
function authoredVadim(p:Play,id:string):boolean {
  if(id!=='spelunker'||!expedition||atlas||p.rush||!p.def)return false;
  return p.save.flags['boss:dark']?isAuthoredVadimSomon(p.def):isAuthoredBats(p.def);
}
const vadimTracks= new Map([
  ['q_let_spelunker','letter'],['q_fann_trail_done','done'],['q_fann_trail_start','offer'],
] as const);
type VadimTalkKey = 'q_let_spelunker'|'q_fann_trail_done'|'q_fann_trail_start';

/** Exact canonical recipient sites, including the original moving cast. */
function restoredLetterSite(p:Play,id:string):readonly [number,number]|null {
  const r=p.def,s=p.save;
  if(!expedition||atlas||p.rush||!r)return null;
  const staticAt=(x:number,y:number):readonly [number,number]|null=>
    r.ents?.some(e=>e.type==='npc'&&e.id===id&&e.x===x&&e.y===y)?[x,y]:null;
  switch(id){
    case 'kampir':return r.id==='l_village'&&r.x===-10&&r.y===-10&&r.footprint?.join('/')==='111/100'?staticAt(62,10):null;
    case 'sogdian':return isAuthoredMeasureMarket(r)?staticAt(9,27):null;
    case 'baliqchi':
      if(legacyLetterProof(s.flags['boss:nahang'])||s.bosses.includes('nahang'))return isAuthoredExpeditionPier(r)?[80,10]:null;
      return r.id==='v_camp'&&r.x===5&&r.y===2&&r.footprint?.join('/')==='1/1'?staticAt(20,29):null;
    case 'bolo':return authoredCampNarrator(p,id)?[26,37]:null;
    case 'astronom':return authoredObservatory(p)?staticAt(56,41):null;
    case 'rafik':{
      if(rafikRoom(s)!==r.id)return null;
      if(r.id==='c_bazaar')return r.x===3&&r.y===5&&r.footprint?.join('/')==='1'?staticAt(8,10):null;
      if(r.id==='l_shore')return r.x===-4&&r.y===-10&&r.footprint?.join('/')==='110/011/001'?staticAt(8,10):null;
      const layout:Record<string,readonly [number,number]>={v_camp:[17,29],k_entry:[24,10],p_kishlak:[17,7],h_gate:[32,14]};
      const at=layout[r.id];
      return at&&r.ents?.some(e=>e.type==='save'&&e.x===at[0]&&e.y===at[1])?[at[0]-5,at[1]]:null;
    }
    default:return null;
  }
}
function restoredLetterTalk(p:Play,id:string,lang:'ru'|'tg'|'en'):ReturnType<typeof pickTalk>|undefined{
  if(!restoredLetterSite(p,id))return undefined;
  const s=p.save;
  if(id==='rafik'){
    const report=freshLettersReport(s);
    if(!report&&!freshLettersOffer(s))return undefined;
    const key=report?LETTERS_REPORT:LETTERS_OFFER;
    const q=QUEST_TALKS.rafik!.find(t=>'talk:'+t.id===key)!;
    const offer=expeditionQuestLines(q.id,lang)??q.lines;
    if(!report&&legacyLetterProof(s.flags['talk:q_let_bobo']))offer.splice(1,1,...continuityLines('lettersLate',lang));
    else if(!report&&legacyLetterProof(s.flags['qi:let_bobo']))offer.splice(1,1,...continuityLines('lettersCarried',lang));
    return {lines:report?restoredLetterLines('report',lang,q.lines):offer,
      gift:q.gift,key,commitOnFinish:true};
  }
  if(!isRestoredLetterRecipient(id)||!freshLetterDelivery(s,id))return undefined;
  const key=letterReceipt(id),q=QUEST_TALKS[id]!.find(t=>'talk:'+t.id===key)!;
  return {lines:restoredLetterLines(id,lang,q.lines),gift:q.gift,key,commitOnFinish:true};
}
function isRestoredLetterCommit(id:string,key:string|null):boolean{
  return id==='rafik'&&(key===LETTERS_OFFER||key===LETTERS_REPORT)||isRestoredLetterRecipient(id)&&key===letterReceipt(id);
}
function restoredLetterCommit(p:Play,npc:Npc,key:string|null):boolean{
  if(!isRestoredLetterCommit(npc.id,key))return false;
  const at=restoredLetterSite(p,npc.id);
  return !!at&&npc.cx===(at[0]+.5)*TILE&&npc.y+npc.h===(at[1]+1)*TILE&&
    p.ents.includes(npc)&&npc.near(p);
}

// An interrupted handover is not a delivery. Old talk:r5 receipts stay final;
// nothing here reconstructs missing coins or rewrites an existing save.
const courierBeats=new Set(['talk:r1','talk:r3','talk:r4','talk:r5','talk:r6',FIFTH_TALK]);
function courierCommit(p:Play,npc:Npc,key:string):boolean{
  if(npc.id!=='rafik'||!courierBeats.has(key))return false;
  const at=restoredLetterSite(p,'rafik');
  return !!at&&npc.cx===(at[0]+.5)*TILE&&npc.y+npc.h===(at[1]+1)*TILE&&p.ents.includes(npc)&&npc.near(p);
}
function safarSite(p:Play):readonly [number,number]|null{
  const r=p.def;
  if(!expedition||atlas||p.rush||!r)return null;
  if(r.id==='c_teahouse'&&r.ents?.some(e=>e.type==='npc'&&e.id==='bobo'&&e.x===25&&e.y===12))return [25,12];
  return isAuthoredHisorGate(r)?HISOR_GATE_LAYOUT.bobo:null;
}
function safarCommit(p:Play,npc:Npc,key:string):boolean{
  if(npc.id!=='bobo'||!['talk:b_gate','talk:b_late_song','talk:q_let_bobo','talk:expedition:fare'].includes(key))return false;
  const at=safarSite(p);
  return !!at&&npc.cx===(at[0]+.5)*TILE&&npc.y+npc.h===(at[1]+1)*TILE&&p.ents.includes(npc)&&npc.near(p);
}
// Only the four authored singers below can replay these song gifts. The
// original prerequisite still applies; an opening receipt alone never grants a verse.
function songMemory(p:Play,id:string,lang:'ru'|'tg'|'en'):ReturnType<typeof pickTalk>|undefined{
  if(!(restoredLetterSite(p,id)||authoredDavlat(p,id)))return undefined;
  const beats={kampir:'k3',sogdian:'s3',chopon:'h3',astronom:'o3'} as Record<string,string>;
  const t=NPCS[id]?.talks.find(t=>t.id===beats[id]);
  if(!t?.gift?.song||!test(t.when,p.save)||p.save.flags['song:'+t.gift.song])return undefined;
  const lines=id==='kampir'?restoredBibiLines(t.id,lang,t.lines):
    lang==='ru'?t.lines:continuityLines(id==='sogdian'?'fireSong':id==='chopon'?'windSong':'starsSong',lang);
  // The partial legacy slot has already heard the scene; recover the song as a
  // remembered line, not an instruction to repeat the old story.
  if(p.save.flags['talk:'+t.id]){
    const verse=id==='kampir'?lines[4]![1]:lines[1]![1];
    const ru=SONG.find(row=>row.id===t.gift!.song)!.line;
    return {lines:[[id,lang==='tg'?'Мисраъро боз як бор мешунавӣ?':lang==='en'?'Would you like to hear the line once more?':'Хочешь, повторю строку?'],[id,lang==='ru'?ru:verse]],key:'talk:'+t.id,gift:t.gift,commitOnFinish:true};
  }
  return {lines,key:'talk:'+t.id,gift:t.gift,commitOnFinish:true};
}
function songMemoryCommit(p:Play,npc:Npc,key:string):boolean{
  const beat=songMemory(p,npc.id,p.game.settings.lang);
  if(beat?.key!==key)return false;
  const at=restoredLetterSite(p,npc.id)??p.def.ents?.find(e=>e.type==='npc'&&e.id===npc.id);
  if(!at)return false;
  const [x,y]='x' in at?[at.x,at.y]:at;
  return npc.cx===(x+.5)*TILE&&npc.y+npc.h===(y+1)*TILE&&p.ents.includes(npc)&&npc.near(p);
}
function currentQuest(p: Play, id: string) {
  const s=p.save;
  if (!expedition) return questTalk(s, id);
  // Actual Expedition offers/reports need the canonical Rafik and strict final receipt.
  // Atlas, Rush and the Bobo city delivery keep their original selector.
  if(id==='rafik'&&!atlas&&!p.rush)return undefined;
  if (id === 'sitora') {
    if (!authoredSitora(p, id)) return undefined;
    // Opening a modal records its talk key; only the final line hands over the book.
    return QUEST_TALKS.sitora?.find(q => q.id === 'q_flood_return' && test(q.when, s));
  }
  if(authoredVadim(p,id)){
    if(s.flags['boss:dark']&&(!s.flags['talk:v3']||!s.flags['song:dark']))return undefined;
    return QUEST_TALKS.spelunker?.find(q=>vadimTracks.has(q.id as VadimTalkKey)&&test(q.when,s)&&
      (q.id!=='q_let_spelunker'||!s.flags['talk:'+q.id]));
  }
  if(authoredHalim(p,id)){
    // A dialogue-opening marker does not mean he received the sack. An
    // interrupted delivery must remain replayable until the original quest is done.
    return QUEST_TALKS.halim?.find(q=>test(q.when,s));
  }
  const observatory=id==='astronom'&&authoredObservatory(p),madina=authoredMadinaLetter(p,id);
  return QUEST_TALKS[id]?.find((q)=>{
    if(id==='bobo'&&q.id==='q_let_bobo'&&safarSite(p)){
      // Historic receipt remains final. A positive quest state, or just seeing
      // Rafik, is not proof of holding Safar’s individual envelope.
      return freshLetterDelivery(s,'bobo')&&test(q.when,s);
    }
    if(q.id===MADINA_LETTER_TALK){
      // Classic used this marker as the only durable delivery receipt.
      return madina&&(s.flags[MADINA_LETTER_REPORTED]??0)<=0&&test(q.when,s);
    }
    if(observatory&&q.id==='q_observatory_done'&&observatoryHasLiveBeacon()){
      // A legacy opening marker is not the reward receipt; only state 2 is complete.
      return s.flags[O.quest]===1&&(s.flags[O.beacon]??0)>0;
    }
    const observatoryOffer=observatory&&q.id==='q_observatory_start';
    // Interrupted/imported visits can retain the opening marker without
    // the quest. Retry only while the original quest:none predicate holds.
    return (['q_letters','q_letters_done','q_let_bobo'].includes(q.id)||!!q.gift?.done||observatoryOffer)&&
      test(q.when,s)&&(q.repeat||!s.flags['talk:'+q.id]||observatoryOffer);
  });
}
/** Регистрирует портреты и голоса всех персонажей (один раз). */
export async function registerCast(): Promise<void> {
  if (registered) return;
  registered = true;
  const { registerSpeaker } = await import('../../ui/dialog');
  for (const [id, d] of Object.entries(NPCS)) {
    registerFace(id, d.face, d.color);
    registerSpeaker(id, d.name, d.color, d.pitch);
  }
}

/** Выбор реплик по прогрессу и запись прочитанного. */
export function pickTalk(p: Play, id: string): { lines: Talk; gift?: Gift; key: string | null; commitOnFinish?: boolean } {
  const d = NPCS[id]!;
  const s = p.save;
  const lang = p.game?.settings.lang ?? 'ru';
  if(authoredAshtUmed(p,id))return ashtUmedTalk(p,lang);
  if(authoredFoldTea(p,id))return foldedTea(p,lang);
  const davlat=authoredDavlat(p,id);
  const original=davlat?d.talks.filter(t=>t.id!=='davlat_open_door'):d.talks;
  if(davlat&&ashtDavlatReplyReady(p)){
    return {lines:ashtFoldLines('reply',lang),key:ASHT_BROTHER_REPLY_TALK,gift:{flag:ASHT_BROTHER_ANSWERED},commitOnFinish:true};
  }
  // поручения — вперёд: с ними пришли по делу
  const q = currentQuest(p, id);
  if(q?.id===MADINA_LETTER_TALK&&authoredMadinaLetter(p,id))
    return {lines:madinaLetterLines(lang,q.lines),gift:q.gift,key:MADINA_LETTER_REPORTED,commitOnFinish:true};
  if(authoredVadim(p,id)){
    if(s.flags['boss:dark']&&(!s.flags['talk:v3']||!s.flags['song:dark'])){
      const v3=d.talks.find(t=>t.id==='v3')!;
      return {lines:vadimSongLines(lang,v3.lines),gift:v3.gift,key:'talk:v3',commitOnFinish:true};
    }
    if(q){
      const kind=vadimTracks.get(q.id as VadimTalkKey)!;
      return {lines:vadimLines(kind,lang,kind==='offer'&&vadimWestLinked()),gift:q.gift,key:'talk:'+q.id,commitOnFinish:true};
    }
    if(!s.flags['boss:dark']){
      if(!s.abilities.includes('double')&&!s.flags['talk:v1'])return {lines:vadimLines('first',lang),key:'talk:v1'};
      if(!s.flags['talk:v2'])return {lines:vadimLines('below',lang),key:'talk:v2'};
      if(!s.abilities.includes('light')&&!s.flags['q:fann_trail'])return {lines:vadimLines('light',lang),key:null};
    }
    return {lines:vadimLines(s.flags['boss:dark']?'tea':'idle',lang),key:null};
  }
  if(q?.id==='q_mill_start'&&authoredHalim(p,id)){
    const sluice=getRoom(MILL_SLUICE_ROOM);
    const linked=p.def.rows[0]?.[14]==='.'&&!!sluice&&isAuthoredMillSluice(sluice);
    const wheelLinked=linked&&sluice.rows[0]?.[14]==='.';
    if(!wheelLinked&&linked){
      const lead:Talk=lang==='tg'?[
        ['halim','Чархи осиёб рӯзи сеюм аст, ки хомӯш аст. Мардуми назди пул нон интизоранд.'],
        ['halim','Бо ҷаҳиши дугона аз болои бардорак ба нова гузар. Дар болои нова нақби чарх ҳанӯз сангпӯш аст.'],
        ['halim','Пеш дукаса мерафтем. Ман ҳанӯз дар рӯи тахта барои қадами дуюм ҷой мегузорам.'],
      ]:lang==='en'?[
        ['halim','The mill wheel has been quiet for three days. The people by the bridge are waiting for bread.'],
        ['halim','From the hoist, use Double Jump to enter the tray room. The shaft to the wheel is still blocked above it.'],
        ['halim','There used to be two of us. I still leave room on the board for the second pair of feet.'],
      ]:[
        q.lines[0]!,
        ['halim','С подъёмника двойным прыжком попадёшь в Зубчатый лоток. Выше шахта к колесу пока завалена.'],
        ['halim','Раньше вдвоём ходили. Я на досках до сих пор место под второй шаг оставляю.'],
      ];
      const taken=s.flags['q:mill_flour']===1;
      return {lines:taken?[lead[1]!]:lead,gift:taken?undefined:q.gift,key:'talk:'+q.id};
    }
    const shaft=getRoom(MILL_COUNTERWEIGHT_ROOM);
    if(wheelLinked&&shaft&&isAuthoredMillCounterweight(shaft)&&shaft.rows[8]?.[59]==='#'){
      const set=(s.flags[MILL_COUNTERWEIGHT_CLUTCH]??0)>0,taken=s.flags['q:mill_flour']===1;
      const line=lang==='tg'?(set?'Муфта кашишро нигоҳ медорад. Роҳи гардонанда ҳанӯз баста аст.':'Шахта болои нова аст. Дар боло муфтаи кӯҳнаи мо мондааст.')
        :lang==='en'?(set?'The coupling holds. The way to the drive is still blocked.':'The shaft lies above the tray. Our old coupling is on the upper deck.')
        :(set?'Муфта держит. Проход к приводу всё ещё завален.':'Шахта над лотком. На верхней площадке осталась наша муфта.');
      return {lines:taken?[['halim',line]]:[q.lines[0]!,['halim',line]],
        gift:taken?undefined:q.gift,key:'talk:'+q.id};
    }
    const drive=getRoom(MILL_DRIVE_ROOM),[east,band]=MILL_DRIVE_LAYOUT.drying;
    const galleryLinked=millDryingLinked(drive,getRoom(MILL_DRYING_ROOM));
    if(wheelLinked&&drive&&isAuthoredMillDrive(drive)&&(galleryLinked||drive.rows[band]?.[east]==='#')){
      const set=(s.flags[MILL_COUNTERWEIGHT_CLUTCH]??0)>0;
      const running=set&&(s.flags[MILL_DRIVE_BRAKE]??0)>0;
      const taken=s.flags['q:mill_flour']===1;
      const pack=lang==='tg'?{
        lead:running?'Мешунавӣ? Чарх дубора мегардад. Мардуми назди пул ҳанӯз нон интизоранд.':'Чархи осиёб рӯзи сеюм аст, ки хомӯш аст. Мардуми назди пул нон интизоранд.',
        route:galleryLinked?(running?'Панҷараи шарқӣ боз аст. Як халтаи ғалла дар рафи болои хушкхона мондааст.':set
          ?'Тасма кашидааст. Боздор ҳанӯз чарх ва панҷараи хушкхонаро нигоҳ медорад.'
          :'Нақб болои нова аст. Дар гардонандаи рости нақб тасма суст ва панҷара баста аст.')
          :running?'Чарх мегардад, аммо хушкхона ҳанӯз паси девори сангист. Аз нақб баргаштан мумкин.':set
          ?'Гардонанда аз рости нақб аст. Тасма кашидааст, аммо боздор ҳанӯз чархро нигоҳ медорад. Хушкхона паси санг аст.'
          :'Нақб болои нова аст. Гардонанда аз рости он аст; тасма ҳоло суст аст. Роҳи хушкхона сангбанд аст.',
        close:'Пеш дукаса мерафтем. Дар рӯи тахта ҳанӯз барои қадами дуюм ҷой мегузорам.',
      }:lang==='en'?{
        lead:running?'Hear it? The wheel is turning again. The people by the bridge are still waiting for bread.':'The wheel has been quiet for three days. The people by the bridge are waiting for bread.',
        route:galleryLinked?(running?'The eastern grille is up. There’s a sack of grain on the drying gallery’s upper rack.':set
          ?'The belt is taut. The chock still holds the wheel and the drying gallery grille.'
          :'The shaft is above the tray. The Drive is right of it: the belt is slack, and the grille is shut.')
          :running?'The wheel turns, but stone still blocks the drying gallery. You can come back through the shaft.':set
          ?'The Drive is right of the shaft. The belt is taut, but the chock still holds the wheel. The drying gallery is still blocked.'
          :'The shaft is above the tray. The Drive is to its right; the belt is still slack. Stone blocks the drying gallery.',
        close:'There used to be two of us. I still leave room on the boards for a second pair of feet.',
      }:{
        lead:running?'Слышишь? Колесо снова крутится. У моста всё ещё ждут хлеба.':q.lines[0]![1],
        route:galleryLinked?(running?'Восточная решётка поднялась. Мешок остался на верхней раме сушильни.':set
          ?'Ремень натянут. Колесо и решётку сушильни пока держит стопор.'
          :'Шахта над лотком. Справа от неё Привод: ремень провис, решётка закрыта.')
          :running?'Колесо крутится, но сушильня ещё за кладкой. Вернуться можно через Шахту.':set
          ?'Привод справа от Шахты. Ремень натянут, но колесо ещё держит стопор. Сушильня пока за кладкой.'
          :'Шахта над лотком. Справа от неё Привод, но ремень пока провисает. Сушильня ещё за кладкой.',
        close:'Раньше вдвоём ходили. Я на досках до сих пор место под второй шаг оставляю.',
      };
      return {lines:taken?[['halim',pack.route]]:[['halim',pack.lead],['halim',pack.route],['halim',pack.close]],
        gift:taken?undefined:q.gift,key:'talk:'+q.id};
    }
    if(!linked){
      if(s.flags['q:mill_flour']===1){
        const line=lang==='tg'?'Фармоиш дар дасти туст. То новаро аз санг тоза кунанд, аз тахтаҳои миёна ба Ағба баргард.'
          :lang==='en'?'You have the order. Until the chute is cleared, take the middle boards back to the Pass.'
          :'Заказ у тебя. Пока лоток не расчистили, возвращайся на Перевал через средние доски.';
        return {lines:[['halim',line]],key:'talk:'+q.id};
      }
      const lines:Talk=lang==='tg'?[
        ['halim','Мешунавӣ? Не? Чархи осиёб рӯзи сеюм аст, ки хомӯш аст. Мардуми назди пул нон интизоранд.'],
        ['hero','Аз куҷо сар кунам?'],
        ['halim','Дар хушкхона як халта ғаллаи хушк мондааст. Новаи боло зери санг аст. Фармоишро гир: ҳоло ба чарх расидан намешавад.'],
        ['halim','Пеш дукаса мерафтем. Ман ҳанӯз дар рӯи тахта барои қадами дуюм ҷой мегузорам.'],
      ]:lang==='en'?[
        ['halim','Hear that? No? The mill wheel has been quiet for three days. The people by the bridge are waiting for bread.'],
        ['hero','Where do I start?'],
        ['halim','One sack of dry grain is left in the drying room. The upper chute is blocked. Take the order, but you can’t reach the wheel yet.'],
        ['halim','There used to be two of us. I still leave room on the board for the second pair of feet.'],
      ]:[
        q.lines[0]!,
        ['hero','С чего начать?'],
        ['halim','В сушильне остался мешок сухого зерна. Верхний лоток завален. Возьми заказ, но к колесу пока не пройти.'],
        ['halim','Раньше вдвоём ходили. Я на досках до сих пор место под второй шаг оставляю.'],
      ];
      return {lines,gift:q.gift,key:'talk:'+q.id};
    }
  }
  if(q?.id==='q_observatory_done'&&id==='astronom'&&authoredObservatory(p)&&observatoryHasLiveBeacon()){
    const lines:Talk=STAR_BEACON_END[lang].map((text,i)=>[i===0?'hero':'astronom',text]);
    return {lines,gift:q.gift,key:'talk:'+q.id,commitOnFinish:true};
  }
  if (q?.id==='q_observatory_start'&&authoredObservatory(p)){
    const eaves=getRoom(OBSERVATORY_EAVES_ROOM),shutter=getRoom('p_star_shutter');
    const eavesOpen=observatoryEavesOpen(p.def);
    const routeOpen=eavesOpen&&eaves&&shutter&&previewPassages(eaves,shutter,2,0).length>0;
    if(routeOpen){
      const words=observatoryHasLiveBeacon()?STAR_BEACON_OFFER:STAR_SHUTTER_FARHOD;
      const lines:Talk=words[lang].map(text=>['astronom',text]);
      return {lines,gift:q.gift,key:'talk:'+q.id,commitOnFinish:true};
    }
    if(!routeOpen){
      const lines:Talk=lang==='tg'?[
        ['astronom','Худам аз Мадина хостам, ки чароғи поёнро хомӯш кунад. Дудаш ба дурбин медаромад. Вақте пурсид, ки дар барф роҳро чӣ тавр ёбанд, ҷавоб надодам.'],
        ['astronom',eavesOpen?'Дар лабаи гунбаз ду ҳалқа ҳаст. Роҳи чароғи ишораро ҳанӯз санг бастааст. Аз ҳамин ҷо пайроҳаро нишон медиҳам.':'Паси гунбаз чароғи ишорадор ҳаст, вале роҳ ба он ҳоло дар санг аст. Аз ҳамин ҷо роҳро ба ту нишон медиҳам.'],
      ]:lang==='en'?[
        ['astronom','I asked Madina to put out the lower lantern. Its smoke got into the telescope. She asked how people would find the trail in snow. I didn’t answer.'],
        ['astronom',eavesOpen?'There are two rings on the eaves, but rock still seals the way to the signal lamp. I can show you where the trail runs from here.':'There’s a signal lamp beyond the dome, but the way is still sealed. I can show you where the trail runs from here.'],
      ]:[
        q.lines[0]!,
        ['astronom',eavesOpen?'На карнизе два кольца, но дальше, к сигнальной лампе, проход пока в породе. Отсюда я могу показать, где проходит тропа.':'За куполом есть сигнальная лампа, но проход к ней пока в породе. Отсюда я могу показать, где проходит тропа.'],
      ];
      return {lines,gift:q.gift,key:'talk:'+q.id};
    }
  }
  if (q)
    return {
      lines: (expedition ? expeditionFloodTalk(q.id, lang) ?? expeditionQuestLines(q.id, lang) ?? millTalk(q.id, lang) : null) ?? q.lines,
      gift: q.gift,
      key: 'talk:' + q.id,
      ...(id==='bobo'&&q.id==='q_let_bobo'&&safarSite(p)?{commitOnFinish:true}:{}),
    };
  if(authoredCampNarrator(p,id)){
    if(id==='alpinist'){
      const track=s.abilities.includes('hook')?'a2':'a1';
      return (s.flags['talk:'+track]??0)>0?{lines:campMadinaTalk('idle',lang),key:null}
        :{lines:campMadinaTalk(track,lang),key:'talk:'+track,commitOnFinish:true};
    }
    const next=d.talks.find(t=>(t.id==='z4'?pamirLeopardWon(s):test(t.when,s))&&
      (s.flags['talk:'+t.id]??0)<=0);
    if(next)return {lines:campZuhraTalk(next.id,lang)??next.lines,gift:next.gift,key:'talk:'+next.id,commitOnFinish:true};
    return restoredLetterTalk(p,id,lang)??{lines:campZuhraTalk('idle',lang)!,key:null};
  }
  const adapted = expedition ? expeditionConversation(s, id, lang, p.def?.id) : null;
  if (adapted && id === 'chashma') {
    // Use the original two gifts, even if an interrupted old c2 needs replay.
    return { ...adapted, gift: d.talks.find((t) => 'talk:' + t.id === adapted.key)?.gift };
  }
  if (adapted && (id === 'sitora' || id === 'm_lake')) {
    if (!adapted.key && authoredSitora(p, id) && s.flags.lake_names_restored &&
        s.flags['q:flood_record'] === 2 && !s.flags['talk:q_flood_after']) {
      const after = QUEST_TALKS.sitora?.find(q => q.id === 'q_flood_after');
      if (after) return {lines: expeditionFloodTalk(after.id, lang) ?? after.lines, key: 'talk:' + after.id};
    }
    if (!adapted.key && authoredSitora(p, id)) {
      const water = waterlineTalk(s, lang);
      if (water) return water;
    }
    if (id === 'm_lake' && s.flags.l_hold_drained && !s.flags.l_boat_log)
      return {...adapted,gift:{flag:'l_boat_log',shard:true}};
    return adapted;
  }
  // Imported progress must still receive authored songs and rewards. The small tea
  // exchange also yields to b_past rather than postponing that revelation.
  if(expedition&&!atlas&&!p.rush&&p.def&&isAuthoredHisorGate(p.def)){
    const gate=gateConversation(s,id,lang);
    if(gate){
      const gift=d.talks.find(t=>'talk:'+t.id===gate.key)?.gift;
      return {...gate,gift,...(gift?.song||gate.key==='talk:expedition:fare'?{commitOnFinish:true}:{})};
    }
  }
  const verse=songMemory(p,id,lang);
  if(verse)return verse;
  // Old greetings are not queued story beats. Follow the courier's actual stop;
  // a player may have skipped every earlier conversation.
  if(id==='rafik'&&restoredLetterSite(p,id)){
    const late=original.find(t=>['r5','r6','r3','r4'].includes(t.id)&&test(t.when,s)&&!s.flags['talk:'+t.id]);
    if(adapted?.key===FIFTH_TALK&&!late)return {...adapted,commitOnFinish:true};
    if(late&&(late.id==='r3'||late.id==='r4'||late.id==='r5'||late.id==='r6')){
      const spoken=continuityLines(late.id,lang);
      if(late.id==='r4'&&s.flags['talk:r3']>0)spoken.splice(1,2,...continuityLines('r4Known',lang));
      return {lines:spoken,key:'talk:'+late.id,gift:late.gift,commitOnFinish:true};
    }
    if(adapted?.key==='talk:r1')return {...adapted,commitOnFinish:true};
    // Once this stop’s parcel beat is heard, letters/idle should take over.
    // Never replay the pre-Dushanbe 'found a lamp on the roof' greeting at the gate.
    if(!adapted&&s.flags['boss:dev']>0)
      return restoredLetterTalk(p,id,lang)??{key:null,lines:[[id,lang==='en'?'I’ll be here if you need me.':lang==='tg'?'Агар лозим шавам, ҳамин ҷоям.':'Если понадоблюсь, я здесь.']]};
  }
  const essential =
    expedition &&
    original.find((t) => (t.gift || t.id === 'b_past') && test(t.when, s) && !s.flags['talk:' + t.id]);
  if(essential&&id==='baliqchi'&&(essential.id==='f2'||essential.id==='f3')&&restoredLetterSite(p,id))
    return {lines:continuityLines(essential.id,lang),key:'talk:'+essential.id,gift:essential.gift};
  if (essential) return { lines: id==='bobo'&&essential.id==='b_past'&&!atlas&&!p.rush?continuityLines('b_past',lang):id==='kampir'&&restoredLetterSite(p,id)?restoredBibiLines(essential.id,lang,essential.lines):essential.lines, gift: essential.gift, key: 'talk:' + essential.id };
  if (adapted && id === 'baliqchi' && s.flags.v_float_line && !s.flags.v_float_delivered) {
    return { ...adapted, gift: { flag: 'v_float_delivered', shard: true } };
  }
  if (adapted) return (!adapted.key?restoredLetterTalk(p,id,lang):undefined)??{ ...adapted, gift: d.idleGift?.(s), ...(davlat&&adapted.key==='talk:h1'?{commitOnFinish:true}:{}) };
  const ok = original.filter((t) => test(t.when, s));
  const fresh = ok.find((t) => !s.flags['talk:' + t.id]);
  if (fresh) return { lines: id==='kampir'&&restoredLetterSite(p,id)?restoredBibiLines(fresh.id,lang,fresh.lines):fresh.lines, gift: fresh.gift, key: 'talk:' + fresh.id, ...(davlat&&fresh.id==='h1'?{commitOnFinish:true}:{}) };
  const letter=restoredLetterTalk(p,id,lang);if(letter)return letter;
  const n = (s.flags['idle:' + id] ?? 0) + 1;
  s.flags['idle:' + id] = n;
  const line = d.idle[n % Math.max(1, d.idle.length)] ?? '...';
  return { lines: id==='kampir'&&restoredLetterSite(p,id)?restoredBibiLines('idle',lang,[[id,line]],n%Math.max(1,d.idle.length)):[[id, line]], gift: d.idleGift?.(s), key: null };
}

export function applyGift(p: Play, g: Gift | undefined, x: number, y: number): void {
  if (!g) return;
  const asht=authoredAshtUmed(p,'umed')?ASHT_CAMP_WORDS[p.game.settings.lang]:null;
  const words=GIFT_WORDS[expedition?p.game.settings.lang:'ru'];
  if (g.coins) {
    p.save.coins += g.coins;
    p.toastMsg(asht&&g.done===ASHT_WATER_ID?asht.coins:words.coins(g.coins), '#ffe9a8');
    sound.sfx('coin');
  }
  if (g.light) {
    p.light = p.save.lightMax;
    p.parts.burst(x, y, 30, '#9ae8ff', 2, p.rng, 50, 0, 1, PK.GLOW);
    sound.sfx('upgrade');
  }
  if (g.map) {
    for (const z of g.map) p.save.flags['map:' + z] = 1;
    p.toastMsg('Карта дополнена', '#c8a0ff');
    sound.sfx('chest');
  }
  if (g.flag) p.save.flags[g.flag] = 1;
  if (g.heal) {
    p.heal(99);
    p.parts.burst(x, y, 18, '#ff9ab8', 1.6, p.rng, 40, 0, 1, PK.GLOW);
    if (!g.coins && !g.song) p.toastMsg(words.fed, '#ff9ab8');
    sound.sfx('healed');
  }
  if (g.heart) {
    p.save.maxHp += 1;
    p.heal(99);
    p.toastMsg(g.done==='letters'&&expedition&&!atlas&&!p.rush?{ru:'+1 сердце',tg:'+1 дил',en:'+1 heart'}[p.game.settings.lang]:asht&&g.flag==='lambs:reward'?asht.heart:'+1 сердце', '#ff9ab8');
    p.ring(x, y, 40, '#ff9ab8', 26);
    sound.sfx('upgrade');
  }
  if (g.shard) {
    p.save.heartShards++;
    if (p.save.heartShards % 2 === 0) {
      p.save.maxHp++;
      p.heal(99);
      p.toastMsg('Сердце стало крепче! +1 к здоровью', '#ff7aa0');
    } else p.toastMsg('Осколок сердца (1/2). Найди ещё один.', '#ff7aa0');
    p.ring(x, y, 34, '#ff7aa0', 24);
    sound.sfx('upgrade');
  }
  if (g.vessel) {
    p.save.lightMax++;
    p.light = p.save.lightMax;
    p.toastMsg('Сосуд света: свет чароға вмещает больше', '#ffd46b');
    p.ring(x, y, 34, '#ffd46b', 24);
    sound.sfx('upgrade');
  }
  const fresh = !!g.quest && !p.save.flags['q:' + g.quest];
  applyQuestGift(p.save, g);
  if(g.done==='mill_flour'&&authoredHalim(p,'halim'))delete p.save.flags['qi:mill_flour'];
  if (g.give) {
    p.toastMsg(`Получено: ${ITEM_NAMES[g.give] ?? g.give}`, '#c8a0ff');
    sound.sfx('chest');
  }
  if (g.timer === 'bread') {
    p.toastMsg('Лепёшки горячие! Бегом в руины, на согдийский рынок.', '#ffb05a');
    sound.sfx('chest');
  }
  if (g.quest && fresh) {
    p.questNote = {
      head: g.quest===ASHT_WATER_ID&&asht?asht.accepted:g.quest==='fann_trail'&&authoredVadim(p,'spelunker') ? VADIM_WORDS[p.game.settings.lang].newQuest : words.taken,
      name: g.quest===ASHT_WATER_ID&&asht?asht.quest:g.quest==='fann_trail'&&authoredVadim(p,'spelunker') ? VADIM_WORDS[p.game.settings.lang].quest
        : expedition && g.quest === 'letters' ? (!atlas&&!p.rush?lettersQuestName(p.game.settings.lang):'Письмо из Депо') : questTitle(g.quest),
      t: 0,
      color: '#9ae8ff',
    };
    sound.sfx('blip', 0.8, 0.5);
  }
  if (g.done) {
    p.questNote = {
      head: g.done===ASHT_WATER_ID&&asht?asht.done:g.done==='fann_trail'&&authoredVadim(p,'spelunker') ? VADIM_WORDS[p.game.settings.lang].doneQuest : words.done,
      name: g.done===ASHT_WATER_ID&&asht?asht.quest:g.done==='fann_trail'&&authoredVadim(p,'spelunker') ? VADIM_WORDS[p.game.settings.lang].quest
        :g.done==='letters'&&expedition&&!atlas&&!p.rush?lettersQuestName(p.game.settings.lang):questTitle(g.done),
      t: 0,
      color: '#ffd46b',
    };
    sound.sfx('secret');
  }
  if (g.song && !p.save.flags['song:' + g.song]) {
    p.save.flags['song:' + g.song] = 1;
    const n = songCount(p.save);
    // Localize the expedition receipt, not the legacy Classic/Atlas/Rush notices.
    const receipt = expedition && !atlas && !p.rush ? words : GIFT_WORDS.ru;
    if (n >= SONG.length && !p.save.flags['song:all']) {
      // песня собрана: её споют у ворот — сердце в подарок и подмога в последнем бою
      p.save.flags['song:all'] = 1;
      p.save.maxHp += 1;
      p.heal(99);
      p.toastMsg(receipt.songComplete, '#ffd46b');
      sound.sfx('upgrade');
    } else {
      p.toastMsg(receipt.songLine(n, SONG.length), '#ffd46b');
      sound.sfx('chest');
    }
    p.ring(x, y, 34, '#ffd46b', 24);
  }
  p.autosave();
}

export class Npc extends Entity {
  readonly d: NpcDef;
  private yarnOfferReady=false;
  talking = false;
  label = 'Поговорить';
  constructor(
    p: Play,
    tx: number,
    ty: number,
    readonly id: string,
  ) {
    super();
    void registerCast();
    this.d = NPCS[id] ?? NPCS.rafik!;
    this.w = 16;
    this.h = 26;
    this.x = tx * TILE;
    this.y = (ty + 1) * TILE - 26;
    this.z = -1;
    void p;
  }
  near(p: Play): boolean {
    const pl = p.player;
    if(authoredAshtUmed(p,this.id)&&(!pl.onGround||pl.inWater||pl.bottom!==this.y+this.h))return false;
    return Math.abs(pl.cx - this.cx) < 26 && Math.abs(pl.bottom - (this.y + this.h)) < 18;
  }
  private yarnHost(p:Play):boolean{
    const [x,y]=ASHT_CAMP_LAYOUT.umed;
    return authoredAshtUmed(p,this.id)&&p.def.ents?.filter(e=>e.type==='npc'&&e.id==='umed').length===1&&
      p.map.get(x,y)===T.EMPTY&&p.map.get(x,y+1)===T.SOLID&&this.cx===(x+.5)*TILE&&this.y+this.h===(y+1)*TILE&&
      p.ents?.includes(this)&&p.hp>0&&p.deathT<=0&&p.respawnT<=0&&p.player.state==='normal'&&this.near(p);
  }
  private yarnAction(p:Play,t=pickTalk(p,this.id)):'offer'|'report'|null{
    if(t.key||t.gift||!this.yarnHost(p))return null;
    return yarnReady(p.save)?'report':this.yarnOfferReady&&yarnCanOffer(p.save)?'offer':null;
  }
  // ── оживление (только вид: ни ГСЧ, ни сохранения не трогает) ──
  /** Куда развёрнуто тело: 1 — вправо. */
  protected dir = 0;
  /** Голова повёрнута к герою, а тело ещё нет. */
  protected look = 0;
  private turnT = 0;
  private greetT = 0;
  private wasNear = false;
  /** На сколько фигурка приподнята (продавец стоит на приступке за прилавком). */
  protected lift = 0;
  /** Есть непрочитанное — висит «!»; 2 — поручение. */
  protected news = 0;
  protected animate(p: Play): void {
    const spr = npcSprite(this.id, this.d.face);
    const base = spr.look.dir ?? 1;
    if (!this.dir) this.dir = base;
    const pl = p.player;
    const dx = pl.cx - this.cx;
    const toHero = dx < 0 ? -1 : 1;
    const near = this.talking || this.near(p);
    const notice = Math.abs(dx) < 120 && Math.abs(pl.bottom - (this.y + this.h)) < 70;
    if (near && this.dir !== toHero) {
      // сначала голова, через миг — всё тело
      if (++this.turnT > 9) {
        this.dir = toHero;
        this.turnT = 0;
      }
    } else if (!near && !notice && this.dir !== base) {
      if (++this.turnT > 100) {
        this.dir = base;
        this.turnT = 0;
      }
    } else this.turnT = 0;
    this.look = (near || notice) && this.dir !== toHero ? 1 : 0;
    if (near && !this.wasNear && !this.talking) this.greetT = 46;
    this.wasNear = near;
    if (this.greetT > 0) this.greetT--;
    if (this.t % 15 === 0) {
      if(authoredSitora(p,this.id)&&waterlineCommit(p,this.id,pickTalk(p,this.id).key)){this.news=2;return;}
      if(authoredAshtUmed(p,this.id)||authoredCampNarrator(p,this.id)){
        const talk=pickTalk(p,this.id);
        this.news=talk.key?(talk.key.startsWith('talk:q_')?2:1):this.yarnAction(p,talk)?2:0;
        return;
      }
      const davlat=authoredDavlat(p,this.id);
      if(davlat&&ashtDavlatReplyReady(p)){this.news=1;return;}
      if(expedition&&!atlas&&!p.rush){
        if((this.id==='bobo'||this.id==='guard')&&isAuthoredHisorGate(p.def)){
          const beat=gateConversation(p.save,this.id,'ru');
          if(beat){this.news=currentQuest(p,this.id)?2:beat.key?1:0;return;}
        }
        if(songMemory(p,this.id,'ru')){this.news=currentQuest(p,this.id)?2:1;return;}
        if(this.id==='rafik'&&restoredLetterSite(p,this.id)){
          const chosen=pickTalk(p,this.id);
          this.news=chosen.key?(chosen.key.startsWith('talk:q_')?2:1):0;return;
        }
      }
      if(restoredLetterTalk(p,this.id,p.game.settings.lang)){this.news=2;return;}
      const talks=davlat?this.d.talks.filter(t=>t.id!=='davlat_open_door'):this.d.talks;
      const adapted = expedition ? expeditionConversation(p.save, this.id, undefined, p.def.id) : null;
      this.news = currentQuest(p, this.id)
        ? 2
        : (
              adapted
                ? !!adapted.key ||
                  talks.some(
                    (t) =>
                      (t.gift || t.id === 'b_past') && test(t.when, p.save) && !p.save.flags['talk:' + t.id],
                  )
                : talks.some((t) => test(t.when, p.save) && !p.save.flags['talk:' + t.id])
            )
          ? 1
          : 0;
    }
  }
  /** Номер позы: 0 — покой, 1..acts — своё дело, acts+1 — рука у сердца. */
  protected pose(acts: number): number {
    if (this.greetT > 0) return acts + 1;
    if (this.talking || this.wasNear || acts <= 0) return 0;
    const h = this.hash();
    const per = 250 + (h % 160);
    const ph = (this.t + h * 7) % per;
    const step = 11;
    // своё дело: туда и обратно, иногда дважды
    const len = acts * step;
    if (ph < len) return 1 + Math.floor(ph / step);
    if (h % 2 === 0 && ph >= len + 30 && ph < len * 2 + 30) return 1 + Math.floor((ph - len - 30) / step);
    return 0;
  }
  private hashV = -1;
  protected hash(): number {
    if (this.hashV < 0) {
      let v = 17;
      for (let i = 0; i < this.id.length; i++) v = (v * 31 + this.id.charCodeAt(i)) % 100003;
      this.hashV = (v + Math.round(this.x)) % 100003;
    }
    return this.hashV;
  }
  override update(p: Play): void {
    this.animate(p);
    if (this.talking) {
      // окно разговора ещё грузится — ждём его, а не начинаем разговор заново
      if (!this.opening && !p.modal) this.talking = false;
      return;
    }
    if (this.near(p) && p.player.onGround && p.input.pressed('up') && p.player.state === 'normal')
      this.talk(p);
  }
  /** Окно разговора (или лавки) подгружается. */
  protected opening = false;
  /**
   * Открыть подгружаемое окно. Пока оно грузится, второй разговор не начинается; если за это время
   * открылось другое окно (пауза, карта), его не затираем — `shown` не вызывается, разговора не было.
   */
  protected openLazy(p: Play, load: Promise<Modal>, shown?: () => void): void {
    this.talking = true;
    this.opening = true;
    p.input.consume();
    load.then(
      (m) => {
        this.opening = false;
        if (p.modal) return;
        shown?.();
        p.modal = m;
      },
      () => {
        this.opening = false;
      },
    );
  }
  talk(p: Play): void {
    if (this.opening || p.modal) return;
    const t = pickTalk(p, this.id);
    const yarn=authoredAshtUmed(p,this.id)?this.yarnAction(p,t):null;
    if(yarn){
      const lang=p.game.settings.lang;
      this.openLazy(p,Promise.all([registerCast(),import('../../ui/yarn-dialogue')]).then(([,m])=>
        new m.YarnDialogue(lang,yarn,pl=>{
          if(this.yarnAction(pl)!==yarn||!(yarn==='offer'?yarnAccept(pl.save):yarnFinish(pl.save)))return;
          const w=YARN_COPY[pl.game.settings.lang];
          pl.questNote={head:yarn==='offer'?w.accepted:w.complete,name:w.title,t:0,color:yarn==='offer'?'#9ae8ff':'#ffd46b'};
          if(!pl.disposablePreview&&pl.slot>=0)pl.autosave();
          sound.sfx(yarn==='offer'?'blip':'secret');
        })));
      return;
    }
    const words=authoredVadim(p,this.id)?VADIM_WORDS[p.game.settings.lang]
      :t.key===MADINA_LETTER_REPORTED&&authoredMadinaLetter(p,this.id)?MADINA_LETTER_WORDS[p.game.settings.lang]:null;
    const fold=authoredFoldTea(p,this.id)||t.key===ASHT_BROTHER_REPLY_TALK&&authoredDavlat(p,this.id)?ASHT_FOLD_WORDS[p.game.settings.lang]:null;
    const umed=authoredAshtUmed(p,this.id)?ASHT_CAMP_WORDS[p.game.settings.lang]:null;
    const camp=authoredCampNarrator(p,this.id)?CAMP_REST_WORDS[p.game.settings.lang]:null;
    // Only replace an idle line. Main conversations, quests and gifts keep priority.
    const f = p.save.flags;
    const lake = this.id === 'kampir' && p.def.id === 'l_village' && !t.key;
    const echo = !lake
      ? null
      : f.fj_rare_isk === 4
        ? !f.fj_isk_apple
          ? 'isk.apple'
          : null
        : f['boss:nahang'] && f.fj_rare_isk !== 3 && !f.fj_isk_rumor
          ? 'isk.rumor'
          : null;
    const lang = echo ? p.game.settings.lang : null;
    const lines = echo
      ? shoreStory.blocks[echo].map((row) => ({
          who: row[0]!,
          text: row[lang === 'tg' ? 2 : lang === 'en' ? 3 : 1]!,
        }))
      : t.lines.map(([who, text]) => ({ who, text, speakerName:words?(who==='hero'?words.hero:words.name)
        :camp?(who==='hero'?camp.hero:who==='alpinist'?camp.madina:camp.bolo):umed?(who==='hero'?umed.hero:umed.name):fold?(who==='hero'?fold.hero:who==='chopon'?fold.davlat:fold.khurshed)
        :authoredHalim(p,this.id)?millSpeaker(who,p.game.settings.lang)
        :waterlineCommit(p,this.id,t.key)?waterlineSpeaker(who,p.game.settings.lang)
        :(t.commitOnFinish&&isRestoredLetterCommit(this.id,t.key)||this.id==='kampir'&&restoredLetterSite(p,this.id))?restoredLetterSpeaker(who,p.game.settings.lang):expedition&&!atlas&&!p.rush?continuitySpeaker(who,p.game.settings.lang):undefined }));
    this.openLazy(
      p,
      Promise.all([registerCast(), import('../../ui/dialog')]).then(
        ([, m]) =>
          new m.DialogModal(lines, (pl) => {
            if(t.commitOnFinish&&t.key){
              if(isRestoredLetterCommit(this.id,t.key)&&!restoredLetterCommit(pl,this,t.key))return;
              const farhod=this.id==='astronom'&&authoredObservatory(pl)&&
                (t.key==='talk:q_observatory_start'||t.key==='talk:q_observatory_done'&&observatoryHasLiveBeacon());
              const ashtFold=authoredFoldTea(pl,this.id)||authoredDavlat(pl,this.id)&&(t.key===ASHT_BROTHER_REPLY_TALK||t.key==='talk:h1');
              if(!(farhod||ashtFold||authoredVadim(pl,this.id)||authoredMadinaLetter(pl,this.id)||authoredCampNarrator(pl,this.id)||authoredAshtUmed(pl,this.id)||waterlineCommit(pl,this.id,t.key)||songMemoryCommit(pl,this,t.key)||courierCommit(pl,this,t.key)||safarCommit(pl,this,t.key)||restoredLetterCommit(pl,this,t.key))||
                pickTalk(pl,this.id).key!==t.key)return;
              if(t.key===WATERLINE_START)clearErrandProof(pl.save,WATERLINE.west,WATERLINE.east);
              pl.save.flags[t.key]=1;
            }
            applyGift(pl, t.gift, this.cx, this.y);
            if(umed&&!t.key&&!t.gift&&this.yarnHost(pl))this.yarnOfferReady=true;
            if((camp||umed||fold||authoredDavlat(pl,this.id)||this.id==='rafik'&&t.key&&courierBeats.has(t.key)||this.id==='bobo'&&t.key==='talk:expedition:fare')&&t.commitOnFinish&&t.key&&!t.gift)pl.autosave();
            if (echo) {
              pl.save.flags[echo === 'isk.apple' ? 'fj_isk_apple' : 'fj_isk_rumor'] = 1;
              pl.autosave();
            }
          }),
      ),
      // прочитанным разговор становится, когда окно открылось: подарок и шаг поручения
      // из несостоявшегося разговора не теряются — его можно начать снова
      () => {
        if (t.key&&!t.commitOnFinish) p.save.flags[t.key] = 1;
      },
    );
  }
  /** Нарисовать фигурку: опора — середина ступней. */
  protected drawFigure(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const spr = npcSprite(this.id, this.d.face);
    const h = this.hash();
    const act = this.pose(spr.acts);
    const breath = Math.floor((this.t + h) / 46) % 2;
    const ph = (this.t + h * 13) % (150 + (h % 70));
    const blink = ph < 5 || (h % 3 === 0 && ph > 10 && ph < 14) ? 1 : 0;
    const fr = npcDetailFrame(this.id, this.d.face, spr, frameIndex(act, breath, blink, this.look));
    const ax = Math.round(x + this.w / 2);
    const ay = Math.round(y + this.h);
    const dir = this.dir || 1;
    // тень под ногами
    ctx.fillStyle = 'rgba(5,2,10,0.32)';
    ctx.fillRect(ax - 6, ay - 1, 12, 1);
    ctx.fillRect(ax - 4, ay, 8, 1);
    if (dir > 0) ctx.drawImage(fr, ax - NPC_CX, ay - NPC_FY, NPC_W, NPC_H);
    else {
      ctx.save();
      ctx.translate(ax, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(fr, -NPC_CX, ay - NPC_FY, NPC_W, NPC_H);
      ctx.restore();
    }
    // пар от пиалы и лепёшки, капли духа родника, блик монеты
    const fx = spr.fx[act] ?? spr.fx[0]!;
    const px = ax + fx.x * dir;
    const py = ay + fx.y;
    const prop = spr.look.prop;
    if (prop === 'piala' || prop === 'bread') {
      ctx.fillStyle = '#f4ecd8';
      for (let i = 0; i < 3; i++) {
        const k = (this.t * 0.35 + i * 9) % 27;
        ctx.globalAlpha = 0.5 * (1 - k / 27);
        ctx.fillRect(Math.round(px + Math.sin(k * 0.35 + i * 2) * 1.5 * dir), Math.round(py - k / 3), 1, 1);
      }
      ctx.globalAlpha = 1;
    } else if (prop === 'water') {
      ctx.fillStyle = '#c8f0ff';
      for (let i = 0; i < 3; i++) {
        const k = (this.t * 0.5 + i * 13) % 39;
        ctx.globalAlpha = 0.8 * (1 - k / 39);
        ctx.fillRect(ax + (i - 1) * 4 * dir, ay - 3 + Math.round(k / 4), 1, 1);
      }
      ctx.globalAlpha = 1;
    } else if (
      (prop === 'coins' || prop === 'abacus' || prop === 'telescope') &&
      act > 0 &&
      (this.t >> 2) % 3 === 0
    ) {
      ctx.fillStyle = '#fff4c8';
      ctx.fillRect(px, py, 1, 1);
    }
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    this.drawFigure(ctx, x, y);
    if (
      expedition &&
      this.id === 'bobo' &&
      p.def.id === 'c_teahouse' &&
      (p.save.flags['talk:b1'] || p.save.flags['talk:b2'] || p.save.flags['talk:expedition:fare'])
    ) {
      // A little window and its sill keep the second, upturned cup readable at 1×.
      const wx = Math.round(x + 31),
        wy = Math.round(y - 7);
      ctx.fillStyle = '#342e43';
      ctx.fillRect(wx - 4, wy - 17, 22, 24);
      ctx.fillStyle = '#142938';
      ctx.fillRect(wx - 2, wy - 15, 18, 20);
      if (p.save.flags['talk:expedition:fare']) {
        ctx.fillStyle = '#395361';
        ctx.fillRect(wx - 2, wy - 15, 18, 18);
        ctx.fillStyle = '#132233';
        ctx.fillRect(wx, wy - 12, 13, 12);
        ctx.fillStyle = '#986958';
        ctx.fillRect(wx + 8, wy - 9, 1, 9);
        ctx.fillStyle = '#d5975a';
        ctx.fillRect(wx + 6, wy - 10, 5, 4);
        ctx.fillStyle = '#fff1af';
        ctx.fillRect(wx + 7, wy - 10, 3, 3);
        ctx.fillRect(wx + 2, wy - 3, 2, 1);
      }
      ctx.fillStyle = '#786154';
      ctx.fillRect(wx - 5, wy + 5, 24, 2);
      ctx.fillStyle = '#e6d4b0';
      ctx.fillRect(wx + 1, wy + 2, 10, 3);
      ctx.fillRect(wx + 3, wy, 6, 2);
      ctx.fillStyle = '#659b9e';
      ctx.fillRect(wx + 2, wy + 3, 8, 1);
    }
    this.drawMarks(ctx, p, x, y);
  }
  /** Подпись «↑ Поговорить» рядом или пузырь «!», если есть новое. */
  protected drawMarks(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    // Do not clamp a terrace NPC’s speech bubble into the lower valley.
    if (expedition && p.def.id === 'p_kishlak' && Math.abs(p.player.bottom - (this.y + this.h)) > TILE * 6) return;
    const top = Math.round(y + this.h) - npcSprite(this.id, this.d.face).headUp - this.lift;
    if (!this.talking && this.near(p)) {
      const yarn=authoredAshtUmed(p,this.id)?this.yarnAction(p):null;
      const label=yarn?(yarn==='report'?YARN_COPY[p.game.settings.lang].reportAction:YARN_COPY[p.game.settings.lang].ask):authoredVadim(p,this.id)?VADIM_WORDS[p.game.settings.lang].talk
        :authoredMadinaLetter(p,this.id)&&currentQuest(p,this.id)?.id===MADINA_LETTER_TALK
          ?MADINA_LETTER_WORDS[p.game.settings.lang].give
          :authoredCampNarrator(p,this.id)?CAMP_REST_WORDS[p.game.settings.lang].talk
          :authoredAshtUmed(p,this.id)?ASHT_CAMP_WORDS[p.game.settings.lang].talk
          :restoredLetterSite(p,this.id)?{ru:'Поговорить',tg:'Суҳбат',en:'Talk'}[p.game.settings.lang]:this.label;
      prompt(p,x+8,top-14,label);
    }
    // «есть что сказать» — метка-пузырь из слоя подписей: уступает место HUD и соседним подписям
    else if (!this.talking && this.news)
      markLabel(p, Math.round(x + this.w / 2), top - 17, '!', this.news === 2 ? '#ffd46b' : this.d.color);
    void ctx;
  }
  override lights(p: Play): void {
    if (this.d.face.glow) p.lightLayer.add(this.cx, this.cy - 6, 46, this.d.face.glow, 0.38, 0.1);
    const L = npcSprite(this.id, this.d.face).look;
    if (L.helmet === 'miner' && p.lightLayer.darkness > 0.5) {
      // налобный фонарь — только в темноте (в чайхане выключен); мигает, когда Вадим по нему стучит
      if (this.pose(npcSprite(this.id, this.d.face).acts) !== 2)
        p.lightLayer.add(this.cx + 16 * (this.dir || 1), this.y + 8, 30, '#fff4c8', 0.28, 0.08);
    }
  }
}

// ─────────── Фрески ───────────
/** Фреска: 160×120 — в окне и журнале пиксель в пиксель, 40×30 — на стене комнаты. Рисует gfx/frescoes.ts. */
export function frescoArt(id: string, w = 160, h = 120): HTMLCanvasElement {
  return frescoCanvas(FRESCOES[id] ? id : 'varzob_river', w, h);
}

export class FrescoModal implements Modal {
  done = false;
  // Authored Expedition transcriptions are full-focus reading windows.
  // Existing dialog tap handling turns a fresh canvas tap into Confirm and
  // removes the gameplay buttons and movement stick, even over the journal.
  get quietHud(): boolean { return this.expeditionPair; }
  get tapAdvance(): boolean { return this.expeditionPair; }
  t = 0;
  lines: string[];
  constructor(
    readonly id: string,
    readonly f: FrescoDef,
    readonly fresh: boolean,
    readonly expeditionPair = false,
  ) {
    this.lines = wrapText(f.text, 250);
  }
  update(p: Play): void {
    this.t++;
    if (
      this.t > 30 &&
      (p.input.pressed('jump') ||
        p.input.pressed('attack') ||
        p.input.pressed('confirm') ||
        p.input.pressed('back'))
    ) {
      this.done = true;
      p.input.consume();
    }
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    const k = Math.min(1, this.t / 20);
    ctx.fillStyle = `rgba(7,4,13,${0.75 * k})`;
    fillFrame(ctx);
    if (this.t < 8) return;
    const w = 300;
    const h = 196 + this.lines.length * 11;
    const x = (VIEW_W - w) / 2;
    const y = (VIEW_H - h) / 2;
    drawFrame(ctx, x, y, w, h, this.expeditionPair ? frescoWindow(this.fresh) : this.fresh ? 'Найдена фреска' : 'Фреска');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(frescoArt(this.id), VIEW_W / 2 - 80, y + 20);
    drawText(ctx, this.f.title, VIEW_W / 2, y + 146, { align: 'center', color: UI.sel });
    this.lines.forEach((l, i) => drawText(ctx, l, VIEW_W / 2, y + 160 + i * 11, { align: 'center' }));
    if (this.expeditionPair) {
      drawText(ctx, frescoProgress(p.save.frescoes), x + 22, y + h - 22, { color: UI.dim });
      const bw = 104, bh = 32, bx = x + w - bw - 12, by = y + h - bh - 4;
      const ready = this.t > 30;
      ctx.fillStyle = ready ? UI.goldD : UI.dim;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = ready ? '#302033' : UI.bg;
      ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
      drawText(ctx, frescoClose(), bx + bw / 2, by + 12, { align: 'center', color: ready ? UI.sel : UI.dim });
    } else {
      drawText(
        ctx,
        `Фресок: ${p.save.frescoes.length} из ${Object.keys(FRESCOES).length}`,
        VIEW_W / 2,
        y + h - 16,
        { align: 'center', color: UI.dim },
      );
    }
  }
}

export class Fresco extends Entity {
  constructor(
    p: Play,
    tx: number,
    ty: number,
    readonly id: string,
  ) {
    super();
    this.w = 40;
    this.h = 30;
    this.x = tx * TILE + TILE / 2 - 20;
    this.y = (ty + 1) * TILE - 30 - 10;
    this.z = -2;
    void p;
  }
  get found(): boolean {
    return false;
  }
  near(p: Play): boolean {
    const pl = p.player;
    return Math.abs(pl.cx - this.cx) < 26 && pl.bottom > this.y && pl.bottom < this.y + this.h + 24;
  }
  private expeditionPanel(p: Play): boolean {
    return expedition&&!atlas&&!p.rush&&!!p.def&&
      ((isAuthoredFrescoHall(p.def)&&isFrescoPairId(this.id))||
        (isAuthoredGlow(p.def)&&this.id===GLOW_FRESCO.id&&this.cx===(GLOW_FRESCO.x+.5)*TILE&&
          this.y+40===(GLOW_FRESCO.y+1)*TILE));
  }

  private visibleFromHero(p: Play): boolean {
    const dx = this.cx - p.player.cx, dy = this.cy - p.player.cy;
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
    for (let i = 1; i < n; i++) {
      if (p.map.solidRect(p.player.cx + dx * i / n, p.player.cy + dy * i / n, 1, 1)) return false;
    }
    return true;
  }

  private closeSight(p: Play): boolean {
    return Math.abs(p.player.cx - this.cx) < 84 && Math.abs(p.player.cy - this.cy) < 84 && this.visibleFromHero(p);
  }

  override update(p: Play): void {
    const have = p.save.frescoes.includes(this.id);
    const local = this.expeditionPanel(p);
    // In the hall, particles must not advertise a panel through masonry.
    const inSight = !local || this.closeSight(p);
    if (!have && this.t % 10 === 0 && inSight)
      p.parts.spawn(
        this.x + p.rng.range(0, 40),
        this.y + p.rng.range(0, 30),
        0,
        -0.2,
        50,
        '#ffd46b',
        1,
        0,
        PK.GLOW,
      );
    const trueFloor=!local||this.id!==GLOW_FRESCO.id||Math.abs(p.player.bottom-(this.y+40))<=2&&!p.player.inWater;
    if (trueFloor&&(!local || (!p.modal && inSight)) && this.near(p) && p.player.onGround &&
        p.input.pressed('up') && p.player.state === 'normal') {
      const def = FRESCOES[this.id];
      if (!def) return;
      p.input.consume();
      if (!have) {
        p.save.frescoes.push(this.id);
        sound.sfx('secret');
        p.flash = 4;
        p.flashColor = '#ffe9a8';
        p.autosave();
      } else sound.sfx('menu');
      p.modal = new FrescoModal(this.id, frescoTranscription(this.id, def, local), !have, local);
    }
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const have = p.save.frescoes.includes(this.id);
    // всегда непрозрачна: полупрозрачная фреска бледнела в тумане комнаты; неизученную выдаёт свет
    ctx.drawImage(frescoArt(this.id, 40, 30), x, y);
    const local = this.expeditionPanel(p);
    const trueFloor=!local||this.id!==GLOW_FRESCO.id||Math.abs(p.player.bottom-(this.y+40))<=2&&!p.player.inWater;
    if (trueFloor&&this.near(p) && (!local || (!p.modal && this.visibleFromHero(p))))
      prompt(p, x + 20, y - 14, local ? frescoPrompt(have) : have ? 'Рассмотреть' : 'Изучить фреску');
  }
  override lights(p: Play): void {
    if (p.save.frescoes.includes(this.id)) return;
    if (this.expeditionPanel(p)) {
      // Low shadow-quality presets can disable renderer occlusion. Don't
      // submit this unread marker at all when masonry cuts off the panel.
      if (this.closeSight(p)) p.lightLayer.add(this.cx, this.cy + 10, 24, '#ddb58d', 0.15, 0.06, true);
    } else p.lightLayer.add(this.cx, this.cy + 10, 44, '#ffd46b', 0.22, 0.12);
  }
}

// ─────────── Торговец ───────────
export class Merchant extends Npc {
  constructor(
    p: Play,
    tx: number,
    ty: number,
    readonly shop = 'city',
  ) {
    super(p, tx, ty, SHOPS[shop]?.keeper ?? 'merchant');
    this.label = 'Торговать';
    this.lift = 3;
  }
  override talk(p: Play): void {
    if (this.opening || p.modal) return;
    sound.sfx('menu');
    this.openLazy(
      p,
      Promise.all([registerCast(), import('../../ui/shop')]).then(([, m]) => new m.ShopModal(this.shop)),
    );
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const sd = SHOPS[this.shop] ?? SHOPS.city!;
    const st = stallArt(this.shop, sd.awning, sd.cloth);
    const ax = Math.round(x + this.w / 2);
    const gy = Math.round(y + this.h);
    ctx.drawImage(st.back, ax - STALL_CX, gy - STALL_FY);
    this.drawFigure(ctx, x, y - this.lift);
    ctx.drawImage(st.front, ax - STALL_CX, gy - STALL_FY);
    // товар поблёскивает по очереди
    const k = this.t % 41;
    if (k < 8 && st.glints.length) {
      const g = st.glints[Math.floor(this.t / 41) % st.glints.length]!;
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = k < 4 ? 1 : 0.5;
      ctx.fillRect(ax + g.x, gy + g.y, 1, 1);
      if (k > 1 && k < 6) {
        ctx.fillRect(ax + g.x - 1, gy + g.y, 1, 1);
        ctx.fillRect(ax + g.x + 1, gy + g.y, 1, 1);
        ctx.fillRect(ax + g.x, gy + g.y - 1, 1, 1);
        ctx.fillRect(ax + g.x, gy + g.y + 1, 1, 1);
      }
      ctx.globalAlpha = 1;
    }
    this.drawMarks(ctx, p, x, y);
  }
  override lights(p: Play): void {
    const st = stallArt(
      this.shop,
      (SHOPS[this.shop] ?? SHOPS.city!).awning,
      (SHOPS[this.shop] ?? SHOPS.city!).cloth,
    );
    p.lightLayer.add(this.cx, this.y, 70, '#ffb05a', 0.4, 0.1);
    p.lightLayer.add(this.cx + st.lamp.x, this.y + this.h + st.lamp.y, 30, '#ffd46b', 0.45, 0.15);
  }
}

/**
 * Витрина фигурок для скриншотов (tools/shots.ts): page 0 — все жители крупно,
 * 1 и 2 — позы по порядку (покой, своё дело, приветствие, вдох, моргание, поворот головы).
 */
export function npcGallery(ctx: CanvasRenderingContext2D, page = 0): void {
  const ids = Object.keys(NPCS).filter((id) => id !== 'khurshed');
  ctx.imageSmoothingEnabled = false;
  if (page === 0) {
    ids.forEach((id, i) => {
      const d = NPCS[id]!;
      const fr = npcSprite(id, d.face).frames[0]!;
      const cx = 34 + (i % 7) * 66;
      const by = 80 + Math.floor(i / 7) * 88;
      ctx.drawImage(fr, 0, 0, NPC_W, NPC_H, cx - NPC_CX * 2, by - NPC_FY * 2, NPC_W * 2, NPC_H * 2);
      drawText(ctx, d.name.split(/[ ,]/).pop() ?? id, cx, by + 4, { align: 'center', color: d.color });
    });
    return;
  }
  const part = page === 1 ? ids.slice(0, 9) : ids.slice(9);
  part.forEach((id, r) => {
    const d = NPCS[id]!;
    const s = npcSprite(id, d.face);
    const seq: [number, number, number, number][] = [];
    for (let a = 0; a <= s.acts + 1; a++) seq.push([a, 0, 0, 0]);
    seq.push([0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]);
    const by = 36 + r * 29;
    drawText(ctx, d.name.split(/[ ,]/).pop() ?? id, 4, by - 14, { color: d.color });
    seq.forEach(([a, b, bl, tn], k) =>
      ctx.drawImage(s.frames[frameIndex(a, b, bl, tn)]!, 64 + k * 46 - NPC_CX + 18, by - NPC_FY),
    );
  });
}
