import { expect, test } from 'vitest';
import { fannBucket } from '../src/world/expedition-fann-bucket';
import { previewOpenings } from '../src/world/preview-passages';
import { FANN_SIPHON_GATE } from '../src/world/fann-siphon';
import { checkRoomShape } from '../src/world/room';
import { makeFannSaltLift } from '../src/world/expedition-fann-salt-lift';
import { FANN_SALT_LIFT_BRAKE, SALT_LIFT_LAYOUT, isAuthoredFannSaltLift, saltLiftNext, saltLiftCheckpoint } from '../src/world/fann-salt-lift';

test('salt cage shaft has a reciprocal bucket mouth and no premature exits', () => {
  for (const pairedScale of [false,true]) {
    const room = makeFannSaltLift(pairedScale);
    expect(isAuthoredFannSaltLift(room)).toBe(true);
    expect(checkRoomShape(room)).toEqual([]);
    expect(room.rows).toHaveLength(170);
    expect(room.rows.every(r => r.length === 180)).toBe(true);
    expect(room.rows[169]!.slice(73,77)).toBe('....');
    expect(room.rows[34]!.slice(73,77)).toBe(pairedScale ? '....' : '####');
    expect(room.rows[0]!.slice(163,167)).toBe('####');
    expect(room.ents?.some(e => e.type === 'gate' && e.flag === FANN_SALT_LIFT_BRAKE)).toBe(pairedScale);
  }
});

test('the cage and passenger have a clear vertical shaft plus a hard safety floor', () => {
  const room = makeFannSaltLift(true);
  const { docks, rail } = SALT_LIFT_LAYOUT;
  for (let y = docks[2] - 2; y <= docks[0]; y++) {
    expect(room.rows[y]!.slice(rail[0]-1,rail[0]+rail[1]+1)).toMatch(/^[.=]\.{8}[.=]$/);
  }
  expect(room.rows[162]!.slice(rail[0],rail[0]+rail[1])).toBe('########');
});

test('the middle brake unlocks the top but does not block a return', () => {
  expect(saltLiftNext(0,false)).toBe(1);
  expect(saltLiftNext(1,false)).toBe(0);
  expect(saltLiftNext(1,true)).toBe(2);
  expect(saltLiftNext(2,true)).toBe(0);
});

test('the live d414/d415 pair is symmetric and keeps native ability/legacy recovery', () => {
  const room = makeFannSaltLift(false);
  for (const seams of [previewOpenings(fannBucket,room,0,-1),previewOpenings(room,fannBucket,2,10)]) {
    expect(seams).toHaveLength(3);
    expect(seams.every(s => s.gates.includes(FANN_SIPHON_GATE))).toBe(true);
  }
  const old = {flags:{'sogd_public:open':1,fann_echo_addressed:1},bosses:['dark'],abilities:['swim','double']};
  expect(saltLiftCheckpoint(old)).toBe('k_lift');
  expect(saltLiftCheckpoint({...old,abilities:['swim']})).toBe('k_fann_drain');
  expect(saltLiftCheckpoint({...old,bosses:[]})).not.toBe('k_lift');
});
