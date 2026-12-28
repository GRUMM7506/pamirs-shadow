import {afterEach,expect,test,vi} from 'vitest';
import {emptyPack,readPack,readNotes,checkPack,ENT_TYPES} from '../src/mod/pack';
import {EXPEDITION} from '../src/world/expedition';
import {parseRoom} from '../src/world/room';
import {toDef,toModel} from '../src/mod/roommodel';
import {newSave} from '../src/game/save';
import {hasGlyph} from '../src/gfx/font';
import {setLang} from '../src/ui/i18n';
import {ASH_POTTER_MARK} from '../src/story/expedition-ash';
import {CLAY_IMPRINT} from '../src/story/expedition-clay';
import {STONE,stoneStage,zarrinaActionLabel} from '../src/story/expedition-stone';
import {MEASURE} from '../src/world/market-measure';
import {THRESHOLD} from '../src/world/panjakent-threshold';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));

afterEach(()=>setLang('ru'));

test('new and previously unregistered authored types survive game/editor JSON round-trips without false unknown warnings',()=>{
  const target=new Set(['fifthRating','potterBowls','waterlineMark','tugaiRework','bellowsHaulRail','gullyReliefVent','underCutRecords','upperPierWinch','sharifWorkshop','lakeChimeTrial','rimCourtCacheClaim']);
  const rooms=EXPEDITION.filter(r=>r.ents?.some(e=>target.has(e.type)));
  const types=new Set(rooms.flatMap(r=>r.ents!.filter(e=>target.has(e.type)).map(e=>e.type)));
  expect([...types].sort()).toEqual([...target].sort());
  for(const type of target)expect(ENT_TYPES.has(type)).toBe(true);
  const initial=emptyPack();
  for(const room of rooms)initial.rooms[room.id]=room;
  const parsed=readPack(JSON.parse(JSON.stringify(initial,null,2)))!;
  expect(readNotes(parsed)).toEqual([]);
  // Both the standalone editor and MCP export canonical GamePack JSON.
  const viaEditor=emptyPack();
  for(const room of Object.values(parsed.rooms))viaEditor.rooms[room.id]=toDef(toModel(room));
  const reread=readPack(JSON.parse(JSON.stringify(viaEditor,null,2)))!;
  for(const room of rooms){
    const newEntities=room.ents!.filter(e=>target.has(e.type));
    expect(parsed.rooms[room.id]!.ents!.filter(e=>target.has(e.type))).toEqual(newEntities);
    expect(reread.rooms[room.id]!.ents!.filter(e=>target.has(e.type))).toEqual(newEntities);
    const old=parseRoom(room), edited=parseRoom(reread.rooms[room.id]!);
    expect(edited.map.data).toEqual(old.map.data);
    expect(edited.back).toEqual(old.back);
    expect(edited.ents).toEqual(old.ents);
    expect(reread.rooms[room.id]!.footprint).toEqual(room.footprint);
  }
  const unknown=(p:typeof parsed)=>checkPack(p).filter(i=>i.text.includes('игра не знает такой сущности'));
  expect(unknown(reread).filter(i=>[...target].some(t=>i.text.startsWith(t+' (')))).toEqual([]);
  // Registration is deliberately bounded: unknown types still get warned and survive as editable metadata.
  const first=reread.rooms[rooms[0]!.id]!;
  first.ents!.push({type:'editorCustomUnknownProbe',x:2,y:2,part:'preserve'});
  expect(unknown(reread).some(i=>i.text.startsWith('editorCustomUnknownProbe ('))).toBe(true);
});

test('all authored Expedition entities, including the tile legends, are recognised by the pack registry',()=>{
  const missing=new Set<string>();
  for(const room of EXPEDITION)for(const ent of parseRoom(room).ents)if(!ENT_TYPES.has(ent.type))missing.add(ent.type);
  expect([...missing].sort()).toEqual([]);
});

test('Zarrina advertises a conversation only while Up really selects the maker errand',()=>{
  const s=newSave();
  const known={[MEASURE.quest]:2,[THRESHOLD.witnessed]:1,'sogd_public:open':1};
  for(const [lang,person,compare,talk] of [
    ['ru','Заррина','Сравнить чаши','Поговорить с Зарриной'],
    ['tg','Заррина','Паллаҳоро муқоиса кардан','Бо Заррина суҳбат кардан'],
    ['en','Zarrina','Compare the pans','Talk to Zarrina'],
  ] as const){
    setLang(lang);s.flags={};
    expect(zarrinaActionLabel(s,true)).toBe(person);
    s.flags={[MEASURE.quest]:2};
    expect(stoneStage(s)).toBe('locked');expect(zarrinaActionLabel(s,true)).toBe(compare);
    s.flags={...known};expect(stoneStage(s)).toBe('offer');expect(zarrinaActionLabel(s,true)).toBe(talk);
    s.flags[STONE.quest]=1;
    expect(stoneStage(s)).toBe('active');expect(zarrinaActionLabel(s,true)).toBe(talk);
    Object.assign(s.flags,{[CLAY_IMPRINT]:1,[ASH_POTTER_MARK]:2,[STONE.name]:1,[STONE.bowl]:1});
    expect(stoneStage(s)).toBe('return');expect(zarrinaActionLabel(s,true)).toBe(talk);
    s.flags[STONE.quest]=2;
    expect(stoneStage(s)).toBe('done');expect(zarrinaActionLabel(s,true)).toBe(compare);
    expect(zarrinaActionLabel(s,false)).toBe('Заррина');
    for(const char of talk)expect(hasGlyph(char)).toBe(true);
  }
});


test('Shelter fittings preserve the recognised actor type, repair-marks part, full note and real air through the editor',()=>{
  const room=EXPEDITION.find(r=>r.id==='p_shelter')!,pack=emptyPack();
  pack.rooms[room.id]=room;
  const first=readPack(JSON.parse(JSON.stringify(pack)))!;
  expect(readNotes(first)).toEqual([]);
  const editor=emptyPack();editor.rooms[room.id]=toDef(toModel(first.rooms[room.id]!));
  const second=readPack(JSON.parse(JSON.stringify(editor)))!,next=second.rooms[room.id]!;
  expect(readNotes(second)).toEqual([]);
  expect(checkPack(second).filter(i=>i.text.includes('игра не знает такой сущности'))).toEqual([]);
  expect(next.ents!.filter(e=>e.type==='shelterRibbons')).toEqual([
    {type:'shelterRibbons',x:18,y:27},
    {type:'shelterRibbons',part:'repair-marks',x:20,y:37},
  ]);
  expect(next.ents!.find(e=>e.type==='sign'&&e.x===22&&e.y===39)).toEqual(room.ents!.find(e=>e.type==='sign'&&e.x===22&&e.y===39));
  expect(parseRoom(next).ents).toEqual(parseRoom(room).ents);
  expect(parseRoom(next).map.data).toEqual(parseRoom(room).map.data);
  expect(next.footprint).toEqual(room.footprint);
});
