/**
 * Сюжетные предметы пользуются теми же пикселями, материалами и контуром, что лавки
 * и старая обстановка. На кадр — один drawImage; состояние выбирает готовый вариант.
 * Подвижные стрелки, тросы и пламя добавляются поверх в своих сущностях.
 */
import { Pix } from './pixels';
import { ByteBudgetCache, canvasBytes, MiB } from './resource-cache';

export type StoryProp =
  | 'pulley' | 'winch' | 'lantern' | 'icePin' | 'watchDesk' | 'lever' | 'mast'
  | 'window' | 'ledger' | 'clothBench' | 'afterWindow' | 'pedal'
  | 'threshold' | 'crank' | 'booth' | 'relayReceiver' | 'relay'
  | 'switchboard' | 'riverBrake' | 'gauge' | 'brace'
  | 'diverStation' | 'signalBell' | 'diveLines' | 'drownedKitchen'
  | 'shutterLatch' | 'shutterRaft' | 'markedJamb'
  | 'spillWheel' | 'floodStand' | 'floodBook' | 'addressEntry' | 'enamelPlate'
  | 'courierPhone' | 'routeRegister' | 'wheelFrame' | 'mountainBeacon'
  | 'millSack' | 'millChock' | 'millPulley' | 'millCoupler' | 'millCounterweight' | 'daylightFrame'
  | 'rescueDrum' | 'rescueSled' | 'shelterStove' | 'shelterGuard';

const OUT = '#171320';
const IRON = '#41424d';
const IRON_L = '#838693';
const WOOD = '#694b39';
const WOOD_L = '#a58155';
const BRASS = '#b78b51';
const GOLD = '#e5c585';
const PAPER = '#ddc69b';
const TEAL = '#8cbaa8';
const RED = '#ae6552';
const X = 64;
const Y = 96;

interface Art { canvas: HTMLCanvasElement; x: number; y: number }
// Cropped surfaces, finite prop/state keys, and a hard byte bound. No room-specific keys.
const cache = new ByteBudgetCache<string, Art>('story-props', MiB, { maxEntries: 48, track: true });

class Paint {
  readonly p = new Pix(128, 112);
  dot(x: number, y: number, c: string): void { this.p.set(X + x, Y + y, c); }
  rect(x: number, y: number, w: number, h: number, c: string): void { this.p.rect(X + x, Y + y, w, h, c); }
  line(x: number, y: number, u: number, v: number, c: string, th = 1): void { this.p.line(X + x, Y + y, X + u, Y + v, c, th); }
  ellipse(x: number, y: number, rx: number, ry: number, c: string): void { this.p.ellipse(X + x, Y + y, rx, ry, c); }
  circle(x: number, y: number, r: number, c: string, fill = true): void { this.p.circle(X + x, Y + y, r, c, fill); }

  shadow(x: number, y: number, w: number): void { this.ellipse(x, y, w / 2, 2, '#201c29'); }

  wood(x: number, y: number, w: number, h: number, vertical = false): void {
    this.rect(x, y, w, h, OUT);
    this.rect(x + 1, y + 1, w - 2, h - 2, WOOD);
    this.line(x + 1, y + 1, x + w - 2, y + 1, WOOD_L);
    this.line(x + 1, y + 2, x + 1, y + h - 2, '#8b6746');
    this.line(x + 2, y + h - 2, x + w - 2, y + h - 2, '#412f2e');
    if (vertical) {
      for (let i = 4; i < w - 2; i += 5) {
        this.line(x + i, y + 3, x + i, y + h - 4, '#4c382f');
        this.line(x + i + 1, y + 5, x + i + 1, y + Math.min(h - 4, 18), '#98734c');
      }
    } else {
      for (let j = 4; j < h - 2; j += 4) {
        this.line(x + 3, y + j, x + w - 4, y + j, '#4b3630');
        this.line(x + 5 + j % 5, y + j + 1, x + Math.min(w - 4, 17 + j), y + j + 1, '#8d6847');
      }
    }
  }

  metal(x: number, y: number, w: number, h: number, brass = false): void {
    this.rect(x, y, w, h, OUT);
    this.rect(x + 1, y + 1, w - 2, h - 2, brass ? '#886943' : IRON);
    this.rect(x + 1, y + 1, w - 2, 1, brass ? GOLD : IRON_L);
    this.rect(x + 1, y + 2, 1, h - 3, brass ? BRASS : '#676c7d');
    this.rect(x + 2, y + h - 2, w - 3, 1, brass ? '#5d4233' : '#2b2a37');
  }

  bolt(x: number, y: number, brass = false): void {
    this.rect(x - 1, y - 1, 3, 3, OUT);
    this.dot(x, y - 1, brass ? GOLD : '#b1afb3');
    this.dot(x, y, brass ? BRASS : '#747681');
  }

  lamp(x: number, bottom: number, lit: boolean, small = false): void {
    const w = small ? 12 : 18;
    const h = small ? 17 : 26;
    const top = bottom - h;
    this.circle(x, top - 4, 3, '#7b777c', false);
    this.metal(x - w / 2 - 2, top, w + 4, 4, true);
    this.metal(x - w / 2, top + 3, w, h - 6);
    this.rect(x - w / 2 + 2, top + 5, w - 4, h - 11, lit ? '#b98246' : '#334757');
    this.rect(x - w / 2 + 3, top + 6, 2, h - 14, lit ? '#f3d58b' : '#647f8c');
    this.line(x - w / 2 + 4, top + 6, x - 1, top + 8, lit ? '#ffeeb7' : '#a0b0af');
    if (lit) {
      this.ellipse(x + 1, bottom - 10, 3, small ? 4 : 6, '#edac54');
      this.ellipse(x + 1, bottom - 9, 1, small ? 2 : 4, '#fff1b5');
    } else this.rect(x - 2, bottom - 9, 5, 2, '#27303c');
    this.rect(x - 1, top + 3, 2, h - 5, '#3f3c45');
    this.dot(x - 1, top + 4, '#b29b70');
    this.metal(x - w / 2 - 2, bottom - 4, w + 4, 4, true);
  }

  desk(x: number, y: number, w: number, h: number): void {
    this.shadow(x + w / 2, y + h, w + 6);
    this.wood(x + 4, y + 3, 5, h - 3, true);
    this.wood(x + w - 9, y + 3, 5, h - 3, true);
    this.wood(x + 7, y + h - 7, w - 14, 3);
    this.wood(x, y, w, 6);
    this.bolt(x + 5, y + 3);
    this.bolt(x + w - 6, y + 3);
  }

