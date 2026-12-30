// Исполняемые примеры правил. В сборку игры этот файл не входит.
export const READY = 0, MISSED = 1, AWAY = 2, WAITING = 3, DONE = 4;
export function nextVisit(previous, event, threshold, roll) {
  const state = [READY, MISSED, AWAY, WAITING, DONE].includes(previous) ? previous : READY;
  if (state === DONE) return DONE;
  if (state === WAITING) return event === 'complete' ? DONE : WAITING;
  if (event === 'teaOutside' && (state === MISSED || state === AWAY)) return READY;
  if (state === MISSED && event === 'left') return AWAY;
  if (state === AWAY && event === 'returned') return MISSED;
  if (state === AWAY && event === 'outsideStep') return READY;
  if (state !== READY || event !== 'eligible') return state;
  if (!Number.isInteger(roll) || roll < 0 || roll >= 10000) throw new RangeError('draw');
  if (!Number.isInteger(threshold) || threshold < 0 || threshold > 10000) throw new RangeError('rate');
  return roll < threshold ? WAITING : MISSED;
}
export function viewChoice(x, [wide, close]) {
  return Math.abs(x - wide) <= Math.abs(x - close) ? 1 : 2;
}
export function chooseBlock({rush, pending, ending, phase}) {
  if (rush) return 'off';
  if (ending) return ['duty','defer','dawn'].includes(ending) ? 'replay' : 'legacy';
  if (!pending) return 'off';
  return ['look','wall','name','choice'][phase] ?? 'look';
}
export function covered(playerX, floorY, rayX, bottomY, grounded) {
  return grounded && Math.abs(bottomY - floorY) <= 8 && Math.abs(playerX - rayX) <= 16;
}
