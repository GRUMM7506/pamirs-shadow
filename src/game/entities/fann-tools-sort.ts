import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {toolsHammer,toolsNote} from '../../gfx/fann-tools-sort';
import {SHELF_NOTCHES,TOOL_NOTCHES,TOOLS_WORDS} from '../../story/expedition-fann-tools';
import {FANN_TOOLS_LAYOUT as L,isAuthoredFannTools} from '../../world/fann-tools';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

type Pos=readonly[number,number];
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const mounts=[...L.tools,...L.shelves] as const;
const cream='#e7d3b4';

export class FannToolsSort extends Entity{
  private locations:[number,number]=[0,1];
  get spots():readonly[number,number]{return [...this.locations];}
  get held():number{return this.locations.indexOf(-1);}
  get solved():boolean{
    return this.locations.every((spot,tool)=>spot>=2&&SHELF_NOTCHES[spot-2]===TOOL_NOTCHES[tool]);
  }
  constructor(){super();this.x=center(L.tools[0][0]);this.y=feet(L.tools[0][1]);this.z=1;}
  private mounted(p:Play,[x,y]:Pos):boolean{
    return isAuthoredFannTools(p.def)&&p.map.get(x,y)===T.EMPTY&&p.map.get(x,y-1)===T.EMPTY&&p.map.get(x,y+1)===T.SOLID;
  }
  private allMounted(p:Play):boolean{return [...mounts,L.note].every(pos=>this.mounted(p,pos));}
  private ray(p:Play,x:number,y:number):boolean{
    const q=p.player,dx=x-q.cx,dy=y-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  private reaches(p:Play,[x,y]:Pos):boolean{
    const q=p.player;
    return this.mounted(p,[x,y])&&q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===feet(y)&&
      Math.abs(q.cx-center(x))<=21&&Math.abs(q.body.vx)<=.5&&
      p.map.get(Math.floor(q.cx/TILE),y+1)===T.SOLID&&this.ray(p,center(x),feet(y)-16);
  }
  noteVisible(p:Play):boolean{
    const [x,y]=L.note,q=p.player;
    return this.solved&&this.mounted(p,L.note)&&Math.abs(q.cx-center(x))<=72&&
      Math.abs(q.bottom-feet(y))<24&&this.ray(p,center(x),feet(y)-20);
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.allMounted(p)){this.locations=[0,1];return;}
    if(p.modal||!p.input.pressed('up'))return;
    const words=TOOLS_WORDS[p.game.settings.lang];
    if(this.reaches(p,L.note)){
      p.input.consume();p.toastMsg(this.noteVisible(p)?words.note:words.closed,cream);return;
    }
    const spot=mounts.findIndex(pos=>this.reaches(p,pos));
    if(spot<0)return;
    p.input.consume();
    if(this.solved){p.toastMsg(words.done,cream);return;}
    const held=this.held,onMount=this.locations.indexOf(spot);
    if(held<0){
      if(onMount<0){p.toastMsg(words.empty,cream);return;}
      this.locations[onMount]=-1;p.toastMsg(words.carrying,cream);return;
    }
    // A genuine empty hand/mount exchange; there is never a duplicated
    // tool or a hidden inventory entry. Wrong placements can be moved.
    this.locations[held]=spot;
    if(onMount>=0)this.locations[onMount]=-1;
    p.toastMsg(this.solved?words.done:onMount>=0?words.carrying:spot>=2?words.placed:words.returned,cream);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.allMounted(p))return;
    const camX=this.x-x,camY=this.y-y,q=p.player;
    const pos=([u,v]:Pos):readonly[number,number]=>[center(u)-camX,feet(v)-camY];
    for(let i=0;i<this.locations.length;i++){
      const spot=this.locations[i]!,notches=TOOL_NOTCHES[i]!;
      if(spot===-1){
        const facing=q.facing<0?-1:1;
        toolsHammer(c,q.cx+facing*5-camX,q.cy+3-camY,notches,'held',facing);
      }else{
        const [u,v]=pos(mounts[spot]!);
        toolsHammer(c,u,v,notches,spot<2?'bench':'rack');
      }
    }
    const [nx,ny]=pos(L.note);
    toolsNote(c,nx,ny,this.noteVisible(p));
    const words=TOOLS_WORDS[p.game.settings.lang];
    if(this.reaches(p,L.note)){prompt(p,nx,ny-53,words.read);return;}
    const spot=mounts.findIndex(u=>this.reaches(p,u));
    if(spot<0||this.solved)return;
    const occupied=this.locations.includes(spot),[u,v]=pos(mounts[spot]!);
    if(this.held<0&&!occupied)return;
    prompt(p,u,v-53,this.held>=0?occupied?words.swap:words.put:words.take);
  }
}
