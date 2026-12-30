import { MILL_BAG_CHUTE_ROOM,millBagChuteLinked } from '../../world/expedition-mill-bag-chute';
import { MILL_SLUICE_ROOM } from '../../world/expedition-mill-sluice';
import { MILL_DRYING_ROOM,millDryingLinked } from '../../world/expedition-mill-drying';
import { getRoom } from '../../world/world';
import { MILL_DRIVE_BRAKE,MILL_DRIVE_LAYOUT,MILL_DRIVE_RETURN,MILL_DRIVE_ROOM,millDriveDryingReady } from '../../world/expedition-mill-drive';
import { MILL_COUNTERWEIGHT_CLUTCH,MILL_COUNTERWEIGHT_LAYOUT } from '../../world/expedition-mill-counterweight';
import type { Solid } from '../../engine/tilemap';
import { TILE } from '../../config';
import { sound } from '../../audio/sound';
import { drawText } from '../../gfx/font';
import { local } from '../../story/lost-address';
import { drawStoryProp } from '../../gfx/story-props';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';
import { MovingPlatform } from './mech';

/** The tray runs on its original rail; the teeth are under its safe wooden load bed. */
export class MillTray extends MovingPlatform {
  override render(c:CanvasRenderingContext2D,_p:Play,x:number,y:number):void {
    c.fillStyle='#292027';c.fillRect(x,y-1,this.w,13);
    c.fillStyle='#947353';c.fillRect(x+1,y,this.w-2,2);
    c.fillStyle='#694e40';c.fillRect(x+1,y+2,this.w-2,4);
    c.fillStyle='#65616a';c.fillRect(x+1,y+6,this.w-2,3);
    for(let i=6;i<this.w-4;i+=8){
      c.fillStyle='#51505b';c.fillRect(x+i,y+9,4,4);
      c.fillStyle='#a78e78';c.fillRect(x+i,y+9,2,2);
      c.fillStyle='#ac8661';c.fillRect(x+i,y+3,1,1);
    }
    c.fillStyle='#ba9671';c.fillRect(x+1,y-1,4,8);c.fillRect(x+this.w-5,y-1,4,8);
  }
}

export class MillHoist extends MovingPlatform {
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const anchor=y+4*TILE-this.y;
    for(const edge of [x+4,x+this.w-5]){
      c.fillStyle='#45363a';c.fillRect(edge-1,anchor,3,y-anchor);
      c.fillStyle='#987855';c.fillRect(edge,anchor,1,y-anchor);
      for(let j=anchor+5;j<y;j+=8){
        c.fillStyle='#c4a582';c.fillRect(edge,j,1,2);
      }
    }
    super.render(c,p,x,y);
  }
}

/**
 * Calling uses the native action button at either permanent dock. Moving
 * off the cage never commits a key; both docks keep their own dry footing.
 */
export class MillBalance extends Entity {
  readonly solid:Solid;
  readonly low=MILL_COUNTERWEIGHT_LAYOUT.car.y*TILE;
  readonly high=MILL_COUNTERWEIGHT_LAYOUT.car.top*TILE;
  target=this.low;
  constructor(p:Play){
    super();
    this.x=MILL_COUNTERWEIGHT_LAYOUT.car.x*TILE;this.y=this.low;
    this.w=MILL_COUNTERWEIGHT_LAYOUT.car.w*TILE;this.h=8;
    this.solid={x:this.x,y:this.y,w:this.w,h:this.h,active:true,oneWay:true,dx:0,dy:0};
    p.map.solids.push(this.solid);
  }
  override update(p:Play):void {
    const pl=p.player;
    const rides=pl.bottom===this.y&&pl.x+pl.body.w>this.x&&pl.x<this.x+this.w&&pl.body.vy>=0;
    const a=MILL_COUNTERWEIGHT_LAYOUT;
    if(p.input.pressed('up')&&pl.onGround&&pl.state==='normal'&&this.y===this.target){
      const x=pl.cx/TILE,f=pl.bottom/TILE;
      const at=([l,r,feet]:readonly [number,number,number])=>x>=l&&x<r&&f===feet;
      const next=rides?(this.y===this.low?this.high:this.low):at(a.upperCall)?this.high:at(a.lowerCall)?this.low:null;
      if(next!==null&&next!==this.y){this.target=next;sound.sfx('lever');}
    }
    const dy=Math.sign(this.target-this.y)*Math.min(5,Math.abs(this.target-this.y));
    this.y+=dy;this.solid.y=this.y;this.solid.dy=dy;
    if(rides&&dy!==0){
      pl.body.moveY(p.map,dy);
      if(dy<0)pl.body.y=this.y-pl.body.h;
    }
    if(dy&&this.y===this.target)sound.sfx('clink');
  }
  override render(c:CanvasRenderingContext2D,_p:Play,x:number,y:number):void {
    const top=y+7*TILE-this.y;
    const axle=x+9*TILE,weightY=y+this.high+this.low-2*this.y;
    c.fillStyle='#4f4247';c.fillRect(x+5,top,3,Math.max(0,y-top));
    c.fillRect(x+this.w-8,top,3,Math.max(0,y-top));c.fillRect(axle,top,2,Math.max(0,weightY-top));
    c.fillStyle='#a58d6d';
    for(const edge of [x+6,x+this.w-7]){
      c.fillRect(edge,top,1,Math.max(0,y-top));
      for(let j=top+5;j<y;j+=10)c.fillRect(edge,j,1,2);
    }
    drawStoryProp(c,'millCounterweight',axle,weightY);
    c.fillStyle='#302531';c.fillRect(x,y,this.w,9);
    c.fillStyle='#a98761';c.fillRect(x+1,y,this.w-2,2);
    c.fillStyle='#685048';c.fillRect(x+1,y+2,this.w-2,5);
    for(const dx of [3,this.w-7]){
      c.fillStyle='#756a6e';c.fillRect(x+dx,y-6,4,12);
      c.fillStyle='#aa947c';c.fillRect(x+dx+1,y,2,2);
    }
  }
}

