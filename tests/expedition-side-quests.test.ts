import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {FifthRating} from '../src/game/entities/fifth-rating';
import {Npc,pickTalk} from '../src/game/entities/npcs';
import {WaterlineMark} from '../src/game/entities/waterline-mark';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {EXPEDITION_SIDE_JOURNAL,questsForJournal,questState,questTitle} from '../src/game/quests';
import {deserialize,newSave,serialize,type SaveData} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {ASH_POTTER_MARK} from '../src/story/expedition-ash';
import {CLAY_IMPRINT} from '../src/story/expedition-clay';
import {expeditionConversation} from '../src/story/expedition-dialogue';
import {requestedErrandGuidance} from '../src/story/expedition-errand-guidance';
import {FIFTH,FIFTH_REWARD,FIFTH_TALK,fifthScene,fifthStage} from '../src/story/expedition-rating';
import {restReading} from '../src/story/expedition-rest';
import {SPY_ALBUM} from '../src/story/expedition-spy';
import {STONE,STONE_REWARD,stoneScene,stoneStage} from '../src/story/expedition-stone';
import {WATERLINE,WATERLINE_REWARD,waterlineLines,waterlineStage} from '../src/story/expedition-waterline';
import {hasGlyph} from '../src/gfx/font';
import {GIFT_WORDS,millTalk} from '../src/story/expedition-mill-return';
import {FIFTH_WORDS,fifthMeeting} from '../src/story/expedition-rating';
import {STONE_WORDS,stoneAfter} from '../src/story/expedition-stone';
import {WATERLINE_WORDS} from '../src/story/expedition-waterline';
import {marketMeasureScene,marketMeasureRoute} from '../src/story/expedition-market';
import {setLang} from '../src/ui/i18n';
import {FIFTH_LAYOUT,FIFTH_METRES} from '../src/world/fifth-rating';
import {MEASURE} from '../src/world/market-measure';
import {MARKET} from '../src/world/expedition-market';
import {UPPER_PIER_NET} from '../src/world/expedition-upper-pier';
import {THRESHOLD} from '../src/world/panjakent-threshold';
import {BOWLS_LAYOUT} from '../src/world/potter-bowls';
import {REST_LAYOUT,REST_ROOM} from '../src/world/rest-route';
import {WATERLINE_LAYOUT} from '../src/world/waterline-mark';
import {getRoom} from '../src/world/world';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

const LINE_FOUR=['c_rating_start','c_rating_report','c_rating_gate','c_rating_wheel','c_service_bridge_hatch','c_address_return'];
const flags=(...keys:string[])=>Object.fromEntries(keys.map(k=>[k,1]));
const LANGS:Lang[]=['ru','tg','en'];

function run(s:SaveData,room:string,at:readonly [number,number],lang:Lang='ru'){
  setLang(lang);
  s.room=room;s.saveId='c_roof';s.visited=['c_roof',room];
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false,flashes:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(serialize(s))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const tick=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  const stand=([x,y]:readonly [number,number])=>{
    p.player.place((x+.5)*TILE-p.player.body.w/2,(y+1)*TILE-p.player.body.h);
    p.player.body.vx=p.player.body.vy=0;tick(4);
    expect([p.player.onGround,p.player.bottom/TILE]).toEqual([true,y+1]);
  };
  const load=(id:string,pos:readonly [number,number])=>{
    p.loadRoom(id,{x:(pos[0]+.5)*TILE-p.player.body.w/2,y:(pos[1]+1)*TILE-p.player.body.h});tick(6);
  };
  const up=()=>{tick(1);tick(1,'up');tick(1);};
  const finish=()=>{for(let i=0;i<40&&p.modal;i++){tick(12);tick(1,'confirm');}expect(p.modal).toBeNull();};
  load(room,at);
  // Враги проверяются настоящим боем в браузерном прогоне; здесь важны только действия поручения.
  const calm=()=>{for(const e of p.ents)if(e.enemy)e.dead=true;tick(1);};
  calm();
  return {p,s,tick,stand,load,up,finish,writes,calm};
}
const toast=(p:Play)=>p.toast?.raw??p.toast?.text??'';

