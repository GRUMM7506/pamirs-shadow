import { SURVEY_FORK_ARZU,SURVEY_FORK_WORDS } from '../../story/expedition-tugai-fork';
import { isAuthoredSurveyFork,SURVEY_FORK_LAYOUT,surveyForkCanMark,surveyForkStanding } from '../../world/tugai-survey-fork-route';
import { SWAMP_SURVEY_RECAP, swampSurveyRecorded } from '../../story/expedition-tugai-swamp';
import { isAuthoredTugaiSwamp, TUGAI_SWAMP_LAYOUT } from '../../world/tugai-swamp-route';
import { guidanceLocale, routeGuidanceMode } from '../route-guidance';
import { promptLabel } from '../../ui/labels';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { NPC_CX, NPC_FY, NPC_W, NPC_H, npcDetailFrame, npcSprite } from '../../gfx/npcsprites';
import { DialogModal } from '../../ui/dialog';
import { atlas,expedition } from '../../world/expedition-mode';
import { isAuthoredTugaiCamp,tugaiCampArzuStanding } from '../../world/expedition-tugai-camp';
import { isAuthoredSurveyLookout,surveyLookoutStanding } from '../../world/expedition-survey-lookout';
import { SURVEY as Q, SURVEY_REWARD } from '../../world/tugai-survey';
import { Entity } from '../entity';
import { NPCS } from '../lore';
import type { Play } from '../play';
import { prompt } from './items';
import { registerCast } from './npcs';

export type SurveyPart = 'arzu' | 'bridge' | 'reeds' | 'ford' | 'brush' | 'bank' | 'trail';
const BARK = '#614846';
const OCHRE = '#dbba78';
const JADE = '#a4dfb4';

const LABELS: Record<Exclude<SurveyPart, 'arzu' | 'trail'>, string> = {
  bridge: 'Осмотреть мост',
  reeds: 'Осмотреть камыш',
  ford: 'Старая переправа',
  brush: 'Камышовый лаз',
  bank: 'Сухой вал',
};

const SIGHTLINE = {
  map:['Сначала возьми полевую карту у Арзу на кордоне.',
    'Аввал аз Арзу дар посгоҳ харитаи саҳроиро гир.','Pick up the field map from Arzu at the ranger camp first.'],
  mapClosed:['Полевую карту выдаёт Арзу на кордоне. Проход пока закрыт; можно вернуться в почту.',
    'Харитаи саҳроиро Арзу дар посгоҳ медиҳад. Роҳ ҳоло баста аст; ба почта баргаштан мумкин.',
    'Arzu issues the field map at camp. The passage is still sealed; you can go back to the post.'],
  bridge:['Настил у корня уцелел, но течением вырвало среднюю опору: по мосту людей не провести.',
    'Тахтафарш назди реша мондааст, вале об сутуни миёнаро кандааст: мардумро аз ин пул гузарондан намешавад.',
    'The boards by the root survived. The current tore out the middle support; no one can cross that bridge.'],
  reeds:['Птица исчезает в камыше за белым камнем. Там гнёзда: этот лаз оставим птицам.',
    'Паранда паси санги сафед дар қамиш нопадид мешавад. Он ҷо лонаҳост: ин роҳро ба парандагон мегузорем.',
    'The bird disappears behind the white stone, into the reeds. There are nests; leave that run to the birds.'],
  bridgeLabel:['Проверить настил','Тахтафаршро санҷидан','Inspect the boards'],
  reedsLabel:['Осмотреть камыш','Қамишро дидан','Watch the reeds'],
} as const;

function sightlineText(p:Play,key:keyof typeof SIGHTLINE):string {
  const lang=p.game?.settings.lang;
  return SIGHTLINE[key][lang==='tg'?1:lang==='en'?2:0];
}

export class TugaiSurvey extends Entity {
  readonly id: string;

