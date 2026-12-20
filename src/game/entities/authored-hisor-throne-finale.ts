import { TILE,UI_W as VIEW_W } from '../../config';
import { sound } from '../../audio/sound';
import { drawText,wrapText } from '../../gfx/font';
import { registerFace } from '../../gfx/portraits';
import { getRoom } from '../../world/world';
import { HISOR_GATE_ROOM } from '../../world/expedition-hisor-gate';
import { atlas,expedition } from '../../world/expedition-mode';
import { HISOR_THRONE_LAYOUT,isAuthoredHisorThrone } from '../../world/expedition-hisor-throne';
import { DialogModal,registerSpeaker } from '../../ui/dialog';
import { navigate } from '../../ui/frame';
import { drawHints,drawPanel,drawScrim,K,menuItem } from '../../ui/kit';
import { okOrBack,type Modal } from '../../ui/modal';
import { Entity } from '../entity';
import {
  HISOR_THRONE_COPY,HISOR_THRONE_HATCH,HISOR_THRONE_KHURSHED,HISOR_THRONE_LEVER,HISOR_THRONE_READY,
  canChooseHisorThroneEnding,hasHisorThroneEnding,hisorThroneDawn,hisorThroneExplanation,hisorThroneHatchPaired,hisorThroneOptions,hisorThronePostBossAccess,hisorThroneReady,
} from '../hisor-throne-ending';
import type { Play } from '../play';
import { PRICE_ENDINGS,isPriceEnding,type PriceEnding } from '../price-ending';
import { FinaleKeeper,KEEPER_FACE } from './finale-keeper';
import { prompt } from './items';

registerFace(HISOR_THRONE_KHURSHED,KEEPER_FACE);
registerSpeaker(HISOR_THRONE_KHURSHED,'Хуршед','#c9ac83',.8);

const keeperX=(HISOR_THRONE_LAYOUT.keeper.entity[0]+.5)*TILE;
const leverX=(HISOR_THRONE_LEVER[0]+.5)*TILE;
const floor=HISOR_THRONE_LAYOUT.keeper.floor*TILE;
const near=(p:Play,x:number)=>Math.abs(p.player.cx-x)<TILE*1.8 && Math.abs(p.player.bottom-floor)<1;
const grounded=(p:Play,x:number)=>near(p,x)&&p.player.onGround&&p.player.state==='normal'&&p.player.body.vy>=0;
const correctRoom=(p:Play)=>expedition&&!atlas&&isAuthoredHisorThrone(p.def);
const hatchPresent=(p:Play)=>hisorThroneHatchPaired(p.def,getRoom(HISOR_GATE_ROOM));
const control=(p:Play)=>correctRoom(p)&&!p.rush&&!p.lockedDoors&&!p.bossActive&&!p.bossIntro&&!p.cinematic&&
  !p.hitstop&&!p.deathT&&!p.respawnT&&!p.endingT&&!p.roomFade;

/** Only the actual confirmation update may call the authored Play ending branch.
 * The pending READY flag alone is not permission to roll credits. */
const endingGestures=new WeakMap<Play,PriceEnding>();
export function authoredHisorThroneEndingAuthorized(p:Play,id:PriceEnding):boolean {
  return endingGestures.get(p)===id&&control(p)&&grounded(p,keeperX)&&canChooseHisorThroneEnding(p.save,id);
}

class FreshUp {
  private armed=false;
  update(p:Play):boolean {
    if(!control(p)||p.modal){this.armed=false;return false;}
    if(!p.input.down('up')){this.armed=true;return false;}
    if(!this.armed||!p.input.pressed('up'))return false;
    this.armed=false;
    return true;
  }
}

