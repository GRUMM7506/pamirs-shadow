import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {promptLabel} from '../../ui/labels';
import {YARN_COPY,YARN_FLOCK,YARN_OBSERVE,yarnActive,yarnCanWatch,yarnCompleted,yarnFlockWatched,yarnJournalLinked,yarnObserve} from '../../story/expedition-yarn-quest';
import {SHEARS_SETTLED,SHEARS_TIMING as W,SHEARS_WORDS,shearsSettled} from '../../story/expedition-shears';
import {SHEARS_LAYOUT as L,isAuthoredShears} from '../../world/shears-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
import {drawSheep,WOOL} from './flock';

const center=(tx:number)=>(tx+.5)*TILE;
const floor=(L.station[1]+1)*TILE;
const destinations=[75,78,81].map(center);
const startled=destinations.map((x,i)=>x+[8,5,2][i]!);
const raised=-3,lowered=4;
const toward=(value:number,target:number,step:number)=>value<target?Math.min(target,value+step):Math.max(target,value-step);
const cream='#e4d0aa';
type Phase='idle'|'first'|'pause'|'moving';
function rect(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}

export class ShearsYard extends Entity{
  phase:Phase='idle';
  age=0;
  held=0;
  /** Authored local visual poses, not combat entities or a timer. */
  watchPhase:'away'|'alert'|'settling'|'seen'='away';
  heads=[0,0,0];
  flockWalk=[false,false,false];
  private initializedSettled=false;
  positions=L.flock.map(([x])=>center(x));
  constructor(){super();this.x=center(L.station[0]);this.y=floor;}
  private mounted(p:Play):boolean{
    if(!isAuthoredShears(p.def))return false;
    const [l,y]=L.station;
    for(let x=l;x<=81;x++)
      if(p.map.get(x,y)!==T.EMPTY||p.map.get(x,y+1)!==T.SOLID)return false;
    return true;
  }
  private reach(p:Play):boolean{
    const q=p.player;return q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===floor&&
      Math.abs(q.cx-this.x)<=22&&Math.abs(q.body.vx)<=.72;
  }
  private atRail(p:Play):boolean{
    const q=p.player,[x,y]=YARN_OBSERVE.stand;
    return q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===floor&&
      p.map.get(x,y)===T.EMPTY&&p.map.get(x,y+1)===T.SOLID&&
      Math.abs(q.cx-center(x))<=18&&Math.abs(q.body.vx)<=.45;
  }
  private resetWatch():void{
    this.watchPhase='away';this.heads=[0,0,0];this.flockWalk=[false,false,false];
  }
  private flockToward(target:readonly number[],head:number,visible:readonly boolean[]=[true,true,true]):boolean{
    // Gissar bodies and head poses drive observation directly. The support stays fixed.
    this.flockWalk=this.positions.map((x,i)=>visible[i]===true&&x!==target[i]);
    this.positions=this.positions.map((x,i)=>visible[i]?toward(x,target[i]!,[.5,.375,.25][i]!):x);
    this.heads=this.heads.map((h,i)=>visible[i]?toward(h,head,(head===raised?[.5,.4,.35]:[.25,.2,.175])[i]!):h);
    return this.positions.every((x,i)=>x===target[i])&&this.heads.every(h=>h===head);
  }
  private flockView(p:Play):boolean[]{
    // React first with the nearest visible animal, then its neighbours as the
    // player follows the far fence. Both its current and startled silhouettes fit.
    const c=p.cam;
    return this.positions.map((x,i)=>floor-18>=c.y&&floor<=c.y+c.viewH&&
      Math.min(destinations[i]!,x)-14>=c.x&&Math.max(startled[i]!,x)+14<=c.x+c.viewW);
  }
  private watchFlock(p:Play,up:boolean):void{
    if(!yarnCanWatch(p.save)){
      this.positions=[...destinations];
      this.resetWatch();
      if(yarnFlockWatched(p.save)&&yarnJournalLinked()){
        this.heads=[lowered,lowered,lowered];this.watchPhase='seen';
      }
      return;
    }
    const q=p.player,[start,end]=YARN_OBSERVE.approach;
    const nearby=q.cx>=center(start)&&q.cx<=center(end)&&Math.abs(q.bottom-floor)<TILE*3;
    const visible=this.flockView(p),allVisible=visible.every(Boolean);
    if(!nearby||!visible.some(Boolean)){
      this.watchPhase='away';
      this.flockToward(destinations,lowered);
      return;
    }
    const quiet=allVisible&&this.atRail(p)&&!(['left','right','jump','dash','attack','cast','down'] as const).some(a=>p.input.down(a));
    if(this.watchPhase==='away'||!quiet)this.watchPhase='alert';
    if(this.watchPhase==='alert'){
      // Even a cautious arrival draws the sheep's gaze; running/attacking arrests settling.
      if(this.flockToward(startled,raised,visible)&&quiet)this.watchPhase='settling';
    }else if(this.watchPhase==='settling'&&quiet&&this.flockToward(destinations,lowered)){
      if(yarnObserve(p.save)){
        this.watchPhase='seen';
        if(!p.disposablePreview&&p.slot>=0)p.autosave();
        p.toastMsg(YARN_COPY[p.game.settings.lang].watched,cream);
        return;
      }
    }
    // An optional comment only, not an interaction gate or a reset.
    if(up&&this.atRail(p)){p.input.consume();p.toastMsg(YARN_COPY[p.game.settings.lang].early,cream);}
  }
  private reset(p:Play,announce:boolean):void{
    this.phase='idle';this.age=0;this.held=0;this.positions=L.flock.map(([x])=>center(x));
    if(announce)p.toastMsg(SHEARS_WORDS[p.game.settings.lang].reset,cream);
  }
  override update(p:Play):void{
    if(!this.mounted(p)){this.resetWatch();return;}
    if(p.hp<=0||p.deathT>0||p.respawnT>0){if(this.phase!=='idle')this.reset(p,false);this.resetWatch();return;}
    if(p.modal){this.watchPhase='away';return;}
    const words=SHEARS_WORDS[p.game.settings.lang],up=p.input.pressed('up'),holding=p.input.down('up');
    if(shearsSettled(p.save)){
      this.phase='idle';
      if(!this.initializedSettled){this.positions=[...destinations];this.initializedSettled=true;}
      if(up&&this.reach(p)){p.input.consume();p.toastMsg(!p.rush&&yarnCanWatch(p.save)?YARN_COPY[p.game.settings.lang].follow:words.note,cream);}
      if(p.rush){this.positions=[...destinations];this.resetWatch();}
      else this.watchFlock(p,up);
      return;
    }
    this.initializedSettled=false;this.resetWatch();
    if(this.phase==='moving'){
      this.positions=this.positions.map((x,i)=>Math.min(destinations[i]!,x+2.5));
      if(this.positions.every((x,i)=>x===destinations[i])){
        this.phase='idle';this.age=0;
        if(!p.rush&&yarnActive(p.save))Reflect.deleteProperty(p.save.flags,YARN_FLOCK);
        p.save.flags[SHEARS_SETTLED]=1;p.autosave();
        p.toastMsg(words.done,cream);
      }
      return;
    }
    if(this.phase==='idle'){
      if(up&&this.reach(p)){
        p.input.consume();this.phase='first';this.age=0;this.held=1;
        sound.sfx('clink',.7,.9);p.toastMsg(words.first,cream);
      }
      return;
    }
    this.age++;
    this.held=holding?this.held+1:0;
    if(!this.reach(p)||this.held>W.hold){if(up)p.input.consume();this.reset(p,true);return;}
    if(this.phase==='first'){
      if(up){
        p.input.consume();
        if(this.age<W.early||this.age>W.late){this.reset(p,true);return;}
        this.phase='pause';this.age=0;this.held=1;
        sound.sfx('clink',.7,1.1);p.toastMsg(words.second,cream);
      }else if(this.age>W.late)this.reset(p,true);
    }else if(up){p.input.consume();this.reset(p,true);}
    else if(this.age>=W.pause){this.phase='moving';this.age=0;}
  }
  /** Small rear awning tied into two existing fence posts; no collision or new route. */
  private shelter(c:CanvasRenderingContext2D,p:Play,cam:number,y:number):void{
    const f=L.station[1]+1;
    for(let tx=76;tx<=82;tx++)for(let ty=f-3;ty<f;ty++)if(p.map.get(tx,ty)!==T.EMPTY)return;
    const a=center(76)-cam,b=center(82)-cam;
    for(const x of [a,b]){
      rect(c,'#443d35',x-2,y-47,4,12);
      rect(c,'#a68766',x-1,y-46,1,10);
      rect(c,'#d0ac7b',x-2,y-41,4,2);
    }
    for(let i=0;i<24;i++){
      const x=a+i*4,sy=y-44+Math.round(4*Math.sin(i*Math.PI/23));
      rect(c,'#574731',x,sy-2,5,7);
      rect(c,i%4<2?'#bf956d':'#a98061',x,sy-1,5,4);
      rect(c,'#e4c193',x,sy+2,2,1);rect(c,'#e4c193',x+2,sy+1,2,1);
    }
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.mounted(p))return;
    const done=shearsSettled(p.save),words=SHEARS_WORDS[p.game.settings.lang];
    const closed=this.phase==='first'&&this.age<W.early||this.phase==='pause';
    rect(c,'#503f35',x-15,y-14,30,5);rect(c,'#76604c',x-12,y-9,4,9);rect(c,'#76604c',x+8,y-9,4,9);
    rect(c,'#b69a78',x-12,y-15,24,2);
    const jawY=closed?-21:-27;
    rect(c,'#b5b1a3',x,y+jawY,14,3);rect(c,'#74655e',x-2,y-21,14,3);
    rect(c,'#51403a',x-8,y-23,8,5);rect(c,'#e3bd7d',x-3,y-22,3,2);
    if(this.phase==='pause')rect(c,'#a66c55',x-10,y-13,20,8);
    const cam=this.x-x;
    if(done&&!p.rush&&yarnJournalLinked()&&yarnCompleted(p.save))this.shelter(c,p,cam,y);
    const behaving=done&&!p.rush&&yarnJournalLinked()&&(yarnActive(p.save)||yarnCompleted(p.save));
    const flock=done&&!this.initializedSettled?destinations:this.positions;
    // Use the established Gissar silhouette, but never create a Sheep
    // or Lamb entity with combat, bounce or rescue effects.
    for(const [i,pos] of flock.entries())drawSheep(c,pos-cam,y,1,this.t+i*9,{
      k:1,walk:behaving?this.flockWalk[i]:this.phase==='moving'&&pos<destinations[i]!,
      head:behaving?this.heads[i]:0,
      look:i===1?{...WOOL,wool:'#d1bb9b',shade:'#ac987a'}:WOOL,
    });
    if(done&&!p.rush&&yarnCanWatch(p.save)&&this.atRail(p)){
      const copy=YARN_COPY[p.game.settings.lang];
      promptLabel(p,center(YARN_OBSERVE.stand[0])-cam,y-31,this.watchPhase==='settling'?copy.settling:copy.watch,null);
    }
    if(this.reach(p)){
      if(done||this.phase==='idle')prompt(p,x,y-32,done?words.note:words.start);
      else if(this.phase==='first'&&!closed)prompt(p,x,y-32,words.ready);
    }
  }
}
