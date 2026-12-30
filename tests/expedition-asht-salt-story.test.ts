import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {AshtWater} from '../src/game/entities/asht-water';
import {Npc,pickTalk} from '../src/game/entities/npcs';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {questsForJournal} from '../src/game/quests';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {ashtCampLines,ashtSaltLinked} from '../src/story/expedition-asht-camp';
import {ASHT_SALT_WORDS} from '../src/story/expedition-asht-salt';
import {DialogModal} from '../src/ui/dialog';
import {setLang} from '../src/ui/i18n';
import {ASHT_SALT_LAYOUT as L} from '../src/world/asht-salt-route';
import {ASHT_WATER as A} from '../src/world/asht-water';
import {getRoom} from '../src/world/world';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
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

function run(s=newSave(),room='a_camp',lang:Lang='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false},fadeTo:(_frames:number,fn:()=>void)=>fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,s,-1),saved:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>saved.push(serialize(s)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,'start');
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const x=()=>p.player.cx/TILE,f=()=>p.player.bottom/TILE;
  const status=()=>JSON.stringify([p.def.id,x(),f(),p.player.state,p.player.onGround,p.player.inWater,p.player.air,p.hp,s.flags]);
  const until=(cond:()=>boolean,n:number,...keys:Action[])=>{
    for(let i=0;i<n&&!cond();i++)tick(1,...keys);
    expect(cond(),status()).toBe(true);
  };
  const walk=(target:number)=>{
    const dir=x()<target?'right':'left';
    until(()=>dir==='right'?x()>=target:x()<=target,220,dir);
    tick(5);
  };
  const jump=(target:number,floor:number)=>{
    tick(2);
    const close=()=>Math.abs(x()-target)<.21;
    for(let i=0;i<60;i++){
      if(i>0&&p.player.onGround&&f()===floor&&close()){tick(5);return;}
      const steer:Action[]=close()?[]:[x()<target?'right':'left'];
      if(i<24)steer.push('jump');
      tick(1,...steer);
    }
    expect([f(),Math.round(x())],status()).toEqual([floor,Math.round(target)]);
  };
  const up=()=>{tick(1);tick(1,'up');};
  const step=()=>{tick(12);tick(1,'confirm');tick(1);tick(1,'confirm');tick(1);};
  const open=async()=>{up();await vi.waitFor(()=>expect(p.modal).toBeInstanceOf(DialogModal));return p.modal as DialogModal;};
  const props=()=>p.ents.filter((e):e is AshtWater=>e instanceof AshtWater);
  const walkToUmed=()=>{walk(29.1);expect(p.ents.find((e):e is Npc=>e instanceof Npc&&e.id==='umed')?.near(p)).toBe(true);};
  const place=(cx:number,bottom:number)=>{
    p.player.body.vx=p.player.body.vy=0;
    p.player.place(cx*TILE-p.player.body.w/2,bottom*TILE-p.player.body.h);
    tick(3);
  };
  return {s,p,tick,x,f,status,until,walk,jump,up,step,open,walkToUmed,saved,place,props,toast:vi.spyOn(p,'toastMsg')};
}
type Run=ReturnType<typeof run>;
function toSalt(j:Run){
  j.walk(26.6);j.jump(20.5,11);
  j.until(()=>j.p.def.id==='a_salt',500,'left');j.tick(5);
  expect([j.f(),j.p.player.inWater,j.p.hp],j.status()).toEqual([28,false,5]);
}
function toCamp(j:Run){
  j.until(()=>j.p.def.id==='a_camp',500,'right');j.tick(5);
  expect([j.f(),j.p.player.inWater,j.p.hp],j.status()).toEqual([11,false,5]);
}

