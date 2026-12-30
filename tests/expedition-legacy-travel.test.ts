import {afterEach,expect,test,vi} from 'vitest';
import {Input} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {RIM_NEON_ROAD_RECEIPT} from '../src/world/neon-rim-road-route';
import {RIM_NEON_END_RECEIPT} from '../src/world/neon-rim-end-route';
import {MOVE} from '../src/config';
import {Play} from '../src/game/play';
import {newSave,restoreGuardianFlags,type SaveData} from '../src/game/save';
import {EXPEDITION} from '../src/world/expedition';
import {expeditionLegacyTravelReady} from '../src/story/expedition-legacy-travel';
import {travelStops} from '../src/ui/worldmap';
import {SURVEY} from '../src/world/tugai-survey';
import {CLIFF} from '../src/world/varzob-cliff';
import {THRESHOLD} from '../src/world/panjakent-threshold';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
 const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
   set:()=>true,apply:()=>sink,construct:()=>sink as object});
 (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
 (globalThis as {document?:unknown}).document??=sink;
 (globalThis as {ImageData?:unknown}).ImageData??=class {
  readonly data:Uint8ClampedArray;
  constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
 };
});
vi.mock('../src/gfx/atmos-prebaked',()=>({prepareAtmos:vi.fn(),cancelAtmosPreparation:vi.fn()}));
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
const ids=['t_camp','p_shelter','p_kishlak','p_camp','l_guide_inlet','r_market'];
const visited=EXPEDITION.filter(d=>!d.secret&&d.ents?.some(e=>e.type==='save')).map(d=>d.id);
function slot(extra:Partial<SaveData>={}):SaveData{
 const s={...newSave(),room:'c_teahouse',saveId:'c_teahouse',visited:[...visited],...extra};
 restoreGuardianFlags(s);return s;
}
const late=()=>slot({abilities:['dash','wall','pogo','light','swim','double','hook'],bosses:['nahang','bronze','dark','leopard'],
 flags:{l_supply_live:1,l_guide_done:1,l_lantern_lit:1,l_hold_drained:1,l_boat_log:1,[THRESHOLD.lifted]:1,[THRESHOLD.witnessed]:1},coins:47,collected:['older-item']});
const stops=(s:SaveData)=>travelStops(s.visited,s.flags,s.bosses,s.abilities,s.collected).map(d=>d.id);

/** Execute the actual loadRoom checkpoint resolver, stopping at its first
 * room definition assignment before parseRoom/render. No gate proof is set.
 * Full entry and durable save are exercised by the browser travel tests. */
function chosen(s:SaveData,id:string):string{
 const marker=Symbol('before room parse');
 const p=Object.create(Play.prototype) as Play;
 p.save=structuredClone(s);
 let chosen:string|undefined;
 Object.defineProperty(p,'def',{get:()=>undefined,set(v:Play['def']){chosen=v.id;throw marker;}});
 try{p.loadRoom(id,'save');}catch(e){if(e!==marker)throw e;}
 expect(chosen).toBeDefined();return chosen!;
}

test('archived visits list only real save destinations; selected final station no longer redirects',()=>{
 const s=late();
 expect(stops(s)).not.toContain('p_kishlak');
 expect(stops(s)).not.toContain('p_shelter');
 expect(stops(s)).not.toContain('t_camp');
 expect(stops(s).at(-1)).toBe('p_camp');
 expect(chosen(s,'p_kishlak')).toBe('v_camp');
 expect(chosen(s,'p_shelter')).toBe('r_crypt');
 expect(chosen(s,'t_camp')).toBe('r_crypt');
 const prior=late();prior.flags[SURVEY.quest]=1;
 expect(stops(prior).at(-1)).toBe('t_camp');
 expect(chosen(prior,'t_camp')).toBe('t_camp');
});

test('six travel guards exactly agree with the existing resolver across old proof and no-kit states',()=>{
 const cold=()=>slot({flags:{},abilities:[],bosses:[],collected:[]});
 const variants=[late(),cold(),
  slot({bosses:['leopard']}),slot({collected:['wall:v_ledge:28,13']}),
  slot({abilities:['hook'],bosses:['leopard']}),
  slot({flags:{[SURVEY.quest]:1}}),slot({flags:{[CLIFF.crossing]:1}}),
  slot({abilities:['swim']}),slot({abilities:['swim'],bosses:['nahang'],flags:{[THRESHOLD.witnessed]:1}}),
  slot({abilities:['swim'],bosses:['nahang']}),
  slot({flags:{'sogd_public:open':1,fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1},
    bosses:['dark'],abilities:['wall','swim','double']})];
 for(const s of variants){
  const offered=stops(s);
  for(const id of ids){
   const can=chosen(s,id)===id;
   expect(expeditionLegacyTravelReady(id,s),id).toBe(can);
   expect(offered.includes(id),id).toBe(can);
  }
 }
 expect(stops(variants[10]!)).toContain('p_shelter');
 expect(stops(variants[3]!)).toContain('p_camp');
 expect(stops(variants[5]!)).toContain('t_camp');
 expect(stops(variants[6]!)).toContain('p_kishlak');
 expect(stops(variants[7]!)).toContain('l_guide_inlet');
 expect(stops(variants[8]!)).toContain('r_market');
});