  book(x: number, y: number, complete: boolean, receipt = false): void {
    this.rect(x - 17, y - 2, 34, 9, '#472c32');
    this.rect(x - 16, y - 1, 32, 7, '#a28a64');
    this.line(x - 15, y + 4, x - 1, y + 6, '#f3ddb0');
    this.line(x + 1, y + 6, x + 15, y + 4, '#bca47e');
    for (let i = -15; i <= 15; i++) {
      const rise = Math.abs(i) < 3 ? 2 : Math.abs(i) > 12 ? -1 : 0;
      this.rect(x + i, y - 5 + rise, 1, 8, i < 0 ? '#e9d3a7' : PAPER);
    }
    this.line(x, y - 3, x, y + 5, '#816c58');
    this.line(x + 1, y - 3, x + 1, y + 4, '#f8e3b6');
    for (let i = 0; i < 3; i++) {
      this.line(x - 12, y - 2 + i * 2, x - 5 - i % 2, y - 2 + i * 2, '#8d7d68');
      this.line(x + 5, y - 2 + i * 2, x + 11 - i % 2, y - 2 + i * 2, '#978066');
    }
    if (receipt) this.line(x + 4, y - 3, x + 4, y + 4, '#b16d57');
    this.circle(x + 12, y + 2, 2, complete ? '#6c9481' : '#94483f');
    this.dot(x + 11, y + 1, complete ? '#b6c4a0' : '#d78d68');
    this.rect(x - 9, y + 5, 2, 4, RED);
  }

  stone(x: number, y: number, w: number, h: number): void {
    this.rect(x, y, w, h, '#302934');
    this.rect(x + 1, y + 1, w - 2, h - 2, '#776756');
    this.line(x + 2, y + 1, x + w - 3, y + 1, '#b1a083');
    this.line(x + 1, y + 2, x + 1, y + h - 3, '#948369');
    this.rect(x + w - 3, y + 3, 2, h - 4, '#514643');
    for (let j = 7; j < h - 3; j += 8) {
      this.line(x + 2, y + j, x + w - 4, y + j, '#5c5149');
      this.dot(x + 3 + j % Math.max(1, w - 6), y + j - 3, '#a29176');
    }
  }
}