  constructor(tx: number, ty: number, readonly part: SurveyPart) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.id = part === 'arzu' ? 'arzu' : 'survey_' + part;
    if (part === 'arzu') void registerCast();
  }

  get talking(): boolean | undefined {
    return this.part === 'arzu' ? false : undefined;
  }

  private near(p: Play): boolean {
    return Math.hypot(this.cx - p.player.cx, this.cy - p.player.cy) < 30;
  }

  override update(p: Play): void {
    if (this.part === 'trail' || p.modal || !this.near(p) || !p.input.pressed('up')) return;
    const part=this.part;
    const localized=(line:readonly [string,string,string])=>guidanceLocale(p.game?.settings.lang??'ru',line);
    if((part==='ford'||part==='brush'||part==='bank')&&expedition&&!atlas&&!p.rush&&p.def&&isAuthoredSurveyFork(p.def)){
      if(!surveyForkStanding(part,p.player))return;
      p.input.consume();
      const f=p.save.flags;
      if(part==='bank'&&(f[Q.route]??0)>0){
        p.toastMsg(localized(SURVEY_FORK_WORDS.already),JADE);
        return;
      }
      if(!surveyForkCanMark(p.save)){
        p.toastMsg(localized((f[Q.quest]??0)<=0?SURVEY_FORK_WORDS.map:SURVEY_FORK_WORDS.missing),OCHRE);
        return;
      }
      if(part!=='bank'){
        p.toastMsg(localized(part==='ford'?SURVEY_FORK_WORDS.wrongFord:SURVEY_FORK_WORDS.wrongBrush),OCHRE);
        return;
      }
      f[Q.route]=1;
      p.autosave();
      sound.sfx('lever');
      p.toastMsg(localized(SURVEY_FORK_WORDS.marked),JADE);
      return;
    }
    const newSights=expedition&&!atlas&&p.def&&isAuthoredSurveyLookout(p.def);
    if(newSights&&(this.part==='bridge'||this.part==='reeds')&&!surveyLookoutStanding(this.part,p.player))return;
    const newArzu=this.part==='arzu'&&expedition&&!atlas&&p.def&&isAuthoredTugaiCamp(p.def);
    if(newArzu&&!tugaiCampArzuStanding(p.player))return;
    p.input.consume();
    const f = p.save.flags;
    if (this.part === 'arzu') {
      const valid=(k:string)=>newArzu?(f[k]??0)>0:!!f[k];
      // A transferred road mark by itself is not a completed survey.
      // A completed legacy stage is still recognized below.
      const canTurnIn=(flags:typeof f)=>!newArzu||[Q.quest,Q.bridge,Q.reeds,Q.route].every(key=>(flags[key]??0)>0);
      if (f[Q.quest] === 2) {
        p.modal = new DialogModal([{ who: 'arzu', text:newArzu?localized(SURVEY_FORK_ARZU.finished):'Две семьи уже прошли по валу. Обе не заходили в камыш. Зухра получит только эту линию.' }]);
      } else if (valid(Q.route)&&canTurnIn(f)) {
        p.modal = new DialogModal([
          { who: 'hero', text:newArzu?localized(SURVEY_FORK_ARZU.report[0]):'Под мостом нет опоры. В лазу гнёзда. Отметил сухой вал.' },
          { who: 'arzu', text:newArzu?localized(SURVEY_FORK_ARZU.report[1]):'Вот почему моя бабушка рисовала путь по кромке листа. Я думала, у неё не хватило бумаги.' },
          { who: 'arzu', text:newArzu?localized(SURVEY_FORK_ARZU.report[2]):'Верну на карту дорогу, но не гнёзда. Теперь можно и людей проводить, и камыш не тревожить.' },
        ], (scene) => {
          if (scene.save.flags[Q.quest] === 2 || !canTurnIn(scene.save.flags)) return;
          scene.save.coins += SURVEY_REWARD;
          scene.save.flags[Q.quest] = 2;
          scene.autosave();
          sound.sfx('chest');
          scene.toastMsg(newArzu?localized(SURVEY_FORK_ARZU.receipt):'«Белое пятно» завершено. Карта на кордоне обновлена. +' + SURVEY_REWARD + ' монет.', JADE);
        });
      } else if (valid(Q.quest)) {
        const observed=valid(Q.bridge)&&valid(Q.reeds);
        p.toastMsg(newArzu?localized(observed?SURVEY_FORK_ARZU.ready:SURVEY_FORK_ARZU.observing):
          observed?'Арзу: «На развилке отметь дорогу, по которой можно вести людей».':'Арзу: «На восточной вышке две смотровые площадки. Нужны обе».',OCHRE);
      } else {
        const lang=p.game?.settings.lang;
        p.modal = new DialogModal(newArzu?[
          {who:'arzu',text:lang==='tg'
            ?'Ду оила сӯи гузаргоҳ мераванд. Зӯҳро аз ман роҳе пурсид, ки аз он пиёда гузаштан мумкин бошад, на фақат хат дар рӯи коғаз.'
            :lang==='en'?'Two families are walking to the crossing. Zuhra asked me for a path they can walk, not just a line on paper.'
            :'Две семьи идут к переправе. Зухра просила дорогу, по которой можно пройти, а не просто черту на бумаге.'},
          {who:'arzu',text:lang==='tg'
            ?'Харитаи саҳроиро гир. Аз ду дидгоҳ сутуни пул ва қамиши назди санги сафедро санҷ. Ҷои лонаҳоро дар харитаи оммавӣ намегузорем.'
            :lang==='en'?'Take the field map. Check the bridge support and the reeds by the white stone from the two sightlines. We’ll keep the nests off the public map.'
            :'Возьми полевую карту. С двух створов проверь опору моста и камыш у белого камня. Гнёзда на общую карту не нанесём.'},
        ]:[
          { who: 'arzu', text: 'Я делаю полевую копию для Зухры. Тут белое пятно. Две семьи хотят пройти к переправе, а старую дорогу никто не помнит одинаково.' },
          { who: 'arzu', text: 'С восточной вышки проверь, что осталось от моста и куда ведёт лаз. Внизу три знака. Пометь путь, по которому можно провести людей, не заходя в гнёзда.' },
        ], (scene) => {
          if(newArzu&&(scene.save.flags[Q.quest]??0)>0)return;
          scene.save.flags[Q.quest] = 1;
          scene.autosave();
          sound.sfx('lever');
        });
      }
      return;
    }
    if (newSights?(f[Q.quest]??0)<=0:!f[Q.quest]) {
      p.toastMsg(newSights?sightlineText(p,p.def.rows[42]?.[0]==='#'?'mapClosed':'map'):'Сначала возьми полевую карту у Арзу на кордоне.', OCHRE);
      return;
    }
    if (this.part === 'bridge' || this.part === 'reeds') {
      const key = Q[this.part];
      if (newSights?(f[key]??0)<=0:!f[key]) {
        f[key] = 1;
        p.autosave();
        sound.sfx('blip');
      }
      p.toastMsg(newSights?sightlineText(p,this.part):this.part === 'bridge'
        ? 'У старого моста с этого берега целый настил, но среднюю опору смыло. Дальше не пройти.'
        : 'За белым камнем в камышовом лазу видны гнёзда и свежий пух. Туда людей не поведёшь.', OCHRE);
      return;
    }
    if (f[Q.route]) {
      p.toastMsg('Сухой вал уже отмечен. За западной калиткой путь обратно на кордон.', JADE);
    } else if (!f[Q.bridge] || !f[Q.reeds]) {
      p.toastMsg('На карте пока не хватает наблюдений с вышки.', OCHRE);
    } else if (this.part !== 'bank') {
      p.toastMsg(this.part === 'ford' ? 'Проверь запись об опоре: мост обрывается над водой.' : 'Проверь запись о камыше: в лазу гнёзда.', OCHRE);
    } else {
      f[Q.route] = 1;
      p.autosave();
      sound.sfx('lever');
      p.toastMsg('Сухой вал отмечен. Западный проход открыт; отнеси карту Арзу.', JADE);
    }
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    const done = !!f[Q.route];
    if(this.part==='trail'&&expedition&&!atlas&&!p.rush&&isAuthoredTugaiSwamp(p.def)&&
      this.x===TUGAI_SWAMP_LAYOUT.trail[0]*TILE&&this.y===TUGAI_SWAMP_LAYOUT.trail[1]*TILE){
      if(!swampSurveyRecorded(f))return;
      paintSwampRecap(ctx,x,y);
      const hero=p.player,mode=routeGuidanceMode(p.save.routeGuidance);
      if(mode!=='explore'&&hero.onGround&&!hero.inWater&&this.near(p)&&Math.abs(hero.bottom-this.y-TILE)<2){
        promptLabel(p,x+8,y-40,guidanceLocale(p.game.settings.lang,SWAMP_SURVEY_RECAP),null);
      }
      return;
    }
    if (this.part === 'arzu') {
      const sprite = npcSprite(this.id, NPCS.arzu!.face);
      const newArzu=expedition&&!atlas&&p.def&&isAuthoredTugaiCamp(p.def);
      if(newArzu)renderRangerBoard(ctx,x,y,f);
      else {
        ctx.fillStyle = '#514240';
        ctx.fillRect(x + 17, y - 29, 37, 39);
        ctx.fillRect(x + 18, y + 7, 4, 9);
        ctx.fillRect(x + 48, y + 7, 4, 9);
        ctx.fillStyle = '#d2b28a';
        ctx.fillRect(x + 20, y - 25, 31, 27);
        ctx.strokeStyle = '#75a28d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 27, y - 24);
        ctx.lineTo(x + 40, y - 12);
        ctx.lineTo(x + 33, y);
        ctx.stroke();
        if (f[Q.quest] === 2) {
          ctx.strokeStyle = '#3b6b4e';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 49, y - 22);
          ctx.lineTo(x + 43, y - 14);
          ctx.lineTo(x + 48, y - 5);
          ctx.stroke();
          drawText(ctx, 'СУХОЙ ВАЛ', x + 36, y + 4, { align: 'center', color: JADE, shadow: null });
        } else {
          ctx.fillStyle = '#eee1bb';
          ctx.fillRect(x + 39, y - 21, 9, 14);
        }
      }
      ctx.save();
      ctx.translate(x + 8, y + 16);
      if (p.player.cx < this.cx) ctx.scale(-1, 1);
      ctx.drawImage(npcDetailFrame(this.id, NPCS.arzu!.face, sprite, 0), -NPC_CX, -NPC_FY, NPC_W, NPC_H);
      ctx.restore();
      if (this.near(p)&&(!newArzu||tugaiCampArzuStanding(p.player))) prompt(p, x + 7, y - 39, 'Арзу');
      return;
    }
    if(expedition&&!atlas&&!p.rush&&isAuthoredSurveyFork(p.def)&&
      (this.part==='ford'||this.part==='brush'||this.part==='bank')){
      const part=this.part,[tx,ty]=SURVEY_FORK_LAYOUT[part];
      if(this.x!==tx*TILE||this.y!==ty*TILE)return;
      paintForkMarker(ctx,x,y,part,part==='bank'&&(f[Q.route]??0)>0);
      if(this.near(p)&&surveyForkStanding(part,p.player))
        prompt(p,x+8,y-33,guidanceLocale(p.game.settings.lang,SURVEY_FORK_WORDS[part]));
      return;
    }
    if (this.part === 'trail' && !done) return;
    const observation = this.part === 'bridge' || this.part === 'reeds';
    if (observation) {
      renderSight(ctx, x, y, this.part === 'bridge', !!f[Q[this.part]], p.time);
      const newSights=expedition&&!atlas&&p.def&&isAuthoredSurveyLookout(p.def);
      if(this.near(p)&&(!newSights||surveyLookoutStanding(this.part,p.player)))
        prompt(p,x+8,y-64,newSights?sightlineText(p,this.part==='bridge'?'bridgeLabel':'reedsLabel'):LABELS[this.part]);
      return;
    }
    const marked = this.part === 'trail' || (this.part === 'bank' && done);
    const px: Px = (ink, ax, ay, w, h) => {
      ctx.fillStyle = ink;
      ctx.fillRect(ax, ay, w, h);
    };
    px('#443636', x + 5, y - 9, 6, 25);
    px('#8f7054', x + 6, y - 8, 1, 23);
    const ink = marked ? JADE : '#d7b385';
    // У каждой метки своя резьба; после выбора только у вала появляется новая стрелка.
    for (let row = 0; row < 19; row++) {
      const trim = row < 4 ? 4 - row : row > 15 ? row - 15 : 0;
      px('#3b3235', x - 9 + trim, y - 24 + row, 34 - trim * 2, 1);
      px(marked ? '#426151' : BARK, x - 8 + trim, y - 23 + row, 32 - trim * 2, 1);
    }
    px('#a48467', x - 7, y - 19, 30, 1);
    px('#9a775d', x - 7, y - 13, 30, 1);
    if (this.part === 'ford') {
      px(ink, x - 1, y - 18, 7, 1);
      px(ink, x + 12, y - 18, 7, 1);
      px(ink, x + 1, y - 17, 1, 5);
      px(ink, x + 16, y - 17, 1, 5);
      px('#8aab96', x + 4, y - 12, 11, 1);
    } else if (this.part === 'brush') {
      for (let i = 0; i < 5; i++) {
        px(ink, x - 1 + i * 4, y - 21 + (i % 3), 1, 9 - i % 3);
        px(ink, x + i * 4, y - 19 + (i % 3), 2, 1);
      }
    } else if (marked) {
      const d = this.part === 'trail' ? 1 : -1;
      px(ink, x - 1, y - 16, 18, 2);
      for (let i = 0; i < 4; i++) px(ink, x + 8 + d * (8 - i), y - 16 - i, 2, 2 + i * 2);
    } else {
      for (let i = 0; i < 7; i++) px(ink, x - 1 + i * 3, y - 16 - (i % 3), 3, 2);
    }
    px('#c0a07a', x - 6, y - 17, 2, 2);
    px('#c0a07a', x + 21, y - 17, 2, 2);
    if (this.part !== 'trail' && this.near(p)) prompt(p, x + 8, y - 33, LABELS[this.part]);
  }
}