/** Стопор освобождается сверху; муфта на высокой полке — отдельная часть привода. */
export class MillBrake extends Entity {
  constructor(tx: number, ty: number, readonly needsClutch=false) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE + 5;
    this.w = 24;
    this.h = 11;
    this.hittable = true;
    this.solidHit = true;
  }

  override onHit(p: Play, _dmg: number, _dir: number, kind: HitKind): boolean {
    if (kind !== 'pogo' || !p.has('pogo')) {
      if(!p.save.flags[MILL_DRIVE_BRAKE]||!this.needsClutch)p.toastMsg(this.needsClutch
        ? local('Стопор сдвигается только ударом сверху.','Боздор танҳо бо зарба аз боло ҷунбиш мекунад.','The chock only moves with a strike from above.')
        : 'Стопор заклинило. Ударь сверху: {down} + {attack}.', '#ffd46b');
      return false;
    }
    if (!p.save.flags[MILL_DRIVE_BRAKE]) {
      if(this.needsClutch&&(p.save.flags[MILL_COUNTERWEIGHT_CLUTCH]??0)<=0){
        p.toastMsg(local('Ремень провис. Сначала нужна муфта в Шахте противовеса.',
          'Тасма суст аст. Аввал муфтаи нақби борсанг лозим аст.',
          'The belt is slack. Engage the coupling in the Counterweight Shaft first.'),'#ffd46b');
        return false;
      }
      p.save.flags[MILL_DRIVE_BRAKE] = 1;
      p.toastMsg(this.needsClutch
        ? millDryingLinked(p.def,getRoom(MILL_DRYING_ROOM))
          ? local('Колесо пошло. Восточная решётка поднялась.','Чарх ба гардиш даромад. Панҷараи шарқӣ боло рафт.',
            'The wheel is turning. The eastern grille is up.')
          : local('Колесо пошло. Кладка у сушильни ещё закрыта.','Чарх ба гардиш даромад. Роҳи хушкхона ҳанӯз сангбанд аст.',
            'The wheel is turning. The drying gallery is still blocked by masonry.')
        : p.save.flags.mill_clutch ? 'Колесо пошло! В сушильню можно пройти.' : 'Стопор снят. Осталась муфта в Шахте противовеса.', '#ffd46b');
      sound.sfx('lever');
      p.autosave();
    }
    return true;
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const on = !!p.save.flags.mill_brake;
    drawStoryProp(ctx, 'millChock', x + 12, y + 11, +on);
    if (!on&&!this.needsClutch) drawText(ctx, '↓', x + 9, y - 20, { color: '#ffd46b' });
  }
}

