import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { T, type Solid } from '../../engine/tilemap';
import { VANE_WORDS } from '../../story/expedition-shepherd-vane';
import { VANE_LAYOUT } from '../../world/vane-route';
import { promptLabel } from '../../ui/labels';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

export const VANE_SETTLED = 'v_shepherd_weight';
const CYCLE = 168;
// The exposed strip starts after the last standing tile, not on a dry lip.
export const VANE_GAP = {
  left: VANE_LAYOUT.west[1]+1, right: VANE_LAYOUT.east[0],
  ceiling: 15, bottom: VANE_LAYOUT.wind.bottom, catchFloor: VANE_LAYOUT.catch[2],
} as const;
const BRIDGE = {x:VANE_GAP.left,y:VANE_LAYOUT.east[2],w:VANE_GAP.right-VANE_GAP.left} as const;
const CHALK = '#afcec7';
const DUST = '#eac483';
type Pos = readonly [number, number];

export function vanePhase(roomTime: number): 'calm' | 'warning' | 'gust' {
  const t = ((roomTime % CYCLE) + CYCLE) % CYCLE;
  return t >= 126 && t < 152 ? 'gust' : t >= 94 && t < 126 ? 'warning' : 'calm';
}
export function vaneExposed(x: number, y: number): boolean {
  return x >= VANE_GAP.left * TILE && x < VANE_GAP.right * TILE &&
    y >= VANE_GAP.ceiling * TILE && y < VANE_GAP.bottom * TILE;
}
const settled = (p: Play): boolean => (p.save.flags[VANE_SETTLED] ?? 0) > 0;
const paint = (c: CanvasRenderingContext2D, ink: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = ink; c.fillRect(Math.round(x), Math.round(y), w, h);
};
function cord(c: CanvasRenderingContext2D, color: string, x: number, y: number, endX: number, endY: number, sag: number): void {
  c.strokeStyle = color;
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(Math.round(x) + .5, Math.round(y) + .5);
  c.quadraticCurveTo((x + endX) / 2, (y + endY) / 2 + sag, Math.round(endX) + .5, Math.round(endY) + .5);
  c.stroke();
}
function weight(c: CanvasRenderingContext2D, x: number, y: number): void {
  paint(c,'#423a3d',x-5,y-4,10,10);
  paint(c,'#928072',x-4,y-3,8,8);
  paint(c,'#b6a18a',x-3,y-3,4,1);
  paint(c,'#716254',x-2,y+3,5,2);
  paint(c,'#c7a676',x-2,y-7,4,3);
  paint(c,'#4f4947',x-1,y-6,2,2);
}

export class VaneMeasure extends Entity {
  carrying = false;
  readonly bridge: Solid;
  private retract = 0;
  private from: [number, number] = [0,0];
  constructor(p:Play, post:Pos, readonly source:Pos, readonly receiver:Pos) {
    super();
    this.x = post[0] * TILE; this.y = post[1] * TILE;
    this.bridge = {
      x: BRIDGE.x * TILE, y: BRIDGE.y * TILE, w: BRIDGE.w * TILE, h: 5, active: settled(p), oneWay: true, dx: 0, dy: 0,
    };
    p.map.solids.push(this.bridge);
  }

  ready(p:Play, role: 'source' | 'receiver'): boolean {
    const a = role === 'source' ? this.source : this.receiver;
    const pl = p.player, foot = (a[1] + 1) * TILE, cx = (a[0] + .5) * TILE;
    if (!pl.onGround || !pl.body.onGround(p.map) || pl.state !== 'normal' || pl.inWater || pl.wading ||
        pl.bottom !== foot || Math.abs(pl.cx - cx) > 19 || p.map.get(a[0], a[1] + 1) !== T.SOLID) return false;
    for (let x = Math.floor(Math.min(pl.cx, cx)); x <= Math.ceil(Math.max(pl.cx, cx)); x++)
      if (p.map.solidRect(x, foot - 8, 1, 1)) return false;
    return true;
  }

  canPickup(): boolean { return !this.carrying && this.retract === 0; }

  private fail(p:Play): void {
    this.carrying = false;
    this.retract = 20;
    this.from = [p.player.cx, p.player.cy];
    p.toastMsg(VANE_WORDS[p.game.settings.lang].miss,DUST);
    sound.sfx('clink',0.81,0.5);
  }

