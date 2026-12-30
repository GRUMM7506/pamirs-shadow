import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {fillKeys} from '../../engine/input';
import {CLAY_IMPRINT,CLAY_WORDS,clayImprintKnown} from '../../story/expedition-clay';
import {promptLabel} from '../../ui/labels';
import {Entity} from '../entity';
import type {Play} from '../play';
import {routeGuidanceMode} from '../route-guidance';
import {prompt} from './items';

export const CLAY_EXPOSURE=28;
const ALIGNED=2;
const RED='#965647', LIGHT='#e4b889', TAN='#b77c61', SHADOW='#573836';

function paint(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}

export class ClayMatrix extends Entity {
  detent=0;
  warm=0;
  private seenLightAt=-Infinity;
  private readonly base:number;

  constructor(tx:number,ty:number){
    super();this.w=24;this.h=24;
    this.base=(ty+1)*TILE;
    this.x=(tx+.5)*TILE-this.w/2;this.y=this.base-this.h;
  }

  private rayClear(p:Play):boolean{
    const q=p.player,tx=this.cx,ty=this.base-20;
    const dx=tx-q.cx,dy=ty-q.cy;
    const samples=Math.max(1,Math.ceil(Math.hypot(dx,dy)));
    for(let i=0;i<=samples;i++){
      const f=i/samples;
      if(p.map.solidRect(q.cx+dx*f,q.cy+dy*f,1,1))return false;
    }
    return true;
  }

  private near(p:Play):boolean{
    const q=p.player;
    return q.state==='normal'&&q.onGround&&q.body.onGround(p.map)&&!q.inWater&&!q.wading&&
      q.bottom===this.base&&Math.abs(q.cx-this.cx)<=31&&this.rayClear(p);
  }

  private reset():void{this.warm=0;this.seenLightAt=-Infinity;}

  override update(p:Play):void{
    if(clayImprintKnown(p.save)){this.warm=CLAY_EXPOSURE;return;}
    if(p.modal||p.deathT>0||p.respawnT>0||!this.near(p)){this.reset();return;}
    if(p.input.pressed('up')){
      p.input.consume();
      this.detent=(this.detent+1)%3;this.reset();
      sound.sfx('clink',.58,.68+.18*this.detent);
      return;
    }
    if(this.detent!==ALIGNED||!p.has('light')||!p.input.down('light')||!p.lighting||p.light<=0){this.reset();return;}
    if(this.seenLightAt===p.time)return;
    if(this.seenLightAt!==p.time-1)this.warm=0;
    this.seenLightAt=p.time;
    if(++this.warm<CLAY_EXPOSURE)return;
    p.save.flags[CLAY_IMPRINT]=1;
    p.autosave();
    p.toastMsg(CLAY_WORDS[p.game.settings.lang].done,LIGHT);
    sound.sfx('lamp',.68,.89);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const cx=x+this.w/2, fy=y+this.h, cy=fy-19;
    const done=clayImprintKnown(p.save),angle=done?ALIGNED:this.detent;
    paint(c,SHADOW,cx-8,fy-3,16,3);
    paint(c,'#744b3d',cx-4,fy-12,8,9);
    paint(c,'#4e3638',cx-12,cy-6,24,13);
    paint(c,RED,cx-11,cy-7,22,11);
    paint(c,TAN,cx-8,cy-7,16,2);
    paint(c,'#b87059',cx-8,cy+3,16,1);
    // Real hand-made notch; three legible seam positions, not a solution arrow.
    const lines=[[[0,-6],[1,-5],[2,-4],[3,-3]],[[7,-3],[6,-2],[5,-1],[4,0]],[[-1,0],[-2,1],[-3,1],[-4,2]]] as const;
    for(const [dx,dy] of lines[angle]!)paint(c,SHADOW,cx+dx,cy+dy,2,1);
    paint(c,'#d0a083',cx-13,cy+1,2,2);
    if(done){
      for(const side of [-1,1]){
        paint(c,LIGHT,cx+side*3-1,cy-1,3,3);
        for(let i=0;i<4;i++)paint(c,LIGHT,cx+side*(4+i),cy-2-(i===1||i===2?2:1),1,3);
        paint(c,TAN,cx+side*3-1,cy+2,3,1);
      }
    }else if(this.warm>0){
      paint(c,LIGHT,cx-10,cy+5,Math.ceil(20*this.warm/CLAY_EXPOSURE),1);
    }
    if(!this.near(p)||p.modal)return;
    const words=CLAY_WORDS[p.game.settings.lang];
    if(done)promptLabel(p,cx,cy-12,words.inspect,null);
    else if(angle===ALIGNED&&p.has('light')&&routeGuidanceMode(p.save.routeGuidance)!=='explore')
      promptLabel(p,cx,cy-12,fillKeys(words.heat,p.input),null);
    else prompt(p,cx,cy-12,words.turn);
  }
}
