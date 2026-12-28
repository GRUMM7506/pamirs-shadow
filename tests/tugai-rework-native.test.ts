import {expect,test,vi} from 'vitest';
import {deserialize,newSave,serialize,type SaveData} from '../src/game/save';
import type {Ability} from '../src/game/player';
import {EdgeDen,LookoutChimney,NestCellar,PoplarRootway,ReedLoft,spawnTugaiRework,TugaiSwingRoot,WillowPool} from '../src/game/entities/tugai-rework';
import {TugaiNestBoar} from '../src/game/entities/tugai-nest';
import {TUGAI_FIND_COINS,TUGAI_REWORK_ROOMS,tugaiFindAt,tugaiFindFlag,type TugaiReworkPart} from '../src/world/tugai-rework';
import {tugaiWalker,type TugaiWalker} from './tugai-rework-fixture';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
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
type Kind<T>=abstract new(...args:never[])=>T;
const get=<T,>(j:TugaiWalker,kind:Kind<T>):T=>j.p.ents.find(e=>e instanceof (kind as never)) as T;
const kit=(...abilities:Ability[]):SaveData=>{const s=newSave();s.abilities=abilities;s.coins=20;return s;};
/** Осмотр платит один раз: повтор показывает историю, перезагрузка сохраняет и отметку, и монеты. */
function claim(j:TugaiWalker,part:TugaiReworkPart,room:string,x:number,floor:number){
  const before=j.save.coins,flag=tugaiFindFlag(part);
  expect(j.save.flags[flag]).toBeUndefined();
  j.look();expect([j.save.coins,j.save.flags[flag],j.p.modal!==null],j.status()).toEqual([before+TUGAI_FIND_COINS[part],1,true]);
  j.closeTalk();
  const writes=j.writes.length;expect(writes).toBeGreaterThan(0);
  j.look();expect([j.save.coins,j.p.modal!==null]).toEqual([before+TUGAI_FIND_COINS[part],true]);
  j.closeTalk();expect(j.writes).toHaveLength(writes);
  const again=tugaiWalker(room,x,floor,deserialize(serialize(j.save)));
  again.look();again.closeTalk();
  expect([again.save.coins,again.save.flags[flag],again.save.collected]).toEqual([before+TUGAI_FIND_COINS[part],1,j.save.collected]);
  return again;
}

test('A moved rework object is rejected before installing invisible solids',()=>{
  for(const part of Object.keys(TUGAI_REWORK_ROOMS) as TugaiReworkPart[]){
    const [x,y]=tugaiFindAt(part),j=tugaiWalker(TUGAI_REWORK_ROOMS[part],x+.5,y+1,kit());
    const solids=[...j.p.map.solids],ents=[...j.p.ents];
    expect(spawnTugaiRework(j.p,part,x+1,y),part).toBeNull();
    expect(spawnTugaiRework(j.p,part,x,y+1),part).toBeNull();
    expect(j.p.map.solids,part).toEqual(solids);
    expect(j.p.ents,part).toEqual(ents);
  }
});

// ───────── Край тугаёв ─────────
function enterDen(j:TugaiWalker){
  j.walk(70.5);j.pogoStrike();j.until(()=>j.on(18),30);
  expect(j.save.collected.some(k=>k.startsWith('wall:t_edge:'))).toBe(true);
  j.drop(21);j.drop(24);
}
function crossDen(j:TugaiWalker){
  j.walk(72.2);
  for(const [x,f] of [[75.7,23],[79.4,20],[82.6,23],[86.2,24]] as const)j.jump(x,f);
}
test('Край: удар вниз открывает логово, гнилые корни держат только на ходу, верёвка даёт сухой возврат',()=>{
  const j=tugaiWalker('t_edge',66,15,kit('double'));enterDen(j);
  crossDen(j);expect(j.p.hp).toBe(5);j.walk(87.4);claim(j,'edge','t_edge',87.4,24);
  j.walk(66,900);expect([j.foot(),j.p.hp],j.status()).toEqual([24,5]);
  j.walk(70.5);j.jump(70.5,21);j.jump(70.5,18);j.jump(73.2,15);
  j.jump(67.6,15);j.walk(66);expect([j.foot(),j.p.hp],j.status()).toEqual([15,5]);
},60000);
test('Край: промедление роняет в колючку, один удар и быстрый повтор с твёрдой кромки; без находки верёвки нет',()=>{
  const j=tugaiWalker('t_edge',66,15,kit('double'));enterDen(j);j.walk(72.2);
  const den=get(j,EdgeDen);expect(den.roped).toBe(false);
  j.jump(75.7,23);const start=j.p.time;
  j.until(()=>j.p.hp===4,120);j.until(()=>j.p.player.state==='normal'&&j.on(24),90);
  expect(j.p.time-start).toBeLessThan(200);expect(j.cx()).toBeLessThan(73);
  j.until(()=>den.roots.every(r=>r.state==='whole'),160);crossDen(j);
  expect([j.p.hp,j.save.coins]).toEqual([4,20]);
},60000);
test('Край: прежний берег держит без удара, а лишний заход ничего не пишет',()=>{
  const j=tugaiWalker('t_edge',74,15,kit('double'));
  j.walk(68);for(const x of [69.5,70.5,71.5]){j.walk(66);j.walk(x);j.tick(2);j.tick(26,'jump');j.tick(30);}
  expect([j.foot(),j.save.collected,j.save.flags]).toEqual([15,[],{}]);
},30000);