test('direct invalid travel cannot start room load or mutate current archive/modal',()=>{
 const s=slot({flags:{},abilities:[],bosses:[],collected:[]});
 const loadRoom=vi.fn(),modal={done:false};const p={save:s,modal,loadRoom} as unknown as Play;
 const before=structuredClone(s);
 for(const id of ids)Play.prototype.travel.call(p,id);
 expect(loadRoom).not.toHaveBeenCalled();expect(s).toEqual(before);expect(p.modal).toBe(modal);
});

/** Native Play, room loading, SavePoint.arrive and real slot serialization;
 * observe all storage writes, never substitute Play.autosave or room loading. */
function journey(s:SaveData,home=s.room){
 const store=new Map<string,string>(),writes:SaveData[]=[];
 vi.stubGlobal('localStorage',{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>{
  store.set(k,v);if(k==='expedition4:pamir_shadow_slot_0')writes.push(JSON.parse(v) as SaveData);
 },removeItem:(k:string)=>store.delete(k)});
 const game={input:new Input(),settings:{lang:'en',shake:false,vibrate:false},setScene:vi.fn(),fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
 const p=new Play(game,s,0);
 Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{}});
 vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
 p.loadRoom(home,'save');writes.length=0;
 return {p,writes};
}

test('cross-region travel commits final destination, split and possessions exactly once; ordinary room load still checkpoints',()=>{
 const s=late();s.flags[SURVEY.quest]=1;s.time=1234;
 const {p,writes}=journey(s);
 p.travel('p_camp');expect(p.def.id).toBe('p_camp');
 expect(writes).toHaveLength(1);
 expect(writes[0]).toMatchObject({room:'p_camp',saveId:'p_camp',coins:47,collected:['older-item'],splits:{pamir:1234}});
 writes.length=0;p.travel('t_camp');expect(p.def.id).toBe('t_camp');
 expect(writes).toHaveLength(1);expect(writes[0]).toMatchObject({room:'t_camp',saveId:'t_camp',splits:{pamir:1234,tugai:1234},coins:47});
 writes.length=0;p.loadRoom('c_teahouse','save');expect(p.def.id).toBe('c_teahouse');expect(writes.length).toBeGreaterThan(0);
});

test('same-zone lake arrival preserves pending shore restoration in the same actual slot write',()=>{
 const s=late();s.room=s.saveId='l_cave';
 const {p,writes}=journey(s);s.flags.fj_rare_isk=2;
 p.travel('l_guide_inlet');expect(p.def.id).toBe('l_guide_inlet');
 expect(writes).toHaveLength(1);expect(writes[0]).toMatchObject({room:'l_guide_inlet',saveId:'l_guide_inlet',flags:{fj_rare_isk:1},coins:47});
 writes.length=0;p.travel('l_cave');expect(writes).toHaveLength(1);expect(writes[0]).toMatchObject({room:'l_cave',saveId:'l_cave',flags:{fj_rare_isk:1}});
});

test('special rooftop samovar commits restored air and authentic archives once, and invalid direct travel writes nothing',()=>{
 const s=late();s.visited.push('c_last_call','rim_neon_road');
 s.flags.c_dispatch_done=1;s.flags[RIM_NEON_ROAD_RECEIPT]=1;s.flags[RIM_NEON_END_RECEIPT]=1;
 const {p,writes}=journey(s);p.player.air=42;p.hp=1;p.light=0;
 expect(stops(s)).toContain('rim_neon_end');p.travel('rim_neon_end');
 expect(p.def.id).toBe('rim_neon_end');expect(p.player.air).toBe(MOVE.airMax);expect(p.hp).toBe(p.maxHearts);expect(p.light).toBe(s.lightMax);
 expect(writes).toHaveLength(1);expect(writes[0]).toMatchObject({room:'rim_neon_end',saveId:'rim_neon_end',coins:47,flags:{[RIM_NEON_ROAD_RECEIPT]:1,[RIM_NEON_END_RECEIPT]:1}});
 writes.length=0;const before=structuredClone(s);p.travel('t_camp');expect(p.def.id).toBe('rim_neon_end');expect(writes).toHaveLength(0);expect(s).toEqual(before);
});