test('every new place stands on the already accepted dry geometry and each room holds one copy',()=>{
  for(const [id,type,spots] of [
    [FIFTH_LAYOUT.yard,'fifthRating',[FIFTH_LAYOUT.phone,FIFTH_LAYOUT.board]],
    [FIFTH_LAYOUT.scan,'fifthRating',[FIFTH_LAYOUT.lift,FIFTH_LAYOUT.tape,FIFTH_LAYOUT.wheel]],
    ['r_market','potterBowls',[BOWLS_LAYOUT.shelf]],
    ['l_rock','waterlineMark',[WATERLINE_LAYOUT.west,WATERLINE_LAYOUT.east]],
    ['l_pier','waterlineMark',[WATERLINE_LAYOUT.post]],
  ] as const){
    const room=getRoom(id)!;
    expect(room.ents!.filter(e=>e.type===type).map(e=>[e.x,e.y])).toEqual(spots.map(s=>[...s]));
    for(const [x,y] of spots){
      expect([room.rows[y-1]![x],room.rows[y]![x],room.rows[y+1]![x]]).toEqual(['.','.','#']);
      expect(room.ents!.some(e=>e.type!==type&&['sign','lever','npc','save','merchant','crystal'].includes(e.type)&&
        e.y===y&&Math.abs(e.x-x)<3)).toBe(false);
    }
  }
  const scan=getRoom(FIFTH_LAYOUT.scan)!;
  expect(FIFTH_METRES).toBe(28);
  for(let x=FIFTH_LAYOUT.wheel[0];x<=FIFTH_LAYOUT.end;x++)expect('#=').toContain(scan.rows[11]![x]);
  // Обычный проход: настил над люком не даёт провалиться без «вниз».
  expect(scan.rows[11]!.slice(43,47)).toBe('====');
});