  override update(p: Play): void {
    if (p.modal || settled(p) || p.player.state === 'dead') return;
    const pl = p.player;
    const gust = vanePhase(p.roomTime) === 'gust' && vaneExposed(pl.cx,pl.cy);
    if (gust && pl.state === 'normal') pl.pullX -= 2.65;
    if (this.retract > 0) this.retract--;
    if (this.carrying && (gust || pl.bottom >= VANE_GAP.catchFloor * TILE)) this.fail(p);
    if (!p.input.pressed('up') || p.input.pressed('attack')) return;
    if (this.canPickup() && this.ready(p,'source')) {
      p.input.consume();
      this.carrying = true;
      sound.sfx('clink',1.03,0.5);
    } else if (this.carrying && this.ready(p,'receiver')) {
      p.input.consume();
      this.carrying = false;
      p.save.flags[VANE_SETTLED] = 1;
      this.bridge.active = true;
      p.autosave();
      p.toastMsg(VANE_WORDS[p.game.settings.lang].settled, CHALK);
      sound.sfx('lever',0.75,0.52);
    }
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const dx=x-this.x,dy=y-this.y, done=settled(p), phase=vanePhase(p.roomTime);
    const pull=phase==='gust'?17:phase==='warning'?11:6;
    paint(c,'#4a3a3d',x-2,y+11,16,5);
    paint(c,'#75594b',x+1,y-32,5,45);
    paint(c,'#af8e6b',x+2,y-32,1,44);
    paint(c,'#3d393c',x,y-25,8,3);
    paint(c,'#ab937b',x-2,y-34,10,2);
    paint(c,'#cbb68e',x+2,y-36,3,3);
    // Fixed pole, pulley and pennant never drift with the particle field.
    for(let i=1;i<=pull;i++) {
      const k=Math.floor(i/(phase==='gust'?7:3)) + Math.round(Math.sin((p.roomTime+i*5)/10));
      paint(c,phase==='gust'?DUST:'#b57872',x+1-i,y-30+k,1,i>pull-4?2:4);
    }
    const left=(this.source[0]+.5)*TILE,right=(this.receiver[0]+.5)*TILE;
    const home=(this.source[1]+1)*TILE-8,dock=(this.receiver[1]+1)*TILE-8;
    const wx=done?right:this.carrying?p.player.cx:this.retract?left+(this.from[0]-left)*this.retract/20:left;
    const wy=done?dock:this.carrying?p.player.cy+6+Math.round(Math.sin(p.roomTime/4)*2):
      this.retract?home+(this.from[1]-home)*this.retract/20:home;
    cord(c,'#7f6553',x+4,y-24,dx+right,dy+dock-15,10);
    cord(c,'#a08368',x+4,y-24,dx+wx,dy+wy-7,this.carrying?3:9);
    weight(c,dx+wx,dy+wy);
    const bx=dx+this.bridge.x,by=dy+this.bridge.y;
    if (done) {
      paint(c,'#4e4240',bx,by,this.bridge.w,5);
      paint(c,'#9b8063',bx+1,by,this.bridge.w-2,2);
      for(let i=4;i<this.bridge.w;i+=8) paint(c,'#755d57',bx+i,by+2,1,3);
      // Background uprights tie the deployed grate to the actual catch,
      // rather than painting loose ropes above the player's route.
      const feet=dy+VANE_GAP.catchFloor*TILE;
      for(const px of [bx+3,bx+this.bridge.w-4]){
        const column=Math.floor((px-dx)/TILE);
        if(p.map.get(column,VANE_GAP.catchFloor)!==T.SOLID)continue;
        paint(c,'#403a37',px-2,by+4,4,feet-by-4);
        paint(c,'#766553',px-1,by+5,1,feet-by-5);
        paint(c,'#585854',px-4,feet-4,8,4);
      }
    } else if (phase !== 'calm') {
      const y0=17*TILE+3;
      const width=(VANE_GAP.right-VANE_GAP.left)*TILE;
      for(let i=0;i<13;i++) {
        const k=(width-((p.roomTime*(phase==='gust'?5:2)+i*17)%width))%width;
        const sy=y0+((i*21+Math.floor(p.roomTime/6))%105);
        paint(c,phase==='gust'?'#cfad82':'#8d8a80',dx+VANE_GAP.left*TILE+k,dy+sy,phase==='gust'?8:4,1);
      }
    }
  }
}

export class VaneDock extends Entity {
  constructor(tx:number,ty:number,readonly role:'source'|'receiver') {
    super();this.x=tx*TILE;this.y=ty*TILE;
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const station=p.ents.find((e):e is VaneMeasure=>e instanceof VaneMeasure);
    const done=settled(p);
    paint(c,'#4a403e',x-2,y+9,20,7);
    paint(c,'#896d57',x,y+9,16,2);
    paint(c,done&&this.role==='receiver'?CHALK:'#a79480',x+3,y+7,10,2);
    paint(c,'#554944',x+2,y+2,2,9);
    paint(c,'#554944',x+12,y+2,2,9);
    if(!station?.ready(p,this.role))return;
    const words=VANE_WORDS[p.game.settings.lang];
    if (done && this.role==='receiver') promptLabel(p,x+8,y-13,words.already,null);
    else if (!done && this.role==='source' && station.canPickup()) prompt(p,x+8,y-13,words.take);
    else if (!done && this.role==='receiver' && station.carrying) prompt(p,x+8,y-13,words.hang);
  }
}