// ───────── Камышовое море ─────────
function bendAndLaunch(j:TugaiWalker,limb:number,bend:number,to:number,floor:number,after=0){
  const loft=get(j,ReedLoft);j.until(()=>loft.limbs[limb]!.time>=bend,90);
  for(let i=0;i<120;i++){j.tick(1,'jump',...(i>=after?j.steer(to):[]));if(i>5&&j.p.player.onGround)break;}
  expect(j.foot(),j.status()).toBe(floor);
}
function toLoft(j:TugaiWalker){
  j.jump(74.5,25);bendAndLaunch(j,0,44,71,17,16);
  j.walk(70.9);j.jump(69,14);j.walk(69.2);bendAndLaunch(j,1,44,75.5,6);
}
test('Камыш: созревший изгиб поднимает на помост без новых способностей; спуск свободный',()=>{
  const j=tugaiWalker('t_reeds',70,28,kit());toLoft(j);j.walk(76.4);
  claim(j,'reeds','t_reeds',76.4,6);
  j.walk(80);j.until(()=>j.on(17),60);j.walk(75.5);j.until(()=>j.foot()>=25,90);
  j.tick(20);expect([j.p.hp,[25,28].includes(j.foot())||j.foot()>25],j.status()).toEqual([5,true]);
},60000);
test('Камыш: ранний прыжок обычный, передержанная ветка роняет без урона и скоро отрастает',()=>{
  const j=tugaiWalker('t_reeds',70,28,kit());const loft=get(j,ReedLoft);
  j.jump(74.5,25);let top=99;
  j.tick(3);for(let i=0;i<70;i++){j.tick(1,...(i<26?['jump' as const]:[]));top=Math.min(top,j.foot());}
  expect(top).toBeGreaterThan(20);
  j.until(()=>loft.limbs[0]!.state==='snapped',200);j.until(()=>j.on(28),60);expect(j.p.hp).toBe(5);
  j.until(()=>loft.limbs[0]!.state==='rest',80);expect(loft.limbs[0]!.solid.active).toBe(true);
},30000);

// ───────── Туранговая роща ─────────
function hook(j:TugaiWalker,dir:'right'|'left'='right'){j.tick(1,dir,'dash');expect(j.p.player.state,j.status()).toBe('hook');j.until(()=>j.p.player.state!=='hook',60,dir);}
function land(j:TugaiWalker,x:number,f:number){j.until(()=>j.p.player.onGround,90,...(j.cx()<x?['right' as const]:['left' as const]));expect(j.foot(),j.status()).toBe(f);}
function toHollow(j:TugaiWalker){
  j.jump(50.5,44);j.walk(56);hook(j);j.tick(10,'right');hook(j);land(j,75,44);
  j.walk(75.4);const [a]=j.p.ents.filter((e):e is TugaiSwingRoot=>e instanceof TugaiSwingRoot);
  j.until(()=>a!.x>a!.px&&a!.cx/16>79.9&&a!.cx/16<80.9,420);hook(j);j.tick(10,'right');hook(j);land(j,95,44);
  j.walk(95.4);hook(j);j.tick(10,'right');hook(j);land(j,114,40);
}
test('Роща: цепочка через два качающихся корня, дупло и спущенный корень для возврата',()=>{
  const j=tugaiWalker('t_poplars',45,46,kit('hook'));toHollow(j);expect(j.p.hp).toBe(5);
  j.walk(115.3);claim(j,'poplars','t_poplars',115.3,40);
  j.walk(110);j.until(()=>j.on(44),60);j.walk(57.5,900);j.walk(50);
  expect([j.foot(),j.p.hp],j.status()).toEqual([44,5]);j.jump(46.4,46);
  j.jump(45,43);expect(j.p.def.id).toBe('t_poplars');
},60000);
test('Роща: с первой кочки можно уйти назад теми же корнями, не добравшись до дупла',()=>{
  const j=tugaiWalker('t_poplars',45,46,kit('hook'));j.jump(50.5,44);j.walk(56);hook(j);j.tick(10,'right');hook(j);land(j,75,44);
  j.walk(72.6);hook(j,'left');j.tick(10,'left');hook(j,'left');land(j,54,44);
  j.walk(50);j.jump(46.4,46);expect([j.p.hp,j.save.coins,j.save.flags]).toEqual([5,20,{}]);
},30000);
test('Роща: без Нити ход тупиковый и безопасный, срыв возвращает на последнюю кочку',()=>{
  const j=tugaiWalker('t_poplars',45,46,kit('dash'));j.jump(50.5,44);j.walk(56);
  j.tick(2);j.tick(30,'right','jump');j.until(()=>j.p.hp===4,90,'right');
  j.until(()=>j.p.player.state==='normal'&&j.on(44),90);expect(j.cx()).toBeLessThan(57);
  j.walk(50);j.jump(46.4,46);expect([j.foot(),j.save.flags[tugaiFindFlag('poplars')]]).toEqual([46,undefined]);
  expect(get(j,PoplarRootway).lowered).toBe(false);
},30000);