test('Fifth Rating waits for line four, records only walking, and pays once after the last line',()=>{
  const s=newSave();s.coins=7;s.abilities=['dash'];
  const r=run(s,FIFTH_LAYOUT.yard,FIFTH_LAYOUT.phone);
  const before=JSON.stringify(s.flags);
  r.up();
  expect(r.p.modal).toBeNull();expect(toast(r.p)).toContain('гудки');
  expect(JSON.stringify(s.flags)).toBe(before);
  Object.assign(s.flags,flags(...LINE_FOUR),{c_house_lit:1,'boss:serpent':1});
  // Обязательные механизмы четвёртой линии — не лента и не замер.
  expect(fifthStage(s)).toBe('offer');
  r.up();r.tick(20);r.tick(1,'confirm');
  expect(s.flags[FIFTH.quest]).toBeUndefined();
  r.finish();
  expect(s.flags[FIFTH.quest]).toBe(1);expect(fifthStage(s)).toBe('active');
  r.up();expect(r.p.modal).toBeNull();expect(toast(r.p)).toContain('турникета');

  r.load(FIFTH_LAYOUT.scan,[25,10]);r.calm();
  const wheel=r.p.ents.find((e):e is FifthRating=>e instanceof FifthRating&&e.part==='wheel')!;
  const home=wheel.cx;
  r.tick(1,'right','dash');r.tick(20,'right');
  // Рывок пролетает мимо колеса; сдвинуть его можно только последующими шагами позади него.
  expect(s.flags[FIFTH.wheel]).toBeUndefined();
  r.stand([25,10]);
  const parked=wheel.cx;
  r.tick(30,'jump','right');
  expect(wheel.cx-parked).toBeLessThan(TILE);
  r.stand([Math.floor(wheel.cx/TILE)-2,10]);
  for(let i=0;i<120;i++)r.tick(1,'right');
  expect(wheel.cx).toBeGreaterThan(home+4*TILE);
  expect(s.flags[FIFTH.wheel]).toBeUndefined();
  // Уход из комнаты возвращает недомеренное колесо на старт.
  r.load(FIFTH_LAYOUT.scan,[25,10]);r.calm();
  const again=r.p.ents.find((e):e is FifthRating=>e instanceof FifthRating&&e.part==='wheel')!;
  expect(again.cx).toBe(home);
  for(let i=0;i<420&&!s.flags[FIFTH.wheel];i++)r.tick(1,'right');
  expect([s.flags[FIFTH.wheel],again.cx]).toEqual([1,FIFTH_LAYOUT.end*TILE]);
  expect(toast(r.p)).toContain('28 метров');

  // Одного замера мало: Рафик не принимает его без ленты.
  r.load(FIFTH_LAYOUT.yard,FIFTH_LAYOUT.phone);r.up();
  expect(r.p.modal).toBeNull();expect(toast(r.p)).toContain('лента и настоящий замер');expect(s.coins).toBe(7);
  r.load(FIFTH_LAYOUT.scan,FIFTH_LAYOUT.tape);r.up();
  expect(s.flags[FIFTH.tape]).toBe(1);expect(fifthStage(s)).toBe('return');
  r.load(FIFTH_LAYOUT.yard,FIFTH_LAYOUT.phone);r.up();
  expect(r.p.modal).not.toBeNull();expect(s.coins).toBe(7);
  r.finish();
  expect([s.flags[FIFTH.quest],s.coins]).toEqual([2,7+FIFTH_REWARD]);
  r.up();r.finish();r.up();r.finish();
  expect(s.coins).toBe(7+FIFTH_REWARD);
  r.stand(FIFTH_LAYOUT.board);r.up();expect(toast(r.p)).toContain('Ошибся я');
  const rafikStop=s.abilities.includes('dash')?'v_camp':'c_bazaar';
  const meet=expeditionConversation(s,'rafik','ru',rafikStop)!;
  expect(meet.key).toBe(FIFTH_TALK);expect(meet.lines[0]![1]).toContain('Под ошибкой');
  s.flags[FIFTH_TALK]=1;s.flags['boss:dev']=1;
  expect(expeditionConversation(s,'rafik','ru','c_bazaar')).toBeNull();
},85000);

test('without an order neither the tape nor the wheel records anything',()=>{
  const s=newSave();Object.assign(s.flags,flags(...LINE_FOUR));
  const r=run(s,FIFTH_LAYOUT.scan,FIFTH_LAYOUT.tape),before=JSON.stringify(s.flags);
  r.up();expect(toast(r.p)).toContain('переговорник');
  r.stand([25,10]);r.tick(200,'right');
  expect(JSON.stringify(s.flags)).toBe(before);
},85000);

test('old classic receipts keep their state: a finished rating is never paid again and a started one asks for real evidence',()=>{
  const done=deserialize(serialize({...newSave(),coins:90,flags:{'q:rafik_rating':2,c_rating_report:1,c_rating_wheel:1}}))!;
  const r=run(done,FIFTH_LAYOUT.yard,FIFTH_LAYOUT.phone);
  r.up();r.finish();expect([done.coins,done.flags['q:rafik_rating']]).toEqual([90,2]);
  const started=newSave();Object.assign(started.flags,flags(...LINE_FOUR),{'q:rafik_rating':1});
  expect(fifthStage(started)).toBe('active');
  const j=EXPEDITION_SIDE_JOURNAL[0]!;
  expect([questState(started,j),j.progress!(started)]).toEqual(['active',[0,2]]);
});

function stoneSlot():SaveData{
  const s=newSave();s.coins=12;s.abilities=['dash','pogo','light'];s.bosses=['bronze'];
  s.flags={[MEASURE.quest]:2,[THRESHOLD.witnessed]:1,'sogd_public:open':1};
  return s;
}

