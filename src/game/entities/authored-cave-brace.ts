import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import type { Solid } from '../../engine/tilemap';
import { promptLabel } from '../../ui/labels';
import { CAVE_BRACE as FLAG } from '../../world/cave-brace';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';
import { routeGuidanceMode } from '../route-guidance';

const COPY = {
  ru: {
    wedge:'На клине следы ударов', marks:'Прочитать зарубки',
    released:'Клин выбит. Решётка закрывается, доски сходятся.',
    note:'«Я перепрыгнул. Не жди». Ниже: «Я дождалась, чтоб и ты мог вернуться».',
  },
  tg: {
    wedge:'Дар фона изи зарба ҳаст', marks:'Нишонаҳоро хондан',
    released:'Фона баромад. Панҷара баста мешавад, тахтаҳо ба ҳам меоянд.',
    note:'«Ҷаҳида гузаштам. Интизор нашав». Поёнтар: «Ман интизор шудам, то ту ҳам баргашта тавонӣ».',
  },
  en: {
    wedge:'Strike marks on the wedge', marks:'Read the notches',
    released:'The wedge is out. The grate closes as the planks slide together.',
    note:'“I jumped across. Don’t wait.” Below: “I waited so you could get back too.”',
  },
} as const;

const RIM = '#d6ad73';
const SETTLED = '#aed9bb';

function px(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void {
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),w,h);
}

/** The striking face is at body height on the dry bank, not inside the gap. */
export class AuthoredCaveChock extends Entity {
  constructor(tx:number,ty:number) {
    super();
    this.x=tx*TILE;
    this.y=ty*TILE;
    this.hittable=true;
  }

  private beside(p:Play):boolean {
    const hero=p.player;
    if (p.modal || hero.state!=='normal' || !hero.onGround || hero.inWater ||
        Math.abs(hero.bottom-(this.y+TILE))>3 || Math.abs(hero.cx-this.cx)>TILE*1.9) return false;
    const dx=this.cx-hero.cx, dy=this.cy-hero.cy;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)));
    for(let i=1;i<=steps;i++) if(p.map.solidRect(hero.cx+dx*i/steps,hero.cy+dy*i/steps,1,1))return false;
    return true;
  }

  override onHit(p:Play,_dmg:number,dir:number,kind:HitKind):boolean {
    if(p.save.flags[FLAG] || kind!=='melee' || dir===0 || !this.beside(p)) return false;
    p.save.flags[FLAG]=1;
    sound.sfx('lever',0.8);
    p.ring(this.cx,this.cy,22,SETTLED,12);
    p.toastMsg(COPY[p.game.settings.lang].released,SETTLED);
    p.autosave();
    return true;
  }

  override update(p:Play):void {
    if(!p.save.flags[FLAG] || !this.beside(p) || !p.input.pressed('up')) return;
    p.input.consume();
    p.toastMsg(COPY[p.game.settings.lang].note,SETTLED);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const done=!!p.save.flags[FLAG];
    // Two stone feet, copper strap and a sacrificial wooden wedge under the drawbar.
    for (const a of [0,12]) {
      px(c,'#292832',x+a,y+5,4,11);px(c,'#846b58',x+a+1,y+5,2,10);
      px(c,'#503d3c',x+a-1,y+14,6,2);
    }
    px(c,'#393647',x-2,y+4,20,5);px(c,RIM,x-2,y+4,20,1);
    px(c,'#7a5c4e',x+2,y+7,12,2);
    px(c,done?SETTLED:'#cf8261',x+6,y+7,4,2);
    if(!done) {
      px(c,'#6c3b36',x+3,y+9,11,6);px(c,'#d09162',x+2,y+9,12,2);
      px(c,'#f6cd91',x+2,y+10,3,2);px(c,'#8f533c',x+9,y+11,3,2);
      px(c,'#f6cd91',x+5,y+12,2,1);
    } else if(done) {
      px(c,'#745243',x+5,y+14,6,2);px(c,RIM,x+6,y+14,3,1);
      px(c,'#e0b586',x+12,y+6,1,2);px(c,'#e0b586',x+14,y+6,1,2);
    }
    if(!this.beside(p)) return;
    const copy=COPY[p.game.settings.lang];
    if(done) promptLabel(p,x+8,y-15,copy.marks,p.game.input.device==='touch'?null:'↑',1,true);
    else if(routeGuidanceMode(p.save.routeGuidance)!=='explore')
      promptLabel(p,x+8,y-15,copy.wedge,null);
  }
}

export type CaveRockMouth = Readonly<{x:number;y:number;width:number}>;

export class AuthoredCaveDeck extends Entity {
  private ticks:number;
  private readonly deck:Solid;

  constructor(p:Play,tx:number,ty:number,width:number,private readonly rocks:CaveRockMouth) {
    super();
    this.x=tx*TILE;this.y=ty*TILE;this.w=width*TILE;this.h=5;
    this.ticks=p.save.flags[FLAG]?16:0;
    this.deck={ x:this.x,y:this.y,w:this.w,h:this.h,active:this.ticks===16,oneWay:true,dx:0,dy:0 };
    p.map.solids.push(this.deck);
  }

  override update(p:Play):void {
    if(p.save.flags[FLAG]&&this.ticks<16)this.ticks++;
    this.deck.active=this.ticks===16;
  }

  override render(c:CanvasRenderingContext2D,_p:Play,x:number,y:number):void {
    const rockX=x+(this.rocks.x*TILE-this.x), rockY=y+(this.rocks.y*TILE-this.y);
    const rockW=this.rocks.width*TILE, travel=this.ticks/16;
    // The lower seam gains collision only when its visible planks meet.
    const n=Math.max(5,Math.ceil(travel*this.w/2));
    for(const a of [x,x+this.w-n]) {
      px(c,'#2a2931',a,y,n,7);px(c,'#8b654f',a,y+1,n,4);px(c,RIM,a,y,n,1);
      for(let j=3;j<n;j+=6)px(c,'#513e43',a+j,y+2,1,4);
    }
    if(this.deck.active)px(c,SETTLED,x+this.w/2-2,y+1,4,2);
    // The falling-rock emitter is directly beneath this visible catch grille.
    px(c,'#393441',rockX-4,rockY-5,rockW+8,4);
    const panel=Math.max(4,Math.ceil(travel*rockW/2));
    for(const a of [rockX,rockX+rockW-panel]) {
      px(c,'#313943',a,rockY-2,panel,5);px(c,RIM,a,rockY-2,panel,1);
      for(let j=2;j<panel;j+=5)px(c,'#657173',a+j,rockY,1,3);
    }
    if(this.deck.active)px(c,SETTLED,rockX+rockW/2-1,rockY,2,2);
  }
}