/** Сухое зерно на полке и мешок с хлебом, который остаётся после доставки. */
export class MillCargo extends Entity {
  constructor(tx: number, ty: number, readonly display: boolean,readonly authoredDrying=false) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = 24;
    this.h = 16;
  }

  private gone(p:Play):boolean {
    return !!p.save.flags['qi:mill_flour']||(this.authoredDrying&&p.save.flags['q:mill_flour']===2);
  }

  override onTouch(p: Play): void {
    if(this.display||this.gone(p)||!(this.authoredDrying?millDriveDryingReady(p.save.flags):p.save.flags.mill_brake&&p.save.flags.mill_clutch))return;
    p.save.flags['qi:mill_flour'] = 1;
    p.questNote = { head: this.authoredDrying?local('Мешок снят с сушилки','Халта аз хушккунак гирифта шуд','Sack taken from the drying rack'):'Мешок снят с сушилки',
      name: this.authoredDrying?local('Последний помол','Охирин ордкунӣ','The Last Milling'):'Последний помол', color: '#ffd46b', t: 0 };
    const shortcut=this.authoredDrying&&(p.save.flags[MILL_DRIVE_RETURN]??0)>0&&
      millBagChuteLinked(getRoom(MILL_DRIVE_ROOM),getRoom(MILL_BAG_CHUTE_ROOM),getRoom(MILL_SLUICE_ROOM));
    p.toastMsg(this.authoredDrying
      ? shortcut?local('На мешке имена Халима и Юсуфа. Из Привода к Лотку открыт мешочный спуск.',
        'Дар халта номи Ҳалим ва Юсуф аст. Аз Гардонанда то нова роҳи халтаҳо боз аст.',
        'Halim and Yusuf are named on the sack. The sack chute from the Drive to the Sluice is open.')
      : local('На мешке имена Халима и Юсуфа. Вернись на запад: Привод, Шахта, Лоток, Склад.',
        'Дар халта номи Ҳалим ва Юсуф аст. Ба ғарб баргард: Гардонанда, Нақб, Нова, Анбор.',
        'Halim and Yusuf are named on the sack. Head back west: Drive, Shaft, Tray, Store.')
      : 'На мешке два имени: Халим и Юсуф. Вернись к Халиму на склад. В приводе есть спуск.', '#ffd46b');
    sound.sfx('chest');
    p.autosave();
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (this.display ? p.save.flags['q:mill_flour'] !== 2 : this.gone(p)) return;
    drawStoryProp(ctx, 'millSack', x + 12, y + 16, +this.display);
  }

  override lights(p: Play): void {
    if (!this.display&&!this.gone(p))p.lightLayer.add(this.cx,this.cy,30,'#ffe3a1',0.3,0.1);
  }
}

export class MillDrive extends Entity {
  constructor(tx: number, ty: number, readonly authoredDrive=false) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = authoredDrive?178:80;
    this.h = 80;
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const coupled = !!p.save.flags.mill_clutch;
    const unblocked = !!p.save.flags.mill_brake;
    const running = coupled && unblocked;
    const axleY = y + 40;
    const stroke = (color: string, ax: number, ay: number, bx: number, by: number, w: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    };
    // The brown leather belt is slack until the clutch pulls in. The chock's linkage is separate.
    for (const dir of [-1, 1]) {
      const ay = axleY + 31 * dir, by = axleY + 16 * dir;
      const sag = ay + (by - ay) / 2 + (coupled ? 0 : 9);
      for (const [color, w] of [['#28212b', 6], ['#997253', 3]] as const) {
        stroke(color, x + 41, ay, x + 101, sag, w);
        stroke(color, x + 101, sag, x + 160, by, w);
      }
    }
    stroke('#57434b', x + 39, axleY + 29, x + 39, axleY + 52, 3);
    const rodX=this.authoredDrive?x+(MILL_DRIVE_LAYOUT.brake[0]-MILL_DRIVE_LAYOUT.mechanism[0])*TILE+12:x-4;
    const rodY=this.authoredDrive?y+(MILL_DRIVE_LAYOUT.brake[1]-MILL_DRIVE_LAYOUT.mechanism[1])*TILE+5+(unblocked?8:0):axleY+(unblocked?146:138);
    stroke('#a48667', x + 39, axleY + 50, rodX, rodY, 2);
    for (const [offset, r, isSmall] of [[40, 32, 0], [160, 16, 2]] as const) {
      const ax = x + offset;
      drawStoryProp(ctx, 'millPulley', ax, axleY, isSmall + Number(running));
      const motion = running ? p.roomTime * (1 + isSmall * 0.55) * 0.026 : 0.2;
      for (let i = 0; i < 6; i++) {
        const t = motion + (i * Math.PI) / 3;
        const bx = Math.round(ax + Math.cos(t) * (r - 4));
        const by = Math.round(axleY + Math.sin(t) * (r - 4));
        stroke('#775542', ax, axleY, bx, by, r > 16 ? 4 : 3);
        stroke('#b0845d', ax, axleY - 1, bx, by - 1, 1);
      }
      ctx.fillStyle = '#4b4244';
      ctx.fillRect(ax - 5, axleY - 5, 10, 10);
      ctx.fillStyle = running ? '#b9ce94' : '#b6926d';
      ctx.fillRect(ax - 3, axleY - 3, 6, 6);
      ctx.fillStyle = '#f0cd97';
      ctx.fillRect(ax - 2, axleY - 2, 2, 1);
    }
    // Warm reflected grains continue toward the drying room only with both mechanisms free.
    if (running) for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i % 3 ? '#b09262' : '#e4c68b';
      ctx.fillRect(x + 174 + (i * 15) % 64, axleY + 24 + (p.roomTime + i * 19) % 84, 1, 2);
    }
  }

  override lights(p: Play): void {
    if (p.save.flags.mill_clutch && p.save.flags.mill_brake) p.lightLayer.add(this.authoredDrive?this.x+40:this.cx,this.cy,65,'#dab174',0.32,0.04);
  }
}