test('Zarrina asks only when Tray, Ash Room and Shelter are reachable; earlier finds count but need the bench and the bowl',()=>{
  const s=stoneSlot();
  for(const key of [MEASURE.quest,THRESHOLD.witnessed,'sogd_public:open'])
    expect(stoneStage({...s,flags:{...s.flags,[key]:0}})).toBe('locked');
  const r=run(s,'r_market',MARKET.zarrina);
  r.up();r.finish();
  expect(s.flags[STONE.quest]).toBe(1);
  r.up();expect(toast(r.p)).toContain('Лотке гончаров');
  // Полка раньше имени ничего не отдаёт.
  r.stand([BOWLS_LAYOUT.bowls[1].x,27]);r.up();
  expect(s.flags[STONE.bowl]).toBeUndefined();expect(toast(r.p)).toContain('имя');

  const bench=()=>{r.load(REST_ROOM,REST_LAYOUT.bench);r.up();r.finish();};
  bench();expect(s.flags[STONE.name]).toBeUndefined();
  s.flags[CLAY_IMPRINT]=1;bench();expect(s.flags[STONE.name]).toBeUndefined();
  s.flags[CLAY_IMPRINT]=0;s.flags[ASH_POTTER_MARK]=2;bench();expect(s.flags[STONE.name]).toBeUndefined();
  s.flags[CLAY_IMPRINT]=1;
  // Встать со скамьи раньше последней строки — не значит прочитать имя.
  r.up();r.tick(12);r.tick(1,'back');
  expect([s.flags[STONE.name],r.p.modal]).toEqual([undefined,null]);
  bench();expect(s.flags[STONE.name]).toBe(1);expect(toast(r.p)).toContain('Мехрдод');

  r.load('r_market',[BOWLS_LAYOUT.bowls[0].x,27]);r.up();
  expect([s.flags[STONE.bowl],toast(r.p)]).toEqual([undefined,expect.stringContaining('ладоней нет')]);
  r.stand([BOWLS_LAYOUT.bowls[2].x,27]);r.up();
  expect([s.flags[STONE.bowl],toast(r.p)]).toEqual([undefined,expect.stringContaining('бороздки')]);
  r.stand([BOWLS_LAYOUT.bowls[1].x,27]);r.up();
  expect([s.flags[STONE.bowl],stoneStage(s),s.coins]).toEqual([1,'return',12]);
  r.stand(MARKET.zarrina);r.up();r.tick(20);r.tick(1,'confirm');expect(s.coins).toBe(12);
  r.finish();
  expect([s.flags[STONE.quest],s.coins]).toEqual([2,12+STONE_REWARD]);
  for(let i=0;i<3;i++){r.up();r.finish();}
  expect(s.coins).toBe(12+STONE_REWARD);
  expect(s.flags[MEASURE.quest]).toBe(2);
},85000);

test('the bench reads exactly as before without an active order',()=>{
  for(const lang of LANGS)for(const quest of [undefined,2]){
    const s=stoneSlot();s.flags[CLAY_IMPRINT]=1;s.flags[ASH_POTTER_MARK]=1;
    if(quest)s.flags[STONE.quest]=quest;
    expect(restReading(s,lang)).toHaveLength(2);
    s.flags[STONE.quest]=1;expect(restReading(s,lang)).toHaveLength(4);
  }
});

function lakeSlot():SaveData{
  const s=newSave();s.coins=20;s.abilities=['dash','pogo','swim'];s.bosses=['nahang'];
  s.flags={l_lantern_lit:1,l_guide_done:1,l_hold_drained:1,l_boat_log:1,'talk:expedition:safePier':1,
    'q:flood_record':2,lake_names_restored:1,'talk:q_flood_after':1,[UPPER_PIER_NET]:1};
  return s;
}

