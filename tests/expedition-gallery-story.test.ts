import { afterEach, expect, test, vi } from 'vitest';
import { sound, setSound } from '../src/audio/sound';
import { GalleryEcho } from '../src/game/entities/gallery-echo';
import type { Play } from '../src/game/play';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { GALLERY_ECHO, galleryWords } from '../src/story/expedition-gallery';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { NAMES_ROOM } from '../src/world/bronze-route';
import { FANN_ASCENT_ROOM as ASCENT } from '../src/world/fann-ascent';
import { FANN_GALLERY_ROOM as GALLERY, galleryCheckpoint, type GalleryEchoRole } from '../src/world/fann-gallery';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';

const built=[true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true] as const;
afterEach(()=>setLang('ru'));

test.each(['ru','tg','en'] as const)('the optional clue offers the real seam and readable translated captions (%s)',lang=>{
  setLang(lang);
  const s=newSave(), goal=(room:string,on=true)=>expeditionThresholdGoal(s,room,...built,on);
  expect(galleryCheckpoint({fann_echo_addressed:1,'boss:dark':1})).toBe(NAMES_ROOM);
  expect(galleryCheckpoint({[SOGD_PUBLIC]:1})).toBe(GALLERY);
  expect(goal(GALLERY)?.room).toBe(NAMES_ROOM);
  s.flags[SOGD_PUBLIC]=1;
  s.abilities.push('double');
  expect(goal(ASCENT,false)?.room).toBe(ASCENT);
  expect(goal(ASCENT)?.room).toBe(GALLERY);
  expect(goal(GALLERY)?.room).toBe(GALLERY);
  expect(wrapText(goal(GALLERY)!.text,180).length).toBeLessThanOrEqual(4);
  for(const line of Object.values(galleryWords[lang])){
    expect(wrapText(line,208).length).toBeLessThanOrEqual(3);
    expect(line).not.toMatch(/[“”’]/u);
  }
});

test.each(['caller','keeper','traveler'] as const)('grounded %s follows its local timing, replays and writes no save state',(role:GalleryEchoRole)=>{
  const station=new GalleryEcho(10,6,role);
  const save=newSave(), player={cx:station.cx,bottom:112,onGround:true};
  let pressed=false, frames=0;
  const consume=vi.fn(), toastMsg=vi.fn(), sfx=vi.fn();
  const original=sound;
  setSound({...original,sfx});
  const p={player,save,deathT:0,input:{pressed:()=>pressed,consume},game:{settings:{lang:'ru'}},toastMsg} as unknown as Play;
  const before=JSON.stringify(save);
  const run=(n:number,first=false)=>{
    const events:{at:number;name:string}[]=[];
    for(let i=0;i<n;i++) {
      const last=sfx.mock.calls.length;
      pressed=i===0&&first; station.update(p); frames++;
      if(sfx.mock.calls.length>last)events.push({at:i,name:String(sfx.mock.calls.at(-1)![0])});
    }
    return events;
  };
  try {
    player.onGround=false;
    run(1,true);
    expect(sfx).not.toHaveBeenCalled();
    player.onGround=true;
    const expected=GALLERY_ECHO[role].filter(b=>b.tone).map(b=>({at:b.at,name:b.tone}));
    expect(run(170,true)).toEqual(expected);
    expect(toastMsg.mock.calls.map(c=>c[0])).toEqual(GALLERY_ECHO[role].map(b=>galleryWords.ru[b.caption]));
    expect(run(170,true)).toEqual(expected);
    expect(consume).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(save)).toBe(before);
    expect(frames).toBe(341);
    run(1,true);
    player.cx+=48;
    expect(run(150)).toEqual([]);
    expect(station.sequenceFrame).toBe(-1);
    expect(station.pulse).toBe(0);
  } finally { setSound(original); }
});
