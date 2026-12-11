/** Сборка всех спрайтов в атлас при запуске. */
import { getAtlas } from './atlas';
import { buildHeroSprites } from './hero';
import { grid, spriteFromAscii } from './pixels';
import { buildEntitySprites } from './entsprites';
import { buildPropSprites } from './propsprites';

let built = false;

export function buildSprites(): void {
  if (built) return;
  buildHeroSprites();
  buildUiSprites();
  buildEntitySprites();
  buildPropSprites();
  built = true;
}

/** Запечённый атлас и все данные героя установлены одной операцией до первого кадра. */
export function spritesReady(): void {
  built = true;
}

function buildUiSprites(): void {
  const at = getAtlas();
  const heart = grid(`
    .rr.rr.
    rWrrrrr
    rWrrrrr
    rrrrrrr
    .rrrrr.
    ..rrr..
    ...r...
  `);
  at.add('ui_heart', spriteFromAscii(heart, { r: '#ff2a5a', W: '#ffc8d8' }, '#1a0610'), 0, 0, { flip: false });
  at.add('ui_heart_empty', spriteFromAscii(heart, { r: '#3a1a2a', W: '#4a2a3a' }, '#1a0610'), 0, 0, { flip: false });
  const half = grid(`
    .rr.rr.
    rWrrrrr
    rWrrrrr
    rrrrrrr
    .rrrrr.
    ..rrr..
    ...r...
  `).map((r) => r.slice(0, 4) + r.slice(4).replace(/[rW]/g, 'e'));
  at.add('ui_heart_half', spriteFromAscii(half, { r: '#ff2a5a', W: '#ffc8d8', e: '#3a1a2a' }, '#1a0610'), 0, 0, { flip: false });
  const coin = grid(`
    .yyy.
    yYoyy
    yoYoy
    yyoyy
    .yyy.
  `);
  at.add('ui_coin', spriteFromAscii(coin, { y: '#e8b43a', Y: '#fff0a0', o: '#9a6a1a' }, '#1a1006'), 0, 0, { flip: false });
  const orb = grid(`
    ..ll..
    .lLLl.
    lLWLll
    lLLLll
    .llll.
    ..ll..
  `);
  at.add('ui_orb', spriteFromAscii(orb, { l: '#ffb02a', L: '#ffd46b', W: '#ffffff' }, '#1a1006'), 0, 0, { flip: false });
  at.add('ui_orb_empty', spriteFromAscii(orb, { l: '#3a2a1a', L: '#4a3a2a', W: '#5a4a3a' }, '#1a1006'), 0, 0, { flip: false });
}
