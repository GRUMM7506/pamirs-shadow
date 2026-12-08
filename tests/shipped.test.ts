/**
 * Набор из сборки (`src/mod/game.json`) — то, что увидят игроки. Отдельным файлом: набор применяется
 * к чистой игре, как при настоящем запуске.
 */
import { describe, expect, it } from 'vitest';
import shipped from '../src/mod/game.json';
import { applyPack, checkPack, readPack } from '../src/mod/pack';
import { validateWorld } from '../src/world/validator';
import { allRooms } from '../src/world/world';

describe('набор из сборки', () => {
  const p = readPack(shipped)!;
  it('читается и не содержит ошибок: с ошибками игра его не примет', () => {
    expect(p).not.toBeNull();
    expect(checkPack(p).filter((i) => i.level === 'error')).toEqual([]);
  });
  it('если он меняет комнаты или движение героя — игра с ним проходима от начала до финала', () => {
    const moves = Object.keys(p.values).some((k) => k.startsWith('move.'));
    if (!Object.keys(p.rooms).length && !moves) return;
    expect(applyPack(p).filter((i) => i.level === 'error')).toEqual([]);
    const rep = validateWorld(allRooms(), { start: 'c_roof', final: 'h_throne' });
    expect(rep.errors).toEqual([]);
  }, 180_000);
});
