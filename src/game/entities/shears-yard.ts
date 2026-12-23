import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {SHEARS_SETTLED,SHEARS_TIMING as W,SHEARS_WORDS,shearsSettled} from '../../story/expedition-shears';
import {SHEARS_LAYOUT as L,isAuthoredShears} from '../../world/shears-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
import {drawSheep,WOOL} from './flock';

const center=(tx:number)=>(tx+.5)*TILE;
const floor=(L.station[1]+1)*TILE;
const destinations=[75,78,81].map(center);
const cream='#e4d0aa';
type Phase='idle'|'first'|'pause'|'moving';
function rect(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}

export class ShearsYard extends Entity{
  phase:Phase='idle';
  age=0;
  held=0;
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
  private reset(p:Play,announce:boolean):void{
    this.phase='idle';this.age=0;this.held=0;this.positions=L.flock.map(([x])=>center(x));
    if(announce)p.toastMsg(SHEARS_WORDS[p.game.settings.lang].reset,cream);
  }
  override update(p:Play):void{
    if(!this.mounted(p))return;
    if(p.hp<=0||p.deathT>0||p.respawnT>0){if(this.phase!=='idle')this.reset(p,false);return;}
    if(p.modal)return;
    const words=SHEARS_WORDS[p.game.settings.lang],up=p.input.pressed('up'),holding=p.input.down('up');
    if(shearsSettled(p.save)){
      this.positions=[...destinations];this.phase='idle';
      if(up&&this.reach(p)){p.input.consume();p.toastMsg(words.note,cream);}
      return;
    }
    if(this.phase==='moving'){
      this.positions=this.positions.map((x,i)=>Math.min(destinations[i]!,x+2.5));
      if(this.positions.every((x,i)=>x===destinations[i])){
        this.phase='idle';this.age=0;p.save.flags[SHEARS_SETTLED]=1;p.autosave();p.toastMsg(words.done,cream);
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
    const flock=done?destinations:this.positions;
    // Use the established Gissar silhouette, but never create a Sheep
    // or Lamb entity with combat, bounce or rescue effects.
    for(const [i,pos] of flock.entries())drawSheep(c,pos-cam,y,1,this.t+i*9,{
      k:1,walk:this.phase==='moving'&&pos<destinations[i]!,
      look:i===1?{...WOOL,wool:'#d1bb9b',shade:'#ac987a'}:WOOL,
    });
    if(this.reach(p)){
      if(done||this.phase==='idle')prompt(p,x,y-32,done?words.note:words.start);
      else if(this.phase==='first'&&!closed)prompt(p,x,y-32,words.ready);
    }
  }
}
