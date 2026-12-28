import {expect,test} from '@playwright/test';
import {tugaiJourney,type Act,type TugaiJourney} from './fixtures/tugai-rework-native';

test.use({serviceWorkers:'block'});
test.setTimeout(300_000);

/** К врагу герой подходит на длину клинка и бьёт, как обычный игрок. */
async function hunt(j:TugaiJourney,x:number,n=2600){
  const dir:Act=j.s.x<x?'right':'left',way=dir==='right'?1:-1,done=()=>dir==='right'?j.s.x>=x:j.s.x<=x;
  for(let i=0;i<n&&!done();i++){
    const foe=j.s.enemies.find(e=>(e.x-j.s.x)*way>-1&&(e.x-j.s.x)*way<3.4&&Math.abs(e.f-j.s.f)<2.6);
    if(foe){await j.tick(2,...(Math.sign(foe.x-j.s.x)===way?[]:[dir]),'attack');await j.tick(12);}else await j.tick(3,dir);
  }
  expect(done(),j.say()).toBe(true);await j.tick(9);
}

const COURSES:Record<string,(j:TugaiJourney)=>Promise<void>>={
  edge:async j=>{
    expect(j.s).toMatchObject({room:'t_edge',f:11});
    await j.walk(74);await j.until(()=>j.on(15),60);await j.walk(70.5);await j.strikeDown();expect(j.s.f,j.say()).toBe(18);
    await j.drop(21);await j.drop(24);await j.walk(72.2);
    for(const [x,f] of [[75.7,23],[79.4,20],[82.6,23],[86.2,24]] as const)await j.jump(x,f);
    expect(j.s.hp).toBe(5);await j.walk(87.4);await j.claim('design:tugai_edge_find',50);
    await j.walk(70.6);expect([j.s.f,j.s.hp],j.say()).toEqual([24,5]);
    await j.jump(70.5,21);await j.jump(70.5,18);await j.jump(73.3,15);
    // Прежняя дорога жива: два прыжка на жерди и выход в Камышовое море.
    await j.tick(2);await j.tick(17,'jump');await j.tick(1);await j.tick(30,'jump');await j.until(()=>j.on(9),50);
    await j.walk(80);await j.leave('right','t_reeds');expect(j.s.f).toBe(28);await j.leave('left','t_edge');expect(j.s.f).toBe(11);
  },
  reeds:async j=>{
    // С западной стороны: с Края через настоящую створку, мимо ползунов, прыжком через спуск к рою.
    expect(j.s).toMatchObject({room:'t_edge',f:11});await j.leave('right','t_reeds');expect(j.s.f).toBe(28);
    await hunt(j,45.4);await j.jump(52.4,28,24,120);await hunt(j,71);await j.jump(74.5,25);
    await j.until(()=>j.s.limbs![0]!.time>=44,90);
    for(let i=0;i<100;i++){await j.tick(1,'jump',...(i>15?['left' as const]:[]));if(i>5&&j.s.ground)break;}
    expect(j.s.f,j.say()).toBe(17);await j.walk(70.9);await j.jump(69,14);await j.walk(69.2);
    await j.until(()=>j.s.limbs![1]!.time>=44,90);
    for(let i=0;i<120;i++){await j.tick(1,'jump',...j.toward(75.5));if(i>5&&j.s.ground)break;}
    expect(j.s.f,j.say()).toBe(6);await j.walk(76.4);await j.claim('design:tugai_reeds_find',45);
    await j.walk(80);await j.until(()=>j.on(17),70);await j.walk(75.5);await j.until(()=>j.s.f>24.9&&j.s.ground,90);
    if(j.s.f<28)await j.until(()=>j.on(28),90,['down']);
    await j.walk(52.6);await j.jump(45.5,28,24,120);await j.leave('left','t_edge',700);expect(j.s.f).toBe(11);
  },
  poplars:async j=>{
    expect(j.s).toMatchObject({room:'t_poplars',f:5});
    await j.drop(8);for(const [x,f] of [[65.5,11],[51.5,14],[45.5,17]] as const){await j.walk(x);await j.until(()=>j.on(f),60);}
    await j.walk(42.5);for(const f of [20,23,26,28])if(j.s.f<f)await j.drop(f);
    await j.walk(37.5);for(const f of [31,34,37,40,43])await j.drop(f);
    await j.walk(44.5);await j.drop(46);await j.jump(50.5,44);await j.walk(56);
    const hook=async()=>{await j.tick(1,'right','dash');expect(j.s.mode,j.say()).toBe('hook');await j.until(()=>j.s.mode!=='hook',60,['right']);};
    const land=async(x:number,f:number)=>{for(let i=0;i<90&&!j.s.ground;i++)await j.tick(1,...j.toward(x));expect([j.s.f,j.s.hp],j.say()).toEqual([f,5]);};
    await hook();await j.tick(10,'right');await hook();await land(75,44);await j.walk(75.4);
    await j.until(()=>{const a=j.s.swings[0]!;return a.dx>0&&a.x>79.9&&a.x<80.9;},420);
    await hook();await j.tick(10,'right');await hook();await land(95,44);
    await j.walk(95.4);await hook();await j.tick(10,'right');await hook();await land(114,40);
    await j.walk(115.3);await j.claim('design:tugai_poplars_find',60);
    await j.walk(110);await j.until(()=>j.on(44),60);await j.walk(57.5);await j.walk(50);
    await j.jump(46.4,46);await j.drop(49);await j.until(()=>j.s.room==='t_oxbow',80,['down']);await j.tick(20);
    await j.until(()=>j.s.room==='t_poplars',90,['jump']);await j.tick(16);expect(j.s.hp).toBe(5);
  },
  nest:async j=>{
    expect(j.s).toMatchObject({room:'t_nest',f:28});
    await j.walk(74.5);for(const f of [31,34,37,40,43,46])await j.drop(f);
    for(let i=0;i<4000&&!j.s.stump!.open;i++){
      expect(j.s.hp,j.say()).toBeGreaterThan(0);
      const b=j.s.boar!,d=b.x-j.s.x;
      if(b.phase==='charge'&&Math.abs(d)<3&&j.s.ground){
        const dir:Act=d>0?'right':'left';await j.tick(4,'jump');await j.tick(16,'jump',dir);await j.tick(24,dir);
      }else if(d>0)await j.tick(1,...j.toward(66.2));else await j.tick(1,...(Math.abs(d)<4.5&&b.phase!=='recovery'?['right' as const]:[]));
    }
    expect([j.s.stump!.open,j.s.flags['design:tugai_nest_stump']]).toEqual([true,1]);
    for(let i=0;i<500&&j.s.f<=46;i++){
      const b=j.s.boar!,d=b.x-j.s.x;
      if(d<0&&Math.abs(d)<3&&j.s.ground)await j.tick(20,'jump','left');else await j.tick(1,'left');
    }
    await j.until(()=>j.s.ground,60);if(j.s.f===48)await j.drop(50);
    await j.walk(86.3);await j.claim('design:tugai_nest_find',45);
    await j.walk(64);await j.jump(64,48);await j.jump(66.4,46);expect(j.s.f).toBe(46);
  },
  willow:async j=>{
    expect(j.s).toMatchObject({room:'t_willow',f:10});
    await j.walk(20.5);for(const f of [13,16,19,22,25])await j.drop(f);
    await j.walk(15.5);await j.strikeDown();expect(j.s.f,j.say()).toBe(28);
    await j.tick(2);await j.tick(1,'down','jump');await j.until(()=>j.s.wet,60);
    const swim=async(x:number,y:number,n=520)=>{
      for(let i=0;i<n;i+=2){
        const dx=x-j.s.x,dy=y-j.s.cy;if(Math.abs(dx)<.5&&Math.abs(dy)<.5)return;
        await j.tick(2,...(Math.abs(dx)<.3?[]:[dx>0?'right' as const:'left' as const]),...(Math.abs(dy)<.3?[]:[dy>0?'down' as const:'up' as const]));
      }
      throw new Error('swim '+x+','+y+' '+j.say());
    };
    const breathe=()=>j.until(()=>j.s.air>=590,200,['up']);
    const calm=async()=>{let was=j.s.pool;for(let i=0;i<600;i++){await j.tick(1);if(was==='surge'&&j.s.pool==='slack')return;was=j.s.pool;}throw new Error('no slack');};
    await swim(15.5,37);await swim(19.6,37);await breathe();await calm();
    await swim(22,39);await swim(23.6,45.4);await swim(28.6,38);await breathe();await swim(34,38);await swim(39.4,37.6);await breathe();await calm();
    await swim(46.4,42);await swim(48.6,46);await swim(52,43);await j.until(()=>j.s.cy<39.8,90,['up']);
    await j.jump(55,39);await j.walk(56.3);expect(j.s.hp).toBe(5);await j.claim('design:tugai_willow_find',60);
    await j.walk(53.4);await j.until(()=>j.s.wet,40,['left']);await swim(52,45.6);await swim(46.4,46);await swim(45,38);await swim(39.4,37.6);await breathe();
    await swim(31,38);await swim(26,45.4);await swim(20,45);await swim(19.6,37.4);await breathe();await swim(15.5,38);
    await j.until(()=>j.s.cy<29.33,200,['up']);await j.jump(15.5,28,30,120);await j.jump(12.8,25);
    expect([j.s.hp,j.s.wet],j.say()).toEqual([5,false]);
  },
  lookout:async j=>{
    expect(j.s).toMatchObject({room:'t_survey_lookout',f:45});
    await j.walk(96.5);for(const f of [42,39,36,33])await j.jump(96.5,f);
    await j.walk(56.5);for(const f of [31,28,25])await j.jump(56.5,f);
    await j.walk(58.4);
    for(const [i,[x,f]] of ([[59,22],[54,19],[58,16],[57.3,13],[53.8,10],[50.4,8]] as const).entries()){
      await j.jump(x,f);await j.tick(10);expect(j.s.bird,j.say()).toEqual({at:Math.min(5,i+1),away:0});
    }
    await j.walk(46.5);await j.claim('design:tugai_lookout_find',50);
    await j.walk(55.4);await j.until(()=>j.s.ground,200);
    for(let n=0;n<9&&j.s.f<25;n++)await j.drop([10,13,16,19,22,25].find(f=>f>j.s.f)??25).catch(()=>undefined);
    expect([j.s.f>=25,j.s.hp],j.say()).toEqual([true,5]);
  },
};
const ROOMS:Record<string,string>={edge:'t_edge',reeds:'t_edge',poplars:'t_poplars',nest:'t_nest',willow:'t_willow',lookout:'t_survey_lookout'};

