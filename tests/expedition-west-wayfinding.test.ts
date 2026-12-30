import { afterEach,expect,test,vi } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionWestGoal } from '../src/story/expedition-west-route';
import { setLang } from '../src/ui/i18n';
import { EXPEDITION } from '../src/world/expedition';
import { makeCloudWheel } from '../src/world/expedition-cloud-wheel';

const fromLive=(id:string)=>EXPEDITION.find(r=>r.id===id);
afterEach(()=>{setLang('ru');vi.unstubAllEnvs();vi.resetModules();});

function arrived() {
  const save=newSave();
  save.bosses=['dark']; // ordinary old boss-list save remains sufficient
  save.abilities=['swim','double','wall'];
  save.flags={...save.flags,'sogd_public:open':1,fann_echo_addressed:1};
  return save;
}

test.each(['ru','tg','en'] as const)('the live west route keeps advancing after a room was visited (%s)',lang=>{
  setLang(lang);
  const s=arrived();
  Object.assign(s.flags,{'design:lift':1,'design:west':1,'design:net':1,'design:rear':1,p_watch_route_ready:1});
  s.visited=EXPEDITION.map(r=>r.id);
  const pairs=[
    ['k_siphon','k_bellows'],['k_bellows','k_bucket'],['k_bucket','k_lift'],
    ['k_lift','k_scale'],['k_scale','l_weight'],['l_weight','l_rock'],
    ['l_rock','l_spur'],['l_spur','l_threads'],['l_threads','l_crown'],
    ['l_crown','l_beach'],['l_beach','l_wheel'],['l_wheel','v_roof'],
    ['v_roof','v_ribs'],['v_ribs','p_shelter'],['p_shelter','p_sail'],['p_sail','p_whistle'],['p_whistle','p_bowl'],['p_bowl','p_back'],['p_back','p_turn'],['p_turn','p_watch_board'],['p_watch_board','p_watch_gully'],['p_wind','p_shrine'],['l_ladder','l_pier'],
  ] as const;
  const before=structuredClone(s);
  for(const [id,target] of pairs){
    const step=expeditionWestGoal(s,id,fromLive);
    expect(step?.room,id).toBe(target);
    expect(step?.detailed,id).toBe(true);
    expect(wrapText(step!.text,180).length,`${id}/${lang}: ${step!.text}`).toBeLessThanOrEqual(4);
  }
  expect(s).toEqual(before);
});

test('no marker jumps ahead of the real owned gift, middle brake, gauge rope, or Crown winch',()=>{
  const s=arrived();
  const goal=(id:string)=>expeditionWestGoal(s,id,fromLive);
  expect(goal('k_lift')).toMatchObject({room:'k_lift',text:expect.stringContaining('рукояти')});
  s.flags['design:lift']=1;
  expect(goal('k_lift')?.room).toBe('k_scale');
  s.visited=['l_rock','l_spur','l_crown'];
  s.flags['design:cliff']=1;
  expect(goal('l_weight')).toMatchObject({room:'l_weight',text:expect.stringContaining('верёвку')});
  s.flags['design:west']=-1;
  expect(goal('l_weight')?.room).toBe('l_weight');
  s.flags['design:west']=1;
  expect(goal('l_weight')?.room).toBe('l_rock');
  expect(goal('l_crown')).toMatchObject({room:'l_crown',text:expect.stringContaining('лебёдки')});
  s.flags['design:net']=1;
  expect(goal('l_crown')?.room).toBe('l_beach');
  expect(goal('p_shelter')?.room).toBe('p_sail');
  s.bosses=[];
  expect(goal('p_shelter')?.room).toBe('v_ribs');
  expect(goal('p_sail')?.room).not.toBe('p_whistle');
  s.bosses=['dark'];
  s.abilities=['swim','wall'];
  expect(goal('p_shelter')?.room).toBe('v_ribs');
  s.abilities=['swim','double'];
  expect(goal('l_wheel')?.room).toBe('l_beach');
  s.abilities=['wall','double'];
  expect(goal('k_bellows')?.room).not.toBe('k_bucket');
  expect(goal('l_wheel')?.room).not.toBe('v_roof');
});

test('a registered but stone-covered neighbor does not receive the journal marker',()=>{
  const s=arrived();
  Object.assign(s.flags,{'design:lift':1,'design:west':1,'design:net':1});
  const compatibilityWheel=makeCloudWheel(true,false);
  const lookup=(id:string)=>id==='l_wheel'?compatibilityWheel:fromLive(id);
  expect(expeditionWestGoal(s,'l_wheel',lookup)).toMatchObject({room:'l_beach'});
  expect(expeditionWestGoal(s,'v_roof',lookup)?.room).not.toBe('l_wheel');
  expect(expeditionWestGoal(s,'k_bellows',id=>id==='k_bucket'?undefined:fromLive(id)))
    .toMatchObject({room:'k_siphon',text:expect.stringContaining('направо')});
});

