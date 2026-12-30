import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { T } from '../../engine/tilemap';
import { drawText } from '../../gfx/font';
import { spyNetReady } from '../../story/expedition-spy-checkpoint';
import { SPY_ALBUM,SPY_WORDS,spyAlbumKnown } from '../../story/expedition-spy';
import { drawFrame } from '../../ui/frame';
import type { Modal } from '../../ui/modal';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';
import { Gate } from './mech';

export const SPY_AIM_LIMIT=68;
export const SPY_AIM_STEP=1.15;
export const SPY_SETTLE_TICKS=10;
const SPY_TOLERANCE=3;
const CX=240, Y=23;
const PAPER='#e5d3a4', PEARL='#f0eee1', SCRATCH='#e1c09b';

type Draw=CanvasRenderingContext2D;
const rectangle=(c:Draw,color:string,x:number,y:number,w:number,h:number)=>{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
};
function mountain(c:Draw,base:number,points:number[],color:string):void{
  c.fillStyle=color;c.beginPath();c.moveTo(points[0]!,base);
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i]!,points[i+1]!);
  c.lineTo(points.at(-2)!,base);c.closePath();c.fill();
}

/** The white hull and its vertical stem are the actual movable registration
 * target; the lens scratch is a separate fixed shape over the water scene. */
function boat(c:Draw,x:number,y:number):void{
  rectangle(c,'#2d4653',x-12,y+1,24,4);
  rectangle(c,PEARL,x-13,y-1,26,2);
  rectangle(c,PEARL,x-10,y+1,21,2);
  rectangle(c,'#9ab6b4',x-8,y+3,17,1);
  rectangle(c,PEARL,x,y-17,1,15);
  rectangle(c,PEARL,x-5,y-13,4,7);
  rectangle(c,'#ccd3ce',x+2,y-11,4,6);
  rectangle(c,'#80a39f',x-15,y+8,18,1);
}

function paintedLake(c:Draw,offset:number,locked:boolean):void {
  const x=110,y=49,w=260,h=103,level=99,bowY=130;
  rectangle(c,'#92aeb1',x,y,w,h);
  mountain(c,103,[110,93,130,84,152,81,177,65,199,83,217,86,249,59,276,75,306,78,337,88,370,90],'#747b8d');
  mountain(c,108,[110,98,138,92,160,98,184,90,213,99,236,87,262,93,290,91,323,97,347,90,370,103],'#526573');
  rectangle(c,'#446775',x,level,w,53);
  rectangle(c,'#557f88',x,111,w,10);
  rectangle(c,'#497681',x,123,w,10);
  for(let i=0;i<19;i++)rectangle(c,i%3?'#709397':'#638791',x+4+(i*47)%224,102+(i*7)%47,8+(i*5)%29,1);
  boat(c,CX+offset,bowY);
  // Opposite chevrons and a broken scratch define one unambiguous location
  // even on a monochrome display. Once stable a single bar bridges them.
  rectangle(c,'#31424a',CX-1,101,3,16);
  rectangle(c,SCRATCH,CX,101,1,15);
  rectangle(c,SCRATCH,CX-2,112,3,1);
  rectangle(c,SCRATCH,CX-3,138,7,1);
  rectangle(c,SCRATCH,CX-5,140,11,1);
  if(locked){
    rectangle(c,PEARL,CX-7,118,15,1);rectangle(c,PEARL,CX-7,119,1,6);
    rectangle(c,PEARL,CX+7,119,1,6);
  }
  for(const edge of [x-1,x+w])rectangle(c,'#243744',edge,y-1,1,h+2);
  rectangle(c,'#243744',x-1,y-1,w+2,1);rectangle(c,'#243744',x-1,y+h,w+2,1);
}

function house(c:Draw,x:number,y:number,lower:boolean):void{
  const pal=lower
    ?{sky:'#456e77',rock:'#4b6b73',wall:'#748783',roof:'#6f8585',rim:'#a2ac9f',dark:'#425a63',water:'#628b93'}
    :{sky:'#a7b6ae',rock:'#687a81',wall:'#bb9d7f',roof:'#726a73',rim:'#dbbf91',dark:'#554f5c',water:'#729298'};
  rectangle(c,pal.sky,x,y,116,80);
  mountain(c,y+52,[x,y+36,x+17,y+27,x+32,y+34,x+52,y+22,x+68,y+31,x+91,y+19,x+116,y+40],pal.rock);
  const h=x+38,roof=lower?y+23:y+17;
  // The same roof slope, missing left shutter, and single right-hand
  // upright register the two panels as one house, not two unrelated views.
  rectangle(c,pal.dark,h-2,roof+16,46,42);
  rectangle(c,pal.wall,h,roof+17,42,39);
  mountain(c,roof+20,[h-5,roof+20,h+8,roof+10,h+20,roof,h+34,roof+11,h+47,roof+20],pal.roof);
  rectangle(c,pal.rim,h-3,roof+19,48,2);
  rectangle(c,pal.dark,h+6,roof+24,8,11);
  rectangle(c,pal.rim,h+15,roof+24,2,11);
  rectangle(c,pal.dark,h+26,roof+25,9,10);
  rectangle(c,pal.rim,h+41,roof+21,1,33);
  rectangle(c,pal.dark,h+18,roof+40,8,16);
  rectangle(c,pal.water,x,y+63,116,17);
  if(lower){
    c.fillStyle='rgba(74,129,139,0.34)';c.fillRect(x,y,116,80);
    for(let i=0;i<9;i++)rectangle(c,'#769b9f',x+3+i*12,y+8+(i*15)%60,7,1);
  }else rectangle(c,'#acb9a5',x,y+62,116,1);
}

