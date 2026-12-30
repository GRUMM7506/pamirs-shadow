import { expect, test, vi } from 'vitest';
import { WATER_GAUGE_LAYOUT, WATER_GAUGE_WEST, waterGauge } from '../src/world/expedition-water-gauge';
import { FANN_SALT_LIFT_BRAKE } from '../src/world/fann-salt-lift';
import { WaterGaugeRope } from '../src/game/entities/water-gauge-rope';
import type { Play } from '../src/game/play';
import { Input, BIT } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import { parseRoom } from '../src/world/room';

vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn()}}));
vi.mock('../src/ui/labels',()=>({promptLabel:vi.fn()}));

function scene() {
  const r=new WaterGaugeRope(...WATER_GAUGE_LAYOUT.rope), input=new Input();
  const state={
    player:{state:'normal',onGround:true,inWater:false,bottom:r.y+16,cx:r.cx},
    save:{flags:{} as Record<string,number>,coins:73,abilities:['swim'],collected:['old']},
    input,modal:null,game:{settings:{lang:'en'}},autosave:vi.fn(),toastMsg:vi.fn(),
  };
  return {r,p:state as unknown as Play,state,press:()=>{input.feed(0); input.feed(BIT.up);}};
}

test('only a fresh dry interaction with real lift progress raises and saves the bracket once',()=>{
  const {r,p,state,press}=scene();
  press();r.update(p);
  expect(state.save.flags).toEqual({});
  expect(state.autosave).not.toHaveBeenCalled();
  state.save.flags[FANN_SALT_LIFT_BRAKE]=1;
  state.input.feed(BIT.up); r.update(p); // no newly pressed button
  expect(r.raised(p)).toBe(false);
  for (const bad of [
    {onGround:false}, {inWater:true}, {bottom:r.y+19}, {cx:r.cx+26}, {state:'hurt'},
  ]) {
    const saved={...state.player};Object.assign(state.player,bad);
    press();r.update(p);
    expect(r.raised(p)).toBe(false);
    Object.assign(state.player,saved);
  }
  press();r.update(p);
  expect(r.raised(p)).toBe(true);
  expect(state.save).toEqual({flags:{[FANN_SALT_LIFT_BRAKE]:1,[WATER_GAUGE_WEST]:1},coins:73,abilities:['swim'],collected:['old']});
  expect(state.autosave).toHaveBeenCalledTimes(1);
  const reentered=new WaterGaugeRope(...WATER_GAUGE_LAYOUT.rope);
  expect(reentered.raised(p)).toBe(true);
  press();reentered.update(p);
  expect(state.autosave).toHaveBeenCalledTimes(1);
});

test('the gauge has a dry inlet, two submerged bells and the gated Rock hatch',()=>{
  const {map,ents}=parseRoom(waterGauge);
  const d=WATER_GAUGE_LAYOUT;
  for(let x=d.scale[0];x<=d.scale[1];x++)expect(map.get(x,d.scale[2])).toBe(T.EMPTY);
  for(let x=d.rock[0];x<=d.rock[1];x++)expect(map.get(x,d.rock[2])).toBe(T.EMPTY);
  for(let y=d.kiln[1];y<=d.kiln[2];y++)expect(map.get(d.kiln[0],y)).toBe(T.SOLID);
  expect(ents.find(e=>e.type==='waterGaugeRope')).toMatchObject({flag:WATER_GAUGE_WEST,need:FANN_SALT_LIFT_BRAKE});
  for(const f of [31,45]){
    expect(map.get(13,f-1)).toBe(T.EMPTY);
    expect(map.get(13,f)).toBe(T.SOLID);
    expect(map.get(16,f)).toBe(T.WATER);
    expect(map.get(23,f+1)).toBe(T.WATER);
  }
  expect(ents.filter(e=>e.type==='current').map(e=>e.flow)).toEqual([1.35,-1.35]);
  expect(ents.some(e=>['coins','heart','save','secret'].includes(e.type))).toBe(false);
});