test.each(['expedition','classic','atlas'])('pause and map use west route only in genuine Expedition (%s)',async mode=>{
  vi.stubEnv('PAMIR_WORLD',mode);
  vi.resetModules();
  const {whereNext}=await import('../src/ui/wherenext');
  const save=arrived();
  save.visited.push('k_bellows','k_bucket');
  const goal=whereNext(save,'k_bellows');
  if(mode==='expedition')expect(goal).toMatchObject({room:'k_bucket',zone:'caves',detailed:true});
  else expect(goal).toEqual(whereNext(save));
});

test('the journal prompts the pin, call and handle before the ungated Wind; it points to the shrine only after real proofs', () => {
  const s = arrived();
  const goal = (id:string) => expeditionWestGoal(s,id,fromLive);
  expect(goal('p_turn')?.room).toBe('p_turn');
  s.flags['design:rear'] = 1;
  expect(goal('p_turn')?.room).toBe('p_watch_board');
  expect(goal('p_watch_board')?.room).toBe('p_watch_gully');
  expect(goal('p_watch_gully')).toMatchObject({room:'p_watch_gully',text:expect.stringContaining('Чека')});
  s.flags.p_watch_route_clear = 1;
  expect(goal('p_watch_gully')?.room).toBe('p_watch_board');
  expect(goal('p_watch_board')).toMatchObject({room:'p_watch_board',text:expect.stringContaining('Мадину')});
  s.flags.p_watch_route_call = 1;
  expect(goal('p_watch_board')).toMatchObject({room:'p_watch_board',text:expect.stringContaining('рукояти')});
  s.flags.p_watch_route_ready = 1;
  expect(goal('p_watch_board')?.room).toBe('p_watch_gully');
  expect(goal('p_watch_gully')?.room).toBe('p_wind');
  s.bosses=[];
  expect(goal('p_wind')?.room).toBe('p_watch_gully');
  s.bosses.push('dark'); // The original boss list is sufficient, not a fresh raw flag.
  expect(goal('p_wind')?.room).toBe('p_shrine');
  expect(goal('p_shrine')).toMatchObject({room:'p_shrine',text:expect.stringContaining('алтарю')});
  s.abilities.push('hook');
  expect(goal('p_shrine')?.room).toBe('p_relief_ledge');
  expect(goal('p_relief_ledge')).toMatchObject({room:'p_relief_ledge',text:expect.stringContaining('кольцо')});
  s.flags.pamir_rope_set=1;
  expect(goal('p_relief_ledge')?.room).toBe('p_relief_winch');
  expect(goal('p_relief_winch')).toMatchObject({room:'p_relief_winch',text:expect.stringContaining('салазки')});
  s.flags.pamir_relief_done=1;
  expect(goal('p_relief_winch')).toMatchObject({room:'p_return_vane',text:expect.stringContaining('направо')});
  expect(goal('p_return_vane')).toMatchObject({room:'p_return_vane',text:expect.stringContaining('красное кольцо')});
  s.flags.p_return_vane_raised=1;
  expect(goal('p_return_vane')).toMatchObject({room:'p_return_vane',text:expect.stringContaining('оконца')});
  s.flags.p_return_report_sent=1;
  expect(goal('p_return_vane')).toMatchObject({room:'p_relief_winch',text:expect.stringContaining('обе отметки')});
  expect(goal('p_relief_ledge')?.room).toBe('p_relief_winch');
  expect(goal('p_relief_winch')).toMatchObject({room:'p_relief_shelter',text:expect.stringContaining('влево')});
  expect(goal('p_relief_shelter')).toMatchObject({room:'p_bridge',text:expect.stringContaining('необязательна')});
  expect(goal('p_bridge')?.room).toBe('p_peak');
  expect(goal('p_peak')).toMatchObject({room:'p_peak',text:expect.stringContaining('снежной меткой')});
  s.bosses.push('leopard');
  expect(goal('p_peak')?.room).toBe('p_star');
  expect(goal('p_star')?.room).toBe('p_star_eaves');
  s.abilities.push('light');
  expect(goal('p_star')).toMatchObject({room:'p_star',text:expect.stringContaining('Фарходу')});
  s.flags['q:observatory']=1;
  expect(goal('p_star')).toMatchObject({room:'p_star_eaves',text:expect.stringContaining('Карниз')});
  expect(goal('p_star_eaves')).toMatchObject({room:'p_star',text:expect.stringContaining('настила')});
  s.flags.p_return_report_sent=0;
  expect(goal('p_relief_shelter')?.room).toBe('p_relief_winch');
  expect(goal('p_bridge')).toMatchObject({room:'p_relief_shelter',text:expect.stringContaining('Сигнальном выступе')});
  s.flags.p_return_report_sent=1;
  s.flags.pamir_rope_set=0;
  expect(goal('p_relief_ledge')).toMatchObject({room:'p_relief_ledge',text:expect.stringContaining('кольцо')});
  // A saved rescue governs the physical upper doorway. The rope is only the
  // lower hatch proof and the prerequisite for earning a fresh rescue.
  expect(goal('p_relief_winch')?.room).toBe('p_relief_shelter');
  s.flags.pamir_relief_done=0;
  expect(goal('p_relief_winch')).toMatchObject({room:'p_relief_winch',text:expect.stringContaining('закрыт')});
});