// ───────── Пустое гнездо ─────────
/** Подпускает кабана и перепрыгивает настоящий разбег. */
function baitBoar(j:TugaiWalker,blows:number){
  const cellar=get(j,NestCellar),boar=get(j,TugaiNestBoar);
  for(let i=0;i<9000&&cellar.blows<blows&&!cellar.opened;i++){
    expect(j.p.hp,j.status()).toBeGreaterThan(0);
    const d=boar.cx/16-j.cx();
    if(boar.phase==='charge'&&Math.abs(d)<3&&j.p.player.onGround){
      const dir=d>0?'right':'left';for(let k=0;k<44;k++)j.tick(1,...(k<20?['jump' as const]:[]),...(k>3?[dir as 'right'|'left']:[]));
    }else if(d>0)j.tick(1,...j.steer(66.2));else j.tick(1,...(Math.abs(d)<4.5&&boar.phase!=='recovery'?['right' as const]:[]));
  }
  expect(cellar.blows).toBe(blows);
}
test('Гнездо: только разбег кабана проламывает пень, сабля не может; подпол и выход без способностей',()=>{
  const j=tugaiWalker('t_nest',70,46,kit());const cellar=get(j,NestCellar);
  j.walk(66.1);
  for(let i=0;i<6;i++){j.tick(1,'left','attack');j.tick(22);}
  expect([cellar.opened,cellar.blows]).toEqual([false,0]);
  baitBoar(j,1);expect(cellar.opened).toBe(false);baitBoar(j,2);
  expect([cellar.opened,j.save.flags['design:tugai_nest_stump']]).toEqual([true,1]);
  const k=tugaiWalker('t_nest',70,46,deserialize(serialize(j.save)));
  expect(get(k,NestCellar).opened).toBe(true);
  k.until(()=>k.foot()>=48,400,'left');k.until(()=>k.p.player.onGround,60);if(k.foot()===48)k.drop(50);
  k.walk(86.3);claim(k,'nest','t_nest',86.3,50);
  k.walk(64);k.jump(64,48);k.until(()=>k.p.player.onGround,40);k.jump(66.4,46);
  expect(k.foot(),k.status()).toBe(46);
},90000);