// Readable carved samples, not directions. A strip of field paper is added after real marking.
function paintForkMarker(c:CanvasRenderingContext2D,x:number,y:number,part:'ford'|'brush'|'bank',marked:boolean):void{
  const ink=(color:string,dx:number,dy:number,w:number,h:number)=>{
    c.fillStyle=color;c.fillRect(x+dx,y+dy,w,h);
  };
  ink('#413832',5,-7,7,23);ink('#73644c',6,-7,2,21);
  ink('#514837',1,13,15,3);
  for(let row=0;row<18;row++){
    const cut=row<3?3-row:row>15?row-15:0;
    ink('#433732',-9+cut,-23+row,34-cut*2,1);
    ink(row%5===2?'#765c45':'#6b5543',-8+cut,-22+row,32-cut*2,1);
  }
  ink('#9a7e59',-6,-19,2,2);ink('#9a7e59',20,-12,2,2);
  if(part==='ford'){
    ink('#ceb68e',-2,-17,7,2);ink('#ceb68e',11,-17,8,2);
    ink('#aa8c69',0,-15,2,5);ink('#aa8c69',16,-15,2,5);
    ink('#90a294',4,-10,10,1);
  }else if(part==='brush'){
    for(let i=0;i<4;i++){
      ink('#a9ab76',i*4,-17+(i%2),1,7-i%2);
      ink('#c0a077',i*4+1,-18+(i%2),2,2);
    }
  }else{
    for(const [dx,dy,w] of [[-1,-11,7],[4,-13,7],[9,-15,8],[15,-16,4]] as const)ink('#c7b58c',dx,dy,w,2);
    if(marked){
      ink('#b5b58f',12,-22,8,7);ink('#76947d',13,-19,6,1);ink('#76947d',14,-17,4,1);
    }
  }
}