/** Close only after the control returns to rest. A held aim/capture input
 * will not carry into the first live movement frame after this modal. */
class SpyLocalView implements Modal {
  done=false;
  readonly hidesHud=true;
  readonly tapAdvance=false;
  closing=false;
  age=0;
  protected tickClose(p:Play):boolean{
    const input=p.input;
    this.age++;
    if(this.age>3&&(input.pressed('down')||input.pressed('back')||input.pressed('pause'))){
      this.closing=true;input.consume();
    }
    if(!this.closing)return false;
    if(!input.down('left')&&!input.down('right')&&!input.down('up')&&!input.down('down')){
      this.done=true;input.consume();
    }
    return true;
  }
  update(p:Play):void{this.tickClose(p);}
  render(_ctx:Draw,_p:Play):void{}
}

export class SpyAlbumView extends SpyLocalView {
  override render(c:Draw,p:Play):void{
    const words=SPY_WORDS[p.game.settings.lang];
    drawFrame(c,91,Y,298,174,words.lensTitle);
    rectangle(c,PAPER,108,48,264,98);
    house(c,113,52,false);house(c,251,52,true);
    drawText(c,words.above,171,135,{align:'center',color:'#3e464b'});
    drawText(c,words.below,309,135,{align:'center',color:'#3e464b'});
    drawText(c,words.same,CX,154,{align:'center',color:PEARL});
    drawText(c,'↓ '+words.close,CX,177,{align:'center',color:SCRATCH});
  }
}

export class SpyLensView extends SpyLocalView {
  offset=44;
  settled=0;
  miss=0;
  private upReleased=false;
  get fixed():boolean{return this.settled>=SPY_SETTLE_TICKS;}

  override update(p:Play):void{
    if(this.tickClose(p))return;
    const i=p.input,left=i.down('left'),right=i.down('right');
    if(!i.down('up'))this.upReleased=true;
    if(this.age<4)return;
    if(left!==right)this.offset=Math.max(-SPY_AIM_LIMIT,
      Math.min(SPY_AIM_LIMIT,this.offset+(left?SPY_AIM_STEP:-SPY_AIM_STEP)));
    const wasFixed=this.fixed,aligned=Math.abs(this.offset)<=SPY_TOLERANCE;
    this.settled=aligned&&!left&&!right?Math.min(this.settled+1,SPY_SETTLE_TICKS):0;
    if(!wasFixed&&this.fixed)sound.sfx('clink',1.06,0.22);
    this.miss=Math.max(0,this.miss-1);
    if(!this.upReleased||!i.pressed('up'))return;
    this.upReleased=false;i.consume();
    if(!this.fixed){this.miss=54;sound.sfx('deny',1,0.25);return;}
    if(!spyAlbumKnown(p.save.flags)){
      p.save.flags[SPY_ALBUM]=1;
      p.autosave();
      sound.sfx('clink',0.83,0.32);
    }
    p.modal=new SpyAlbumView();
  }

  override render(c:Draw,p:Play):void{
    const words=SPY_WORDS[p.game.settings.lang];
    drawFrame(c,91,Y,298,174,words.lensTitle);
    paintedLake(c,this.offset,this.fixed);
    const within=Math.abs(this.offset)<=SPY_TOLERANCE;
    const status=this.fixed?words.aligned:within?words.hold:this.miss?words.miss:'';
    if(status)drawText(c,status,CX,158,{align:'center',color:PEARL});
    drawText(c,words.aim,CX,177,{align:'center',color:SCRATCH});
  }
}

export class SitoraLens extends Entity {
  constructor(x:number,y:number){
    super();this.x=x*TILE;this.y=y*TILE;
  }

  reachable(p:Play):boolean{
    const pl=p.player,b=pl.body;
    if(pl.state!=='normal'||!pl.onGround||pl.inWater||pl.wading||
      Math.abs(pl.cx-this.cx)>25||pl.bottom!==this.y+TILE||!b.onGround(p.map))return false;
    if(p.map.get(this.x/TILE,this.y/TILE+1)!==T.SOLID)return false;
    for(let x=Math.min(pl.cx,this.cx);x<=Math.max(pl.cx,this.cx);x++)
      if(p.map.solidRect(x,this.y+6,1,1))return false;
    return true;
  }

  override update(p:Play):void{
    if(p.modal||!p.input.pressed('up')||!this.reachable(p))return;
    p.input.consume();
    p.modal=spyAlbumKnown(p.save.flags)?new SpyAlbumView():new SpyLensView();
    sound.sfx('clink',0.91,0.21);
  }

  override render(c:Draw,p:Play,x:number,y:number):void{
    const r=(color:string,dx:number,dy:number,w:number,h:number)=>rectangle(c,color,x+dx,y+dy,w,h);
    r('#443946',1,13,14,3);r('#6b5a59',3,13,10,1);
    r('#4b424e',6,0,3,13);r('#9d8070',7,2,1,10);
    r('#322b38',1,-7,17,8);r('#926e59',2,-6,12,6);
    r('#c4a786',2,-6,12,1);r('#514451',13,-8,5,10);
    r('#8ca8a4',15,-7,2,8);r('#d9c6a2',16,-6,1,5);
    r('#b89b81',5,13,2,1);r('#b89b81',10,13,2,1);
    if(this.reachable(p)){
      const words=SPY_WORDS[p.game.settings.lang];
      prompt(p,x+8,y-26,spyAlbumKnown(p.save.flags)?words.album:words.inspect);
    }
  }
}

/** Only the two new faces require a genuine archived net. The older lake
 * shutters continue using their original Gate implementation. */
export class SpyShoreGate extends Gate {
  override isOpen(p:Play):boolean{return spyNetReady(p.save.flags);}
}