test('fresh Umed waits for introduction and Swim; real dry reciprocal route remains ungated without either',async()=>{
  const s=newSave(),j=run(s,'a_camp','ru');
  expect(ashtSaltLinked(getRoom('a_camp'),getRoom('a_salt'))).toBe(true);
  const salt=getRoom('a_salt')!;
  const rows=[...salt.rows];rows[L.camp[1]]=rows[L.camp[1]]!.slice(0,89)+'#';
  expect(ashtSaltLinked(getRoom('a_camp'),{...salt,rows})).toBe(false);
  j.walkToUmed();
  const first=await j.open();
  expect(first.script.at(-1)?.text).toMatch(/^Ягнят\./);
  j.step();j.step();
  expect(s.flags['talk:u1']).toBeUndefined();
  j.step();
  expect(pickTalk(j.p,'umed').key).toBeNull();
  expect(s.flags[A.quest]).toBeUndefined();
  toSalt(j);j.walk(72.6);j.up();
  expect(j.toast).toHaveBeenLastCalledWith(ASHT_SALT_WORDS.ru.noErrand,expect.any(String));
  expect([s.flags[A.pin],s.flags[A.flowing],s.coins]).toEqual([undefined,undefined,0]);
  toCamp(j);
  expect(s.abilities).toEqual([]);
},20000);

test('just inspecting the tap, cancelling the offer, or carrying old negative proof never repairs it',async()=>{
  const s=newSave();s.abilities=['swim'];s.flags['talk:u1']=1;s.flags['talk:q_asht_water_start']=1;
  const j=run(s,'a_camp','tg');j.walkToUmed();
  const offer=await j.open();
  expect(offer.script.map(l=>l.text)).toEqual(ashtCampLines('offer','tg').map(l=>l[1]));
  j.step();j.step();expect(s.flags[A.quest]).toBeUndefined();
  const resume=run(deserialize(serialize(s)),'a_camp','tg');resume.walkToUmed();await resume.open();
  resume.step();resume.step();resume.step();
  expect(deserialize(resume.saved.at(-1)!).flags[A.quest]).toBe(1);
  toSalt(resume);resume.walk(72.5);
  resume.s.flags[A.pin]=-1;resume.s.flags[A.flowing]=-1;
  const before=resume.saved.length;resume.up();
  expect(resume.toast).toHaveBeenLastCalledWith(ASHT_SALT_WORDS.tg.loose,expect.any(String));
  expect([resume.s.flags[A.flowing],resume.saved.length,resume.s.coins]).toEqual([-1,before,0]);
},20000);