/** A piece of Arzu’s field notation, not a route arrow or a new quest prompt. */
function paintSwampRecap(c:CanvasRenderingContext2D,x:number,y:number):void {
  const ink=(color:string,dx:number,dy:number,w:number,h:number)=>{
    c.fillStyle=color;c.fillRect(x+dx,y+dy,w,h);
  };
  ink('#413632',4,-5,7,21);ink('#857051',5,-3,2,17);
  ink('#5f4d3c',1,13,14,3);
  for(let i=0;i<15;i++){
    const cut=i<2?2-i:i>12?i-12:0;
    ink('#3f342f',-10+cut,-20+i,36-cut*2,1);
    ink(i%5===2?'#80684f':'#6b5746',-9+cut,-19+i,34-cut*2,1);
  }
  ink('#817455',-7,-10,29,2);
  ink('#b09d70',-7,-11,28,1);
  for(const [dx,dy,h] of [[8,-16,5],[11,-16,4],[15,-17,6],[17,-15,4]] as const){
    ink('#454e38',dx,dy,1,h);
    ink('#8c885d',dx,dy-1,2,2);
  }
  ink('#a68463',-7,-17,2,2);ink('#a68463',21,-17,2,2);
}

type Px = (ink: string, x: number, y: number, w: number, h: number) => void;

