import {UI_W} from '../config';
import type {Play} from '../game/play';
import type {Lang} from '../game/settings';
import {drawText,wrapText} from '../gfx/font';
import {CUT_PLAY_TICKS,CUT_WORDS,cutHasEarlyStep} from '../story/expedition-under-cut';
import {cutEvidenceRail} from '../gfx/under-cut-recordings';
import {navigate} from './frame';
import {drawPanel,drawScrim,drawHints,menuItem} from './kit';
import {okOrBack,type Modal} from './modal';
import {lastTap} from './taps';

const WORDS={
  ru:{title:'Монтажный стол',question:'В какой записи след появился раньше героя?',take:'Плёнка',exit:'Отложить плёнки',
    hero:'Силуэт',step:'Следы',hint:'Дорожки читаются слева направо.',
    help:'Сравни первый след с началом полосы силуэта.',select:'Выбрать',back:'Назад'},
  tg:{title:'Мизи монтаж',question:'Дар кадом навор из пеш аз қаҳрамон пайдо шуд?',take:'Навор',exit:'Наворҳоро гузоштан',
    hero:'Симо',step:'Изҳо',hint:'Хатҳоро аз чап ба рост бихон.',
    help:'Изи аввалро бо оғози хати симо муқоиса кун.',select:'Интихоб',back:'Бозгашт'},
  en:{title:'Editing table',question:'Which recording has a step before the hero appears?',take:'Reel',exit:'Put down the films',
    hero:'Silhouette',step:'Footsteps',hint:'Read both tracks from left to right.',
    help:'Compare the first step with the start of the silhouette stripe.',select:'Choose',back:'Back'},
} as const satisfies Record<Lang,Record<string,string>>;
export const CUT_COMPARE_WORDS=WORDS;

// The entity, not this window, verifies the three completed physical
// showings and the console stance again. No save or route flag lives here.
export class UnderCutCompare implements Modal{
  done=false;
  readonly quietHud=true;
  selected=0;
  feedback='';
  constructor(private readonly lang:Lang,private readonly valid:()=>boolean,
    private readonly finish:(index:number|null)=>void){}
  private close(index:number|null):void{
    if(this.done)return;
    this.done=true;
    this.finish(index);
  }
  update(p:Play):void{
    if(!this.valid()){this.close(null);return;}
    const input=p.input,action=okOrBack(input,true);
    if(action==='back'){input.consume();this.close(null);return;}
    const next=navigate(this.selected,4,input.pressed('up'),input.pressed('down'));
    // Evidence from a rejected reel belongs only to that reel. Navigation
    // (including touchscreen-generated arrows) must not carry it to another.
    if(next!==this.selected){this.selected=next;this.feedback='';}
    if(action!=='ok')return;
    input.consume();
    if(this.selected===3){this.close(null);return;}
    if(cutHasEarlyStep(this.selected)){this.close(this.selected);return;}
    // This reports only a property of the chosen reel, not the answer.
    this.feedback=CUT_WORDS[this.lang].wrong;
  }
  render(c:CanvasRenderingContext2D,p:Play):void{
    drawScrim(c,.86);
    const w=WORDS[this.lang],margin=40,width=UI_W-80;
    drawPanel(c,20,12,UI_W-40,246,{title:w.title});
    const lines=(text:string,y:number,color='#e7d3b4')=>wrapText(text,width).forEach((line,i)=>
      drawText(c,line,margin,y+i*11,{color}));
    lines(w.question,30,'#f6e8cd');
    // Legends use the same two shapes in every reel: a continuous stripe
    // for presence, and the paired, separated tread marks for footfalls.
    c.fillStyle='#c8afbf';c.fillRect(margin,48,18,3);
    drawText(c,w.hero,margin+24,44,{color:'#e8d9d5'});
    c.fillStyle='#ecc9a8';c.fillRect(232,47,3,3);c.fillRect(237,49,3,3);
    drawText(c,w.step,246,44,{color:'#e8d9d5'});
    const x=margin+14,railL=138,railR=420;
    drawText(c,'0',railL,58,{color:'#c5b1c2'});
    drawText(c,String(CUT_PLAY_TICKS),railR,58,{color:'#c5b1c2',align:'right'});
    for(let i=0;i<4;i++){
      const y=i===3?190:74+36*i;
      menuItem(c,i===3?w.exit:w.take+' '+String(i+1),x,y,this.selected===i,
        {barW:width,twoStep:false,key:'under-cut-compare'});
      const target=lastTap();
      if(target)Object.assign(target,{x0:margin,x1:margin+width,y0:y-5,y1:y+(i===3?17:31),preciseY:true});
      if(i!==3)cutEvidenceRail(c,railL,railR,y+2,i,CUT_PLAY_TICKS);
    }
    // The question and labelled evidence tracks are always visible.
    // Route help is opt-in, not an extra answer printed on opening the table.
    if(this.feedback)lines(this.feedback,212);
    drawHints(c,p.input,[['confirm',w.select],['back',w.back]],242);
  }
}
