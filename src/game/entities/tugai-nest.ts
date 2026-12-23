import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { Body, isSolid, T } from '../../engine/tilemap';
import { TUGAI_NEST_REPAIRED, TUGAI_NEST_WORDS, tugaiNestRepaired } from '../../story/expedition-tugai-nest';
import { promptLabel } from '../../ui/labels';
import { EMPTY_NEST_LAYOUT as L } from '../../world/empty-nest-route';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const HONEY='#d2b17b';
type Pos=readonly [number,number];
const middle=([x]:Pos)=>(x+.5)*TILE;
const foot=([,y]:Pos)=>(y+1)*TILE;
const paint=(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void=>{
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),w,h);
};
function near(p:Play,pos:Pos):boolean {
  const q=p.player,f=foot(pos),cx=middle(pos);
  const support=p.map.get(pos[0],pos[1]+1);
  return q.state==='normal'&&q.onGround&&q.body.onGround(p.map)&&q.bottom===f&&!q.inWater&&!q.wading&&
    Math.abs(q.cx-cx)<=20&&(support===T.ONEWAY||isSolid(support))&&
    !p.map.solidRect(Math.floor(Math.min(q.cx,cx)),f-8,Math.ceil(Math.abs(q.cx-cx))+1,1);
}

function sticks(c:CanvasRenderingContext2D,x:number,y:number):void {
  for(let i=-8;i<=8;i++) {
    paint(c,'#4e4638',x+i,y+Math.floor(i*.32),1,3);
    paint(c,'#95764f',x+i,y-Math.floor(i*.28)-2,1,2);
    if(i>0)paint(c,'#b99665',x+i,y+Math.floor(i*.32)-1,1,1);
  }
  paint(c,'#6b5b42',x-2,y-4,4,8);
  paint(c,'#d6bc89',x-1,y-3,2,6);
}

export class TugaiNestTwigs extends Entity {
  carrying=false;
  losses=0;
  /** Nonzero only for this room's genuine first repair; never replayed from a save. */
  arrival=0;

  constructor() {
    super();
    this.x=middle(L.twigs)-8;
    this.y=foot(L.twigs)-10;
  }

  override update(p:Play):void {
    if(p.modal)return;
    if(this.arrival>0)this.arrival--;
    if(tugaiNestRepaired(p.save)||p.player.state==='dead')return;
    const q=p.player;
    if(this.carrying&&q.bottom>=L.lowerFallTile*TILE){
      this.carrying=false;
      this.losses++;
      p.toastMsg(TUGAI_NEST_WORDS[p.game.settings.lang].lost,HONEY);
      return;
    }
    if(!p.input.pressed('up')||p.input.pressed('attack'))return;
    if(!this.carrying&&near(p,L.twigs)){
      p.input.consume();
      this.carrying=true;
      sound.sfx('clink',1.06,.35);
    }else if(this.carrying&&near(p,L.perch)){
      p.input.consume();
      this.carrying=false;
      this.arrival=38;
      p.save.flags[TUGAI_NEST_REPAIRED]=1;
      p.autosave();
      p.toastMsg(TUGAI_NEST_WORDS[p.game.settings.lang].repaired,HONEY);
      sound.sfx('clink',.86,.42);
    }
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    if(tugaiNestRepaired(p.save))return;
    const cx=x+8,by=y+10;
    // Low spare brush on the branch remains while one bundle is carried.
    paint(c,'#685a46',cx-9,by-2,13,2);
    paint(c,'#9b865e',cx-4,by-4,10,1);
    if(this.carrying){
      const q=p.player;
      sticks(c,x+q.cx-this.x+7*q.facing,y+q.cy-this.y+3);
    } else {
      sticks(c,cx+5,by-6);
      if(near(p,L.twigs))prompt(p,cx,by-21,TUGAI_NEST_WORDS[p.game.settings.lang].take);
    }
  }
}

function bird(c:CanvasRenderingContext2D,x:number,y:number,wing:number):void {
  paint(c,'#544941',x-9,y-1,6,2);
  paint(c,'#504b49',x-5,y-7,12,8);
  paint(c,'#78695e',x-4,y-7,9,5);
  paint(c,'#a78d70',x-1,y-4,6,4);
  paint(c,'#524746',x+2,y-9,5,5);
  paint(c,'#d2b89b',x+5,y-8,1,1);
  paint(c,'#d9a968',x+7,y-6,3,1);
  paint(c,'#987657',x+4,y,1,2);
  paint(c,'#775a4b',x,y-6-wing,6,6);
  paint(c,'#c39b74',x+1,y-5-wing,3,1);
}

