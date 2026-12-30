import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import type { Solid } from '../../engine/tilemap';
import { Entity } from '../entity';
import type { Play } from '../play';

type Kind='heavy'|'light';
type Phase='floating'|'loading'|'sinking'|'sunk'|'recovering';
const LOAD_TICKS=10;
const REST_TICKS=30;
const paint=(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void=>{
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),w,h);
};

/** A real one-way body floated in shallow water. Weight is a room-local physical state, never save data. */
export class ReedBundle extends Entity {
  readonly solid:Solid;
  readonly waterline:number;
  readonly top:number;
  phase:Phase='floating';
  contactTicks=0;
  released=0;
  private resetIn=0;

  constructor(p:Play,tx:number,ty:number,width:number,surface:number,readonly kind:Kind,
    private readonly bank:readonly [number,number,number]) {
    super();
    this.x=tx*TILE;
    this.y=ty*TILE;
    this.top=this.y;
    this.waterline=surface*TILE;
    this.w=width*TILE;
    this.h=9;
    this.solid={x:this.x,y:this.y,w:this.w,h:this.h,active:true,oneWay:true,dx:0,dy:0};
    p.map.solids.push(this.solid);
  }

  private move(p:Play,target:number,riding:boolean):void {
    const dy=target-this.y;
    this.y=target;
    this.solid.y=target;
    this.solid.dy=dy;
    if(!dy||!riding)return;
    // Move the rider only when standing on the actual current plank height. Never catch an airborne
    // player or write a position through walls/the bed (Body.moveY checks the rest of the real map).
    p.player.body.moveY(p.map,dy);
  }

  override update(p:Play):void {
    this.solid.dy=0;
    const pl=p.player;
    const overlaps=pl.x+pl.body.w>this.x&&pl.x<this.x+this.w;
    const riding=this.solid.active&&pl.state==='normal'&&pl.bottom===this.y&&overlaps&&
      pl.body.vy>=0&&pl.body.onGround(p.map);
    // Don't raise the retracted platform through a player standing or jumping in the shallows.
    const clearToRise=(target:number)=>!overlaps||pl.bottom<=target||pl.y>=this.y+this.h;
    if(this.kind==='light'){
      const target=riding?Math.min(this.top+2,this.waterline):this.top;
      if(target>=this.y||clearToRise(target))this.move(p,target,riding);
      return;
    }
    switch(this.phase){
      case 'floating':
      case 'loading':
        this.contactTicks=riding?this.contactTicks+1:0;
        this.phase=riding?'loading':'floating';
        if(this.contactTicks>=LOAD_TICKS){
          this.phase='sinking';
          this.released++;
          sound.sfx('splash',1.23,.29);
          break;
        }
        {
          const target=this.top+Math.floor(this.contactTicks/4);
          if(target>=this.y||clearToRise(target))this.move(p,target,riding);
        }
        break;
      case 'sinking': {
        const target=Math.min(this.waterline,this.y+2);
        this.move(p,target,riding);
        if(this.y===this.waterline){
          this.solid.active=false;
          this.phase='sunk';
          this.resetIn=REST_TICKS;
          this.contactTicks=0;
        }
        break;
      }
      case 'sunk':
        if(--this.resetIn<=0)this.phase='recovering';
        break;
      case 'recovering': {
        const target=Math.max(this.top,this.y-1);
        if(clearToRise(target))this.move(p,target,false);
        if(this.y===this.top&&clearToRise(this.top)){
          this.phase='floating';
          this.solid.active=true;
        }
        break;
      }
    }
  }

  override render(c:CanvasRenderingContext2D,_p:Play,x:number,y:number):void {
    const heavy=this.kind==='heavy';
    const afloat=this.solid.active;
    const waterY=y+this.waterline-this.y;
    const dip=this.phase==='loading'||this.phase==='sinking';
    // A separate thin tether really reaches each bank. The upstream line pays out
    // under ballast while the downstream one keeps the pale bundle at its height.
    const bankX=(heavy?this.bank[1]+1:this.bank[0])*TILE+(heavy?-5:5);
    const ax=x+bankX-this.x, ay=y+this.bank[2]*TILE-this.y;
    const tieX=heavy?x+5:x+this.w-5,tieY=y+4;
    const len=Math.ceil(Math.abs(tieX-ax));
    for(let j=0;j<=len;j++){
      const k=len===0?0:j/len;
      paint(c,j%8<2?'#8c8668':'#544f41',
        ax+(tieX-ax)*k,ay-5+(tieY-ay+5)*k+(dip?0:Math.sin(k*Math.PI)*3),1,1);
    }
    paint(c,'#3c4038',ax-4,ay-2,8,4);
    paint(c,'#666759',ax-2,ay-7,4,7);
    paint(c,'#a19a75',ax-3,ay-6,5,2);
    paint(c,'#aa9b6c',tieX-1,tieY-1,3,3);
    if(dip||this.phase==='recovering'){
      paint(c,'#6aa89a',x-8,waterY+1,10,1);
      paint(c,'#7eb5a6',x+this.w-1,waterY+2,11,1);
      paint(c,'#487c79',x-13,waterY+4,8,1);
    }
    paint(c,afloat?'#4b4d37':'#4b6351',x+2,y+3,this.w-4,7);
    paint(c,afloat?(heavy?'#8c7f51':'#aa9c63'):'#626d50',x+2,y,this.w-4,6);
    for(let i=2;i<this.w-3;i+=3){
      const len=(i%5)+2,tip=i%7;
      paint(c,afloat?(i%2?'#dbcb89':'#b4a26b'):'#7e8c6c',x+i,y+tip%3,2,len);
      paint(c,afloat?'#8c8657':'#566e59',x+i,y+5,1,3);
    }
    const cx=x+Math.floor(this.w/2);
    if(heavy){
      // Two dark diagonal bindings cross over the visible top, ending at hanging ballast.
      for(let j=0;j<11;j++){
        paint(c,afloat?'#694638':'#515d50',cx-7+j,y+Math.floor(j*.71),3,2);
        paint(c,afloat?'#7c543f':'#576456',cx+5-j,y+Math.floor(j*.71),3,2);
      }
      paint(c,'#594e40',cx-10,y+7,2,4);
      paint(c,'#594e40',cx+8,y+7,2,4);
      paint(c,'#565a59',cx-12,y+10,6,4);
      paint(c,'#6f7470',cx+7,y+10,6,4);
      paint(c,'#848680',cx-11,y+10,3,1);
    } else {
      // A single pale twist, no ballast. Shape as well as color distinguishes it.
      paint(c,'#815d43',cx-2,y,5,9);
      paint(c,'#e5c78c',cx-1,y,3,8);
      paint(c,'#fff0b3',cx-1,y+3,4,2);
      paint(c,'#b59b6a',cx+2,y+6,5,2);
    }
  }
}