test('Sitora follows her Ninth Line, both dry banks need the exact height, and only a finished talk pays',()=>{
  const s=lakeSlot();
  for(const key of ['q:flood_record','talk:q_flood_after',UPPER_PIER_NET])
    expect(waterlineStage({...s,flags:{...s.flags,[key]:0}})).toBe('locked');
  expect(waterlineStage({...s,abilities:['dash']})).toBe('locked');
  const r=run(s,'l_pier',[89,10]);
  const talk=(cut=false)=>{
    const npc=r.p.ents.find((e):e is Npc=>e instanceof Npc&&e.id==='sitora')!;
    const t=pickTalk(r.p,'sitora');
    expect(npc.near(r.p)).toBe(true);
    return {t,cut};
  };
  expect(talk().t).toMatchObject({key:'talk:q_line_start',commitOnFinish:true,gift:{quest:'line'}});
  // Просмотр реплики — ещё не согласие.
  expect(s.flags[WATERLINE.quest]).toBeUndefined();
  s.flags[WATERLINE.quest]=1;
  expect(talk().t.key).toBeNull();

  r.load('l_rock',WATERLINE_LAYOUT.west);
  const west=r.p.ents.find((e):e is WaterlineMark=>e instanceof WaterlineMark&&e.part==='west')!;
  const raise=(m:WaterlineMark,to:number)=>{
    r.tick(80);expect(m.lift).toBe(0);
    for(let i=0;i<140&&m.lift<to;i++)r.tick(1,'up');
    r.tick(1);
  };
  raise(west,WATERLINE_LAYOUT.rise-9);expect([s.flags[WATERLINE.west],toast(r.p)]).toEqual([undefined,'Зарубка ниже полосы.']);
  raise(west,WATERLINE_LAYOUT.rise+9);expect([s.flags[WATERLINE.west],toast(r.p)]).toEqual([undefined,'Зарубка выше полосы.']);
  raise(west,WATERLINE_LAYOUT.rise);expect(s.flags[WATERLINE.west]).toBe(1);
  expect(waterlineStage(s)).toBe('active');
  r.stand(WATERLINE_LAYOUT.east);
  const east=r.p.ents.find((e):e is WaterlineMark=>e instanceof WaterlineMark&&e.part==='east')!;
  raise(east,WATERLINE_LAYOUT.rise);expect(s.flags[WATERLINE.east]).toBe(1);
  // Без снимка дома Ситора ещё ждёт.
  expect(waterlineStage(s)).toBe('active');
  s.flags[SPY_ALBUM]=1;expect(waterlineStage(s)).toBe('return');
  r.load('l_pier',[89,10]);
  const end=talk().t;
  expect(end).toMatchObject({key:'talk:q_line_done',gift:{done:'line',coins:WATERLINE_REWARD},commitOnFinish:true});
  s.flags[WATERLINE.quest]=2;
  expect(talk().t).toMatchObject({key:null});expect(talk().t.gift).toBeUndefined();
  r.stand(WATERLINE_LAYOUT.post);r.up();expect(toast(r.p)).toContain('на руках');
},85000);

test('without the order the board is absent and the old line stays only a view',()=>{
  const s=lakeSlot(),r=run(s,'l_rock',WATERLINE_LAYOUT.west),before=JSON.stringify(s.flags);
  r.tick(90,'up');r.tick(3);
  expect(JSON.stringify(s.flags)).toBe(before);
  expect(r.p.map.get(WATERLINE_LAYOUT.west[0],27)).toBe(T.SOLID);
},85000);