export class TugaiNestPerch extends Entity {
  constructor() {
    super();
    this.x=middle(L.perch)-13;
    this.y=foot(L.perch)-10;
    this.w=26;
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const cx=x+13,by=y+10, done=tugaiNestRepaired(p.save);
    const carry=p.ents.find((e):e is TugaiNestTwigs=>e instanceof TugaiNestTwigs);
    // Low interwoven bowl rests on existing wood, never adding collision to the upper limb.
    for(let i=-12;i<=12;i++){
      const rim=Math.floor(Math.abs(i)*.37);
      paint(c,'#665241',cx+i,by-5-rim,1,3);
      if(i%3!==0)paint(c,'#ad8d63',cx+i,by-4-rim,1,2);
      if(Math.abs(i)>6)paint(c,'#7d654a',cx+i,by-7-rim,1,2);
    }
    if(done){
      for(let i=0;i<9;i++){
        paint(c,'#c8955c',cx+3+i,by-8-Math.floor(i*.33),1,2);
        paint(c,'#80634a',cx+5+i,by-6-Math.floor(i*.33),1,1);
      }
      const age=carry?.arrival??0,k=age/38;
      // One near-perch hop into frame on genuine return. Settled loads render the perched bird.
      bird(c,cx+5+k*24,by-12-k*23,age?Math.floor(age/3)%4:0);
    }
    if(!near(p,L.perch))return;
    const words=TUGAI_NEST_WORDS[p.game.settings.lang];
    if(done)promptLabel(p,cx,by-30,words.already,null);
    else if(carry?.carrying)prompt(p,cx,by-22,words.place);
  }
}

/** Small rummaging animal, never the old Sékač boss or a gate/receipt. */
export class TugaiNestBoar extends Entity {
  readonly body=new Body(23,13);
  phase:'patrol'|'warning'|'charge'|'recovery'='patrol';
  private timer=0;
  private dir=1;
  private readonly bounds:readonly [number,number];

  constructor(tx:number,ty:number,lane:readonly [number,number]) {
    super();
    this.w=this.body.w;
    this.h=this.body.h;
    this.x=this.body.x=(tx+.5)*TILE-this.w/2;
    this.y=this.body.y=(ty+1)*TILE-this.h;
    this.bounds=[lane[0]*TILE,(lane[1]+1)*TILE-this.w];
  }

  private change(phase:typeof this.phase,frames:number):void {
    this.phase=phase;
    this.timer=frames;
  }

  override update(p:Play):void {
    if(p.modal)return;
    const q=p.player;
    const sameShelf=Math.abs(q.bottom-(this.y+this.h))<15;
    const close=q.state==='normal'&&sameShelf&&Math.abs(q.cx-this.cx)<86;
    this.touchDamage=0;
    switch(this.phase){
      case 'patrol':
        if(close){
          this.dir=q.cx<this.cx?-1:1;
          this.change('warning',32);
          sound.sfx('step',.73,.24);
          return;
        }
        break;
      case 'warning':
        if(--this.timer<=0)this.change('charge',40);
        return;
      case 'charge':
        if(--this.timer<=0){this.change('recovery',54);return;}
        break;
      case 'recovery':
        if(--this.timer<=0)this.phase='patrol';
        return;
    }
    const speed=this.phase==='charge'?2.66:.52;
    const nx=this.x+speed*this.dir;
    const ahead=nx+(this.dir>0?this.w:0);
    if(nx<this.bounds[0]||nx>this.bounds[1]||!p.map.solidRect(ahead,this.y+this.h,1,1)||
        this.body.moveX(p.map,speed*this.dir)){
      if(this.phase==='charge')this.change('recovery',54);
      else this.dir=-this.dir;
      this.x=this.body.x;
      return;
    }
    if(this.phase==='charge')this.touchDamage=1;
    this.x=this.body.x;
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const cx=x+this.w/2, flip=this.dir;
    const box=(color:string,l:number,t:number,w:number,h:number)=>
      paint(c,color,cx+(flip>0?l:-l-w),y+t,w,h);
    const rumble=this.phase==='warning'?Math.floor(p.roomTime/4)%2:0;
    const stride=this.phase==='charge'?Math.floor(p.roomTime/3)%2:Math.floor(p.roomTime/9)%2;
    box('#514039',-11,11,22,2);
    box('#352f30',-9,4,18,7);
    box('#655047',-9,2+rumble,14,6);
    box('#896857',-8,1+rumble,10,2);
    box('#59443e',2,2+rumble,8,8);
    box('#4b3736',3,-1+rumble,3,4);
    box('#b18961',4,1+rumble,2,1);
    box('#806659',7,6+rumble,6,4);
    box('#d7c6a4',8,8+rumble,2,3);
    box(this.phase==='warning'?'#e1a573':'#a68c75',6,4+rumble,1,1);
    box('#423931',-7+stride,8,3,5);
    box('#423931',4-stride,8,3,5);
    if(this.phase==='warning'||this.phase==='charge'){
      const dust=this.phase==='warning'?rumble:stride;
      box('#a68b60',-12-dust,12,3,1);
      box('#8d7656',-15-dust,10,2,1);
    }
  }
}
