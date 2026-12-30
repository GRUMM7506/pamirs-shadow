import { expect, test, vi } from 'vitest';
import { MOVE, TILE } from '../src/config';
import { FannBellows, BELLOWS_FILL_FRAMES, BELLOWS_PRESSURE_FRAMES } from '../src/game/entities/fann-bellows';
import type { HitKind } from '../src/game/entity';
import type { AttackState, Play } from '../src/game/play';
import { Player } from '../src/game/player';

vi.mock('../src/audio/sound', () => ({sound:{sfx:vi.fn()}}));

function chamber() {
  const left = new FannBellows(206,28,3,'left');
  const right = new FannBellows(212,28,3,'right');
  const tank = new FannBellows(208,30,5,'tank');
  const player = new Player();
  const save = Object.freeze({
    coins:73, flags:Object.freeze({'boss:dark':1}), collected:Object.freeze(['coins:old']), abilities:Object.freeze(['pogo','double','swim']),
  });
  const state = {
    player, save, ents:[left,right,tank], roomTime:20, attack:null as AttackState|null,
    game:{settings:{lang:'en'}}, has:vi.fn(()=>true), attackCd:18, hp:5, light:2,
    event:vi.fn(), toastMsg:vi.fn(), gainLight:vi.fn(), autosave:vi.fn(),
  };
  const play = state as unknown as Play;
  const hit = (pad: FannBellows, now: number, opts: {
    kind?:HitKind;vy?:number;ground?:boolean;wet?:boolean;gap?:number;has?:boolean;spent?:boolean;
  }={}) => {
    const {kind='pogo',vy=2,ground=false,wet=false,gap=12,has=true,spent=false}=opts;
    state.roomTime=now;
    state.has.mockReturnValue(has);
    state.attackCd=18;
    state.attack={t:1,dir:kind==='pogo'?'down':'side',combo:0,facing:1,hit:new Set(),pogoDone:spent,kind:'normal'};
    player.place(pad.cx-player.body.w/2,pad.y-player.body.h-gap);
    player.body.vy=vy;
    player.onGround=ground;
    player.inWater=wet;
    return pad.onHit(play,1,0,kind);
  };
  return {left,right,tank,player,state,save,hit,play};
}

test('native descending bounce primes left and fills only after a fresh timed right; never mints combat rewards', () => {
  const {left,right,tank,player,state,save,hit}=chamber();
  expect(hit(right,20)).toBe(false); // no combat rewards; a harmless physical bounce
  expect(player.body.vy).toBe(-MOVE.pogoVel);
  expect(tank.status(20)).toBe('idle');
  expect(state.toastMsg).toHaveBeenLastCalledWith(expect.stringContaining('Start with the left'),'#dbb999');
  expect(hit(left,32)).toBe(false);
  expect([tank.status(32),tank.remaining(32),state.attack?.pogoDone,state.attackCd,player.pogoSafe]).toEqual([
    'primed',BELLOWS_PRESSURE_FRAMES,true,10,12,
  ]);
  expect(hit(right,32+BELLOWS_PRESSURE_FRAMES-1)).toBe(false);
  const done=32+BELLOWS_PRESSURE_FRAMES-1;
  expect(tank.status(done)).toBe('filled');
  expect(tank.fillProgress(done+Math.floor(BELLOWS_FILL_FRAMES/2))).toBe(.5);
  expect(tank.fillProgress(done+BELLOWS_FILL_FRAMES+50)).toBe(1);
  expect(player.body.vy).toBe(-MOVE.pogoVel);
  expect(state.toastMsg).toHaveBeenLastCalledWith('The lower tank is filling.','#9ddcce');
  hit(left,done+BELLOWS_FILL_FRAMES+99);
  expect(tank.fillProgress(done+BELLOWS_FILL_FRAMES+100)).toBe(1);
  expect(state).toMatchObject({hp:5,light:2,save});
  expect(state.gainLight).not.toHaveBeenCalled();
  expect(state.autosave).not.toHaveBeenCalled();
});

test('side, ranged, wet, rising, grounded, distant and non-Pogo inputs do not charge or bounce', () => {
  const {left,tank,player,state,hit}=chamber();
  for (const opts of [{kind:'melee'},{kind:'light'},{wet:true},{ground:true},{vy:-1},{gap:21},{gap:-3},{has:false},{spent:true}] as const) {
    expect(hit(left,22,opts)).toBe(false);
    expect(tank.status(22)).toBe('idle');
    expect(player.body.vy).toBe(opts && 'vy' in opts ? opts.vy : 2);
  }
  expect(state.event).not.toHaveBeenCalled();
  expect(state.toastMsg).not.toHaveBeenCalled();
});

test('last frame is strict, failed attempt remains safe and a new local entity resets on re-entry', () => {
  const {left,right,tank,player,state,hit,play}=chamber();
  hit(left,20);
  const deadline=20+BELLOWS_PRESSURE_FRAMES;
  expect(tank.remaining(deadline-1)).toBe(1);
  expect(tank.status(deadline)).toBe('expired');
  state.roomTime=deadline;
  tank.update(play);
  expect(state.toastMsg).toHaveBeenLastCalledWith(expect.stringContaining('The net is below'),'#dbb999');
  const announced=state.toastMsg.mock.calls.length;
  tank.update(play);
  expect(state.toastMsg).toHaveBeenCalledTimes(announced);
  hit(right,deadline);
  expect(tank.status(deadline)).toBe('expired');
  expect(player.body.vy).toBe(-MOVE.pogoVel);
  hit(left,deadline+20);
  hit(right,deadline+67);
  expect(tank.status(deadline+67)).toBe('filled');
  expect(new FannBellows(208,30,5,'tank').status(0)).toBe('idle');
  expect(player.bottom).toBe(28*TILE-12);
});