function paint(kind: StoryProp, state: number): Art {
  const a = new Paint();
  const on = !!(state & 1);
  switch (kind) {
    case 'winch': {
      a.shadow(0, 0, 35);
      a.wood(-16, -31, 32, 29, true);
      a.metal(-12, -29, 24, 17, true);
      a.rect(-9, -26, 18, 10, '#d6c9a5');
      for (let i = 0; i < 6; i++) a.line(-7 + i * 3, -24, -7 + i * 3, -22 + i % 2, '#82715c');
      a.rect(-8, -19, 5, 2, '#639487');
      a.rect(-2, -19, 10, 2, '#a56050');
      a.circle(0, -7, 5, '#262733');
      a.circle(0, -7, 4, IRON_L, false);
      a.line(0, -7, on ? 9 : -8, on ? -12 : -2, BRASS, 3);
      a.circle(on ? 9 : -8, on ? -12 : -2, 2, '#d1b17a');
      a.bolt(-12, -27); a.bolt(12, -27); a.bolt(-12, -6); a.bolt(12, -6);
      break;
    }
    case 'rescueDrum': {
      a.wood(-20, -8, 40, 9);
      a.metal(-18, -44, 7, 36);
      a.metal(12, -44, 7, 36);
      a.metal(-12, -35, 25, 17);
      for (let i = -9; i < 12; i += 3) a.line(i, -33, i - 4, -20, '#b19c80');
      a.circle(-12, -27, 10, OUT);
      a.circle(-12, -27, 8, IRON_L, false);
      a.circle(-12, -27, 3, GOLD);
      a.bolt(15, -32);
      a.bolt(-14, -5);
      a.bolt(13, -5);
      break;
    }
    case 'rescueSled': {
      a.line(-19, -1, 19, -1, OUT, 3);
      a.line(-19, -2, -23, -7, IRON_L, 2);
      a.line(19, -2, 23, -7, IRON_L, 2);
      a.line(-19, -2, 19, -2, IRON_L);
      a.wood(-17, -7, 34, 5);
      if (on) {
        a.ellipse(9, -19, 5, 6, '#ce9b83');
        a.ellipse(8, -23, 6, 4, '#52677a');
        a.rect(7, -23, 7, 1, '#8d9ba5');
        a.dot(12, -19, OUT);
        a.line(4, -17, 8, -14, '#bd8a80', 3);
        a.ellipse(-3, -11, 10, 5, '#8b5364');
        a.line(-10, -13, 3, -15, '#b77579', 2);
        a.line(-13, -9, 5, -9, '#654258', 2);
        a.rect(6, -13, 5, 3, '#d0a08c');
      }
      a.line(-16, -6, -2, -25, '#c3a879');
      a.line(16, -6, 2, -25, '#c3a879');
      a.metal(-3, -28, 7, 5, true);
      break;
    }
    case 'shelterStove': {
      a.shadow(0, 0, 36);
      a.metal(-14, -33, 28, 27);
      a.metal(-16, -34, 32, 5);
      a.metal(-11, -7, 4, 7);
      a.metal(7, -7, 4, 7);
      a.rect(-10, -24, 19, 12, OUT);
      a.rect(-8, -22, 15, 8, on ? '#ad5b3c' : '#393441');
      if (on) {
        a.ellipse(0, -17, 6, 3, '#ea9955');
        a.rect(-2, -21, 4, 6, '#f4c484');
        a.rect(0, -19, 2, 4, '#ffe5ad');
      }
      a.line(-5, -22, -5, -15, IRON);
      a.line(4, -22, 4, -15, IRON);
      a.bolt(10, -19);
      a.metal(-3, -45, 8, 11);
      break;
    }
    case 'shelterGuard': {
      a.shadow(0, 0, 26);
      a.wood(-12, -10, 23, 5);
      a.line(-9, -6, -9, 0, IRON, 2);
      a.line(8, -6, 8, 0, IRON, 2);
      a.line(2, -11, 9, -8, '#74516b', 5);
      a.line(9, -8, 8, -2, '#604859', 4);
      a.line(8, -1, 13, -1, '#342b38', 3);
      a.ellipse(-3, -17, 7, 9, '#865064');
      a.line(-7, -21, -6, -13, '#b07179', 3);
      a.ellipse(-1, -29, 5, 6, '#c2917f');
      a.rect(2, -28, 4, 3, '#d5a58a');
      a.ellipse(-2, -33, 6, 4, '#5e516f');
      a.line(-7, -32, 3, -32, '#8c7c94');
      a.line(-4, -19, 3, -14, '#ad737a', 3);
      a.line(3, -14, 9, -17, '#c39482', 2);
      break;
    }
    case 'lantern': {
      const small = !!(state & 2);
      a.shadow(0, 0, small ? 17 : 30);
      a.wood(-3, -23, 6, 24, true);
      a.metal(-7, -4, 14, 4);
      a.lamp(0, -17, on, small);
      if (!small) { a.line(-11, -19, -6, -4, IRON, 2); a.line(11, -19, 6, -4, IRON, 2); }
      break;
    }
    case 'icePin': {
      a.shadow(0, 0, 32);
      a.wood(-15, -5, 30, 6);
      a.metal(-12, -9, 24, 7);
      a.bolt(-10, -5); a.bolt(10, -5);
      if (!on) {
        for (let i = -9; i <= 8; i++) {
          const top = -13 + Math.floor(Math.abs(i + 2) / 3);
          a.line(i, top, i, -6, i < 0 ? '#9db7cc' : '#68849f');
          if (i % 3 === 0) a.dot(i, top, '#d8e8ea');
        }
        a.line(-5, -12, 2, -7, '#e1f4ef');
        a.line(2, -10, 5, -7, '#43647c');
      } else {
        a.metal(-4, -5, 8, 3, true);
        a.rect(-13, -3, 3, 2, '#91b6c5'); a.dot(10, -2, '#cae0e3');
      }
      break;
    }
    case 'watchDesk': {
      // A speaking tube, flanged joints and an open watch book, not an abstract L.
      a.line(9, -26, 17, -39, OUT, 6);
      a.line(17, -39, 17, -83, OUT, 6);
      a.line(-40, -83, 17, -83, OUT, 6);
      a.line(9, -26, 17, -39, '#90654b', 4);
      a.line(17, -39, 17, -83, '#90654b', 4);
      a.line(-40, -83, 17, -83, '#90654b', 4);
      a.line(-39, -85, 15, -85, '#c29963');
      a.line(15, -82, 15, -40, '#bd9363');
      for (const yy of [-72, -51]) { a.metal(13, yy, 9, 4, true); a.bolt(17, yy + 1); }
      a.ellipse(8, -26, 6, 3, BRASS); a.ellipse(8, -27, 4, 2, '#342932');
      a.desk(-21, -12, 42, 13);
      a.book(-1, -14, on);
      a.metal(13, -20, 5, 7, true);
      break;
    }
    case 'lever': {
      a.wood(-15, -28, 30, 28, true);
      a.metal(-11, -24, 22, 20);
      for (const xx of [-9, 9]) { a.bolt(xx, -21); a.bolt(xx, -7); }
      a.circle(0, -8, 5, '#212330');
      a.circle(0, -8, 3, '#8c7757');
      a.line(0, -8, on ? 8 : -8, -22, IRON_L, 3);
      a.metal(on ? 4 : -12, -24, 8, 5, true);
      a.rect(6, -7, 3, 2, on ? TEAL : '#b68d61');
      break;
    }
    case 'mast': {
      a.shadow(-4, 0, 20);
      a.wood(-8, -82, 5, 82, true);
      a.metal(-11, -4, 11, 5);
      a.circle(-6, -82, 3, BRASS);
      a.line(-2, -78, -2, -18, '#b3a388');
      a.line(-9, -75, -9, -20, '#544547');
      a.metal(-11, -18, 10, 4);
      break;
    }
    case 'window': {
      const warm = !!(state & 2);
      a.shadow(0, 0, 45);
      a.wood(-23, -40, 46, 36, true);
      a.rect(-18, -35, 36, 27, '#202638');
      a.rect(-16, -33, 32, 21, warm ? '#504535' : '#37556b');
      a.line(-15, -32, -6, -32, warm ? '#8e7754' : '#8fa8b6');
      a.line(-15, -31, -10, -26, warm ? '#756345' : '#698898');
      a.wood(-22, -37, 7, 30, true); a.wood(15, -37, 7, 30, true);
      for (const yy of [-31, -15]) { a.metal(-22, yy, 9, 3); a.metal(13, yy, 9, 3); }
      a.wood(-26, -8, 52, 6);
      a.rect(-9, -7, 18, 3, on ? PAPER : '#a58d68');
      a.line(-7, -6, 5, -6, '#7f7866');
      a.circle(8, -6, 1, on ? '#648c79' : RED);
      a.metal(-2, -34, 4, 26);
      break;
    }
    case 'ledger': {
      const desk = state >= 4;
      const receipt = !!(state & 2);
      a.desk(desk ? -28 : -23, -12, desk ? 56 : 46, 13);
      if (desk) {
        a.wood(-19, -2, 38, 3);
        a.metal(-26, -16, 7, 4, true);
        a.rect(-24, -23, 3, 7, '#c3b181');
        if (on) { a.ellipse(-23, -25, 2, 4, '#e8a65c'); a.dot(-23, -27, '#fff0b2'); }
        a.circle(21, -14, 3, '#27303a');
        a.line(21, -16, 25, -25, '#b1a88c');
      }
      a.book(desk ? -1 : 0, -14, on, receipt);
      break;
    }
    case 'clothBench': {
      a.desk(-23, -12, 46, 13);
      if (!on) {
        a.rect(-14, -18, 28, 6, '#aa8b6b');
        a.rect(-13, -20, 25, 7, '#e0c79e');
        a.line(-12, -19, 10, -19, '#f1dcb1');
        a.line(-10, -17, 11, -17, '#bb9e77');
        a.rect(-12, -15, 25, 2, '#9b5547');
        a.rect(-8, -19, 2, 6, '#bca17b');
        for (let i = -10; i < 13; i += 3) a.dot(i, -12, '#d9bd92');
      }
      break;
    }
    case 'afterWindow': {
      a.stone(-26, -43, 52, 40);
      a.rect(-19, -37, 38, 28, '#221f2b');
      a.wood(-20, -39, 5, 32, true); a.wood(15, -39, 5, 32, true);
      a.wood(-24, -10, 48, 6);
      if (state === 2) { // Closed shutter, deliberately no light for defer.
        a.wood(-16, -36, 32, 26, true);
        a.metal(-16, -29, 32, 3); a.metal(-16, -17, 32, 3);
        a.rect(-12, -33, 11, 17, '#948276');
        a.line(-10, -29, -4, -29, '#5b5056');
      } else if (state > 0) {
        a.wood(-17, -36, 11, 26, true);
        a.rect(-16, -34, 9, 18, '#9a5a4b');
        a.line(-15, -32, -9, -32, '#e4bc84');
        a.line(-15, -22, -9, -22, '#c49266');
        const n = state === 3 ? 3 : 1;
        for (let i = 0; i < n; i++) {
          a.metal(i * 6 - 1, -17, 5, 7, true);
          a.ellipse(i * 6 + 1, -20, 1, 3, '#e4a653');
          a.dot(i * 6 + 1, -21, '#ffe6a2');
        }
      }
      break;
    }
    case 'pulley': {
      a.circle(0,0,6,OUT);
      a.circle(0,0,5,BRASS,false);
      a.circle(0,0,4,IRON);
      for(let i=0;i<4;i++) {
        const angle = Math.PI*(i/2+state/8);
        a.line(0,0,4*Math.cos(angle),4*Math.sin(angle),i===0 ? GOLD:IRON_L);
      }
      a.bolt(0,0,true);
      break;
    }
    case 'pedal': {
      a.shadow(0, 0, 38);
      a.stone(-19, -5, 38, 6);
      a.metal(-17, -9 + state, 34, 5, true);
      for (let i = -12; i <= 12; i += 4) a.line(i, -8 + state, i, -6 + state, '#8d6b42');
      a.bolt(-14, -7 + state, true); a.bolt(14, -7 + state, true);
      a.line(-13, -3, -10, -7 + state, IRON_L);
      a.line(13, -3, 10, -7 + state, IRON_L);
      a.rect(-7,-4,14,3,OUT);
      for(let i=0;i<3;i++) a.rect(i*4-5,-3,3,1,state===4?'#6cf1ce':GOLD);
      for(const x of [-18,18]) a.bolt(x,-3);
      break;
    }
    case 'threshold': {
      a.shadow(0, 0, 58);
      a.stone(-27, -57, 9, 56); a.stone(18, -57, 9, 56);
      a.stone(-26, -62, 52, 10);
      a.rect(-18, -53, 36, 50, '#211e28');
      // Counterweight and rope explain what the upper pedal actually lifts.
      a.line(30, -55, 30, -18, '#a18c6a');
      a.circle(26, -56, 4, IRON_L, false);
      a.stone(26, on ? -22 : -40, 10, 15);
      a.wood(-17, on ? -53 : -52, 34, on ? 20 : 48, true);
      for (const yy of on ? [-49, -38] : [-44, -15]) a.metal(-17, yy, 34, 4);
      for (const xx of [-12, 12]) { a.bolt(xx, on ? -47 : -42); a.bolt(xx, on ? -36 : -13); }
      a.circle(8, on ? -40 : -25, 3, BRASS, false);
      if (on) {
        a.metal(-20, -34, 9, 4, true);
        a.line(-15, -31, -11, -28, '#c6a66f', 2);
      }
      if (state & 2) { a.rect(-8, -45, 10, 8, PAPER); a.line(-6, -42, -1, -42, '#65584d'); }
      break;
    }
    case 'crank': {
      a.wood(-6, -49, 12, 49, true);
      a.metal(-10,-3,20,5);
      for(const x of [-7,7]) a.bolt(x,-1,true);
      a.metal(-6,-48,12,5,true);
      a.rect(-3,-47,5,2,on ? TEAL : RED);
      a.metal(-7, -29, 14, 14);
      a.circle(0, -22, 9, OUT, false);
      a.circle(0, -22, 8, BRASS, false);
      a.line(-6, -28, 6, -16, '#d3b07a');
      a.line(-6, -16, 6, -28, '#7d624a');
      a.bolt(0, -22, true);
      a.line(0, -22, on ? 12 : -10, on ? -33 : -12, '#b5a28b', 2);
      a.metal(on ? 9 : -13, on ? -36 : -14, 7, 5, true);
      a.line(3, -48, 3, -30, '#a48c6b');
      break;
    }
    case 'booth': {
      a.shadow(0, 0, 63);
      a.wood(-29, -54, 58, 50, true);
      a.metal(-32, -57, 64, 5);
      a.rect(-23, -47, 46, 34, '#211e2e');
      if (!on) {
        a.wood(-21, -45, 42, 30);
        for (let j = -41; j < -16; j += 5) a.line(-20, j, 19, j, '#342e39');
      } else {
        a.wood(-21, -45, 42, 8);
        // Sign maker's finished arrows and hanging stencils give the booth a trade.
        a.line(-17, -24, -1, -24, '#a9875d', 3);
        a.line(-17, -24, -13, -28, '#a9875d', 2);
        a.line(4, -30, 18, -30, '#698d8b', 3);
        a.line(18, -30, 14, -26, '#698d8b', 2);
        a.metal(-1, -33, 3, 17);

      }
      a.wood(-32, -13, 64, 6);
      a.metal(-25, -8, 8, 8); a.metal(18, -8, 8, 8);
      a.rect(-22, -12, 12, 2, PAPER);
      for(const x of [-25,25]){
        a.line(x,-47,x,-15,IRON_L);
        a.bolt(x,-45,true);
        a.bolt(x,-16,true);
      }
      a.metal(-13,on?-40:-19,25,4,true);
      a.rect(-6,on?-39:-18,12,2,OUT);
      a.circle(22, -50, 2, state & 2 ? TEAL : GOLD);
      a.line(-25,-51,-10,-51,BRASS);
      for(let i=0;i<3;i++) a.rect(-23+i*5,-52,3,3,state&2?'#93f2c4':on?GOLD:RED);
      break;
    }
    case 'relayReceiver': {
      a.shadow(0, 0, 36);
      a.stone(-14, -6, 28, 6);
      a.wood(-9, -22, 18, 16, true);
      a.metal(-15, -37, 30, 17);
      a.bolt(-13, -34); a.bolt(12, -23);
      a.circle(5, -29, 8, OUT);
      a.ellipse(5, -30, 6, 5, state ? '#a4bb8a' : '#6d634f');
      a.line(-1, -27, 11, -27, BRASS);
      a.dot(5, -25, GOLD);
      a.line(-7, -27, state === 2 ? 0 : -13, state === 2 ? -23 : -20, '#cc9967', 2);
      for(let i=-1;i<=1;i++) a.line(5+i*4,-34+Math.abs(i),5+i*3,-32+Math.abs(i),OUT);
      a.line(5,-28,state===0?1:state===1?5:9,state===1?-34:-32,RED);
      a.bolt(5,-28,true);
      for(let i=0;i<3;i++) a.rect(-6+5*i,-16,3,3,state===2?'#95eed4':state===1?GOLD:'#623d3d');
      a.metal(-7,-10,14,4);
      a.line(-3,-9,3,-9,OUT);
      break;
    }
    case 'relay': {
      a.wood(-14, -31, 28, 31, true);
      a.metal(-11, -28, 22, 23);
      a.metal(-8, -25, 16, 9, true);
      a.rect(-5, -23, 10, 5, state ? '#94b6a0' : '#5b6970');
      a.line(-4, -22, 3, -22, state ? '#dcdbad' : '#9aaca9');
      a.circle(0, -10, 4, OUT); a.circle(0, -10, 3, on ? '#a7734e' : '#96584e');
      a.line(0, -10, state ? 6 : -5, state ? -20 : -14, '#aa9985', 2);
      a.metal(state ? 4 : -8, state ? -22 : -16, 5, 3, true);
      a.dot(-1, -12, GOLD);
      a.bolt(0,-10,true);
      for(let i=0;i<3;i++) {
        a.rect(-5+i*4,-23,3,4,OUT);
        a.rect(-5+i*4,-22,2,2,state===2?'#8bffcf':state?GOLD:'#a75b42');
      }
      a.metal(-7,-5,14,5);
      for(let i=0;i<3;i++) a.line(-4+i*4,-3,-2+i*4,-3,OUT);
      a.bolt(-9, -26); a.bolt(9, -7);
      break;
    }
    case 'switchboard': {
      if (state & 6) {
        const duty = !!(state & 2);
        // The right-hand cable terminates at the socket by Seda's left hand.
        a.desk(-34,-21,68,21);
        const top = duty ? -47 : -53;
        a.wood(-24,top,44,-top-20,true);
        a.metal(-22,top+2,40,-top-24);
        a.rect(-20,top+4,36,-top-28,'#292330');
        for(let i=0;i<6;i++){
          const x=-17+i*6;
          a.rect(x-1,top+6,3,2,on || i===0 ? (i===0?GOLD:'#76ddc3') : '#68424a');
          for(let y=top+11;y<=-26;y+=6){
            a.circle(x,y,2,'#886046');
            a.circle(x,y,1,OUT);
          }
        }
        for(let i=0;i<3;i++){
          const x=-17+i*6,y=top+11;
          const wire = i===0 ? '#cf6c57' : i===1 ? BRASS : '#599e9d';
          a.line(x,y,x+1,y+7,wire);
          a.line(x+1,y+7,x+14,y+10,wire);
          a.line(x+14,y+10,x+18,y+6,wire);
          a.dot(x,y,GOLD);
        }
        // Hinged reading lamp, porcelain handset and a coiled lead.
        a.line(-30,-21,-32,-43,IRON_L,2);
        a.line(-32,-43,-22,top-6,BRASS,2);
        a.bolt(-32,-43,true);
        a.ellipse(-21,top-5,6,3,'#48756a');
        a.line(-26,top-4,-16,top-4,GOLD);
        a.line(-24,top-3,-18,top-3,'#ffebb5');
        a.metal(21,-29,12,9);
        a.line(22,-30,31,-30,OUT,3);
        a.line(23,-31,30,-31,'#827384');
        for(const x of [22,31]) a.circle(x,-29,2,OUT);
        for(let i=0;i<9;i++) a.circle(32+i%2,-27+i,1,'#412c39',false);
        a.metal(17,-18,19,6);
        for(let i=0;i<4;i++) {
          const x=20+i*4;
          a.line(x,-15,x+(on?1:-1),-18,BRASS);
          a.dot(x,-15,on?TEAL:GOLD);
        }
        a.bolt(34,-15,true);
        a.rect(-19,-24,22,4,PAPER);
        a.line(-16,-23,-6,-23,'#956855');
        a.dot(0,-22,RED);
        a.line(-18,-16,-12,-6,OUT,2);
        a.line(-12,-6,9,-5,OUT,2);
        a.line(9,-5,19,-14,OUT,2);
        a.line(-18,-16,-12,-6,'#866058');
        a.line(-12,-6,9,-5,'#866058');
        a.line(9,-5,19,-14,'#866058');
        break;
      }
      a.shadow(0, 0, 101);
      a.wood(-49, -57, 98, 48, true);
      a.metal(-50, -59, 100, 5);
      a.rect(-43, -51, 86, 31, '#262433');
      a.rect(-41, -49, 62, 27, '#48433e');
      for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) {
        const xx = -37 + i * 7, yy = -45 + j * 8;
        a.circle(xx, yy, 2, '#1b1d28');
        a.dot(xx - 1, yy - 1, '#a38b63');
        if ((i + j * 3) % 7 === 0) a.dot(xx, yy, on ? '#a9d4b4' : '#70564b');
      }
      for (let i = 0; i < 4; i++) {
        a.line(-31 + i * 12, -28, -27 + i * 12, -19, i % 2 ? '#8a7350' : '#774f42');
        a.line(-27 + i * 12, -19, -19 + i * 12, -27, i % 2 ? '#8a7350' : '#774f42');
      }
      a.wood(-51, -20, 102, 7);
      for (let i = 0; i < 7; i++) a.metal(-39 + i * 11, -18, 6, 3, true);
      a.wood(-45, -13, 7, 13, true); a.wood(38, -13, 7, 13, true);
      a.wood(-38, -7, 76, 4);
      a.rect(25, -47, 14, 20, '#19212c');
      a.line(26, -48, 36, -48, '#aa9b83', 3);
      a.rect(24, -47, 4, 9, '#35353d'); a.rect(35, -47, 4, 9, '#35353d');
      a.line(36, -38, 33, -23, '#7f776a');
      // A broken horizontal bus when idle. The patched line joins the receiver.
      for(let i=0;i<8;i++) {
        const x=-37+7*i;
        a.line(x,-45,x,-41,on?'#63ccac':'#775b51');
        a.line(x,-41,x+(on||i!==4?7:2),-41,on?'#63ccac':'#775b51');
        a.dot(x,-45,on?'#d0ffbd':GOLD);
      }
      a.line(19,-41,23,-41,on?TEAL:RED);
      a.line(23,-41,23,-30,on?TEAL:RED);
      a.circle(23,-30,2,on?'#9af4d4':'#ad5a44');

      break;
    }
    case 'addressEntry': {
      a.shadow(0, 0, 68);
      // A real courtyard gate, with traces of the missing enamel on its jamb.
      a.stone(-33, -46, 9, 46); a.stone(24, -46, 9, 46);
      a.stone(-32, -53, 65, 9);
      a.wood(-24, -43, 48, 43, true);
      a.line(0, -42, 0, -1, '#302633');
      for (const y of [-35, -12]) {
        a.metal(-23, y, 21, 4); a.metal(3, y, 21, 4);
        a.bolt(-18, y + 1); a.bolt(18, y + 1);
      }
      a.circle(-5, -20, 2, BRASS);
      a.circle(5, -20, 2, BRASS);
      a.metal(-34, -49, 10, 7, true);
      a.metal(25, -49, 9, 7, true);
      // The paint chips and carved pomegranate remain when the number is gone.
      a.wood(-16, -43, 32, 14, true);
      a.rect(-14, -40, 7, 2, '#6598ae');
      a.rect(-14, -38, 3, 3, '#3a6089');
      a.ellipse(8, -35, 3, 3, '#cf9f74');
      a.line(6, -40, 8, -38, '#cf9f74');
      a.line(10, -40, 8, -38, '#cf9f74');
      a.bolt(-13, -33); a.bolt(13, -33);
      break;
    }
    case 'enamelPlate': {
      const blue = state !== 1;
      const fruit = state !== 0;
      a.shadow(0, 0, 38);
      a.wood(-14, -22, 29, 18, true);
      a.metal(-17, -24, 34, 16, true);
      a.rect(-14, -22, 28, 12, blue ? '#356992' : '#713b51');
      a.line(-13, -21, 13, -21, blue ? '#83b2bf' : '#b98787');
      if (blue) a.line(-10, -11, 11, -11, '#83b2bf');
      a.bolt(-14, -19); a.bolt(14, -19);
      if (fruit) {
        a.ellipse(8, -16, 3, 3, GOLD);
        a.line(6, -21, 8, -19, GOLD); a.line(10, -21, 8, -19, GOLD);
        a.dot(8, -15, '#9d735f');
      } else {
        for (const [x, y] of [[6, -16], [10, -16], [8, -18], [8, -14]] as const) a.dot(x, y, PAPER);
        a.dot(8, -16, '#e7ae71');
      }
      a.wood(-13, -8, 5, 8, true); a.wood(9, -8, 5, 8, true);
      break;
    }
    case 'courierPhone': {
      a.shadow(0, 0, 41);
      a.stone(-15, -7, 31, 7);
      a.wood(-6, -46, 12, 39, true);
      a.metal(-18, -59, 36, 9);
      a.wood(-16, -52, 32, 28, true);
      a.metal(-13, -48, 26, 20);
      a.metal(-11, -48, 7, 13, true);
      a.ellipse(-8, -47, 4, 2, IRON_L);
      a.ellipse(-8, -36, 4, 2, IRON_L);
      a.line(-7, -36, -5, -30, '#9a7c62');
      a.line(-5, -30, -1, -31, '#9a7c62');
      a.rect(0, -46, 9, 12, '#242638');
      a.rect(1, -45, 7, 3, on ? TEAL : '#b69064');
      for (let y = -39; y <= -36; y += 3) for (let x = 2; x <= 7; x += 3) a.dot(x, y, '#a28c7d');
      a.metal(8, -27, 6, 4, true);
      if (on) {
        a.rect(-12, -23, 13, 9, PAPER);
        a.line(-10, -20, -2, -20, '#626c68');
        a.line(-10, -17, -4, -17, '#626c68');
      }
      break;
    }
    case 'routeRegister': {
      a.shadow(0, 0, 58);
      a.stone(-28, -6, 15, 6);
      a.metal(-24, -29, 9, 23);
      a.metal(-28, -34, 17, 7, true);
      a.line(-21, -27, -4, -15, '#7d6d70', 3);
      a.line(-21, -27, -31, -19, IRON_L, 2);
      a.bolt(-21, -27, true);
      a.wood(5, -29, 6, 29, true);
      a.wood(-8, -51, 39, 25, true);
      a.rect(-5, -48, 33, 19, PAPER);
      a.line(-3, -45, 22, -45, '#857265');
      a.line(-1, -34, 7, -34, '#527c79', 2);
      if (state === 1) {
        a.line(7, -34, 13, -37, '#9b575b', 1);
        a.line(13, -41, 26, -41, '#527c79', 2);
      } else {
        a.line(7, -34, 26, -34, '#527c79', 2);
      }
      if (state === 2) {
        a.line(-1, -32, 25, -32, '#538b85', 1);
        a.line(21, -35, 25, -32, '#538b85', 1);
      }
      a.bolt(-5, -47); a.bolt(28, -47);
      break;
    }
    case 'wheelFrame': {
      a.shadow(0, 0, 34);
      a.line(0, -10, -19, -27, OUT, 4);
      a.line(0, -11, -19, -27, '#ada285', 2);
      a.wood(-25, -30, 13, 4);
      a.circle(0, -10, 11, OUT);
      a.circle(0, -10, 10, '#64544d');
      a.circle(0, -10, 8, '#282735');
      a.circle(0, -10, 9, on ? '#7eb5a4' : '#c09b69', false);
      a.ellipse(0, -10, 2, 2, IRON_L);
      a.dot(0, -2, '#a87858');
      break;
    }
    case 'mountainBeacon': {
      a.shadow(0, 0, 57);
      a.stone(-19, -8, 38, 8);
      a.stone(-12, -28, 24, 22);
      a.stone(-15, -31, 30, 5);
      for (const x of [-13, 10]) a.metal(x, -54, 3, 25);
      a.metal(-15, -55, 30, 4, true);
      a.metal(-10, -60, 20, 5);
      a.metal(-6, -63, 12, 3, true);
      a.rect(-9, -50, 18, 18, on ? '#765e51' : '#383345');
      a.ellipse(0, -38, 8, 4, on ? '#cb985d' : '#726052');
      if (on) {
        a.ellipse(0, -44, 5, 7, '#dc925a');
        a.ellipse(0, -43, 3, 5, '#f3c47a');
        a.ellipse(0, -42, 1, 3, '#ffe4aa');
      }
      a.metal(-10, -33, 20, 3, true);
      a.bolt(-10, -52); a.bolt(10, -52);
      a.line(-9, -48, -9, -34, '#856b5e');
      break;
    }
    case 'millSack': {
      a.shadow(0, 0, 31);
      const seam = on ? '#bd9c6c' : '#795c50';
      a.ellipse(0, -8, 12, 9, OUT);
      a.ellipse(-1, -9, 10, 8, '#b38f68');
      a.ellipse(-3, -10, 7, 6, '#cfac7b');
      a.line(-8, -6, -5, -3, '#76564d');
      a.line(5, -14, 8, -11, seam);
      a.line(8, -10, 8, -5, seam);
      a.wood(-4, -21, 8, 5);
      a.line(-5, -17, 5, -17, '#6d4b41', 2);
      a.line(-3, -19, 2, -20, '#dfba8c');
      a.rect(-4, -12, 9, 6, '#8b5553');
      a.line(-2, -10, 0, -8, PAPER);
      a.line(1, -9, 3, -10, PAPER);
      if (on) {
        a.ellipse(-12, -2, 8, 3, '#4a3435');
        a.ellipse(-12, -3, 7, 3, '#b07852');
        a.line(-15, -4, -10, -5, '#e0b782');
      }
      break;
    }
    case 'millChock': {
      a.stone(-16, -4, 32, 4);
      a.metal(-14, -6, 28, 5);
      a.bolt(-11, -4); a.bolt(10, -4);
      if (on) {
        a.wood(3, -9, 10, 4);
        a.line(-12, -6, 0, -6, TEAL);
      } else {
        a.line(-11, -6, 8, -14, OUT, 5);
        a.line(-10, -6, 8, -13, '#a27c56', 3);
        a.line(-7, -8, 8, -14, '#dfb17b');
        a.metal(7, -18, 7, 8, true);
      }
      break;
    }
    case 'millPulley': {
      const r = state & 2 ? 17 : 33;
      a.circle(0, 0, r + 2, OUT);
      a.circle(0, 0, r, on ? '#946b51' : '#78584c');
      a.circle(0, 0, r - 4, '#31292f');
      a.circle(0, 0, r - 2, on ? '#c79b6a' : '#ab8262', false);
      a.circle(0, 0, r - 5, '#75564c', false);
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6;
        const dx = Math.round((r - 1) * Math.cos(angle)), dy = Math.round((r - 1) * Math.sin(angle));
        a.dot(dx, dy, '#d2a67d');
      }
      break;
    }
    case 'millCounterweight': {
      a.metal(-9, -31, 18, 31);
      a.stone(-7, -28, 14, 8);
      a.stone(-7, -19, 14, 8);
      a.stone(-7, -10, 14, 8);
      a.metal(-11, -29, 4, 28);
      a.metal(7, -29, 4, 28);
      a.metal(-11, -4, 22, 4);
      a.bolt(-9, -25); a.bolt(8, -9);
      a.circle(0, -32, 3, BRASS, false);
      break;
    }
    case 'millCoupler': {
      a.shadow(0, 0, 42);
      a.wood(-15, -20, 30, 19, true);
      a.metal(-19, -24, 38, 17);
      a.circle(-7, -16, 5, '#302530');
      a.circle(8, -16, 5, '#302530');
      a.circle(-7, -16, 3, BRASS);
      a.circle(8, -16, 3, BRASS);
      a.line(-5, -15, on ? 8 : 1, on ? -15 : -26, '#b69a7a', 3);
      a.wood(on ? 7 : -1, on ? -18 : -29, 7, 4);
      if (on) a.dot(14, -20, TEAL);
      a.bolt(-16, -21); a.bolt(15, -10);
      break;
    }
    case 'daylightFrame': {
      a.shadow(0, 0, 77);
      a.stone(-36, -51, 12, 51);
      a.stone(24, -51, 12, 51);
      for (let y = -83; y < -44; y++) {
        const half = Math.round(29 * Math.sqrt(1 - ((Math.max(0, -56 - y)) / 29) ** 2));
        if (half < 1) continue;
        a.line(-half - 7, y, half + 7, y, y % 6 === 0 ? '#857062' : '#6a5751');
        a.line(-half, y, half, y, on ? (y < -67 ? '#f5dd9a' : '#d8aa72') : '#3c2e3d');
      }
      a.stone(-36, -46, 72, 7);
      if (!on) {
        a.wood(-24, -72, 48, 31, true);
        a.metal(-23, -58, 46, 5, true);
        for (const x of [-18, -3, 13]) a.bolt(x, -57, true);
      } else {
        a.wood(-24, -87, 48, 11, true);
        a.metal(-23, -79, 46, 4, true);
        a.line(-21, -44, 21, -44, '#f3ca8b', 2);
      }
      a.line(0, on ? -76 : -42, 0, -91, '#ab8d66');
      a.line(0, -91, 43, -91, '#b29a70');
      a.circle(43, -91, 3, BRASS, false);
      a.line(43, -89, 43, on ? -54 : -74, '#9c875e');
      a.stone(37, on ? -54 : -74, 12, 15);
      a.line(43, on ? -39 : -59, 43, -15, '#9b785c');
      a.metal(-13, -23, 27, 23);
      a.circle(0, -17, 12, OUT);
      a.circle(0, -17, 10, BRASS, false);
      a.line(-6, -24, 6, -10, '#a8977d', 2);
      a.line(-6, -10, 6, -24, '#a8977d', 2);
      a.bolt(0, -17);
      a.line(2, -19, on ? 14 : 10, on ? -28 : -14, '#ceaa77', 2);
      a.metal(on ? 11 : 8, on ? -30 : -16, 7, 4, true);
      break;
    }
    case 'riverBrake': {
      a.shadow(0, 0, 36);
      a.wood(-17, -11, 34, 12);
      a.metal(-13, on ? -8 : -15, 26, 8);
      for (let i = -9; i <= 9; i += 6) a.bolt(i, on ? -5 : -12, true);
      a.metal(-5, on ? -8 : -18, 10, 5, true);
      break;
    }
    case 'gauge': {
      a.shadow(0, 0, 37);
      a.wood(-15, -52, 5, 53, true); a.wood(10, -52, 5, 53, true);
      a.wood(-16, -54, 32, 5);
      a.rect(-9, -49, 18, 44, '#d2ba8d');
      a.rect(-8, -48, 2, 42, '#e7cea1');
      a.rect(5, -48, 3, 42, '#5a757b');
      a.rect(5, on ? -9 : -33, 3, on ? 3 : 27, '#77a7af');
      for (let i = 0; i < 7; i++) a.line(-4, -44 + i * 6, i % 2 ? -1 : 2, -44 + i * 6, '#6b5e50');
      a.line(-7, -27, 8, -27, '#a44f41', 2);
      a.metal(-17, -5, 34, 5);
      for (const xx of [-13, 12]) { a.bolt(xx, -48); a.bolt(xx, -3); }
      if (state & 2) {
        a.wood(19, -43, 5, 43, true);
        a.line(21, -42, 21, -48, PAPER, 2);
        a.line(21, -48, 17, -44, PAPER); a.line(21, -48, 25, -44, PAPER);
      }
      break;
    }
    case 'diverStation': {
      // Рыбацкая сушилка: стойки на берегу, сеть и деревянные поплавки вместо сплошной стенки.
      a.shadow(4, 0, 48);
      a.wood(-17, -42, 5, 42, true); a.wood(18, -46, 5, 46, true);
      a.line(-19, -44, 21, -49, OUT, 4); a.line(-18, -45, 21, -50, WOOD_L, 2);
      a.line(-15, -35, 19, -40, '#b79e75');
      for (let i = 0; i < 6; i++) {
        const x = -14 + i * 5;
        a.line(x, -35 - (i >> 1), x + 9, -16, '#716b59');
        a.line(x + 5, -36 - (i >> 1), x - 2, -18, '#8c8162');
        a.ellipse(x, -36 - (i >> 1), 2, 1, '#c18b5d');
      }
      a.wood(-22, -12, 21, 12);
      a.ellipse(-13, -14, 10, 4, '#302c3b');
      for (let i = 0; i < 3; i++) a.ellipse(-13, -13 + i * 2, 8 - i, 2, i === 1 ? '#8d6d55' : '#b79b6e');
      a.lamp(18, -18, true, true);
      if (on) {
        a.line(28, -47, 28, -2, OUT, 3); a.line(29, -47, 29, -4, WOOD_L);
        for (let i = 0; i < 17; i++) a.line(29 + i, -45 + (i >> 2), 29 + i, -36 + (i >> 2), i % 5 ? '#d1d6c6' : '#e7e1ce');
        a.line(30, -44, 44, -40, '#f6edd5');
      }
      break;
    }
    case 'signalBell': {
      a.shadow(0, 0, 49);
      a.wood(-23, -43, 5, 43, true); a.wood(18, -43, 5, 43, true);
      a.line(-23, -31, -13, -43, '#4b3630', 3);
      a.line(22, -31, 12, -43, '#4b3630', 3);
      a.wood(-26, -48, 52, 7);
      a.bolt(-20, -44, true); a.bolt(20, -44, true);
      a.circle(0, -38, 3, IRON_L, false);
      a.line(0, -36, 0, -32, OUT, 3);
      for (let v = 0; v < 17; v++) {
        const half = 4 + Math.floor(v * v / 47);
        a.line(-half - 1, v - 32, half + 1, v - 32, OUT);
        a.line(-half, v - 32, half, v - 32, v > 13 ? '#886145' : BRASS);
        a.dot(-half + 2, v - 32, v < 14 ? GOLD : '#c69a61');
      }
      a.ellipse(0, -15, 12, 3, '#4e3c34');
      a.line(-10, -16, 10, -16, '#bd935e');
      a.circle(1, -14, 2, GOLD);
      a.line(1, -12, 1, -2, on ? '#90bdaa' : '#aa8d67', 2);
      if (on) {
        a.line(1, -4, 23, -5, TEAL, 2);
        a.line(23, -5, 42, 2, '#7a9c91', 2);
        a.circle(19, -5, 3, '#acdad0', false);
      } else a.ellipse(2, -2, 5, 2, '#927351');
      break;
    }
    case 'diveLines': {
      // Тросы задают направление без новых табличек. У верхнего остаются светлые поплавки.
      a.line(16, -6, 3, -12, '#343c42', 3);
      a.line(3, -12, -9, -31, '#4b5b54', 3);
      a.line(-9, -31, -30, -41, '#859a79', 2);
      a.line(-30, -41, -54, -44, '#89a18a', 2);
      for (const [x, y] of [[4, -13], [-12, -33], [-30, -41], [-48, -43]] as const) {
        a.ellipse(x, y, 4, 3, '#405c62'); a.ellipse(x - 1, y - 1, 3, 2, '#e1c893');
        a.dot(x - 2, y - 2, '#fff0c8');
      }
      a.line(16, -5, 0, 1, '#716552', 2);
      a.line(0, 1, -8, 16, '#776a53', 2);
      a.line(-8, 16, -28, 23, '#76604c', 2);
      a.line(-28, 23, -53, 23, '#71634e', 2);
      a.circle(15, -5, 4, OUT, false); a.circle(14, -6, 3, IRON_L, false);
      const tip = on ? -19 : -40, sign = on ? 1 : -1;
      a.line(tip - sign * 7, 19, tip, 23, '#a29272', 2);
      a.line(tip, 23, tip - sign * 7, 27, '#a29272', 2);
      break;
    }
    case 'drownedKitchen': {
      a.wood(-34, -7, 68, 7); a.wood(-32, -38, 4, 36, true); a.wood(28, -38, 4, 36, true);
      a.wood(-32, -38, 64, 4);
      a.line(-28, -28, 28, -29, '#705b53');
      if (state & 2) {
        // Rings left by the cups, and one upright cup still within a child's reach.
        a.ellipse(-17, -28, 4, 1, '#b19172');
        a.ellipse(-6, -28, 4, 1, '#b99c80');
        a.ellipse(5, -28, 4, 1, '#aa8e76');
        a.rect(15, -34, 8, 5, '#c29172');
        a.ellipse(19, -34, 4, 2, '#dcc4a2');
        a.line(17, -34, 21, -34, '#604b52');
        a.circle(24, -32, 2, '#b37f64', false);
        a.line(16, -30, 22, -30, '#8b505b');
      }
      a.line(-28, -25, 28, -26, '#443c43');
      a.ellipse(-20, -12, 9, 8, '#3b3334'); a.ellipse(-20, -13, 8, 7, '#9b6651');
      a.ellipse(-20, -19, 6, 2, '#bb906b'); a.ellipse(-20, -20, 4, 1, '#56413b');
      a.line(-24, -10, -15, -10, '#d3a47d');
      a.ellipse(16, -15, 10, 10, '#402d32'); a.ellipse(16, -16, 9, 9, '#ad8f6f');
      a.ellipse(16, -16, 6, 6, '#586962'); a.ellipse(16, -16, 3, 3, '#cbab7e');
      a.dot(14, -19, '#dacca0');
      a.line(-3, -34, 1, -26, '#9b8463'); a.line(1, -26, 1, -14, '#9b8463');
      a.circle(2, -13, 3, '#b39974', false);
      a.line(-1, -5, 5, -5, on ? TEAL : '#a67d64');
      break;
    }
    case 'shutterLatch': {
      a.wood(-16, -8, 33, 12);
      a.metal(-12, -12, 25, 12);
      a.circle(0, -10, 6, '#252737', false);
      a.circle(on ? 3 : 0, on ? -15 : -10, 5, on ? TEAL : BRASS, false);
      a.line(-3, on ? -15 : -9, 2, on ? -17 : -11, GOLD);
      a.bolt(-10, -6); a.bolt(10, -6);
      break;
    }
    case 'shutterRaft': {
      a.wood(-40, 0, 80, 8);
      for (const x of [-33, 29]) {
        a.metal(x, 1, 5, 6);
        a.bolt(x + 2, 3, true);
      }
      a.line(-35, 2, 34, 2, on ? '#acaa87' : '#8e6d55');
      a.line(-32, 5, 31, 5, '#4e3b3d');
      break;
    }
    case 'markedJamb': {
      if (state & 2) {
        // A new, freestanding growth board on the Bell deck; the old frame stays in the house.
        a.wood(-9, -45, 18, 43, true);
        a.wood(-13, -4, 26, 4);
        a.bolt(0, -40); a.bolt(0, -6);
        a.line(-8, -20, 2, -20, PAPER);
        a.line(-8, -31, 5, -31, TEAL);
        a.dot(5, -29, TEAL);
        break;
      }
      a.wood(-18, -45, 9, 45, true); a.wood(10, -45, 7, 45, true);
      a.wood(-20, -48, 39, 6);
      a.rect(-9, -40, 19, 40, '#352b36');
      a.line(-9, -39, -9, -2, '#947052');
      a.line(8, -39, 8, -2, '#605047');
      a.wood(-11, -39, 7, 39, true);
      for (let i = 0; i < 9; i++) a.line(-10, -35 + i * 4, i % 2 ? -5 : -6, -35 + i * 4, on && i === 2 ? TEAL : PAPER);
      a.bolt(-13, -44); a.bolt(13, -44);
      break;
    }
    case 'spillWheel': {
      // Подводный привод в клёпаной раме. Вращение запекается в восемь пиксельных фаз.
      a.wood(-25, -11, 50, 18);
      a.metal(-27, -14, 7, 23); a.metal(20, -14, 7, 23);
      a.metal(-23, -62, 46, 5);
      a.metal(-20, -60, 4, 62); a.metal(16, -60, 4, 62);
      a.circle(0, -18, 22, OUT);
      a.circle(0, -18, 20, '#54666b');
      a.circle(0, -18, 17, '#293842');
      a.circle(0, -18, 19, '#788984', false);
      for (let i = 0; i < 6; i++) {
        const ang = i * Math.PI / 3 + (state & 7) * Math.PI / 24;
        const x = Math.round(Math.cos(ang) * 15), y = Math.round(Math.sin(ang) * 15);
        a.line(0, -18, x, y - 18, '#858d80', 3);
        a.line(x, y - 18, Math.round(x * .88 - y * .25), Math.round(y * .88 + x * .25) - 18, BRASS, 3);
      }
      a.bolt(0, -18, true); a.bolt(-17, -55); a.bolt(17, -55);
      a.metal(-7, -66, 14, 10);
      a.rect(-4, -63, 8, 4, state & 8 ? TEAL : '#a97c52');
      break;
    }
    case 'floodStand': {
      a.desk(-18, -22, 43, 22);
      a.wood(-19, -46, 42, 25);
      a.circle(-14, -43, 1, IRON_L); a.circle(17, -43, 1, IRON_L);
      if (on) a.book(2, -31, true, true);
      else {
        a.line(-11, -41, 11, -41, '#b59671');
        a.line(-12, -29, 13, -29, '#9e805f');
        a.line(15, -41, 15, -29, '#866b58');
      }
      break;
    }
    case 'floodBook': {
      a.wood(-13, -4, 25, 4);
      a.metal(-11, -8, 20, 5);
      a.rect(-12, -16, 23, 9, '#553746');
      a.line(-11, -16, 8, -16, '#9a6052');
      a.line(-10, -13, 9, -13, '#ddc999', 2);
      a.line(-7, -12, 7, -12, '#aa896f');
      a.line(2, -17, 4, -5, '#b65361', 2);
      a.dot(3, -11, '#e99a90');
      break;
    }
    case 'brace': {
      a.shadow(0, 0, 32);
      a.wood(-15, -9, 30, 10);
      a.metal(-12, -12, 24, 8);
      a.metal(-5, -14, 10, 7, true);
      a.rect(-2, -12, 4, 5, '#34313b');
      for (const xx of [-10, 10]) a.bolt(xx, -8, true);
      a.rect(-2, -4, 4, 2, on ? TEAL : BRASS);
      break;
    }
  }
  // Trim transparent padding; a whole set of room props costs far less than one room canvas.
  const p = a.p;
  let left = p.w, top = p.h, right = 0, bottom = 0;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.get(x, y)) {
    left = Math.min(left, x); top = Math.min(top, y);
    right = Math.max(right, x); bottom = Math.max(bottom, y);
  }
  const cropped = new Pix(right - left + 1, bottom - top + 1);
  for (let y = top; y <= bottom; y++) {
    const row = p.data.subarray((y * p.w + left) * 4, (y * p.w + right + 1) * 4);
    cropped.data.set(row, (y - top) * cropped.w * 4);
  }
  return { canvas: cropped.toCanvas(), x: left - X, y: top - Y };
}

/** x/y are the object's centre at the floor; state is a small discrete visual variant. */
export function drawStoryProp(ctx: CanvasRenderingContext2D, kind: StoryProp, x: number, y: number, state = 0): void {
  state = Math.max(0, Math.min(15, Math.trunc(state)));
  // Key by the prop name so independently added room art cannot alias.
  const key = `${kind}:${state}`;
  let art = cache.get(key);
  if (!art) {
    art = paint(kind, state);
    cache.set(key, art, canvasBytes(art.canvas));
  }
  ctx.drawImage(art.canvas, Math.round(x + art.x), Math.round(y + art.y));
}
