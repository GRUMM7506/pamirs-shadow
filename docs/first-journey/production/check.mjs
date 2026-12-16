import { URL } from "node:url";
import console from "node:console";
// Node 24. Работает из любой папки. Не создаёт игру, вкладку, слот или canvas.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';
import { nextVisit, READY, MISSED, AWAY, WAITING, DONE, viewChoice, chooseBlock, covered } from './model.mjs';
const at = dirname(fileURLToPath(import.meta.url));
const root = resolve(at, '../../..');
const read = path => readFileSync(resolve(root,path),'utf8');
const json = name => JSON.parse(readFileSync(resolve(at,name+'.json'),'utf8'));
registerHooks({resolve(specifier, context, next) {
  if (specifier.startsWith('.') && context.parentURL?.endsWith('.ts')) {
    const url = new URL(specifier+'.ts',context.parentURL);
    if (existsSync(url)) return {url:url.href,shortCircuit:true};
  }
  return next(specifier,context);
}});
const source = name => import(pathToFileURL(resolve(root,'src/'+name+'.ts')).href);
const { hasGlyph, wrapText, textWidth } = await source('gfx/font');
const { checkCond, test } = await source('story/cond');
const { newSave, ngPlusSave, serialize, deserialize, SAVE_VERSION } = await source('game/save');
const { priceEndingPending, canChoosePriceEnding } = await source('game/price-ending');
const { SONG, FRESCO_IDS } = await source('game/lore');
const story=json('story'), views=json('views'), lake=json('lake'), extras=json('extras');
const rooms = new Map();
for (const file of readdirSync(resolve(root,'src/world/rooms')).filter(f=>f.endsWith('.ts'))) {
  const src=read('src/world/rooms/'+file);
  for(const m of src.matchAll(/\bid:\s*'([^']+)',\s*zone:\s*'([^']+)'/g)) rooms.set(m[1],m[2]);
}
const ids = new Set(), missing=new Set();
let lines=0, max=0;
const room=(r,z)=>{assert.ok(rooms.has(r),'room '+r);if(z) assert.equal(rooms.get(r),z,r)};
const speakers=new Set(('hero bobo keeper_hisor panjakent_keeper darya firuz robiya manizha nasiba zaynab scribe gate_voice dye_voice spelunker signmaker sogdian rafik chopon guard arzu umed alpinist watchman zebo sitora traveller iskandar kampir astronom stage customer seda zarrina khurshed').split(' '));
function text(s) {
  assert.ok(typeof s==='string'&&s.trim(), 'empty line');
  for(const c of s) if(!hasGlyph(c))missing.add(c);
  const a=wrapText(s,360);
  max=Math.max(max,a.length);
  assert.ok(a.length<=4 && a.every(t=>textWidth(t)<=360), 'overflow '+s);
}
function line(key,who,...values){
  assert.ok(!ids.has(key),key);
  ids.add(key);
  assert.ok(speakers.has(who),who);
  for (const s of values) text(s);
  lines++;
}
for(const [k,b] of Object.entries(story)){
  room(b.room); assert.ok(b.when&&b.after&&b.lines.length);
  for(const l of b.lines){assert.ok(l.id.startsWith(k+'.'));line(l.id,l.who,l.ru)}
}
assert.equal(new Set(views.map(v=>v.zone)).size,10);
assert.equal(views.filter(v=>v.album).length,9);
for(const v of views){
  room(v.room,v.zone);v.names.forEach(text);
  if(v.album) v.focusX.forEach((x,i)=>assert.equal(viewChoice(x,v.focusX),i+1));
  for(const l of v.lines)line(l.id,l.who,l.ru,l.tg,l.en);
}
room(lake.room);
for (const r of Object.values(lake.otherRooms)) room(r,'lake');
const tileRows=read('src/world/rooms/lake.ts').split("id: 'l_shore'")[1].split('rows: [')[1].split(']')[0];
const grid=[...tileRows.matchAll(/'([~#.=]+)'/g)].map(m=>m[1]);
const {x:ax,y:ay}=lake.anchor;
for(const x of [ax-1,ax,ax+1]){
  assert.equal(grid[ay][x],'.','traveller needs headroom');
  assert.equal(grid[ay-1][x],'.','traveller needs two rows');
  assert.equal(grid[ay+1][x],'#','traveller needs dry ground');
}
for(const [b,dialog] of Object.entries(lake.blocks))dialog.forEach(([who,...strings],i)=>{
  assert.equal(strings.length,3);line(b+'.'+String(i+1).padStart(2,'0'),who,...strings);
});
for(const words of Object.values(lake.labels)){assert.equal(words.length,3);words.forEach(text)}
for(const key of ['sit','whistle']){
  const route=lake.routes[key];
  assert.deepEqual(route,[lake.entry,'isk.'+key,'isk.touch','isk.leave']);
  assert.ok(route.every(b=>lake.blocks[b]?.length));
  const lines=route.flatMap(b=>lake.blocks[b]);
  assert.equal(lines.filter(l=>l[1].includes('милость от моего Господа')).length,1);
}
assert.ok(!/Коран|Quran|Қуръон|18:98|Кулиев|Зулькарнайн/i.test(JSON.stringify(lake)));
const skins=[...read('src/game/skins.ts').matchAll(/\{ id: '(\w+)', name:/g)].map(m=>m[1]);
assert.deepEqual(extras.trials.map(t=>t.skin).sort(),skins.sort());
const s=newSave();
for(const x of [...extras.trials,...extras.rumors]){
  room(x.room,x.zone);const cond=x.requires??x.need;
  assert.equal(checkCond(cond),null,cond);test(cond,s);
  for (const key of ['lines','other']) x[key]?.forEach(([w,t],i)=>line((x.skin??x.id)+'.'+key+'.'+i,w,t));
  if(x.skin) {text(x.hint);text(x.retry)}
}
assert.deepEqual([...missing],[],'missing glyphs '+[...missing].join(' '));
for(const r of extras.rumors){
  let successes=0;
  for(let n=0;n<10000;n++) if(nextVisit(READY,'eligible',r.per10000,n)===WAITING)successes++;
  assert.equal(successes,r.per10000);
  const next=(state,event)=>nextVisit(state,event,r.per10000);
  const arrive=(state,roll)=>nextVisit(state,'eligible',r.per10000,roll);
  let state=arrive(READY,9999);
  for(const e of ['left','returned','reload','eligible']) state=next(state,e);
  assert.equal(state,MISSED);
  state=arrive(next(next(state,'left'),'outsideStep'),0);
  assert.equal(state,WAITING);
  assert.equal(next(next(state,'cancel'),'complete'),DONE);
  assert.equal(next(MISSED,'eligible'),MISSED);
  assert.equal(next(MISSED,'left'),AWAY);
  assert.equal(next(AWAY,'returned'),MISSED);
  assert.equal(next(AWAY,'outsideStep'),READY);
  assert.equal(next(MISSED,'teaOutside'),READY);
  for(const e of ['left','returned','eligible','reload','cancel','outsideStep','teaOutside'])assert.equal(next(WAITING,e),WAITING);
  assert.equal(next(WAITING,'complete'),DONE);
  assert.equal(next(DONE,'eligible'),DONE);
}
assert.equal(covered(116,240,100,240,true),true);
assert.equal(covered(117,240,100,240,true),false);
assert.equal(covered(100,240,100,240,false),false);
assert.equal(covered(100,240,100,249,true),false);
for(const v of [1,2,3]){
  const original=deserialize(JSON.stringify({version:v,room:'l_shore',saveId:'test',flags:{'sogd_public:open':1},bosses:['bronze']}));
  const revised=deserialize(serialize({...original,flags:{...original.flags,fj_rare_isk:3}}));
  delete revised.flags.fj_rare_isk;
  assert.deepEqual(original,revised);
}
assert.equal(SAVE_VERSION,3);assert.equal(SONG.length,7);assert.equal(FRESCO_IDS.length,9);
for(const variant of ['plain','true','duty','defer','dawn']) {
  const slot=newSave();slot.ending=variant;slot.flags['boss:shadow']=1;slot.flags.hisor_watch_kept=1;
  assert.equal(priceEndingPending(slot),false);
  assert.equal(chooseBlock({ending:variant}),['plain','true'].includes(variant)?'legacy':'replay');
}
assert.equal(chooseBlock({rush:true,pending:true}), 'off');
assert.equal(chooseBlock({pending:false}), 'off');
assert.deepEqual([0,1,2,3].map(phase=>chooseBlock({pending:true,phase})),['look','wall','name','choice']);
for(let mask=0;mask<64;mask++){
  const slot=newSave();
  slot.flags['boss:shadow']=+(!!(mask&1));slot.flags.hisor_watch_kept=+(!!(mask&2));
  SONG.slice(0,mask&4?7:6).forEach(l=>slot.flags['song:'+l.id]=1);
  slot.frescoes=FRESCO_IDS.slice(0,mask&8?9:8);
  slot.flags['sogd_public:open']=+(!!(mask&16));slot.flags.lake_names_restored=+(!!(mask&32));
  const pending=(mask&3)===3, dawn=pending && !!(mask&4) && (!!(mask&8) || (mask&48)===48);
  for(const extra of [false,true]){
    if(extra)Object.assign(slot.flags,{fj_reveal:3,fj_rare_isk:3,fj_skin_gold:1,fj_view_city:2});
    const t=deserialize(serialize(slot));
    assert.equal(priceEndingPending(t),pending);
    for(const e of ['duty','defer','dawn'])assert.equal(canChoosePriceEnding(t,e),e==='dawn'?dawn:pending);
    if(extra){assert.equal(t.flags.fj_rare_isk,3);assert.equal(ngPlusSave(t).flags.fj_rare_isk,undefined)}
  }
}
for(const name of [...readdirSync(at).filter(n=>n.endsWith('.md')),...readdirSync(resolve(at,'..')).filter(n=>n.endsWith('.md')).map(n=>'../'+n)]){
  const file=resolve(at,name);
  for(const m of readFileSync(file,'utf8').matchAll(/\]\((?!https?:|#)([^)#\s]+)/g))assert.ok(existsSync(resolve(dirname(file),m[1])),name+': '+m[1]);
}
console.log({blocks:Object.keys(story).length, lines, views:views.length, rumors:extras.rumors.length, outfits:skins.length, maxRows:max, outcomeCases:128, rolls:extras.rumors.length*10000});
