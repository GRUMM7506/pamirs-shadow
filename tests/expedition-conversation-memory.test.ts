import {describe,expect,test,vi} from 'vitest';
import {pickTalk} from '../src/game/entities/npcs';
import {NPCS,SONG,rafikRoom} from '../src/game/lore';
import {questById} from '../src/game/quests';
import type {Play} from '../src/game/play';
import {deserialize,HISOR_GUARDIANS,newSave,serialize,type SaveData} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {floatGoal,floatReturn} from '../src/story/varzob';
import {gateConversation} from '../src/story/expedition-conversation-memory';
import {expeditionConversation} from '../src/story/expedition-dialogue';
import {speakerIds,talkEntries} from '../src/story/catalog';
import {parseCond} from '../src/story/cond';
import {textWidth,wrapText} from '../src/gfx/font';
import {setLang} from '../src/ui/i18n';
import {getRoom} from '../src/world/world';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/frame',()=>({drawFrame:vi.fn(),UI:{}}));

const langs=['ru','tg','en'] as const;
const phrases=(s:SaveData,id:string,lang:Lang,room:string)=>expeditionConversation(s,id,lang,room)!.lines.map(l=>l[1]).join(' ');
const play=(s:SaveData,id:string,lang:Lang)=>({save:s,game:{settings:{lang}},def:getRoom(id)!}) as Play;
const atGate=()=>{const s=newSave();s.bosses=[...HISOR_GUARDIANS];for(const b of s.bosses)s.flags['boss:'+b]=1;return s;};
const localized=(text:string,lang:Lang)=>{
  expect(text).not.toMatch(/\bundefined\b|\[object Object\]|\uFFFD|TODO|FIXME/);
  if(lang==='en')expect(text).not.toMatch(/[А-Яа-яЁё]/);
  if(lang==='tg')expect(text).toMatch(/[а-яА-Яӣғқҳуҷ]/u);
};
test('the entire editable NPC/quest dialogue catalog has named speakers, usable conditions and no empty text',()=>{
  const ids=new Set(speakerIds()),entries=talkEntries(),keys=new Set<string>();
  for(const {npc,id,def} of entries){
    expect(ids.has(npc)).toBe(true);expect(keys.has(id),id).toBe(false);keys.add(id);
    expect(()=>parseCond(def.when),id).not.toThrow();expect(def.lines.length,id).toBeGreaterThan(0);
    for(const [speaker,line] of def.lines){
      expect(ids.has(speaker),id+' '+speaker).toBe(true);expect(line.trim().length,id).toBeGreaterThan(0);
      expect(line,id).not.toMatch(/\[object Object\]|\bundefined\b|\uFFFD/);
    }
  }
  expect(entries.length).toBeGreaterThan(85);expect(Object.keys(NPCS).length).toBeGreaterThan(20);
});
test('legacy false means an undelivered envelope; a true receipt or malformed possession never pays it',()=>{
  const s=atGate(),p=play(s,'h_gate','ru');
  s.flags['q:letters']=1;
  Reflect.set(s.flags,'qi:let_bobo',true);Reflect.set(s.flags,'talk:q_let_bobo',false);
  expect(pickTalk(p,'bobo')).toMatchObject({key:'talk:q_let_bobo',commitOnFinish:true,gift:{coins:25}});
  Reflect.set(s.flags,'talk:q_let_bobo',true);
  expect(pickTalk(p,'bobo').key).not.toBe('talk:q_let_bobo');
  Reflect.set(s.flags,'talk:q_let_bobo',false);Reflect.set(s.flags,'qi:let_bobo','1');
  expect(pickTalk(p,'bobo').key).not.toBe('talk:q_let_bobo');
});
describe.each(langs)('memory, order and repetition: %s',lang=>{
  test('the child, not Manizha, drew the float; no optional knowledge without evidence',()=>{
    const s=newSave();
    const cold=phrases(s,'sitora',lang,'l_pier');
    expect(cold).not.toMatch(/поплав|шиноварак|float|Насиба|Nasiba/i);
    expect(cold).not.toMatch(/Ты зажёг|ту фурӯзон|You lit/);
    s.flags.v_road_done=1;s.flags.l_lantern_lit=1;
    const bus=phrases(s,'sitora',lang,'l_pier');expect(bus).toMatch(/Насиба|Nasiba/);
    expect(bus).not.toMatch(/поплав|шиноварак|float/i);
    s.flags.v_float_delivered=1;
    const hand=phrases(s,'sitora',lang,'l_pier');expect(hand).toMatch(/Сын Ҳамида нарисовал|Писари Ҳамид|Hamid’s boy drew/);localized(hand,lang);
    s.abilities.push('swim');expect(phrases(s,'sitora',lang,'l_pier')).toMatch(/Бухте|Халиҷ|cove/);
    s.flags.l_guide_done=1;expect(phrases(s,'sitora',lang,'l_pier')).toMatch(/Нижний люк|Даричаи поён|lower hatch/);
    s.flags.l_hold_drained=1;expect(phrases(s,'sitora',lang,'l_pier')).toMatch(/Насос|pump/);
    s.flags.l_boat_log=1;expect(phrases(s,'sitora',lang,'l_pier')).not.toMatch(/ид|назди|go and see/i);
  });
  test('cold boat and river meetings do not assume the optional bus conversation',()=>{
    const s=newSave();
    const boat=phrases(s,'m_lake',lang,'l_wreck');expect(boat).toMatch(/Кто закрепил трос|Танобро кӣ баст|Who tied the cable/);
    expect(phrases(s,'baliqchi',lang,'v_camp')).not.toMatch(/Насиба|Nasiba/);
    s.flags.v_road_done=1;
    expect(phrases(s,'baliqchi',lang,'v_camp')).toMatch(/Насиба|Nasiba/);
    expect(phrases(s,'m_lake',lang,'l_wreck')).toMatch(/Ты видела Манижу|Манижаро дидӣ|Did you see Manizha/);
  });
  test('the actual campsite or pier agrees across spoken handover, quest and reel feedback',()=>{
    const s=newSave();s.abilities=['dash','pogo'];s.flags.v_river_sluice=1;
    setLang(lang);
    try{
      expect(floatGoal(s).room).toBe('v_camp');
      s.flags['boss:nahang']=1;s.bosses.push('nahang');
      expect(floatGoal(s).room).toBe('l_pier');
      const introduced=phrases(s,'baliqchi',lang,'l_pier');
      expect(introduced).toMatch(/Варзобе|Варзоб|Varzob/);
      expect(introduced).not.toMatch(/Видишь пустую удочку|See the bare rod/);
      s.flags['talk:expedition:float']=1;expect(floatGoal(s).room).toBe('v_spray');
      s.flags.v_float_line=1;
      expect(floatGoal(s)).toEqual({step:4,...floatReturn(s)});
      expect(floatGoal(s).text).toMatch(/Пирсе|Бандар|Pier/);
      const returned=phrases(s,'baliqchi',lang,'l_pier');
      expect(returned).not.toMatch(/мотор|Mотор|engine/i);
      expect(returned).toMatch(/поплавок в карман|ҷайб|my pocket/);
      s.flags.v_float_delivered=1;s.abilities=[];expect(floatGoal(s).step).toBe(5);
    }finally{setLang('ru');}
  });
  test('the parcel is introduced without the late address, not substituted for the eight envelopes',()=>{
    const s=newSave(),q=questById('parcel')!;
    setLang(lang);
    try{
      const first=pickTalk(play(s,'c_bazaar',lang),'rafik');
      expect(first).toMatchObject({key:'talk:r1',commitOnFinish:true});expect(q.known(s)).toBe(false);
      expect(first.lines.map(l=>l[1]).join(' ')).toMatch(/посылка пропала|бастаам гум|parcel’s gone missing/);
      s.flags['talk:r1']=1;
      expect(q.known(s)).toBe(true);expect(q.hint(s)).not.toMatch(/сорок|чил|forty|вершины|қулла|peak/i);
      expect(s.flags['q:letters']).toBeUndefined();
      const lake=newSave();lake.abilities=['dash'];lake.flags['boss:dev']=1;
      expect(rafikRoom(lake)).toBe('l_shore');
      const p=play(lake,'l_shore',lang);expect(pickTalk(p,'rafik')).toMatchObject({key:'talk:r3',commitOnFinish:true});
      lake.flags['talk:r3']=1;expect(q.known(lake)).toBe(true);expect(q.hint(lake)).toMatch(/сорок|чил|forty/i);expect(q.done(lake)).toBe(false);
      lake.flags['boss:nahang']=1;
      const withMemory=pickTalk(play(lake,'k_entry',lang),'rafik').lines;
      delete lake.flags['talk:r3'];
      expect(pickTalk(play(lake,'k_entry',lang),'rafik').lines).not.toEqual(withMemory);
      for(const [,v] of withMemory)localized(v,lang);
      lake.flags['talk:r5']=1;expect(q.done(lake)).toBe(true);
    }finally{setLang('ru');}
  });
  test('a story-pack author can still override the localized parcel fields',()=>{
    const q=questById('parcel')!;
    setLang(lang);
    const originals={name:q.name,after:q.after,reward:q.reward};
    try{
      q.name='A custom parcel';q.after='Delivered to the lift';q.reward='An authored gift';
      setLang(lang==='tg'?'en':'tg');
      expect([q.name,q.after,q.reward]).toEqual(['A custom parcel','Delivered to the lift','An authored gift']);
    }finally{
      setLang(lang);q.name=originals.name;q.after=originals.after;q.reward=originals.reward;setLang('ru');
    }
  });
  test('Safar separates a future relief from an actual relief and can recover an interrupted old song',()=>{
    const s=atGate(),p=play(s,'h_gate',lang);
    s.flags['talk:b_gate']=1;
    const gate=pickTalk(p,'bobo');
    expect(gate.key).toBe('talk:b_gate');expect(gate.gift).toEqual({song:'last'});
    if(lang==='ru')expect(gate.lines.map(l=>l[1])).toContain(SONG.find(row=>row.id==='last')!.line);
    expect(gate.lines.map(l=>l[1]).join(' ')).not.toMatch(/бить того|побить|revenge/);
    s.flags['song:last']=1;
    expect(pickTalk(p,'bobo').key).toBeNull();expect(pickTalk(p,'bobo').gift).toBeUndefined();
    s.flags['boss:shadow']=1;s.flags.hisor_finale_ready=1;
    expect(pickTalk(p,'bobo').key).toBe('talk:b_wait_at_seal');expect(pickTalk(p,'guard').key).toBe('talk:expedition:guardAtSeal');
    delete s.flags['song:last'];s.flags['talk:b_late_song']=1;
    expect(pickTalk(p,'bobo').gift).toEqual({song:'last'});
  });
  test.each(['defer','duty','dawn','plain','true'] as const)('after %s, first meeting and repeat remain true even on an old slot',ending=>{
    const saved=atGate();saved.ending=ending;saved.flags['boss:shadow']=1;
    for(const who of ['bobo','guard']){
      const s=deserialize(serialize(saved)), p=play(s,'h_gate',lang),talk=pickTalk(p,who);
      const expected=who==='bobo'?(ending==='defer'?'b_end_defer':'b_end_return'):(ending==='defer'?'g_new_defer':'g_new_relief');
      expect(talk.key).toBe('talk:'+expected);expect(talk.gift).toBeUndefined();
      s.flags[talk.key!]=1;
      expect(pickTalk(p,who)).toMatchObject({key:null,lines:talk.lines});
      for(const [,v] of talk.lines)localized(v,lang);
      expect(s.flags['song:last']).toBeUndefined();expect(s.flags['talk:b3']).toBeUndefined();expect(s.flags['talk:g1']).toBeUndefined();
    }
  });
  test('all newly selected gate speech fits the actual panel; valid names, no replacements',()=>{
    const s=atGate(),ids=new Set(speakerIds());
    for(const ending of [null,'defer','dawn','plain']){
      s.ending=ending;
      for(const who of ['bobo','guard']){
        const picked=gateConversation(s,who,lang);
        for(const [speaker,text] of picked?.lines??[]){
          expect(ids.has(speaker)).toBe(true);localized(text,lang);
          const wrapped=wrapText(text,360);
          expect(wrapped.length,text).toBeLessThanOrEqual(4);
          expect(wrapped.every(l=>textWidth(l)<=360)).toBe(true);
        }
      }
    }
  });
});

test.each(langs)('no certification of a change before and after explanation; only the actual recorded outcome: %s',lang=>{
  const s=atGate();
  s.flags['boss:shadow']=1;s.flags['hisor_watch_kept']=1;s.flags['song:last']=1;
  for(const ready of [0,1]){
    s.flags.hisor_finale_ready=ready;
    expect(gateConversation(s,'bobo',lang)?.key).toBe('talk:b_wait_at_seal');
    expect(gateConversation(s,'guard',lang)?.key).toBe('talk:expedition:guardAtSeal');
  }
  s.ending='defer';
  expect(gateConversation(s,'bobo',lang)?.key).toBe('talk:b_end_defer');
  expect(gateConversation(s,'guard',lang)?.key).toBe('talk:g_new_defer');
  for(const ending of ['duty','dawn'] as const){
    s.ending=ending;
    expect(gateConversation(s,'bobo',lang)?.key).toBe('talk:b_end_return');
    expect(gateConversation(s,'guard',lang)?.key).toBe('talk:g_new_relief');
  }
});
