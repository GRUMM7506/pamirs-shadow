import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {frameIndex,NPC_CX,NPC_FY,npcSprite} from '../../gfx/npcsprites';
import type {FaceDef} from '../../gfx/portraits';
import {TEA_COOL_TICKS,TEA_SERVED,TEA_WORDS,teaServed,teaStoryKnown} from '../../story/expedition-tea';
import {TEA_LAYOUT as L,isAuthoredTea} from '../../world/tea-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {windGust} from '../player';
import {prompt} from './items';

type Station='kettle'|'sill'|'elder';
export type TeaPhase='idle'|'hot'|'cooling'|'ready'|'cooled'|'served';
const stations=['kettle','sill','elder'] as const;
const center=(tx:number)=>(tx+.5)*TILE,feet=(ty:number)=>(ty+1)*TILE;
const cream='#e9d5ab',cold='#c7e0ce';
const FACE:FaceDef={skin:'#b78c70',hair:'#72645f',hat:'tubeteika',hatColor:'#57485b',
  hatColor2:'#bdb4a2',cloth:'#776461',cloth2:'#a5a181',beard:'short',beardColor:'#b7aea2',old:true};

function rect(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}

/** One vessel, three actual stations. The cooling timer exists only in this
 * visit; the only persistent state is the grounded delivery to the elder. */