for(const [part,course] of Object.entries(COURSES)){
  test(`Тугай · ${part} · клавиатура: от чайного старта к находке, обратно и после перезагрузки`,async({page},info)=>{
    const j=await tugaiJourney(page,ROOMS[part]!,'keys');await j.boot();await course(j);
    expect(j.s.deaths).toBe(0);await j.capture(info,part+'-keys');
    const saved=await j.stored(),flag='design:tugai_'+part+'_find';expect(saved.flags[flag]).toBe(1);
    await j.boot();expect([j.s.coins,j.s.flags[flag],j.s.deaths]).toEqual([saved.coins,1,0]);expect(await j.errors()).toEqual([]);
  });
}
test('Тугай · Край: старый путь через почту без поручения Арзу и обратно',async({page})=>{
  // Точное прежнее открытие через почтовую створку, но без квеста, полевых замеров или новых находок.
  const j=await tugaiJourney(page,'t_edge','keys',{
    // A legitimate postal-route archive also carries the previous Hall/Fann/Lake gates.
    // The optional Arzu records must remain absent, not substitute for that progression.
    flags:{'sogd_public:open':1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,
      fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1,'design:rear':1,
      p_watch_route_clear:1,p_watch_route_call:1,'boss:leopard':1,p_watch_route_ready:1,
      pamir_rope_set:1,pamir_relief_done:1,p_return_report_sent:1,'design:post':1},
  });
  await j.boot();
  expect(j.s).toMatchObject({room:'t_edge',f:11});
  const absent=()=>{for(const key of ['q:tugai_survey','t_survey_bridge','t_survey_reeds'])expect(j.s.flags[key],key).toBeUndefined();};
  absent();
  await COURSES.edge!(j);
  absent();
  expect(j.s.deaths).toBe(0);
  expect(j.s.room).toBe('t_edge');
  const stored=await j.stored();
  expect(stored.flags['design:tugai_edge_find']).toBe(1);
  for(const key of ['q:tugai_survey','t_survey_bridge','t_survey_reeds'])expect(stored.flags[key],key).toBeUndefined();
  expect(await j.errors()).toEqual([]);
});

test.describe('касания',()=>{
  test.use({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  for(const [part,course] of Object.entries(COURSES)){
    test(`Тугай · ${part} · касания: тот же путь одним стиком и кнопками`,async({page},info)=>{
      const j=await tugaiJourney(page,ROOMS[part]!,'touch');await j.boot();await course(j);
      expect(j.s.deaths).toBe(0);await j.capture(info,part+'-touch');
      expect((await j.stored()).flags['design:tugai_'+part+'_find']).toBe(1);expect(await j.errors()).toEqual([]);
    });
  }
});
