import {expect,test,vi} from 'vitest';
import {TILE,UI_W} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {ExpeditionSharif,Workshop} from '../src/game/entities/sharif';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {SHARIF_BOOT as B} from '../src/story/expedition-sharif-boot';
import {SHARIF_FAMILY_CALL as CALL,SHARIF_SHOP_WORDS,sharifShopDialogue} from '../src/story/expedition-sharif-shop';
import {sharifShopCheckpointReady} from '../src/story/expedition-sharif-shop-checkpoint';
import {SHARIF_SHOP_OPEN as OPEN} from '../src/story/expedition-sharif-shop-receipt';
import {DialogModal} from '../src/ui/dialog';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {SHARIF} from '../src/world/rooms/sharif';
import {SHARIF_SHOP_LAYOUT as S} from '../src/world/sharif-shop-route';
import {getRoom,putRoom} from '../src/world/world';
import {mask} from './helpers';

const world=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>world);
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

const shopId='k_sharif_shop',archId='k_sharif_arch';
type Save=ReturnType<typeof newSave>;
function run(s:Save,room=shopId,start:'save'|'start'|[number,number]='save',lang:'ru'|'tg'|'en'='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false},setScene:vi.fn(),fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),saved:Save[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>saved.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,typeof start==='string'?start:{x:start[0]*TILE-p.player.body.w/2,y:start[1]*TILE-p.player.body.h});
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const press=(action:Action)=>{tick(1);tick(1,action);};
  const x=()=>p.player.cx/TILE,feet=()=>p.player.bottom/TILE;
  const talk=()=>{
    press('up');
    expect(p.modal).toBeInstanceOf(DialogModal);
    const dialog=p.modal as DialogModal;
    const next=()=>{
      const total=dialog.lines[dialog.i]!.join(' ').length;
      if(dialog.shown<total){tick(12);press('confirm');}
      expect(dialog.shown).toBeGreaterThanOrEqual(total);
      press('confirm');
    };
    const last=()=>{for(let i=0;i<dialog.script.length-1;i++)next();};
    return {dialog,next,last};
  };
  return {p,saved,tick,press,x,feet,talk};
}

function archive(flags:Record<string,number>={}):Save{
  const s=newSave();s.room=shopId;s.saveId=archId;s.visited=[archId,shopId];s.coins=27;
  s.flags={...flags,[OPEN]:1};s.collected=['boot:old-route-item'];return s;
}

test('a single grounded Sharif repairs only on the final input; Back and serialization cannot commit',()=>{
  const s=archive(),j=run(s);
  j.tick(10);
  expect(j.p.ents.filter(e=>e instanceof Workshop)).toHaveLength(0);
  expect(j.p.ents.filter((e):e is ExpeditionSharif=>e instanceof ExpeditionSharif).map(e=>[e.id,e.cx/TILE,(e.y+e.h)/TILE])).toEqual([['sharif',43.5,14]]);
  j.press('jump');j.press('up');expect(j.p.modal).toBeNull();j.tick(45);
  const first=j.talk();expect(first.dialog.script).toHaveLength(9);first.last();
  expect(s.flags[B.fixed]).toBeUndefined();
  expect(j.saved).toHaveLength(0);
  j.press('back');
  expect(j.p.modal).toBeNull();expect(j.p.ents.find(e=>e instanceof ExpeditionSharif)?.talking).toBe(false);
  expect(s.flags[B.fixed]).toBeUndefined();
  const resumed=run(deserialize(serialize(s)));resumed.tick(8);
  const real=resumed.talk();real.last();
  expect(resumed.p.save.flags[B.fixed]).toBeUndefined();
  real.next();
  expect([resumed.p.save.flags[B.fixed],resumed.p.save.flags[B.tested],resumed.p.save.flags[CALL]]).toEqual([1,undefined,undefined]);
  expect(resumed.saved).toHaveLength(1);
  expect([resumed.p.save.abilities,resumed.p.save.coins,resumed.p.save.collected]).toEqual([[],27,s.collected]);
  resumed.press('up');
  expect(resumed.p.modal).toBeNull();
  expect(resumed.p.toast?.text).toBe(SHARIF_SHOP_WORDS.en.waiting);
},25000);

