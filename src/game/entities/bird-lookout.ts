import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {BIRD_QUIET,BIRD_RETURN,BIRD_WAIT,BIRD_WORDS} from '../../story/expedition-bird';
import {BIRD_LAYOUT as L,isAuthoredBird} from '../../world/bird-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

export type BirdPhase='perched'|'calm'|'startled'|'returning';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const cream='#e9d8b4';
function rect(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
export class BirdLookout extends Entity{
  phase:BirdPhase='perched';
  quiet=0;
  age=0;
  retreat=0;
  constructor(){
    super();this.x=center(L.perch[0]);this.y=feet(L.perch[1])-20;this.w=14;this.h=12;
  }
  private mounted(p:Play,at:readonly[number,number]):boolean{
    const [x,y]=at;
    return isAuthoredBird(p.def)&&p.map.get(x,y)===T.EMPTY&&p.map.get(x,y-1)===T.EMPTY&&p.map.get(x,y+1)===T.SOLID;
  }
  private ray(p:Play,x:number,y:number):boolean{
    const q=p.player,dx=x-q.cx,dy=y-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  private ground(p:Play,at:readonly[number,number]):boolean{
    const q=p.player,f=at[1]+1;
    return q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===f*TILE&&
      p.map.get(Math.floor(q.cx/TILE),f)===T.SOLID;
  }
  private near(p:Play):boolean{
    return Math.abs(p.player.cx-this.x)<=44&&Math.abs(p.player.cy-this.y)<44&&this.ray(p,this.x,this.y-6);
  }
  private still(p:Play):boolean{
    const d=Math.abs(p.player.cx-this.x);
    return this.near(p)&&d>=15&&this.ground(p,L.perch)&&Math.abs(p.player.body.vx)<=.5&&
      !p.input.down('attack')&&!p.input.down('jump')&&!p.input.down('dash');
  }
  private view(p:Play):boolean{
    const [x,y]=L.lookout;
    return this.ground(p,L.lookout)&&Math.abs(p.player.cx-center(x))<=20&&Math.abs(p.player.body.vx)<=.72&&
      this.ray(p,center(x),feet(y)-14);
  }
  private reset():void{this.phase='perched';this.age=this.quiet=this.retreat=0;}
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.mounted(p,L.perch)||!this.mounted(p,L.lookout)){this.reset();return;}
    if(p.modal)return;
    const w=BIRD_WORDS[p.game.settings.lang],q=p.player;
    const noisy=this.near(p)&&(!q.onGround||q.state==='dash'||p.input.pressed('attack')||p.input.pressed('dash'));
    if(noisy&&(this.phase==='perched'||this.phase==='calm'||this.phase==='returning')){
      this.phase='startled';this.age=this.quiet=this.retreat=0;p.toastMsg(w.startled,cream);
    }
    if(this.phase==='startled'){
      this.age=Math.min(BIRD_RETURN,this.age+1);
      if(Math.abs(q.cx-this.x)>72||Math.abs(q.cy-this.y)>72)this.retreat++;
      else this.retreat=0;
      if(this.retreat>=BIRD_WAIT){this.phase='returning';this.age=0;}
    }else if(this.phase==='returning'){
      if(++this.age>=BIRD_RETURN){this.reset();p.toastMsg(w.returning,cream);}
    }else if(this.phase==='perched'){
      if(this.still(p)){
        if(++this.quiet>=BIRD_QUIET){this.phase='calm';p.toastMsg(w.calm,cream);}
      }else this.quiet=0;
    }
    if(p.input.pressed('up')&&this.view(p)){
      p.input.consume();p.toastMsg(this.phase==='calm'?w.viewQuiet:w.viewPlain,cream);
    }else if(p.input.pressed('up')&&this.still(p)&&this.phase==='calm'){
      p.input.consume();p.toastMsg(w.calm,cream);
    }
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.mounted(p,L.perch)||!this.mounted(p,L.lookout))return;
    const flying=this.phase==='startled'||this.phase==='returning';
    let u=this.phase==='startled'?Math.min(1,this.age/BIRD_RETURN):this.phase==='returning'?1-this.age/BIRD_RETURN:0;
    u=Math.max(0,u);
    const dx=u*54,dy=-Math.sin(u*Math.PI/2)*38;
    const px=x+dx,py=y+dy;
    if(!p.map.solidRect(this.x+dx-7,this.y+dy-12,14,12)){
      const dir=this.phase==='returning'?-1:1;
      const mark=(col:string,a:number,b:number,w:number,h:number)=>rect(c,col,px+(dir===1?a:-a-w),py+b,w,h);
      // White-winged grosbeak: compact brown breast, charcoal crown and
      // dark wings with two pale patches, broad amber seed-cracking bill.
      mark('#353037',-6,-8,11,6);mark('#8b6653',-5,-8,8,5);
      mark('#4b393b',0,-11,6,7);mark('#7b5543',1,-10,4,3);
      mark('#cda36c',6,-10,3,3);mark('#e4be82',6,-10,2,1);
      mark('#27242c',4,-10,1,1);
      mark('#443940',-9,-6,5,3);mark('#b4aa98',-8,-5,2,1);
      if(flying){
        const high=Math.floor(p.time/5)%2===0;
        mark('#443940',-8,high?-18:-5,4,10);
        mark('#d5c9af',-7,high?-15:-2,2,2);
        mark('#e3d8c4',-5,high?-12:0,2,2);
      }else {
        mark('#493a41',-5,-7,6,4);
        mark('#e1d5c0',-5,-6,2,1);mark('#d4c6b0',-2,-4,2,1);
        mark('#ad8769',-2,-2,1,2);mark('#ad8769',2,-2,1,2);
      }
    }
    if(this.view(p)){
      const camX=this.x-x,camY=this.y-y;
      prompt(p,center(L.lookout[0])-camX,feet(L.lookout[1])-camY-40,BIRD_WORDS[p.game.settings.lang].view);
    }else if(this.phase==='calm'&&this.still(p))prompt(p,x,y-25,BIRD_WORDS[p.game.settings.lang].watch);
  }
}
