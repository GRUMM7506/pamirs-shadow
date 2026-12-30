import { expect, test, vi } from 'vitest';
import { sound, setSound } from '../src/audio/sound';
import { EchoDial, ECHO_FLAG } from '../src/game/entities/echo-dial';
import type { Play } from '../src/game/play';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { echoWords } from '../src/story/expedition-echo';
import { FANN_ECHO_ROOM, echoCheckpoint } from '../src/world/fann-echo';
import { NAMES_ROOM } from '../src/world/bronze-route';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';

function rig(authored = true) {
  const dial=new EchoDial(38,10,authored);
  const save=newSave(), player={cx:dial.cx,cy:dial.cy,onGround:true};
  const controls={held:false,up:false}, owned=new Set<string>(['light','double']);
  const autosave=vi.fn(), toastMsg=vi.fn(), consume=vi.fn();
  const p={save,player,autosave,toastMsg,lighting:true,deathT:0,
    has:(a:string)=>owned.has(a),input:{down:()=>controls.held,pressed:()=>controls.up,consume},
    game:{settings:{lang:'ru'}},
  } as unknown as Play;
  function step(n=1){while(n-->0)dial.update(p);}
  function turn(){
    controls.up=true;
    step();
    controls.up=false;
  }
  function hold(n=38){controls.held=true;step(n);}
  function release(){controls.held=false;step();}
  return {dial,save,player,p,owned,autosave,toastMsg,consume,controls,step,turn,hold,release};
}

test('light requires a grounded fresh gesture and the same full hold; a right answer writes the old flag once',()=>{
  const a=rig();
  const sfx=vi.fn(), previous=sound;
  setSound({...previous,sfx});
  try {
    a.player.onGround=false;
    a.turn();
    expect(a.dial.selected).toBe(0);
    a.player.onGround=true;
    a.turn();a.turn();
    expect(a.dial.selected).toBe(2);
    a.owned.delete('light');
    a.hold(60); // Even an active Star aura cannot replace the learned ability or real input.
    expect(a.dial.charge).toBe(0);
    a.owned.add('light');
    a.step(60);
    expect(a.dial.charge).toBe(0);
    a.release();
    a.owned.delete('double');
    a.hold(60);
    expect(a.dial.charge).toBe(0);
    a.owned.add('double');
    a.release();
    a.step(60);
    expect(a.dial.charge).toBe(0);
    a.hold(37);
    expect(a.dial.charge).toBe(37);
    a.release();
    expect(a.dial.charge).toBe(0);
    a.hold(37);
    expect(a.save.flags[ECHO_FLAG]).toBeUndefined();
    a.player.cx+=100;
    a.step();
    a.player.cx-=100;
    a.step(60);
    expect(a.dial.charge).toBe(0);
    expect(a.autosave).not.toHaveBeenCalled();
    a.release();
    a.hold();
    expect(a.save.flags[ECHO_FLAG]).toBe(1);
    expect(a.autosave).toHaveBeenCalledOnce();
    expect(a.toastMsg).toHaveBeenCalledExactlyOnceWith(echoWords.ru.replies[2],'#d1ece9');
    expect(sfx.mock.calls.filter(c=>c[0]==='galleryStep')).toHaveLength(1);
    a.release();a.turn();a.hold(80);
    expect(a.autosave).toHaveBeenCalledOnce();
  } finally {setSound(previous);}
});

test('another charged address breaks the keeper streak; only the second successive answer gets a local apology',()=>{
  const a=rig(), steps=()=>a.toastMsg.mock.calls.map(c=>c[0]);
  const previous=sound, sfx=vi.fn();
  setSound({...previous,sfx});
  try {
    const before=JSON.stringify(a.save);
    a.turn();a.hold();a.step(130);
    expect(steps()).toEqual([echoWords.ru.replies[1]]);
    a.release();a.turn();a.turn();a.hold();
    a.release();a.turn();a.hold();a.step(80);a.release();
    expect(steps()).not.toContain(echoWords.ru.sorry);
    a.hold();a.release();a.step(70);
    expect(steps()).toEqual([echoWords.ru.replies[1],echoWords.ru.replies[0],echoWords.ru.replies[1],echoWords.ru.replies[1],echoWords.ru.sorry]);
    expect(sfx.mock.calls.filter(c=>c[0]==='galleryLatch')).toHaveLength(3);
    expect(a.autosave).not.toHaveBeenCalled();
    expect(JSON.stringify(a.save)).toBe(before);
  } finally {setSound(previous);}
});

test('restoring an actually solved dial reads the legacy flag and does not replay or write it',()=>{
  const r=rig();
  r.save.flags[ECHO_FLAG]=5;
  r.turn();r.hold(200);
  expect(r.save.flags[ECHO_FLAG]).toBe(5);
  expect(r.autosave).not.toHaveBeenCalled();
  expect(r.toastMsg).not.toHaveBeenCalled();
  expect(echoCheckpoint({[ECHO_FLAG]:5,'boss:dark':1})).toBe(NAMES_ROOM);
  expect(echoCheckpoint({[SOGD_PUBLIC]:1,[ECHO_FLAG]:5})).toBe(FANN_ECHO_ROOM);
});

test('Classic remains the original aura-operated dial with its original feedback',()=>{
  const r=rig(false);
  r.player.onGround=false;
  r.owned.delete('light');
  r.turn();r.turn();r.step(38);
  expect(r.save.flags[ECHO_FLAG]).toBe(1);
  expect(r.autosave).toHaveBeenCalledOnce();
});

test.each(['ru','tg','en'] as const)('muted answer captions fit the narrow prompt area (%s)', lang=>{
  const w=echoWords[lang];
  expect(new Set(w.names).size).toBe(3);
  for(const line of [...w.replies,w.sorry,w.wings,w.lamp])expect(wrapText(line,190).length).toBeLessThanOrEqual(4);
  for(const line of w.names)expect(wrapText(line,85).length).toBe(1);
});