test('journal and scenes are complete in three languages and reading them never changes a slot',()=>{
  const s=stoneSlot();Object.assign(s.flags,lakeSlot().flags,flags(...LINE_FOUR),
    {[FIFTH.quest]:1,[STONE.quest]:1,[WATERLINE.quest]:1});
  const before=structuredClone(s),seen=new Set<string>();
  for(const lang of LANGS){
    setLang(lang);
    for(const id of ['rafik_rating','stone','line']){
      const q=questsForJournal().find(x=>x.id===id)!;
      expect(questState(s,q)).toBe('active');
      for(const text of [q.name,q.hint(s),q.after,q.reward]){
        expect(text.trim().length).toBeGreaterThan(3);
        if(lang==='en')expect(text).not.toMatch(/[а-яё]/iu);
        seen.add(lang+text);
      }
      expect(questTitle(id)).toBe(q.name);
    }
    const words=[...fifthScene('offer'),...fifthScene('return'),...fifthScene('done'),...stoneScene('offer'),...stoneScene('return')]
      .map(l=>l.text).concat(waterlineLines('offer',lang).map(l=>l[1]),waterlineLines('return',lang).map(l=>l[1]));
    if(lang==='en')for(const w of words)expect(w).not.toMatch(/[а-яё]/iu);
    if(lang==='tg')expect(words.join('')).toMatch(/[ҳҷғқӯӣ]/u);
  }
  expect(seen.size).toBe(36);
  expect(s).toEqual(before);
});

test('the game font can draw every character of these stories; nothing turns into a question mark',()=>{
  const missing=new Set<string>();
  const check=(text:string)=>{for(const ch of text)if(ch!=='\n'&&!hasGlyph(ch))missing.add(ch);};
  for(const lang of LANGS){
    setLang(lang);
    for(const stage of ['offer','return','done'] as const)for(const l of fifthScene(stage))check(l.text);
    for(const stage of ['offer','return'] as const)for(const l of stoneScene(stage))check(l.text);
    check(stoneAfter().text);
    for(const beat of ['offer','return','waiting','after'] as const)for(const [,t] of waterlineLines(beat,lang))check(t);
    for(const [,t] of fifthMeeting(lang))check(t);
    for(const id of ['q_mill_return','q_mill_after'])for(const [,t] of millTalk(id,lang)??[])check(t);
    const s=stoneSlot();s.flags[STONE.quest]=1;
    for(const l of restReading(s,lang).slice(2))check(l.text);
    s.flags[CLAY_IMPRINT]=1;s.flags[ASH_POTTER_MARK]=1;
    for(const l of restReading(s,lang).slice(2))check(l.text);
    for(const stage of ['no-light','offer','return','done'] as const)for(const l of marketMeasureScene(stage,true))check(l.text);
    for(const say of Object.values(marketMeasureRoute))check(say());
    for(const say of [FIFTH_WORDS.phone,FIFTH_WORDS.tape,FIFTH_WORDS.board,FIFTH_WORDS.push,FIFTH_WORDS.sign,FIFTH_WORDS.busy,FIFTH_WORDS.noOrder,
      FIFTH_WORDS.took,FIFTH_WORDS.read,FIFTH_WORDS.reread,FIFTH_WORDS.rolled,FIFTH_WORDS.returned,FIFTH_WORDS.correction,
      STONE_WORDS.look,STONE_WORDS.name,STONE_WORDS.stamped,STONE_WORDS.unread,STONE_WORDS.right,STONE_WORDS.taken,STONE_WORDS.empty,
      STONE_WORDS.took,STONE_WORDS.named,STONE_WORDS.returned,WATERLINE_WORDS.hold,WATERLINE_WORDS.release,WATERLINE_WORDS.low,
      WATERLINE_WORDS.high,WATERLINE_WORDS.both,WATERLINE_WORDS.read,WATERLINE_WORDS.post])check(say());
    for(const mark of ['cord','palms'] as const)check(STONE_WORDS.wrong(mark));
    for(const side of ['west','east'] as const)check(WATERLINE_WORDS.first(side));
    check(GIFT_WORDS[lang].coins(7)+GIFT_WORDS[lang].fed+GIFT_WORDS[lang].taken+GIFT_WORDS[lang].done);
    for(const q of EXPEDITION_SIDE_JOURNAL)for(const flagsOn of [{},{[FIFTH.tape]:1,[WATERLINE.west]:1,[CLAY_IMPRINT]:1},
      {[FIFTH.wheel]:1,[WATERLINE.east]:1,[CLAY_IMPRINT]:1,[ASH_POTTER_MARK]:1},{[WATERLINE.west]:1,[WATERLINE.east]:1,[STONE.name]:1,[CLAY_IMPRINT]:1,[ASH_POTTER_MARK]:1}]){
      const n=newSave();Object.assign(n.flags,flags(...LINE_FOUR),flagsOn);
      check(q.name+q.after+q.reward+q.hint(n));
    }
  }
  expect([...missing]).toEqual([]);
});