export class TeaRest extends Entity{
  phase:TeaPhase='idle';
  age=0;
  constructor(){
    super();this.x=center(L.kettle[0]);this.y=feet(L.kettle[1]);this.w=16;this.h=16;this.z=1;
  }
  private mounted(p:Play,station:Station):boolean{
    const [x,y]=L[station];
    return isAuthoredTea(p.def)&&p.map.get(x,y)===T.EMPTY&&p.map.get(x,y-1)===T.EMPTY&&p.map.get(x,y+1)===T.SOLID&&
      !p.map.solidRect(center(x)-5,feet(y)-20,10,19);
  }
  private reach(p:Play,station:Station):boolean{
    if(!this.mounted(p,station))return false;
    const q=p.player,[tx,ty]=L[station],x=center(tx),y=feet(ty)-14;
    if(q.state!=='normal'||!q.onGround||q.inWater||q.bottom!==feet(ty)||Math.abs(q.cx-x)>21||
      Math.abs(q.body.vx)>.72||p.map.get(Math.floor(q.cx/TILE),ty+1)!==T.SOLID)return false;
    const dx=x-q.cx,dy=y-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  private exposed(p:Play):boolean{
    const [tx,ty]=L.sill;
    const gust=(p.def.wind??0)*windGust(p.time);
    // The cooling cradle must have a real gap to the windward side,
    // not merely a decorative ribbon inside blocked geometry.
    if(!Number.isFinite(gust)||Math.abs(gust)<.06)return false;
    const x=center(tx),y=feet(ty)-19;
    for(let d=2;d<=28;d+=2)
      if(p.map.solidRect(x-Math.sign(gust)*d,y,1,1))return false;
    return true;
  }
  private reset(p:Play):void{this.phase=teaServed(p.save)?'served':'idle';this.age=0;}
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!stations.every(s=>this.mounted(p,s))){this.reset(p);return;}
    if(p.modal)return;
    if(teaServed(p.save))this.phase='served';
    else if(this.phase==='served')this.reset(p);
    const w=TEA_WORDS[p.game.settings.lang];
    if(this.phase==='cooling'&&this.exposed(p)){
      if(++this.age>=TEA_COOL_TICKS){this.phase='ready';p.toastMsg(w.ready,cold);}
    }
    if(!p.input.pressed('up'))return;
    const s=stations.find(station=>this.reach(p,station));
    if(!s)return;
    if(this.phase==='served'){
      if(s==='elder'){p.input.consume();p.toastMsg(teaStoryKnown(p.save)?w.memory:w.thanks,cream);}
      return;
    }
    p.input.consume();
    if(s==='kettle'){
      if(this.phase==='idle'){this.phase='hot';p.toastMsg(w.hot,cream);}
    }else if(s==='sill'){
      if(this.phase==='hot'){this.phase='cooling';this.age=0;p.toastMsg(w.cooling,cream);}
      else if(this.phase==='cooling')p.toastMsg(w.notReady,cream);
      else if(this.phase==='ready'){this.phase='cooled';}
    }else if(this.phase==='cooled'){
      this.phase='served';p.save.flags[TEA_SERVED]=1;p.autosave();
      p.toastMsg(teaStoryKnown(p.save)?w.memory:w.thanks,cream);
    }else {
      p.toastMsg(this.phase==='idle'?w.empty:w.refuse,cream);
    }
  }
  private bowl(c:CanvasRenderingContext2D,x:number,y:number,hot:boolean,time:number,wind:number):void{
    rect(c,'#392e3a',x-6,y-5,12,3);rect(c,'#d5bd96',x-5,y-4,10,2);
    rect(c,'#513e47',x-4,y-2,8,2);rect(c,'#ceb08d',x-3,y-1,6,1);
    rect(c,hot?'#be6a40':'#758e82',x-4,y-4,8,1);
    if(hot)for(let i=0;i<3;i++){
      const height=(Math.floor(time*.12)+i*7)%22;
      const dx=Math.round(Math.sin((height+i)*.48)*2+height*wind*2.5);
      rect(c,height<11?'#eed3b6':'#b3a5a0',x-2+2*i+dx,y-7-height,2,2);
    }
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!stations.every(s=>this.mounted(p,s)))return;
    const camX=this.x-x,camY=this.y-y,w=TEA_WORDS[p.game.settings.lang];
    const pos=(s:Station):readonly[number,number]=>[center(L[s][0])-camX,feet(L[s][1])-camY];
    const [kx,ky]=pos('kettle'),[sx,sy]=pos('sill'),[ex,ey]=pos('elder');
    // Copper kettle: separate from the portable glazed bowl.
    rect(c,'#382729',kx-18,ky-19,12,9);rect(c,'#a96b45',kx-17,ky-18,10,8);
    rect(c,'#d9ad75',kx-16,ky-17,7,3);rect(c,'#7a4e38',kx-13,ky-20,9,2);
    rect(c,'#362d36',kx-16,ky-24,8,2);rect(c,'#362d36',kx-17,ky-22,2,4);rect(c,'#362d36',kx-9,ky-22,2,4);
    rect(c,'#a96b45',kx-6,ky-20,3,3);rect(c,'#c18f65',kx-4,ky-22,2,3);
    const bend=(p.def.wind??0)*windGust(p.time);
    const sign=Math.sign(bend),length=Math.round(Math.abs(bend)*95);
    // Tied ribbons that react to the exact native gust.
    rect(c,'#5f4b3a',sx+12,sy-37,2,28);
    for(let i=0;i<3;i++)for(let j=0;j<=Math.max(4,length-i);j+=2){
      const dy=Math.round(Math.sin(p.time*.12+j*.36+i)*1.2+j*.09);
      rect(c,['#8495ae','#c28d70','#d7c39d'][i]!,sx+13+sign*j,sy-36+i*6+dy,2,2);
    }
    const sprite=npcSprite('asht_tea_elder',FACE);
    const frame=frameIndex(this.phase==='served'?sprite.acts+1:0,Math.floor(p.time/28)%2,Number(p.time%157>=151),0);
    c.save();c.translate(Math.round(ex),Math.round(ey-4));
    if(p.player.cx<center(L.elder[0]))c.scale(-1,1);
    c.drawImage(sprite.frames[frame]!,-NPC_CX,-NPC_FY);c.restore();
    if(this.phase==='idle')this.bowl(c,kx+6,ky-9,true,p.time,0);
    else if(this.phase==='cooling'||this.phase==='ready')this.bowl(c,sx-4,sy-9,this.phase==='cooling',p.time,bend);
    else if(this.phase==='served')this.bowl(c,ex+9,ey-8,false,p.time,0);
    else this.bowl(c,p.player.cx-camX+8,p.player.cy-camY+3,this.phase==='hot',p.time,bend);
    const s=stations.find(station=>this.reach(p,station));
    const action=s==='kettle'&&this.phase==='idle'?w.take:s==='sill'&&this.phase==='hot'?w.place:
      s==='sill'&&this.phase==='cooling'?w.wait:s==='sill'&&this.phase==='ready'?w.retrieve:
      s==='elder'?(this.phase==='cooled'?w.serve:w.talk):undefined;
    if(s&&action){const [ax,ay]=pos(s);prompt(p,ax,ay-(s==='elder'?48:44),action);}
  }
}