function renderRangerBoard(c:CanvasRenderingContext2D,x:number,y:number,f:Record<string,number>):void{
  const px:Px=(ink,a,b,w,h)=>{c.fillStyle=ink;c.fillRect(x+a,y+b,w,h);};
  for(const post of [22,53]){
    px('#41332d',post,-27,4,43);
    px('#897052',post+1,-27,1,40);
    px('#b29465',post-1,14,6,2);
  }
  px('#5b4738',17,-30,45,4);px('#866b49',17,-30,43,1);
  for(let row=0;row<30;row++){
    const trim=row<4?4-row:row>24?Math.floor((row-24)/2):0;
    px(row%7===0?'#9a7b56':'#71573e',19+trim,-26+row,40-trim*2,1);
  }
  for(let row=0;row<22;row++){
    const left=row<3?3-row:row>18?row-18:0;
    const right=row>17?row-17:0;
    px(row%5===0?'#e6ca8f':'#d7b581',23+left,-22+row,31-left-right,1);
  }
  px('#5f574c',25,-21,2,2);px('#5f574c',51,-21,2,2);
  c.strokeStyle='#77948b';c.lineWidth=2;c.beginPath();
  c.moveTo(x+28,y-20);c.lineTo(x+35,y-16);c.lineTo(x+32,y-10);c.lineTo(x+42,y-8);c.lineTo(x+38,y-4);c.stroke();
  for(const [a,b,key] of [[39,-19,Q.bridge],[47,-12,Q.reeds]] as const){
    px('#886b52',a,b,5,4);px((f[key]??0)>0?'#a0c593':'#d8b980',a+1,b+1,3,2);
  }
  if(f[Q.quest]===2){px('#46614a',36,-5,10,2);px('#46614a',44,-7,4,2);}
  else px('#efe0ae',47,-8,5,5);
}