test('Halim finishes the Last Milling in the language of the player, and the card uses the journal title',()=>{
  for(const [lang,word] of [['ru','Юсуф'],['tg','Юсуф'],['en','Yusuf']] as const){
    const s=newSave();s.flags={'q:mill_flour':1,'qi:mill_flour':1};
    const r=run(s,'v_mill_store',[7,22],lang);
    const t=pickTalk(r.p,'halim');
    expect(t).toMatchObject({key:'talk:q_mill_return',gift:{done:'mill_flour',coins:70}});
    expect(t.lines.map(l=>l[1]).join(' ')).toContain(word);
    if(lang==='en')expect(t.lines.map(l=>l[1]).join(' ')).not.toMatch(/[а-яё]/iu);
    expect(questTitle('mill_flour')).toBe({ru:'Последний помол',tg:'Охирин ордкунӣ',en:'The Last Milling'}[lang]);
  }
},85000);

/** Use the real migration path: loosely typed JSON flag values are not canonical proof. */
function imported(s:SaveData,flags:Record<string,unknown>):SaveData{
  return deserialize(JSON.stringify({...s,flags:{...s.flags,...flags}}));
}

// Six real room loads on a constrained cloud worker can exceed 85 seconds; keep every receipt and payout assertion.
test('malformed and completed imported stages cannot pay a second time or reopen a fresh offer',async()=>{
  const badStages=['2',true,3,-1,null];
  // A valid completion without this edition's proof is never reopened either.
  for(const invalid of [...badStages,2]){
    const f=imported(newSave(),{...flags(...LINE_FOUR),[FIFTH.quest]:invalid,[FIFTH.tape]:1,[FIFTH.wheel]:1});
    const z=imported(stoneSlot(),{[STONE.quest]:invalid,[STONE.name]:1,[STONE.bowl]:1,[CLAY_IMPRINT]:1,[ASH_POTTER_MARK]:2});
    const w=imported(lakeSlot(),{[WATERLINE.quest]:invalid,[WATERLINE.west]:1,[WATERLINE.east]:1,[SPY_ALBUM]:1});
    expect([fifthStage(f),stoneStage(z),waterlineStage(w)]).toEqual(Array(3).fill(invalid===2?'done':'locked'));
    expect(EXPEDITION_SIDE_JOURNAL.map((q,i)=>questState([f,z,w][i]!,q))).toEqual(Array(3).fill(invalid===2?'done':'unknown'));
  }
  for(const completion of ['2',2]){
    // Include the exact typed receipt of valid old saves, including no new proofs.
    const extra=completion===2?{}:{[FIFTH.tape]:1,[FIFTH.wheel]:1};
    const f=imported(newSave(),{...flags(...LINE_FOUR),[FIFTH.quest]:completion,...extra});
    f.coins=60;
    const phone=run(f,FIFTH_LAYOUT.yard,FIFTH_LAYOUT.phone);phone.up();phone.finish();
    expect([f.coins,phone.writes.length]).toEqual([60,0]);
    const z=imported(stoneSlot(),{[STONE.quest]:completion,[STONE.name]:1,[STONE.bowl]:1,[CLAY_IMPRINT]:1,[ASH_POTTER_MARK]:2});
    const market=run(z,'r_market',MARKET.zarrina);market.up();market.finish();
    expect([z.coins,market.writes.length]).toEqual([12,0]);

    const w=imported(lakeSlot(),{[WATERLINE.quest]:completion,[WATERLINE.west]:1,[WATERLINE.east]:1,[SPY_ALBUM]:1});
    const pier=run(w,'l_pier',[89,10]);
    const npc=pier.p.ents.find((e):e is Npc=>e instanceof Npc&&e.id==='sitora')!;
    expect(pickTalk(pier.p,'sitora').gift).toBeUndefined();
    npc.talk(pier.p);
    await vi.waitFor(()=>expect(pier.p.modal).not.toBeNull());
    pier.finish();
    expect([w.coins,pier.writes.length]).toEqual([20,0]);
  }
},150000);