test('an orphan test survives load and interruption but does not replace a real post-repair Arch step',()=>{
  const s=archive({[B.tested]:3,[B.heard]:1}),j=run(s);
  j.tick(8);
  const cut=j.talk();
  expect(cut.dialog.script).toHaveLength(11);
  cut.next();j.press('back');
  expect(s.flags[B.tested]).toBe(3);
  expect(s.flags[B.fixed]).toBeUndefined();
  const repair=j.talk();repair.last();repair.next();
  expect([s.flags[B.tested],s.flags[B.fixed],s.flags[CALL]]).toEqual([undefined,1,undefined]);
  j.press('up');expect(j.p.toast?.text).toBe(SHARIF_SHOP_WORDS.en.waiting);
  const board=run(deserialize(serialize(s)),archId,[10.35,11],'tg');
  board.tick(4);
  expect(board.p.save.flags[B.tested]).toBeUndefined();
  board.tick(42,'right');
  expect(board.p.save.flags[B.tested]).toBe(1); // Play.event receives genuine grounded footfalls here.
  const fromBoard=run(deserialize(serialize(board.p.save)),shopId,'save','tg');
  fromBoard.tick(8);
  const call=fromBoard.talk();
  expect(call.dialog.script).toHaveLength(5);
  expect(call.dialog.script.filter(l=>l.who==='grandchild').map(l=>l.speakerName)).toEqual(['Набера','Набера']);
  call.last();
  expect(fromBoard.p.save.flags[CALL]).toBeUndefined();
  fromBoard.press('back');
  expect(fromBoard.p.save.flags[CALL]).toBeUndefined();
  const final=fromBoard.talk();final.last();
  expect(fromBoard.saved).toHaveLength(0);
  final.next();
  expect(fromBoard.saved).toHaveLength(1);
  expect(fromBoard.saved[0]?.flags).toMatchObject({[B.heard]:1,[B.fixed]:1,[B.tested]:1,[CALL]:1,[OPEN]:1});
  fromBoard.press('up');
  expect([fromBoard.p.modal,fromBoard.p.toast?.text,fromBoard.p.save.coins]).toEqual([null,SHARIF_SHOP_WORDS.tg.done,27]);
  const old=run(deserialize(serialize(fromBoard.saved[0]!)));old.tick(8);old.press('up');
  expect([old.p.modal,old.p.toast?.text,old.saved.length]).toEqual([null,SHARIF_SHOP_WORDS.en.done,0]);
},25000);

test('a traditional positive archived open and visit restore exactly on dry f14; rejected stale addresses never grant it',()=>{
  const old=archive({[B.heard]:1,[B.fixed]:2,[B.tested]:3,[CALL]:2});
  const resumed=run(deserialize(serialize(old)));
  resumed.tick(15);
  expect([resumed.p.def.id,resumed.x(),resumed.feet(),resumed.p.player.onGround]).toEqual([shopId,45.5,14,true]);
  expect(resumed.p.save.flags).toEqual(old.flags);
  expect(resumed.saved).toHaveLength(0);
  const shop=getRoom(shopId)!,arch=getRoom(archId)!;
  const [x,y]=S.start,rows=[...shop.rows],row=rows[y+1]!;
  rows[y+1]=row.slice(0,x)+'.'+row.slice(x+1);
  expect(sharifShopCheckpointReady(old,{...shop,rows},arch)).toBe(false);
  for(const value of [undefined,-1,'1',1] as const){
    const s=newSave();s.room=shopId;s.saveId=archId;s.visited=[archId];s.flags={...old.flags};
    if(value===undefined)Reflect.deleteProperty(s.flags,OPEN);else Object.assign(s.flags,{[OPEN]:value});
    const j=run(deserialize(serialize(s)));j.tick(12);
    expect([j.p.def.id,j.x(),j.feet(),j.p.save.flags[OPEN],j.p.save.visited]).toEqual([archId,31.5,15,value,[archId]]);
  }
  const raw=newSave();raw.room=raw.saveId=shopId;raw.flags={[F.quest]:1,[F.chalk]:1,[F.rim]:1};
  const rebuilt=run(deserialize(serialize(raw)));rebuilt.tick(8);
  expect([rebuilt.p.def.id,rebuilt.p.save.flags[OPEN],rebuilt.p.save.visited]).toEqual(['k_trail_mirror',undefined,['k_trail_mirror']]);
},25000);

test.each(['ru','tg','en'] as const)('all %s plates, prompts and family/repair lines use reliable native glyphs',lang=>{
  const words=SHARIF_SHOP_WORDS[lang];
  const lines=[...sharifShopDialogue(lang,'repair',{[B.heard]:1}),...sharifShopDialogue(lang,'family',{})];
  const strings=[...lines.flatMap(l=>[l.text,l.speakerName!]),words.talk,words.waiting,words.done];
  expect(strings.flatMap(x=>[...x].filter(c=>!hasGlyph(c)))).toEqual([]);
  expect(new DialogModal(lines).lines.every(page=>page.length<=3&&page.every(line=>textWidth(line)<=UI_W-120))).toBe(true);
});

test('Classic still uses its original Workshop and old Russian dialogue and receipt',()=>{
  const orig=SHARIF.find(r=>r.id===shopId)!,built=getRoom(shopId)!;
  try{
    world.expedition=false;putRoom(orig);
    const s=newSave(),j=run(s,shopId,[17.75,15]);
    j.tick(8);
    expect(j.p.ents.some(e=>e instanceof ExpeditionSharif)).toBe(false);
    expect(j.p.ents.filter(e=>e instanceof Workshop)).toHaveLength(1);
    expect(s.flags[OPEN]).toBe(1);
    expect(j.talk().dialog.script[0]?.text).toBe('Дай правый.');
  }finally{
    world.expedition=true;putRoom(built);
  }
},25000);