function renderSight(c: CanvasRenderingContext2D, x: number, y: number, bridge: boolean, seen: boolean, t: number): void {
  const px: Px = (ink, ax, ay, w, h) => {
    c.fillStyle = ink;
    c.fillRect(ax, ay, w, h);
  };
  const cx = x + 8, top = y - 40;
  if (bridge) {
    // Вид за створом: следы воды на опорах и пролом именно в середине мостка.
    for (let j = 0; j < 4; j++) {
      px('#475d52', cx - 50 + j * 5, top + 24 + j * 4, 90 - j * 9, 2);
      px('#6d8070', cx - 44 + j * 6, top + 25 + j * 4, 20 + j * 5, 1);
    }
    for (const [left, w] of [[cx - 51, 40], [cx + 16, 29]]) {
      px('#5d4b41', left, top + 11, w, 4);
      px('#b59a70', left + 1, top + 10, w - 2, 1);
      for (let j = 3; j < w; j += 7) px('#806744', left + j, top + 11, 1, 3);
      px('#695745', left + Math.floor(w / 3), top + 14, 4, 15);
    }
    px('#655249', cx - 3, top + 22, 4, 6);
    px('#c0a181', cx - 3, top + 21, 3, 1);
  } else {
    // Светлая галька отмечает именно камышовый лаз, а за ней прячется гнездо.
    const rockX = cx + 41;
    px('#939485', rockX - 5, top + 14, 13, 6);
    px('#d1ccb6', rockX - 3, top + 13, 8, 2);
    for (let i = 0; i < 19; i++) {
      const ax = cx + 25 - i * 3;
      const h = (i * 7) % 18 + 9;
      px(i % 3 === 0 ? '#8b8056' : '#657247', ax, top + 18 - h, 1, h + 3);
      if (i % 4 === 0) px('#af8d62', ax - 1, top + 17 - h, 3, 3);
    }
    px('#846746', cx - 16, top + 16, 15, 3);
    px('#a1815a', cx - 13, top + 19, 9, 1);
    for (let i = 0; i < 3; i++) px('#dbd7b9', cx - 13 + i * 4, top + 13 - (i % 2), 3, 3);
    const wing = Math.round(Math.sin(t / 9) * 3);
    px('#bfa786', cx + 7, top - 6, 2, 2);
    px('#bfa786', cx + 3, top - 6 + wing, 4, 1);
    px('#bfa786', cx + 9, top - 6 + wing, 4, 1);
  }
  for (const dir of [-1, 1]) {
    const ax = cx + dir * 26;
    px('#514039', ax - 3, top - 2, 6, 57);
    px('#9c7e58', ax - 2, top - 1, 1, 51);
    px('#b99870', ax - 3, top + 4, 6, 2);
  }
  px('#7c644d', cx - 29, top + 26, 58, 4);
  px('#ab8a63', cx - 28, top + 26, 56, 1);
  px('#a8825b', cx - 11, top + 24, 22, 2);
  px(seen ? JADE : '#aa8c60', cx - 9, top + 23, 18, 1);
}
