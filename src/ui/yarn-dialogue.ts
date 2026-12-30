import {UI_W} from '../config';
import type {Play} from '../game/play';
import type {Lang} from '../game/settings';
import {DialogModal,type Line} from './dialog';
import {drawScrim,drawPanel,menuItem,drawHints} from './kit';
import {navigate} from './frame';
import {lastTap} from './taps';
import {okOrBack,type Modal} from './modal';
import {YARN_COPY} from '../story/expedition-yarn-quest';

interface ErrandOption{
  label:string;
  closing?:Line;
  commit?:(p:Play)=>void;
}
interface ErrandScript{
  title:string;
  confirm:string;
  back:string;
  speech:readonly Line[];
  choices:readonly ErrandOption[];
}
/** Choice-driven conversation. Nothing durable happens until the separate final line. */
class ErrandDialogue implements Modal{
  done=false;
  readonly quietHud=true;
  private inner:DialogModal|null=null;
  private phase:'intro'|'choice'|'closing'='intro';
  private selected=0;
  private age=0;
  get tapAdvance(){return this.phase!=='choice';}
  constructor(private readonly script:ErrandScript){
    this.inner=new DialogModal([...script.speech],()=>{this.phase='choice';this.inner=null;this.age=0;});
  }
  update(p:Play):void{
    const input=p.input;
    if(input.pressed('back')||input.pressed('pause')){this.done=true;input.consume();return;}
    if(this.phase!=='choice'){this.inner?.update(p);return;}
    if(++this.age<8)return;
    this.selected=navigate(this.selected,this.script.choices.length,input.pressed('up'),input.pressed('down'));
    if(okOrBack(input,true)!=='ok')return;
    input.consume();
    const next=this.script.choices[this.selected]!;
    if(!next.closing){this.done=true;next.commit?.(p);return;}
    this.phase='closing';
    this.inner=new DialogModal([next.closing],pl=>{this.done=true;next.commit?.(pl);});
  }
  render(ctx:CanvasRenderingContext2D,p:Play):void{
    if(this.phase!=='choice'){this.inner?.render(ctx,p);return;}
    const {title,confirm,back,choices}=this.script;
    drawScrim(ctx,.78);
    drawPanel(ctx,32,67,UI_W-64,132,{title});
    choices.forEach(({label},i)=>{
      const y=100+i*27;menuItem(ctx,label,54,y,i===this.selected,{barW:UI_W-108});
      // Keep the visible row as the touch target, not just the translated text.
      const hit=lastTap();if(hit){hit.x0=40;hit.x1=UI_W-68;hit.y0=y-8;hit.y1=y+16;hit.preciseY=true;}
    });
    drawHints(ctx,p.input,[['confirm',confirm],['back',back]]);
  }
}

export class YarnDialogue extends ErrandDialogue{
  constructor(lang:Lang,kind:'offer'|'report',complete:(p:Play)=>void){
    const w=YARN_COPY[lang];
    const line=(who:'umed'|'hero',text:string):Line=>({who,text,speakerName:w[who]});
    const speech=kind==='offer'?w.offer.map(text=>line('umed',text)):
      [line('hero',w.reportLines[0]),line('umed',w.reportLines[1])];
    const choices=[{
      label:kind==='offer'?w.accept:w.report,
      closing:kind==='offer'?line('hero',w.acceptLine):line('umed',w.closing),
      commit:complete,
    },{label:w.later}];
    super({title:w.title,confirm:w.confirm,back:w.back,speech,choices});
  }
}
