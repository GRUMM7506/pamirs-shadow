import { describe, expect, it, vi } from 'vitest';
import { VIEW_W, setView, SAFE_H, SAFE_W } from '../src/config';
import { textWidth } from '../src/gfx/font';
import { fitToast, fitBottomToast } from '../src/ui/toastfit';
import { clearZones, hitZone, overlap, reserve, zoneAt, type Box } from '../src/ui/layout';
import { TouchControls, reserveTouch } from '../src/ui/touch';
import type { Game } from '../src/game/game';

const LONG = 'Пробел — удар. В прыжке Стрелка вниз + Пробел — удар вниз, от врага отскочишь';
/** 5 сердец и мини-карта: свободно от 66 до 388. */
const L5 = 8 + 5 * 10 + 8;
const MAP = VIEW_W - 78 - 6 - 8;

describe('всплывающая подсказка', () => {
  it('короткая — одной строкой по центру экрана', () => {
    const f = fitToast('Нужен воздух! Всплывай.', L5, MAP);
    expect(f.lines.length).toBe(1);
    expect(f.cx).toBe(VIEW_W / 2);
    expect(f.y).toBe(12);
  });
  it('длинная переносится и не заходит ни на сердца, ни под мини-карту', () => {
    expect(textWidth(LONG)).toBeGreaterThan(MAP - L5);
    const f = fitToast(LONG, L5, MAP);
    expect(f.lines.length).toBeGreaterThan(1);
    expect(f.lines.join(' ')).toBe(LONG);
    for (const l of f.lines) expect(textWidth(l)).toBeLessThanOrEqual(f.w);
    expect(f.cx - f.w / 2).toBeGreaterThanOrEqual(L5);
    expect(f.cx + f.w / 2).toBeLessThanOrEqual(MAP);
  });
  it('строки примерно поровну, без хвостика в одно слово', () => {
    const f = fitToast(LONG, L5, MAP);
    const ws = f.lines.map((l) => textWidth(l));
    expect(Math.min(...ws)).toBeGreaterThan(Math.max(...ws) * 0.6);
  });
  it('много сердец — сдвигается в свободное место, а когда его нет — строкой ниже и всё равно на экране', () => {
    const many = 8 + 14 * 10 + 8;
    const f = fitToast(LONG, many, MAP);
    expect(f.y).toBe(12);
    expect(f.cx - f.w / 2).toBeGreaterThanOrEqual(many);
    expect(f.cx + f.w / 2).toBeLessThanOrEqual(MAP);
    // сердца крупного интерфейса дошли почти до карты
    const g = fitToast(LONG, 300, MAP);
    expect(g.y).toBeGreaterThan(50);
    expect(g.cx - g.w / 2).toBeGreaterThanOrEqual(10);
    expect(g.cx + g.w / 2).toBeLessThanOrEqual(VIEW_W - 10);
  });
});


describe('нижняя игровая подсказка', () => {
  const cases = [
    { view: [640, 270, 16, 4, 16, 6], scale: 1.35 },
    { view: [480, 270, 0, 0, 0, 0], scale: 1.35 },
    { view: [480, 360, 0, 0, 0, 0], scale: 1 },
    { view: [480, 270, 12, 12, 12, 12], scale: 1.5 },
  ];
  for (const {view, scale} of cases) {
    it('целиком в безопасной нижней части, включая переносы RU/TG/EN: ' + view.join('/'), () => {
      setView(view[0]!,view[1]!,view[2]!,view[3]!,view[4]!,view[5]!);
      try {
        const boxes: Box[] = [
          {x:0,y:0,w:100,h:72},
          {x:SAFE_W-110,y:0,w:110,h:56},
          {x:SAFE_W-206,y:SAFE_H-118,w:206,h:118},
          {x:12,y:SAFE_H-110,w:95,h:100},
          {x:SAFE_W/2-45,y:SAFE_H-12,w:90,h:12},
        ];
        for (const line of [
          LONG,
          'Тугмаи зарбаро нигоҳ дору сар деҳ — зарбаи сахт.',
          'Hold Strike and release it, then Jump to bounce clear.',
          'Прыжок — прыжок',
        ]) {
          const f = fitBottomToast(line,scale,(x,y,w,h)=>boxes.find(b=>overlap(x,y,w,h,b.x,b.y,b.w,b.h))?.y??null)!;
          expect(f).toBeTruthy();
          expect(f.lines.join(' ')).toBe(line);
          expect(f.x).toBeGreaterThanOrEqual(6);
          expect(f.x+f.w).toBeLessThanOrEqual(SAFE_W-6);
          expect(f.y+f.h).toBeLessThanOrEqual(SAFE_H-8);
          expect(f.y+f.h).toBeGreaterThan(SAFE_H*.49);
          expect(boxes.every(b=>!overlap(f.x-4,f.y-4,f.w+8,f.h+8,b.x,b.y,b.w,b.h))).toBe(true);
          expect(f.lines.every(l=>textWidth(l)*scale<=f.w-30*scale)).toBe(true);
        }
      } finally { setView(480,270); }
    });
  }
  it('не накладывает плашку на полосу стража и FPS без тача',()=>{
    setView(480,270);
    const b = {x:126,y:230,w:228,h:40};
    const f = fitBottomToast('Удар — Z',1,(x,y,w,h)=>overlap(x,y,w,h,b.x,b.y,b.w,b.h)?b.y:null)!;
    expect(f.y+f.h+4).toBeLessThanOrEqual(b.y);
    expect(f.y).toBeGreaterThan(170);
  });
});


it('real touch button and label geometry: all supported sizes, offsets, languages and usual safe frames',()=>{
  vi.stubGlobal('matchMedia',()=>({matches:true}));
  const settings={lang:'ru',touchSize:1,touchOffsetX:0,touchOffsetY:0};
  const game={settings,input:{device:'touch'},scene:{id:'Play',has:()=>true}} as unknown as Game;
  const touch=new TouchControls(game,{} as HTMLCanvasElement);
  touch.active=true;
  let count=0;
  try {
    for(const [w,h,il,it,ir,ib] of [[640,270,16,4,16,6],[480,270,0,0,0,0],[480,360,0,0,0,0]]){
      setView(w!,h!,il!,it!,ir!,ib!);
      for(const touchSize of [.7,1,1.5])for(const touchOffsetX of [-40,0,40])for(const touchOffsetY of [-40,0,20])for(const lang of ['ru','tg','en']){
        Object.assign(settings,{touchSize,touchOffsetX,touchOffsetY,lang});
        clearZones();
        reserve(0,0,85,62);
        reserve(SAFE_W-116,4,82,48);
        reserve(SAFE_W/2-45,SAFE_H-12,90,12);
        reserveTouch(true);
        for(const line of [LONG,'Прыжок — прыжок','Hold Strike and release it, then Jump to bounce clear.']){
          const card=fitBottomToast(line,1.35,(x,y,w,h)=>{const i=hitZone(x,y,w,h);return i<0?null:zoneAt(i).y;});
          expect(card,JSON.stringify({w,h,touchSize,touchOffsetX,touchOffsetY,lang,line})).not.toBeNull();
          const f=card!;
          expect(f.y+f.h).toBeGreaterThan(SAFE_H*.42);
          expect(hitZone(f.x-4,f.y-4,f.w+8,f.h+8)).toBe(-1);
          expect(f.lines.join(' ')).toBe(line);
          count++;
        }
      }
    }
    expect(count).toBe(729);
  }finally{setView(480,270);vi.unstubAllGlobals();clearZones();}
});