class HisorThroneExplanation extends DialogModal {
  constructor(p:Play){
    super(hisorThroneExplanation(p.game.settings.lang,hatchPresent(p)),current=>{
      if(!control(current)||!grounded(current,keeperX)||hasHisorThroneEnding(current.save)||
        !hisorThronePostBossAccess(current.save)||(current.save.flags[HISOR_THRONE_READY]??0)>0)return;
      current.save.flags[HISOR_THRONE_READY]=1;
      current.autosave();
      current.toastMsg(HISOR_THRONE_COPY[current.game.settings.lang].ready,'#eed8aa');
    });
  }
  override update(p:Play):void {
    if(this.done)return;
    if(p.input.pressed('pause')||p.input.pressed('back')||!control(p)||!grounded(p,keeperX)){
      p.input.consume();this.done=true;return;
    }
    super.update(p);
  }
}

class HisorThroneChoice implements Modal {
  done=false;
  selected=0;
  confirming=false;
  confirmSel=0;
  age=0;
  private released=false;
  update(p:Play):void {
    if(this.done)return;
    if(!control(p)||!grounded(p,keeperX)||hasHisorThroneEnding(p.save)||!hisorThroneReady(p.save)){
      this.done=true;return;
    }
    if(++this.age<8)return;
    const input=p.input,act=okOrBack(input,true);
    if(act==='back'){
      if(this.confirming){this.confirming=false;this.released=false;}else this.done=true;
      input.consume();return;
    }
    const confirmHeld=input.down('confirm')||input.down('jump')||input.down('attack');
    if(!confirmHeld)this.released=true;
    if(this.confirming){
      this.confirmSel=navigate(this.confirmSel,2,input.pressed('up'),input.pressed('down'));
    }else{
      const next=navigate(this.selected,PRICE_ENDINGS.length,input.pressed('up'),input.pressed('down'));
      if(next!==this.selected){this.selected=next;sound.sfx('blip',1.1,.3);}
    }
    if(act!=='ok'||!this.released)return;
    this.released=false;
    input.consume();
    if(this.confirming&&this.confirmSel===1){this.confirming=false;return;}
    const id=PRICE_ENDINGS[this.selected]!;
    if(!canChooseHisorThroneEnding(p.save,id)){
      this.confirming=false;sound.sfx('deny');return;
    }
    if(!this.confirming){
      this.confirming=true;this.confirmSel=0;this.age=0;return;
    }
    this.done=true;
    endingGestures.set(p,id);
    try{p.startEnding(id);}finally{endingGestures.delete(p);}
  }

  render(ctx:CanvasRenderingContext2D,p:Play):void {
    const lang=p.game.settings.lang,copy=HISOR_THRONE_COPY[lang],options=hisorThroneOptions(lang);
    const id=PRICE_ENDINGS[this.selected]!,option=options[id],status=hisorThroneDawn(p.save);
    drawScrim(ctx,.9);
    drawPanel(ctx,24,20,VIEW_W-48,220,{title:this.confirming?option.action+'?':copy.title});
    if(!this.confirming){
      for(const [i,key] of PRICE_ENDINGS.entries()){
        menuItem(ctx,options[key].action,47,57+i*24,i===this.selected,{
          barW:VIEW_W-94,disabled:!canChooseHisorThroneEnding(p.save,key),
        });
      }
      drawText(ctx,`${copy.song}: ${status.lines}/${status.total}    ${copy.witness}: ${status.witness?copy.present:copy.missing}`,
        47,145,{color:status.ready?'#b8dcae':'#c6b3c9'});
      const text=id==='dawn'&&!status.ready?copy.dawnLocked:option.consequence;
      wrapText(text,VIEW_W-96).forEach((line,i)=>drawText(ctx,line,47,166+i*11,{color:'#efe0cf'}));
    }else{
      wrapText(option.consequence,VIEW_W-96).forEach((line,i)=>drawText(ctx,line,47,80+i*12,{color:'#efe0cf'}));
      drawText(ctx,copy.save,47,139,{color:K.sel});
      menuItem(ctx,copy.yes,47,163,this.confirmSel===0,{barW:VIEW_W-94});
      menuItem(ctx,copy.back,47,187,this.confirmSel===1,{barW:VIEW_W-94});
    }
    drawHints(ctx,p.input,[['confirm',this.confirming?copy.confirm:copy.consider],['back',this.confirming?copy.back:copy.return]],219);
  }
}