// ───────── Ива над омутом ─────────
function swim(j:TugaiWalker,x:number,y:number,n=520){
  for(let i=0;i<n;i++){
    const dx=x-j.cx(),dy=y-j.p.player.cy/16;if(Math.abs(dx)<.5&&Math.abs(dy)<.5)return;
    j.tick(1,...(Math.abs(dx)<.3?[]:[dx>0?'right' as const:'left' as const]),...(Math.abs(dy)<.3?[]:[dy>0?'down' as const:'up' as const]));
  }
  throw new Error('swim '+x+','+y+' '+j.status());
}
const breathe=(j:TugaiWalker)=>j.until(()=>j.p.player.air>=590,200,'up');
function calm(j:TugaiWalker){const w=get(j,WillowPool);let was=w.phase;for(let i=0;i<600;i++){j.tick(1);if(was==='surge'&&w.phase==='slack')return;was=w.phase;}throw new Error('no slack');}
function dive(j:TugaiWalker){j.walk(15.5);j.pogoStrike();j.until(()=>j.on(28),30);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.player.inWater,60);}
test('Ива: затишье, укрытия за корнями и воздух под сводом ведут к полке; напор помогает вернуться',()=>{
  const j=tugaiWalker('t_willow',20,25,kit('swim'));
  dive(j);swim(j,15.5,37);swim(j,19.6,37);breathe(j);calm(j);
  swim(j,22,39);swim(j,23.6,45.4);swim(j,28.6,38);breathe(j);swim(j,34,38);swim(j,39.4,37.6);breathe(j);calm(j);
  swim(j,46.4,42);swim(j,48.6,46);swim(j,52,43);j.until(()=>j.p.player.cy/16<39.8,90,'up');
  expect(j.p.hp).toBe(5);j.jump(55,39);j.walk(56.3);claim(j,'willow','t_willow',56.3,39);
  j.walk(53.2);j.until(()=>j.p.player.inWater,40,'left');swim(j,52,45.6);swim(j,46.4,46);swim(j,45,38);swim(j,39.4,37.6);breathe(j);
  swim(j,31,38);swim(j,26,45.4);swim(j,20,45);swim(j,19.6,37.4);breathe(j);swim(j,15.5,38);
  j.until(()=>j.p.player.cy/16<29.33,200,'up');j.jump(15.5,28,30,120);j.jump(18,25);
  expect([j.p.hp,j.p.player.inWater],j.status()).toEqual([5,false]);
},90000);
test('Ива: напор сносит только на струе, за корнем вода стоит',()=>{
  const j=tugaiWalker('t_willow',20,25,kit('swim'));
  dive(j);swim(j,15.5,37);swim(j,19.6,37);breathe(j);calm(j);swim(j,21.8,40);
  const w=get(j,WillowPool);j.until(()=>w.phase==='surge',260);const lee=j.cx();j.tick(60);expect(Math.abs(j.cx()-lee)).toBeLessThan(.6);
  breathe2(j);calm(j);swim(j,21.8,44.6);j.until(()=>w.phase==='surge',260);const open=j.cx();j.tick(60);
  expect(open-j.cx()).toBeGreaterThan(2);
},60000);
function breathe2(j:TugaiWalker){swim(j,19.6,37.4);breathe(j);}
test('Ива: без Плавания полка в колодце сухая, а глубина возвращает на берег',()=>{
  const j=tugaiWalker('t_willow',20,25,kit('double'));j.walk(15.5);j.pogoStrike();j.until(()=>j.on(28),30);
  expect([j.p.player.inWater,j.p.hp]).toEqual([false,5]);
  j.jump(18,25);j.walk(15.5);j.until(()=>j.on(28),40);
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.hp===4,80);j.until(()=>j.p.player.state==='normal'&&j.on(25),90);
  expect(j.p.player.inWater).toBe(false);
},30000);

// ───────── Два створа ─────────
const QUIET=[[59,22],[54,19],[58,16],[57.3,13],[53.8,10],[50.4,8]] as const;
test('Створы: крепкие ветки показывает птица; тихий подъём обычными прыжками открывает гнездо',()=>{
  const j=tugaiWalker('t_survey_lookout',56.5,25,kit());const c=get(j,LookoutChimney);
  const seen=new Set<number>();for(let i=0;i<400;i++){j.tick(1);seen.add(c.bird);}
  expect([...seen].sort()).toEqual([0,1,2,3,4,5]);
  j.walk(58.4);QUIET.forEach(([x,f],i)=>{j.jump(x,f);j.tick(10);expect([c.bird,c.away]).toEqual([Math.min(5,i+1),0]);});
  j.walk(46.5);claim(j,'lookout','t_survey_lookout',46.5,8);
  j.walk(55.4,300);j.until(()=>j.p.player.onGround&&j.foot()>=16,200);expect(j.p.hp).toBe(5);
},60000);
test('Створы: шум прогоняет птицу, награды нет; она возвращается, когда внизу тихо',()=>{
  const j=tugaiWalker('t_survey_lookout',56.5,25,kit());const c=get(j,LookoutChimney);
  j.walk(58.4);j.jump(59,22);j.tick(1,'attack');j.tick(20);expect(c.bird).toBe(-1);
  for(const [x,f] of QUIET.slice(1))j.jump(x,f);
  j.walk(46.5);j.look();expect([j.p.modal,j.save.coins,j.save.flags]).toEqual([null,20,{}]);
  j.tick(400);expect(c.away).toBeGreaterThan(0);
  j.walk(55.4,300);for(let n=0;n<8&&j.foot()<25;n++){j.until(()=>j.p.player.onGround,200);if(j.foot()<25){j.tick(2);j.tick(1,'down','jump');j.tick(8);}}
  j.until(()=>j.on(25),200);j.until(()=>c.away===0,260);expect(c.bird).toBe(0);
},60000);
test('Створы: ложная ветка ломается сразу и роняет без урона',()=>{
  const j=tugaiWalker('t_survey_lookout',54.6,25,kit());const c=get(j,LookoutChimney);
  j.jump(52.4,22);j.until(()=>c.perches.some(r=>r.state==='fallen'),30);j.until(()=>j.on(25),60);
  expect([j.p.hp,c.away]).toEqual([5,0]);j.until(()=>c.perches.every(r=>r.state==='whole'),120);
},30000);