test('new evidence must be exact, old evidence is compatible, and a fresh offer clears orphan evidence',()=>{
  const f=imported(newSave(),{...flags(...LINE_FOUR),[FIFTH.quest]:1,[FIFTH.tape]:true,[FIFTH.wheel]:'1'});
  const z=imported(stoneSlot(),{[STONE.quest]:1,[STONE.name]:'1',[STONE.bowl]:2,[CLAY_IMPRINT]:true,[ASH_POTTER_MARK]:2});
  const w=imported(lakeSlot(),{[WATERLINE.quest]:1,[WATERLINE.west]:true,[WATERLINE.east]:'1',[SPY_ALBUM]:true});
  expect([fifthStage(f),stoneStage(z),waterlineStage(w)]).toEqual(['active','active','active']);
  const [a,b,c]=EXPEDITION_SIDE_JOURNAL;
  expect([a?.progress?.(f),b?.progress?.(z),c?.progress?.(w)]).toEqual([[0,2],[2,4],[1,3]]);
  const badRoute=imported(f,{c_rating_gate:'1'});
  expect(fifthStage(badRoute)).toBe('busy');
  const badNet=imported(lakeSlot(),{[UPPER_PIER_NET]:'1'});
  expect(waterlineStage(badNet)).toBe('locked');
  const fresh=imported(newSave(),{...flags(...LINE_FOUR),[FIFTH.tape]:1,[FIFTH.wheel]:1});
  const phone=run(fresh,FIFTH_LAYOUT.yard,FIFTH_LAYOUT.phone);phone.up();phone.finish();
  expect([fresh.flags[FIFTH.quest],fresh.flags[FIFTH.tape],fresh.flags[FIFTH.wheel],fresh.coins]).toEqual([1,undefined,undefined,0]);
},85000);

test('an explicit local Help request gives one next step; the journal and Hints are observations in every preset',()=>{
  const s=stoneSlot();
  Object.assign(s.flags,{[STONE.quest]:1,[FIFTH.quest]:1,[WATERLINE.quest]:1},flags(...LINE_FOUR));
  const before=structuredClone(s.flags);
  for(const lang of LANGS){
    setLang(lang);
    for(const [id,room] of [['rafik_rating','c_rating_scan'],['stone','r_clay'],['line','l_rock']] as const){
      const q=EXPEDITION_SIDE_JOURNAL.find(x=>x.id===id)!;
      expect(requestedErrandGuidance(s,room,'explore')).toBeNull();
      expect(requestedErrandGuidance(s,room,'hints')).toBe(q.hint(s));
      const action=requestedErrandGuidance(s,room,'help');
      expect(action).toBeTruthy();
      expect(action).not.toBe(q.hint(s));
      const expected=q.hint(s);
      for(const preset of ['explore','hints','help'] as const){
        s.routeGuidance=preset;
        expect(q.hint(s)).toBe(expected);
      }
      for(const char of expected+(action??''))expect(hasGlyph(char)).toBe(true);
    }
    expect(requestedErrandGuidance(s,'c_roof','help')).toBeNull();
  }
  expect(s.flags).toEqual(before);
});