export class AuthoredHisorThroneKeeper extends FinaleKeeper {
  private interaction=new FreshUp();
  readonly id='bobo';
  get talking():boolean {return false;}

  override update(p:Play):void {
    if(!this.interaction.update(p)||!grounded(p,keeperX)||!hisorThronePostBossAccess(p.save))return;
    if(hasHisorThroneEnding(p.save)){
      if(isPriceEnding(p.save.ending)){p.input.consume();p.replayPriceEnding();}
      return;
    }
    p.input.consume();
    p.modal=hisorThroneReady(p.save)?new HisorThroneChoice():new HisorThroneExplanation(p);
  }
  protected override voicesPending(p:Play):boolean {
    return !hasHisorThroneEnding(p.save)&&hisorThronePostBossAccess(p.save);
  }
  protected override keeperHint(p:Play):string|undefined {
    if(!control(p)||p.modal||!near(p,keeperX)||!hisorThronePostBossAccess(p.save))return;
    const copy=HISOR_THRONE_COPY[p.game.settings.lang];
    return isPriceEnding(p.save.ending)?copy.replay:hasHisorThroneEnding(p.save)?undefined:hisorThroneReady(p.save)?copy.decide:copy.talk;
  }
  override render(ctx:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    if(correctRoom(p)&&!p.bossActive&&!p.lockedDoors&&hisorThronePostBossAccess(p.save))super.render(ctx,p,x,y);
  }
  override lights(p:Play):void {
    if(correctRoom(p)&&!p.bossActive&&!p.lockedDoors&&hisorThronePostBossAccess(p.save))super.lights(p);
  }
}

/** Grounded hand lever on the protected landing; physically separate from the Keeper. */
export class AuthoredHisorThroneHatchLever extends Entity {
  private interaction=new FreshUp();
  constructor(tx:number,ty:number){super();this.x=tx*TILE;this.y=ty*TILE;}
  override update(p:Play):void {
    if(!this.interaction.update(p)||!hatchPresent(p)||!grounded(p,leverX)||(p.save.flags[HISOR_THRONE_HATCH]??0)>0)return;
    const copy=HISOR_THRONE_COPY[p.game.settings.lang];
    if(!hisorThroneReady(p.save)){
      if(hisorThronePostBossAccess(p.save)){p.input.consume();p.toastMsg(copy.needTalk,'#eed8aa');}
      return;
    }
    p.input.consume();
    p.save.flags[HISOR_THRONE_HATCH]=1;
    p.autosave();
    sound.sfx('lever');
    p.toastMsg(copy.opened,'#eed8aa');
  }
  override render(ctx:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    if(!correctRoom(p)||!hatchPresent(p))return;
    const open=(p.save.flags[HISOR_THRONE_HATCH]??0)>0;
    const handle=x+(open?16:0);
    ctx.fillStyle='#4d3034';
    ctx.fillRect(x,y+12,16,4);
    ctx.fillStyle='#937053';
    ctx.fillRect(x+2,y+12,12,1);
    ctx.strokeStyle='#a48261';
    ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(x+8,y+13);ctx.lineTo(handle,y+3);ctx.stroke();
    ctx.fillStyle=open?'#d3d797':'#f2bb72';
    ctx.fillRect(handle-2,y+1,5,4);
    if(!open&&control(p)&&!p.modal&&near(p,leverX)&&hisorThronePostBossAccess(p.save)){
      const copy=HISOR_THRONE_COPY[p.game.settings.lang];
      prompt(p,x+8,y-15,hisorThroneReady(p.save)?copy.handle:copy.needTalk);
    }
  }
}