test('native dive detaches the real pin; real dry repair survives Continue and only Umed pays',async()=>{
  const s=newSave();s.abilities=['swim'];
  const j=run(s);j.walkToUmed();
  expect((await j.open()).script[0]?.text).toBe(ashtCampLines('first','en')[0]?.[1]);
  j.step();j.step();j.step();
  expect((await j.open()).script[0]?.text).toBe(ashtCampLines('offer','en')[0]?.[1]);
  j.step();j.step();expect(s.flags[A.quest]).toBeUndefined();j.step();
  expect(s.flags[A.quest]).toBe(1);
  toSalt(j);
  expect(j.props().map(e=>[e.part,e.x/TILE,e.y/TILE])).toEqual([['valve',72,27],['pin',39,41]]);
  j.walk(66.1);j.jump(60.2,28);
  j.up();expect(s.flags[A.pin]).toBeUndefined();
  // Drop through the bridge and stop east of the actual pin footing. Swim
  // over the lip rather than driving the submerged body into the rock.
  const depth=()=>j.p.player.cy/TILE;
  j.tick(1,'down','jump');
  j.until(()=>j.p.player.swimming&&j.p.map.at(j.p.player.cx,j.p.player.y+2)===T.WATER&&depth()>39,150,'down');
  j.until(()=>j.x()<41.9,200,'left','down');
  j.tick(7);
  expect(j.x()).toBeGreaterThan(40.55);
  j.until(()=>depth()<41.4,90,'up');
  j.until(()=>j.x()<39.6,90,'left');
  j.until(()=>depth()>=41.08&&j.p.map.at(j.p.player.cx,j.p.player.y+2)===T.WATER,70,'down');
  expect(j.p.map.at(j.p.player.cx,j.p.player.y+2)).toBe(T.WATER);
  expect(j.p.player.swimming).toBe(true);
  expect(j.p.player.air).toBeLessThan(600);
  expect([s.flags[A.pin],s.flags[A.flowing]]).toEqual([undefined,undefined]);
  j.up();
  expect(j.toast).toHaveBeenLastCalledWith(ASHT_SALT_WORDS.en.found,expect.any(String));
  expect([s.flags[A.pin],s.flags[A.flowing],s.coins]).toEqual([1,undefined,0]);
  expect(deserialize(j.saved.at(-1)!).flags[A.pin]).toBe(1);
  // Swim to the surface in the same basin before taking the bridge back to the tap.
  j.until(()=>j.x()>56.5,200,'right');
  j.until(()=>j.p.map.at(j.p.player.cx,j.p.player.y+4)!==T.WATER,200,'up');
  j.jump(58.5,28);
  j.walk(60.5);j.jump(67.5,28);j.walk(72.5);j.up();
  expect(j.toast).toHaveBeenLastCalledWith(ASHT_SALT_WORDS.en.running,expect.any(String));
  expect([s.flags[A.quest],s.flags[A.flowing],s.coins]).toEqual([1,1,0]);
  const bytes=j.saved.at(-1)!;expect(deserialize(bytes).flags[A.flowing]).toBe(1);
  const once=j.saved.length;j.up();expect(j.saved).toHaveLength(once);
  toCamp(j);j.walk(20.5);j.jump(27.5,11);j.walkToUmed();
  const report=await j.open();
  expect(report.script.map(l=>l.text)).toEqual(ashtCampLines('report','en').map(l=>l[1]));
  j.step();j.step();j.step();expect([s.flags[A.quest],s.coins]).toEqual([1,0]);
  j.step();expect([s.flags[A.quest],s.coins]).toEqual([2,45]);
  const done=run(deserialize(j.saved.at(-1)!));
  expect(pickTalk(done.p,'umed').gift).toBeUndefined();
  expect(done.s.coins).toBe(45);
},30000);

test('an archived genuine pin can be fitted, but jumping and closed stone cannot reach the dry tap',()=>{
  const s=newSave();s.flags[A.quest]=1;s.flags[A.pin]=1;
  const j=run(s,'a_salt');
  j.walk(72.5);j.tick(1,'jump');j.tick(1,'up');
  expect(s.flags[A.flowing]).toBeUndefined();
  j.until(()=>j.p.player.onGround&&j.f()===28,80);
  // Place the body on the adjacent dry footing, then model a closed stone obstruction
  // directly between it and the handle; the runtime, not this test, decides reach.
  j.place(71.25,28);
  const obstruction={x:71.8*TILE,y:26*TILE,w:2,h:2*TILE,active:true,oneWay:false,dx:0,dy:0};
  j.p.map.solids.push(obstruction);j.up();
  expect(s.flags[A.flowing]).toBeUndefined();
  obstruction.active=false;j.up();
  expect([s.flags[A.flowing],s.flags[A.quest],s.coins,s.abilities]).toEqual([1,1,0,[]]);
  const done=run(deserialize(j.saved.at(-1)!),'a_salt');done.walk(72.5);
  const before=done.saved.length;done.up();
  expect(done.saved).toHaveLength(before);
});
test('same-slot guidance does not advertise closed branches and only Help gives the live route',()=>{
  const s=newSave();s.flags['talk:u1']=1;s.flags[A.quest]=1;run(s);
  const q=questsForJournal().find(q=>q.id==='asht_water')!;
  setLang('en');
  s.routeGuidance='explore';expect(q.hint(s)).not.toMatch(/left from|Oqsukon|dry right bank/);
  s.routeGuidance='hints';expect(q.hint(s)).toMatch(/copper ring/);
  s.routeGuidance='help';expect(q.hint(s)).toMatch(/Oqsukon/);
  s.flags[A.pin]=1;expect(q.hint(s)).toMatch(/dry right bank/);
  s.flags[A.flowing]=1;expect(q.hint(s)).toMatch(/Umed by the kettle/);
  setLang('ru');
});
