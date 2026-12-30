import { expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { FannSaltCage, FannSaltCall } from '../src/game/entities/fann-salt-lift';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import { makeFannSaltLift } from '../src/world/expedition-fann-salt-lift';
import { FANN_SALT_LIFT_BRAKE, SALT_LIFT_LAYOUT as L } from '../src/world/fann-salt-lift';
import { parseRoom } from '../src/world/room';

vi.mock('../src/audio/sound', () => ({ sound: { sfx: vi.fn() } }));

test('native cage carries feet, blocks early upper call, persists only the live brake, and recovers below', () => {
  const {map} = parseRoom(makeFannSaltLift(false));
  const player = new Player();
  const flags: Record<string,number> = {};
  const saveLog: Record<string,number>[] = [];
  const p = {map,player,save:{flags},game:{settings:{lang:'ru'}}, ents: [],
    toastMsg:vi.fn(), autosave:() => saveLog.push({...flags})} as unknown as Play;
  const [low, middle, high] = L.docks.map(y => y*TILE) as [number,number,number];
  const cage = new FannSaltCage(p,L.rail[0],L.docks[0],L.rail[1]);
  p.ents.push(cage);
  const topCall = new FannSaltCall(110,41,2,false);
  const middleCall = new FannSaltCall(108,106,1,false);
  const brake = new FannSaltCall(114,106,1,true);
  const step = (n:number) => {for(let i=0;i<n;i++) cage.update(p);};
  player.place(101*TILE, low-player.body.h);
  topCall.onHit(p,1,1,'melee');
  step(10);
  expect(cage.y).toBe(low);
  middleCall.onHit(p,1,1,'melee');
  step(150);
  expect(cage.y).toBe(middle);
  expect(player.bottom).toBe(middle);
  brake.onHit(p,1,1,'pogo');
  expect(saveLog).toHaveLength(0);
  brake.onHit(p,1,1,'melee');
  brake.onHit(p,1,1,'melee');
  expect(saveLog).toEqual([{[FANN_SALT_LIFT_BRAKE]:1}]);
  topCall.onHit(p,1,1,'melee');
  step(180);
  expect(player.bottom).toBe(high);
  const lowCall = new FannSaltCall(95,158,0,false);
  lowCall.onHit(p,1,1,'melee');
  step(313);
  expect(cage.y).toBe(low);
  expect(player.bottom).toBe(low);
});
