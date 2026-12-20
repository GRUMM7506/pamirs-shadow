import { expect,test,vi } from 'vitest';
import { MOVE,TILE,UI_W } from '../src/config';
import type { Action } from '../src/engine/input';
import { FRESCO_IDS,SONG } from '../src/game/lore';
import { Player } from '../src/game/player';
import { Play } from '../src/game/play';
import { type PriceEnding } from '../src/game/price-ending';
import { newSave,deserialize,serialize } from '../src/game/save';
import { parseRoom,type RoomDef } from '../src/world/room';
import { makeHisorGate } from '../src/world/expedition-hisor-gate';
import { makeHisorThrone } from '../src/world/expedition-hisor-throne';
import { DialogModal } from '../src/ui/dialog';
import { textWidth,wrapText } from '../src/gfx/font';
import {
  HISOR_THRONE_COPY,HISOR_THRONE_HATCH,HISOR_THRONE_READY,canChooseHisorThroneEnding,hisorThroneDawn,
  hisorThroneEpilogue,hisorThroneExplanation,hisorThroneHatchPaired,hisorThroneOptions,hisorThronePostBossAccess,
} from '../src/game/hisor-throne-ending';
import {
  AuthoredHisorThroneHatchLever,AuthoredHisorThroneKeeper,authoredHisorThroneEndingAuthorized,
} from '../src/game/entities/authored-hisor-throne-finale';
import { mask,TestHost } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
const fixture=vi.hoisted(()=>({gate:undefined as RoomDef|undefined}));
vi.mock('../src/world/world',async orig=>({
  ...await orig<typeof import('../src/world/world')>(),
  getRoom:(id:string)=>id==='h_gate'?fixture.gate:undefined,
}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

function history(mode:'flag'|'list'='flag'){
  const s=newSave();
  s.flags={hisor_watch_kept:1,h_ledger_witnessed:1,'hall:open':1};
  if(mode==='flag')s.flags['boss:shadow']=1;
  else s.bosses=['shadow'];
  return s;
}

function curtain(def:RoomDef,x:number,y:number):RoomDef {
  const rows=[...def.rows];rows[y]=rows[y]!.slice(0,x)+'....'+rows[y]!.slice(x+4);
  return {...def,rows};
}

function play(save=history(),pair=true,initialX=103.5){
  const base=makeHisorThrone(),gate=makeHisorGate(),def=pair?curtain(base,43,0):base;
  fixture.gate=pair?curtain(gate,13,33):gate;
  const {map}=parseRoom(def),player=new Player(),host=new TestHost(map),keeper=new AuthoredHisorThroneKeeper(103,11);
  const lever=new AuthoredHisorThroneHatchLever(54,11);
  let saved=serialize(save);
  const store=vi.fn(()=>{saved=serialize(save);});
  const p=Object.assign(Object.create(Play.prototype),{
    def,map,save,player,game:{input:host.input,settings:{lang:'ru'}},modal:null,roomFade:0,
    lockedDoors:false,cinematic:false,bossActive:null,bossIntro:null,rush:null,hitstop:0,deathT:0,respawnT:0,endingT:0,
    autosave:store,toastMsg:vi.fn(),ents:[keeper,lever],
  }) as Play;
  // This stub is only the host contract: the real entities/modal must earn
  // the ephemeral lease before the host is allowed to persist an ending.
  const ending=vi.fn((id:PriceEnding)=>{
    expect(authoredHisorThroneEndingAuthorized(p,id)).toBe(true);
    save.ending=id;save.flags['ending:'+id]=1;save.flags.hisor_finale_chosen=1;p.endingT=1;store();
  });
  const replay=vi.fn(()=>{p.endingT=1;});
  Object.assign(p,{startEnding:ending,replayPriceEnding:replay});
  const frame=(...keys:Action[])=>{
    host.input.feed(mask(...keys));
    if(p.modal){p.modal.update(p);if(p.modal?.done)p.modal=null;return;}
    player.update(host);
    keeper.update(p);lever.update(p);
  };
  const wait=(frames:number,...keys:Action[])=>{for(let i=0;i<frames;i++)frame(...keys);};
  const place=(x:number,feet=12)=>{
    player.place(x*TILE-MOVE.hitboxW/2,feet*TILE-MOVE.hitboxH);
    wait(9);
  };
  const tap=(action:Action)=>{frame(action);frame();};
  const confirm=()=>tap('confirm');
  place(initialX);
  return{p,player,save,def,gate:fixture.gate,store,ending,replay,frame,wait,place,tap,confirm,saved:()=>deserialize(saved)};
}
type Sim=ReturnType<typeof play>;

function readAndAck(j:Sim){
  const m=j.p.modal;
  expect(m).toBeInstanceOf(DialogModal);
  j.wait(12);
  j.confirm(); // complete the printed line, not its acknowledgement
  j.confirm();
}
function openChoice(j:Sim){
  j.tap('up');j.wait(10);expect(j.p.modal).not.toBeNull();
}

test('090 readiness accepts positive actual raw or list Shadow only with witnessed authored progress',()=>{
  const base=history('list');expect(hisorThronePostBossAccess(base)).toBe(true);
  expect(hisorThronePostBossAccess(history())).toBe(true);
  expect(base.flags['boss:shadow']).toBeUndefined();
  for(const proof of ['hisor_watch_kept','h_ledger_witnessed','hall:open']){
    const s=history('list');
    s.flags[proof]=-1;s.flags.p_return_report_sent=1;s.flags[HISOR_THRONE_READY]=1;s.visited.push('h_throne');
    expect(hisorThronePostBossAccess(s),proof).toBe(false);
  }
  const s=history();
  s.flags['boss:shadow']=-1;s.flags['wins:shadow']=1;
  expect(hisorThronePostBossAccess(s)).toBe(false);
});

test('090 grounded fresh approach after control, explicit last line and cancellable reveal only persist READY',()=>{
  const j=play(history('list'));
  j.p.lockedDoors=true;j.wait(14,'up');j.p.lockedDoors=false;
  j.wait(14,'up');expect(j.p.modal).toBeNull();expect(j.store).not.toHaveBeenCalled();
  j.wait(2);j.frame('jump','up');
  expect(j.player.body.vy).toBeLessThan(0);expect(j.p.modal).toBeNull();j.wait(45);
  j.place(54.5);j.tap('up');expect(j.store).not.toHaveBeenCalled();
  j.place(103.5);j.tap('up');
  expect(j.p.modal).toBeInstanceOf(DialogModal);
  readAndAck(j);
  j.tap('pause');expect(j.p.modal).toBeNull();expect(j.store).not.toHaveBeenCalled();
  const abandoned=deserialize(serialize(j.save));
  expect(abandoned.flags[HISOR_THRONE_READY]).toBeUndefined();
  j.tap('up');
  const m=j.p.modal as DialogModal;
  for(let i=0;i<m.script.length-1;i++){readAndAck(j);expect(j.store).not.toHaveBeenCalled();}
  j.wait(12);j.confirm();
  expect(j.store).not.toHaveBeenCalled();
  expect(j.p.modal).toBe(m);
  j.confirm();
  expect(j.p.modal).toBeNull();expect(j.store).toHaveBeenCalledTimes(1);
  expect(j.saved().flags).toEqual({...history('list').flags,[HISOR_THRONE_READY]:1});
  expect(j.saved().ending).toBeNull();expect(j.ending).not.toHaveBeenCalled();
  expect(j.saved()).toMatchObject({coins:0,collected:[],frescoes:[],bosses:['shadow']});
});

test('090 the physical second grounded lever persists only the hatch and requires both real apertures',()=>{
  const s=history();s.flags[HISOR_THRONE_READY]=1;
  const missing=play(deserialize(serialize(s)),false,54.5);
  expect(hisorThroneHatchPaired(missing.def,missing.gate)).toBe(false);
  missing.tap('up');expect(missing.store).not.toHaveBeenCalled();
  const j=play(deserialize(serialize(s)),true,54.5);
  expect(hisorThroneHatchPaired(j.def,j.gate)).toBe(true);
  j.frame('jump','up');expect(j.store).not.toHaveBeenCalled();j.wait(45);
  j.place(54.5);j.tap('up');j.tap('up');
  expect(j.store).toHaveBeenCalledTimes(1);
  expect(j.saved().flags).toEqual({...s.flags,[HISOR_THRONE_HATCH]:1});
  expect(j.saved().ending).toBeNull();
  const resumed=play(j.saved(),true,54.5);
  resumed.tap('up');
  expect(resumed.store).not.toHaveBeenCalled();
  expect(resumed.save.flags[HISOR_THRONE_HATCH]).toBe(1);
});

test('090 even without collectibles a fresh second consent can hand the lamp, otherwise no ending or hatch',()=>{
  const s=history('list');s.flags[HISOR_THRONE_READY]=1;
  const j=play(s);
  expect(canChooseHisorThroneEnding(s,'duty')).toBe(true);expect(canChooseHisorThroneEnding(s,'defer')).toBe(true);
  expect(authoredHisorThroneEndingAuthorized(j.p,'duty')).toBe(false);
  openChoice(j);j.frame('confirm');j.wait(15,'confirm');
  expect(j.ending).not.toHaveBeenCalled();expect(j.store).not.toHaveBeenCalled();
  j.tap('pause');j.tap('pause');expect(j.p.modal).toBeNull();
  expect(j.save.ending).toBeNull();
  openChoice(j);j.confirm();j.wait(10);j.confirm();
  expect(j.saved().ending).toBe('duty');expect(j.ending).toHaveBeenCalledExactlyOnceWith('duty');
  expect(j.saved().flags[HISOR_THRONE_HATCH]).toBeUndefined();
  expect(j.saved().flags['boss:shadow']).toBeUndefined();
  expect(authoredHisorThroneEndingAuthorized(j.p,'duty')).toBe(false);

  const defer=history();defer.flags[HISOR_THRONE_READY]=1;
  const k=play(defer);openChoice(k);k.tap('down');k.confirm();k.wait(10);k.confirm();
  expect(k.saved().ending).toBe('defer');expect(k.ending).toHaveBeenCalledExactlyOnceWith('defer');
  expect(k.saved().flags[HISOR_THRONE_HATCH]).toBeUndefined();
});

test('090 Dawn cannot be substituted by a count, negative line or partial witness; second confirmation rechecks',()=>{
  const s=history();s.flags[HISOR_THRONE_READY]=1;s.flags['song:all']=7;s.flags['sogd_public:open']=1;
  for(const row of SONG.slice(0,-1))s.flags['song:'+row.id]=1;
  s.flags['song:last']=-1;
  expect(hisorThroneDawn(s)).toMatchObject({lines:6,witness:false,ready:false});
  s.flags['song:last']=1;
  expect(canChooseHisorThroneEnding(s,'dawn')).toBe(false);
  s.flags.lake_names_restored=1;
  expect(canChooseHisorThroneEnding(s,'dawn')).toBe(true);
  const j=play(s);openChoice(j);j.tap('up');j.confirm();j.wait(10);
  s.flags.lake_names_restored=-1;j.confirm();
  expect(j.ending).not.toHaveBeenCalled();expect(j.store).not.toHaveBeenCalled();
  s.frescoes=[...FRESCO_IDS];j.wait(10);j.confirm();j.wait(10);j.confirm();
  expect(j.saved().ending).toBe('dawn');
});

test('090 legacy plain/true are read-only, persisted price outcomes replay only if deliberately requested',()=>{
  for(const end of ['plain','true','duty','defer','dawn']){
    const s=history();s.ending=end;
    const j=play(deserialize(serialize(s)));
    j.wait(100);expect(j.replay).not.toHaveBeenCalled();expect(j.p.modal).toBeNull();
    j.tap('up');expect(j.p.modal).toBeNull();
    expect(j.store).not.toHaveBeenCalled();expect(j.save.ending).toBe(end);expect(j.ending).not.toHaveBeenCalled();
    expect(j.replay.mock.calls.length).toBe(end==='plain'||end==='true'?0:1);
  }
  const archival=history();
  archival.flags['ending:true']=1;
  const oldCredits=play(deserialize(serialize(archival)));
  oldCredits.tap('up');expect(oldCredits.p.modal).toBeNull();expect(oldCredits.store).not.toHaveBeenCalled();
  expect(oldCredits.save.ending).toBeNull();expect(oldCredits.save.flags['ending:true']).toBe(1);
  const old=history('list');old.flags[HISOR_THRONE_READY]=6;old.flags[HISOR_THRONE_HATCH]=9;
  const j=play(deserialize(serialize(old)));openChoice(j);
  expect(j.p.modal).not.toBeInstanceOf(DialogModal);expect(j.store).not.toHaveBeenCalled();
  expect(j.save.flags).toEqual(old.flags);
});

test('090 localized canon leaves Safar the signature, no hatch claim without a link, text fits native panels',()=>{
  for(const lang of ['ru','tg','en'] as const){
    const lines=hisorThroneExplanation(lang);
    expect(lines.map(l=>l.who)).toEqual(['hisor_final_keeper','bobo','hisor_final_keeper','hero','bobo']);
    expect(lines.at(-1)?.text).not.toEqual(hisorThroneExplanation(lang,false).at(-1)?.text);
    expect(lines.every(line=>wrapText(line.text,UI_W-120).length<=3)).toBe(true);
    expect(wrapText(HISOR_THRONE_COPY[lang].dawnLocked,UI_W-96).length).toBeLessThanOrEqual(3);
    for(const id of ['duty','defer','dawn'] as const){
      expect(textWidth(hisorThroneOptions(lang)[id].action)).toBeLessThan(UI_W-100);
      expect(hisorThroneEpilogue(id,lang)).toHaveLength(4);
      expect(hisorThroneEpilogue(id,lang).every(line=>wrapText(line,360).length<=5)).toBe(true);
    }
  }
  expect(hisorThroneExplanation('ru')[4]?.text).toContain('подпись и смена — мои');
});
