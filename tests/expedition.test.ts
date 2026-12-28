import {TILE} from '../src/config';
import {pamirRoadCacheEntered} from '../src/world/pamir-road-letter';
import {ashtTrailEntered} from '../src/world/asht-trail-route';
import {oxbowCacheEntered} from '../src/world/tugai-oxbow-route';
import {RIGGER_LAYOUT} from '../src/world/rigger-route';
import {MOOR_FARE_GATE, TUGAI_MOOR_LAYOUT} from '../src/world/moor-route';
import { EAGLE_NEST_PURSE, EAGLE_NEST_SECRET } from '../src/world/expedition-eagle-nest';
import { HISOR_TOWER_COIN, HISOR_TOWER_SECRET } from '../src/world/expedition-hisor-tower';
import { OBSERVATORY_PURSE, OBSERVATORY_SECRET } from '../src/world/expedition-observatory';
import { SURVEY as SIGHTS } from '../src/world/tugai-survey';
import { pamirScreeDropOnly } from '../src/world/expedition-pamir-scree';
import { WIND_LEDGE_PURSE, WIND_LEDGE_SECRET } from '../src/world/expedition-wind-ledge';
import { ROOTS_PURSE, ROOTS_SECRET } from '../src/world/fann-roots';
import { ladderDropOnly } from '../src/world/expedition-ordinary-ladder';
import { fallsLayout } from '../src/world/falls-layout';
import { TUGAI_CITY_RETURN_GATE, TUGAI_CITY_RETURN_KEYS, tugaiCityLinked } from '../src/world/tugai-city-return';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { EXPEDITION } from '../src/world/expedition';
import { TEMPLE } from '../src/world/expedition-temple';
import { COURT } from '../src/world/expedition-court';
import { WATCH_CACHE, WATCH_PURSE } from '../src/world/expedition-watch';
import { boundaries, parseRoom, CELL_W, CELL_H } from '../src/world/room';
import { validateWorld } from '../src/world/validator';
import { T } from '../src/engine/tilemap';
import { copyRoofCheckpoint } from '../src/game/expedition-copy';
import { newSave } from '../src/game/save';

type Condition = { need: string[]; orProject?: string[]; additionalProject?: string[] };
const plan = JSON.parse(readFileSync('docs/WORLD_4_EXPEDITION.json', 'utf8')) as {
  rooms: { id: string; x: number; y: number; shape: string[] }[];
  edges: (Condition & {
    id: string;
    a: string;
    b: string;
    side: string;
    at: number[];
    reverse: string;
    archiveOnly?: boolean;
    oneWay?: boolean;
  })[];
  actions: (Condition & { room: string; key: string })[];
  walk: { room: string; via: string; add: string[] }[];
};

test('Grounded atlas actors have both body tiles clear', () => {
  for (const r of EXPEDITION) {
    const { map, ents } = parseRoom(r);
    for (const e of ents)
      if (['start', 'save', 'npc', 'merchant', 'shrine', 'lever', 'coins'].includes(e.type)) {
        const tile = e.type === 'coins' && e.purse && map.get(e.x, e.y) === T.FAKE ? T.FAKE : T.EMPTY;
        expect([map.get(e.x, e.y - 1), map.get(e.x, e.y)], r.id+' '+e.type+' '+e.x+','+e.y).toEqual([tile, tile]);
        expect([T.SOLID, T.ONEWAY]).toContain(map.get(e.x, e.y + 1));
      }
  }
});

test('Exact masks and openings at atlas midpoints, including boundaries inside cutouts', () => {
  const ids = EXPEDITION.map((r) => r.id);
  const end = plan.walk.findIndex((s) => s.room === 'c_depot');
  const spine = [...new Set(plan.walk.slice(0, end + 1).map((s) => s.room))];
  // The optional Neon rim is authored next to its parent without changing the mandatory city spine.
  const rimIndex = spine.indexOf('c_last_call') + 1;
  expect(rimIndex).toBeGreaterThan(0);
  expect(spine[rimIndex]).toBe('c_underpass');
  const cityPrefix = [...spine.slice(0, rimIndex), 'rim_neon_road', 'rim_neon_end', 'rim_neon_cache', ...spine.slice(rimIndex)];
  expect(ids.slice(0, cityPrefix.length)).toEqual(cityPrefix);
  expect(ids.slice(cityPrefix.length).sort()).toEqual(plan.rooms.map(r => r.id)
    .filter(id => (id.startsWith('c_') || ['rim_neon_road','rim_neon_end','rim_neon_cache','v_foot','v_road_canopies','v_road_transfer','v_gorge','v_cliff','v_ledge','v_bridge','v_wall','v_pass','v_mill_store','v_mill_sluice','v_mill_counterweight','v_mill_drive','v_mill_drying','v_mill_bag_chute','v_linen','v_spring','v_upper_channel','v_upper_beacon','v_top','v_eagle','v_river','v_falls','v_spray','v_camp','p_kishlak','p_road','p_ice','p_glacier','p_camp','l_aqueduct','l_shallows','l_shore','l_cliffs','l_village','l_pier','a_trail','a_pasture','a_orchard','a_fold','a_camp','a_salt','a_closet','a_wool','a_step','a_satchel','a_shears','a_wheel','a_cloud','rim_cloud_road','rim_cloud_end','rim_cloud_cache','a_horn','a_tea','l_ruinsub','l_cave','l_reflect','l_reeds','l_guide_inlet','l_guide_current','l_guide_bell','l_tunnel','l_wreck','l_deep','l_pier_caissons','l_pier_spillway','l_pier_settling_basin','l_home_kitchen','l_home_stairs','l_door','r_well','r_stair','r_watch','r_threshold_yard','r_hall1','r_shrine','r_palm','r_court','r_temple','r_sogd_rail','r_sogd_daylight','r_measure_workshop','r_measure_pivot','r_coin','r_market','r_frescoes','r_crypt','r_boss','r_deep','r_sogd_edict','r_sogd_cloth','r_sogd_gate_top','r_sogd_gate_inside','r_sogd_cistern','r_sogd_names','r_clay','r_ash','r_dye','r_line','r_vault','r_rest','r_kiln','rim_kiln_road','rim_kiln_end','rim_kiln_cache','k_entry','k_paper','k_bats','k_trail_marks','k_trail_fault','k_trail_mirror','k_resonance_01','k_sharif_arch','k_sharif_shop','k_sill_01','k_trail_rope','k_crystal','k_drip','k_pool','k_glass','k_exit','k_shrine','k_glow','k_chasm','k_maze','k_root','x_drop','x_hall','x_frame','x_negative','x_chalk','x_stage','x_retake','x_waves','x_cut','rim_echo_road','rim_echo_end','rim_echo_cache','x_lamp','k_fann_ascent','k_fann_gallery','k_fann_echo','k_fann_return','k_boss','k_fann_drain','k_fann_air','k_fann_bolt','k_siphon','k_bellows','k_sump','k_tools','rim_shift_road','rim_shift_end','rim_shift_cache','k_pipe','k_bucket','k_chain','k_waves','k_lift','k_oiler','k_scale','l_weight','l_rock','l_spur','l_threads','l_crown','l_bird','l_horn','l_chime','rim_mirror_road','rim_mirror_end','rim_mirror_cache','l_rigger','l_ladder','l_beach','l_spy','l_wheel','v_flume','v_roof','v_ribs','rim_ridge_road','rim_ridge_end','rim_ridge_cache','v_brake','v_vane','v_low','p_shelter','p_sail','p_whistle','p_bowl','p_back','p_track_01','p_track_02','p_track_03','p_track_04','p_track_05','p_track_06','p_track_07','rim_wind_road','rim_wind_end','rim_wind_cache','p_track_08','p_track_09','p_track_10','p_rope','p_turn','p_watch_board','p_mailbag','p_watch_gully','p_wind','p_shrine','p_relief_ledge','p_relief_winch','p_return_vane','p_watch_saddle','p_relief_shelter','p_bridge','p_peak','p_star','p_lens','p_star_eaves','p_star_shutter','p_copper','p_star_beacon','p_scree','t_basket','t_reed','t_split','t_nest','t_willow','t_spoor','t_net','t_cotton','t_moor','rim_river_road','rim_river_end','rim_river_cache','t_waves','t_survey_lookout','t_camp','t_reeds','t_whisper','t_poplars','t_oxbow','t_heart','t_den','t_swamp','t_survey_fork','t_edge','h_gate','h_seal_test','h_watch_change','rim_court_road','rim_court_end','rim_court_cache','h_wall','h_tower','h_open_ledger','h_hall','h_dungeon','h_throne'].includes(id)) && !cityPrefix.includes(id)).sort());
  for (const r of EXPEDITION) {
    const source = plan.rooms.find((s) => s.id === r.id)!;
    expect([r.x, r.y, r.footprint]).toEqual([source.x, source.y, source.shape]);
    const { map } = parseRoom(r);
    // Both ends exist, but these separate discoveries are still unbuilt:
    // Including the separate Reed Sea roof shortcut (e869/e870).
    // The late, mutually gated Underpass–Tugai connection d027/d360 is now authored.
    // Rope proof is now playable, but the separate Sogd–Fault shortcut
    // (e653/e654) still has no authored reciprocal bypass.
    // An accidental tile opening still fails the expected-edge assertion.
    // Frame's separate Light+latch secret toward Drop is deferred to the second secret pass.
    const sealedFuture = new Set(['e685','e686','e689','e690','d544','d545','e659','e660','e663','e664','e679','e680','e661','e662','e869','e870','d338','d343','e867','e868','e645','e646','d592','d593','e653','e654','d186','d347','e681','e682','d297','d299','e673','e674']);
    const expected = plan.edges.filter((e) => !e.archiveOnly && e.a === r.id && ids.includes(e.b) &&
      !sealedFuture.has(e.id));
    const seen: string[] = [];
    for (const b of boundaries(r)) {
      let open = [];
      for (let i = 0; i < b.length; i++) {
        const x = b.x + (b.dy ? i : 0),
          y = b.y + (b.dx ? i : 0);
        if (map.get(x, y) === T.SOLID) continue;
        open.push(i);
        const other = EXPEDITION.find(
          (n) => n.footprint?.[r.y + b.j + b.dy - n.y]?.[r.x + b.i + b.dx - n.x] === '1',
        )!;
        expect(other).toBeDefined();
        const opposed=parseRoom(other).map.get(x+b.dx+(r.x-other.x)*CELL_W,y+b.dy+(r.y-other.y)*CELL_H);
        const hiddenCamp=r.id==='p_camp'&&other.id==='v_ledge'||r.id==='v_ledge'&&other.id==='p_camp';
        const hiddenTrail=r.id==='a_trail'&&other.id==='l_pier'||r.id==='l_pier'&&other.id==='a_trail';
        const hiddenDrop=r.id==='x_drop'&&other.id==='k_root'||r.id==='k_root'&&other.id==='x_drop';
        const riggerPair=r.id==='l_crown'&&other.id==='l_rigger'||r.id==='l_rigger'&&other.id==='l_crown';
        const echoEndPair=r.id==='rim_echo_road'&&other.id==='rim_echo_end'||r.id==='rim_echo_end'&&other.id==='rim_echo_road';
        if(echoEndPair){
          const upper=r.id==='rim_echo_road';
          expect(b.side).toBe(upper?'d':'u');expect(y).toBe(upper?33:0);
          expect(x).toBeGreaterThanOrEqual(13);expect(x).toBeLessThanOrEqual(16);
          expect([map.get(x,y),opposed]).toEqual(upper?[T.ONEWAY,T.EMPTY]:[T.EMPTY,T.ONEWAY]);
        }else if(riggerPair){
          const upper=r.id==='l_crown';
          const [l,rgt,row]=RIGGER_LAYOUT.crown[upper?'crown':'rigger'];
          expect(b.side).toBe(upper?'d':'u');expect(y).toBe(row);
          expect(x).toBeGreaterThanOrEqual(l);expect(x).toBeLessThanOrEqual(rgt);
          expect([map.get(x,y),opposed]).toEqual(upper?[T.ONEWAY,T.EMPTY]:[T.EMPTY,T.ONEWAY]);
        }else if(hiddenDrop){
          const [l,rgt,row]=r.id==='x_drop'?[43,46,0]:[133,136,50];
          expect(y).toBe(row);expect(x).toBeGreaterThanOrEqual(l);expect(x).toBeLessThanOrEqual(rgt);
          expect([map.get(x,y),opposed]).toEqual([T.FAKE,T.FAKE]);
        }else if(hiddenTrail){
          const [face,t,b]=r.id==='a_trail'?[179,23,27]:[30,6,10];
          expect(x).toBe(face);expect(y).toBeGreaterThanOrEqual(t);expect(y).toBeLessThanOrEqual(b);
          expect([map.get(x,y),opposed]).toEqual([T.FAKE,T.FAKE]);
        }else if(hiddenCamp){
          expect([map.get(x,y),opposed]).toEqual(r.id==='p_camp'?[T.BREAK,T.FAKE]:[T.FAKE,T.BREAK]);
        }else{
          expect(opposed).toBe(map.get(x,y));
          expect([T.EMPTY,T.WATER]).toContain(map.get(x,y));
        }
      }
      if (!open.length) continue;
      const splitCrown = r.id === 'l_crown' && b.side === 'd' && b.i === 6 && b.j === 3;
      const splitLadder = r.id === 'l_ladder' && b.side === 'u' && b.i === 0 && b.j === 0;
      if (splitCrown || splitLadder) {
        // One native ladder and one physical chute share the cell boundary.
        // The chute has no upward edge; its named reverse is the ladder.
        expect(open, r.id).toEqual([13,14,15,16,22,23,24]);
        const chute = open.slice(4);
        const drop = plan.edges.find(e => e.id === 'd638')!;
        expect(drop).toMatchObject({a:'l_crown',b:'l_ladder',side:'d',at:[6.78,4],oneWay:true,reverse:'d487'});
        expect(plan.edges.find(e=>e.id==='d487')).toMatchObject({a:'l_ladder',b:'l_crown',at:[.5,0],reverse:'d486'});
        expect(Math.abs(6 + (chute[0] + chute.length/2)/b.length - drop.at[0])).toBeLessThan(.5/b.length);
        if(splitCrown)seen.push(drop.id);
        else {
          expect(chute.every(x=>ladderDropOnly(r,x))).toBe(true);
          expect(open.slice(0,4).every(x=>!ladderDropOnly(r,x))).toBe(true);
        }
        open = open.slice(0,4);
      }
      const splitTurn = r.id === 'p_turn' && b.side === 'd' && b.i === 2 && b.j === 5;
      const splitScree = r.id === 'p_scree' && b.side === 'u' && b.i === 1 && b.j === 0;
      if(splitTurn||splitScree){
        expect(open,r.id).toEqual([13,14,15,16,22,23,24]);
        const drop=plan.edges.find(e=>e.id==='d639')!;
        expect(drop).toMatchObject({a:'p_turn',b:'p_scree',side:'d',at:[2.78,6],oneWay:true,reverse:'d555'});
        expect(plan.edges.find(e=>e.id==='d555')).toMatchObject({a:'p_scree',b:'p_turn',at:[1.5,0],reverse:'d554'});
        const chute=open.slice(4),mid=(chute[0]!+chute.length/2)/b.length;
        if(splitTurn){
          expect(Math.abs(b.i+mid-drop.at[0]!)).toBeLessThan(.5/b.length);
          seen.push(drop.id);
        }else{
          expect(Math.abs(b.i+mid-1.78)).toBeLessThan(.5/b.length);
          expect(chute.every(x=>pamirScreeDropOnly(r,b.x+x))).toBe(true);
          expect(open.slice(0,4).every(x=>!pamirScreeDropOnly(r,b.x+x))).toBe(true);
        }
        open=open.slice(0,4);
      }
      const splitCotton=r.id==='t_cotton'&&b.side==='l'&&b.i===0&&b.j===1;
      const splitMoor=r.id==='t_moor'&&b.side==='r'&&b.i===1&&b.j===2;
      if(splitCotton||splitMoor){
        // The paid 3-tile embarkation and free 5-tile return are distinct,
        // one solid floor between. The upper receiving grate is one-way only.
        expect(open,r.id).toEqual([2,3,4,6,7,8,9,10]);
        const fare=plan.edges.find(e=>e.id==='d640')!;
        expect(fare).toMatchObject({a:'t_cotton',b:'t_moor',side:'l',at:[0,1.22],kind:'fare',
          oneWay:true,cost:6,need:['ab:double'],reverse:'d577'});
        expect(plan.edges.find(e=>e.id==='d577')).toMatchObject({a:'t_moor',b:'t_cotton',side:'r',at:[2,2.5],reverse:'d576'});
        const [fx,ft,fb]=splitCotton?TUGAI_MOOR_LAYOUT.fare:TUGAI_MOOR_LAYOUT.fareEast;
        expect(r.ents?.filter(e=>e.type==='gate'&&e.x===fx&&e.y===ft)).toEqual([
          expect.objectContaining({flag:MOOR_FARE_GATE,w:1,h:fb-ft+1})]);
        const mid=(open[0]+3/2)/b.length;
        expect(Math.abs(b.j+mid-(splitCotton?fare.at[1]!:2.22))).toBeLessThan(.5/b.length);
        if(splitCotton)seen.push(fare.id);
        open=open.slice(3);
      }
      expect(open.at(-1)! - open[0] + 1).toBe(open.length);
      const mid = (open[0] + open.length / 2) / b.length;
      const x = b.i + (b.dx ? Number(b.dx > 0) : mid);
      const hisorThreshold=(r.id==='c_alley'&&b.side==='l')||(r.id==='h_gate'&&b.side==='r');
      // The historical Hisor mark describes the walking floor, not the
      // center of its opening; retain the same ID and five-tile mouth.
      if(hisorThreshold)expect(open,r.id).toEqual([8,9,10,11,12]);
      const y = b.j + (hisorThreshold ? (open.at(-1)!+1)/b.length : b.dy ? Number(b.dy > 0) : mid);
      const edge = expected.find(e => e.side===b.side && +x.toFixed(5)===e.at[0] && +y.toFixed(5)===e.at[1]);
      expect(edge, `${r.id} ${b.side}: ${x},${y}`).toBeDefined();
      if(!edge)throw Error('Не найден точный стык атласа');
      if(edge.id==='d027'||edge.id==='d360'){
        const opposite=EXPEDITION.find(n=>n.id===edge.b);
        expect(open).toEqual([11,12,13,14]);
        expect(tugaiCityLinked(r,opposite)).toBe(true);
        expect(edge.need).toEqual(TUGAI_CITY_RETURN_KEYS);
        expect(r.ents?.filter(e=>e.type==='gate'&&e.flag===TUGAI_CITY_RETURN_GATE)).toEqual([
          expect.objectContaining({x:r.id==='c_underpass'?59:0,y:11,w:1,h:4,style:'shutter'})
        ]);
      }
      expect(plan.edges.find((e) => e.id === edge.reverse)).toMatchObject({
        a: edge.b,
        b: r.id,
        reverse: edge.id,
      });
      seen.push(edge.id);
    }
    expect(seen.sort()).toEqual(expected.map((e) => e.id).sort());
  }
});

// Whole-world physics searches exceeded three minutes in the expanded layout on CI-sized workers.
// Full movement replays may exceed 15 minutes on a shared CPU at 226 rooms.
// The assertions and simulated path remain unchanged.
const EXPEDITION_GRAPH_TEST_TIMEOUT = 1_800_000;

test('Expedition unlocks every authored room through the six Hisor Guardian seals', () => {
  const stages: number[] = [];
  let lastKeys = new Set<string>();
  const report = validateWorld(EXPEDITION, {
    start: 'c_roof',
    final: 't_edge',
    onReach: (keys, stand) => {
      stages.push(stand.size);
      lastKeys = new Set(keys);
      if (keys.has('flag:c_depot_gate')) expect(keys.has('flag:boss:serpent')).toBe(true);
      for (const [flag, id] of [
        ['c_dispatch_dash', 'c_dispatch_yard'],
        ['c_dispatch_signal', 'c_dispatch_shaft'],
        ['c_dispatch_called', 'c_dispatch_window'],
        ['c_dispatch_done', 'c_last_call'],
      ] as const)
        expect(stand.has(id)).toBe(keys.has('flag:' + flag));
      expect(stand.has('v_mill_drying')).toBe(stand.has('v_mill_drive')&&keys.has('flag:mill_brake')&&keys.has('flag:mill_clutch'));
      expect(stand.has('v_mill_bag_chute')).toBe(stand.has('v_mill_drive'));
      expect(stand.has('v_mill_drive')).toBe(stand.has('v_mill_counterweight'));
      if(keys.has('flag:mill_brake'))expect(keys.has('flag:mill_clutch')&&keys.has('ab:pogo')).toBe(true);
      expect(stand.has('v_mill_counterweight')).toBe(stand.has('v_mill_sluice'));
      expect(stand.has('v_mill_sluice')).toBe(stand.has('v_mill_store')&&keys.has('ab:double'));
      expect(stand.has('l_pier')).toBe(keys.has('flag:l_lantern_lit'));
      expect(stand.has('a_trail')).toBe(stand.has('l_pier'));
      expect(stand.has('a_pasture')).toBe(stand.has('a_trail'));
      expect(stand.has('a_camp')).toBe(stand.has('a_pasture'));
      expect(stand.has('a_orchard')).toBe(stand.has('a_pasture'));
      expect(stand.has('a_fold')).toBe(stand.has('a_orchard'));
      const closetEntered=stand.has('l_home_stairs')&&keys.has('flag:l_home_kitchen_seen')&&keys.has('ab:light');
      const closetProof=keys.has('flag:design:discover_a_closet');
      expect(stand.has('a_closet')).toBe(closetEntered);
      if(closetProof)expect(closetEntered&&keys.has('ab:swim')).toBe(true);
      expect(stand.has('a_salt')).toBe(stand.has('a_camp')||(stand.has('a_closet')&&closetProof));
      expect(stand.has('l_guide_bell')).toBe(keys.has('ab:swim'));
      expect(stand.has('l_reeds')).toBe(keys.has('ab:swim'));
      expect(stand.has('l_deep')).toBe(keys.has('flag:l_guide_done'));
      expect(stand.has('r_stair')).toBe(keys.has('flag:boss:nahang'));
      expect(stand.has('r_watch')).toBe(keys.has('flag:boss:nahang'));
      expect(stand.has('r_threshold_yard')).toBe(keys.has('flag:boss:nahang'));
      if (keys.has('flag:r_threshold_witnessed')) expect(keys.has('flag:r_threshold_lifted')).toBe(true);
      if (keys.has('flag:r_threshold_lifted')) expect(keys.has('flag:boss:nahang')).toBe(true);
      expect(stand.has('r_hall1')).toBe(keys.has('flag:r_threshold_witnessed'));
      expect(stand.has('r_shrine')).toBe(keys.has('flag:r_threshold_witnessed'));
      const palmEntered=stand.has('r_shrine')&&keys.has('ab:light');
      const palmProof=keys.has('flag:design:discover_r_palm');
      expect(stand.has('r_palm')).toBe(palmEntered);
      if(palmProof)expect(palmEntered&&keys.has('flag:r_threshold_witnessed')).toBe(true);
      if (keys.has('ab:light')) expect(keys.has('flag:r_threshold_witnessed')).toBe(true);
      expect(stand.has('r_court')).toBe(keys.has('flag:r_threshold_witnessed'));
      expect(stand.has('r_temple')).toBe(keys.has('flag:r_threshold_witnessed'));
      if (keys.has('flag:temple:open')) expect(keys.has('ab:light')).toBe(true);
      expect(stand.has('r_sogd_rail')).toBe(keys.has('flag:temple:open'));
      if (keys.has('flag:r_sogd_rail')) expect(keys.has('flag:temple:open')).toBe(true);
      expect(stand.has('r_sogd_daylight')).toBe(keys.has('flag:r_sogd_rail'));
      expect(stand.has('r_measure_workshop')).toBe(stand.has('r_sogd_daylight')&&keys.has('flag:q:market_measure'));
      for(const test of ['left','right'])if(keys.has('flag:r_measure_'+test))
        expect(stand.has('r_measure_workshop')&&keys.has('flag:q:market_measure')).toBe(true);
      const bothMeasure=keys.has('flag:r_measure_left')&&keys.has('flag:r_measure_right');
      expect(stand.has('r_measure_pivot')).toBe(stand.has('r_measure_workshop')&&bothMeasure);
      const coinEntered=stand.has('r_measure_pivot')&&bothMeasure&&keys.has('flag:sogd_public:open')&&keys.has('flag:design:lift');
      const coinProof=keys.has('flag:design:discover_r_coin');
      expect(stand.has('r_coin')).toBe(coinEntered);
      if(coinProof)expect(coinEntered&&stand.has('k_scale')).toBe(true);
      if(keys.has('flag:r_measure_pin'))expect(stand.has('r_measure_pivot')&&bothMeasure&&keys.has('ab:pogo')).toBe(true);
      if(keys.has('flag:r_measure_verified'))expect(keys.has('flag:r_measure_pin')&&keys.has('flag:q:market_measure')).toBe(true);
      if (keys.has('flag:r_sogd_shutters')) expect(keys.has('flag:r_sogd_rail')).toBe(true);
      expect(stand.has('r_market')).toBe(keys.has('flag:r_threshold_witnessed'));
      expect(stand.has('r_frescoes')).toBe(stand.has('r_hall1')||stand.has('r_market'));
      expect(stand.has('r_crypt')).toBe(stand.has('r_market'));
      if (keys.has('flag:crypt:open')) expect(keys.has('ab:light')).toBe(true);
      expect(stand.has('r_boss')).toBe(keys.has('flag:crypt:open') && keys.has('flag:r_sogd_shutters'));
      if (keys.has('flag:boss:bronze')) expect(stand.has('r_boss')).toBe(true);
      expect(stand.has('r_deep')).toBe(keys.has('flag:boss:bronze'));
      expect(stand.has('r_sogd_edict')).toBe(stand.has('r_deep'));
      if (keys.has('flag:sogd_edict:open')) expect(keys.has('ab:light')&&keys.has('flag:boss:bronze')).toBe(true);
      expect(stand.has('r_sogd_cloth')).toBe(stand.has('r_sogd_edict'));
      if (keys.has('flag:sogd_cloth:open')) expect(keys.has('ab:light')&&keys.has('flag:boss:bronze')).toBe(true);
      expect(stand.has('r_sogd_gate_top')).toBe(stand.has('r_sogd_cloth'));
      expect(stand.has('r_sogd_gate_inside')).toBe(stand.has('r_sogd_gate_top'));
      expect(stand.has('r_sogd_cistern')).toBe(stand.has('r_sogd_gate_inside'));
      expect(stand.has('r_sogd_names')).toBe(stand.has('r_sogd_cistern'));
      if (keys.has('flag:sogd_public:open')) {
        expect(stand.has('r_sogd_names')).toBe(true);
        for(const proof of ['ab:light','flag:sogd_edict:open','flag:sogd_cloth:open','flag:sogd_public:open'])expect(keys.has(proof)).toBe(true);
      }
      expect(stand.has('k_entry')).toBe(keys.has('flag:sogd_public:open'));
      expect(stand.has('k_crystal')).toBe(stand.has('k_entry'));
      expect(stand.has('k_bats')).toBe(stand.has('k_entry'));
      if(keys.has('flag:q:fann_trail'))expect(stand.has('k_bats')&&keys.has('ab:light')).toBe(true);
      expect(stand.has('k_trail_marks')).toBe(keys.has('flag:q:fann_trail'));
      if(keys.has('flag:k_trail_chalk'))expect(stand.has('k_trail_marks')&&keys.has('ab:light')).toBe(true);
      expect(stand.has('k_trail_fault')).toBe(keys.has('flag:k_trail_chalk'));
      if(keys.has('flag:k_trail_rim'))expect(stand.has('k_trail_fault')&&keys.has('ab:light')).toBe(true);
      // The existing reverse Gallery → Sill → Sharif → Resonance → Mirror
      // route is also genuine: Gallery/Sill requires Light+Double, and
      // Sill/Sharif requires Double+Dash. Visiting is not aligning.
      const reverseGallery=stand.has('k_fann_gallery')&&['ab:light','ab:double','ab:dash'].every(k=>keys.has(k));
      if(reverseGallery)expect(stand.has('k_sill_01')&&stand.has('k_sharif_shop')).toBe(true);
      const mirrorReach=keys.has('flag:k_trail_rim')||reverseGallery;
      expect(stand.has('k_trail_mirror')).toBe(mirrorReach);
      expect(stand.has('k_resonance_01')).toBe(mirrorReach);
      expect(stand.has('k_sharif_arch')).toBe(mirrorReach);
      if(keys.has('flag:k_trail_aligned'))expect(stand.has('k_trail_mirror')&&keys.has('ab:light')&&
        keys.has('flag:k_trail_chalk')&&keys.has('flag:k_trail_rim')).toBe(true);
      expect(stand.has('k_sharif_shop')).toBe(stand.has('k_sharif_arch')&&keys.has('ab:double'));
      expect(stand.has('k_trail_rope')).toBe(keys.has('flag:k_trail_aligned'));
      if(keys.has('flag:k_trail_rope'))expect(stand.has('k_trail_rope')&&keys.has('flag:k_trail_aligned')).toBe(true);
      expect(stand.has('k_drip')).toBe(stand.has('k_crystal'));
      expect(stand.has('k_pool')).toBe(stand.has('k_drip'));
      expect(stand.has('k_exit')).toBe(stand.has('k_pool'));
      if(keys.has('flag:k_hatch'))expect(keys.has('ab:double')&&stand.has('k_exit')).toBe(true);
      expect(stand.has('k_glow')).toBe(stand.has('k_shrine'));
      expect(stand.has('k_chasm')).toBe(stand.has('k_glow'));
      const glassEntered=stand.has('k_pool')&&keys.has('ab:swim')&&keys.has('ab:double');
      const glassProof=keys.has('flag:design:discover_k_glass');
      expect(stand.has('k_glass')).toBe(glassEntered);
      if(glassProof)expect(glassEntered&&stand.has('k_glow')).toBe(true);
      if(keys.has('flag:k_drip_braced')) expect(stand.has('k_drip')).toBe(true);
      expect(stand.has('k_shrine')).toBe(keys.has('flag:sogd_public:open'));
      expect(stand.has('k_maze')).toBe(keys.has('flag:sogd_public:open'));
      expect(stand.has('k_root')).toBe(keys.has('flag:sogd_public:open'));
      expect(stand.has('x_drop')).toBe(stand.has('k_root'));
      expect(stand.has('x_hall')).toBe(stand.has('x_drop'));
      const negativeEntered=stand.has('k_fann_air')&&keys.has('ab:double')&&keys.has('flag:k_fann_drain_latch');
      const negativeProof=keys.has('flag:design:discover_x_negative');
      expect(stand.has('x_negative')).toBe(negativeEntered);
      expect(stand.has('x_frame')).toBe((stand.has('x_hall')&&keys.has('ab:double'))||negativeProof);
      if(negativeProof)expect(negativeEntered&&stand.has('x_frame')).toBe(true);
      expect(stand.has('x_chalk')).toBe(stand.has('x_frame')&&keys.has('ab:double'));
      expect(stand.has('x_retake')).toBe((stand.has('x_chalk')&&keys.has('ab:double'))||(stand.has('x_stage')&&keys.has('flag:boss:tigran')));
      // The new Chalk–Cut–Waves loop has two entries; tie its reachability
      // to the original Hall/Double root rather than a self-supporting cycle.
      const backstageDouble=stand.has('x_hall')&&keys.has('ab:double');
      expect(stand.has('x_waves')).toBe(backstageDouble);
      expect(stand.has('x_cut')).toBe(backstageDouble);
      expect(stand.has('x_lamp')).toBe(backstageDouble);
      expect(stand.has('x_stage')).toBe(stand.has('x_hall'));
      expect(stand.has('k_fann_ascent')).toBe(keys.has('flag:sogd_public:open'));
      expect(stand.has('k_fann_gallery')).toBe(keys.has('ab:double'));
      expect(stand.has('k_fann_echo')).toBe(stand.has('k_fann_gallery'));
      expect(stand.has('k_fann_return')).toBe(keys.has('flag:fann_echo_addressed'));
      expect(stand.has('k_fann_drain')).toBe(stand.has('k_fann_return'));
      expect(stand.has('k_fann_air')).toBe(stand.has('k_fann_drain'));
      expect(stand.has('k_fann_bolt')).toBe(stand.has('k_fann_air'));
      if(keys.has('flag:k_fann_drain_latch'))expect(stand.has('k_fann_bolt')&&keys.has('flag:fann_echo_addressed')).toBe(true);
      expect(stand.has('k_siphon')).toBe(keys.has('flag:boss:dark') && keys.has('ab:swim') && keys.has('ab:double'));
      expect(stand.has('k_bellows')).toBe(stand.has('k_siphon'));
      expect(stand.has('k_sump')).toBe(stand.has('k_bellows') && keys.has('ab:swim'));
      expect(stand.has('k_tools')).toBe(stand.has('k_sump') && keys.has('ab:swim'));
      expect(stand.has('k_pipe')).toBe(keys.has('ab:swim') && (stand.has('k_tools') || stand.has('k_siphon')));
      expect(stand.has('k_bucket')).toBe(stand.has('k_bellows'));
      expect(stand.has('k_chain')).toBe(stand.has('k_bucket'));
      expect(stand.has('k_waves')).toBe(stand.has('k_chain') || stand.has('k_sump'));
      expect(stand.has('k_lift')).toBe(stand.has('k_bucket'));
      // The maintenance spur is two-way and does not require repairing the lift.
      expect(stand.has('k_oiler')).toBe(stand.has('k_lift'));
      expect(stand.has('k_scale')).toBe(keys.has('flag:design:lift'));
      expect(stand.has('l_weight')).toBe(keys.has('flag:design:lift'));
      expect(stand.has('l_rock')).toBe(keys.has('flag:design:west'));
      if(keys.has('flag:design:room'))expect(keys.has('flag:q:flooded_home') && stand.has('l_home_stairs')).toBe(true);
      expect(stand.has('l_door')).toBe(keys.has('flag:design:room') && keys.has('flag:design:west') && (stand.has('l_rock')||stand.has('l_home_stairs')));
      expect(stand.has('l_spur')).toBe(keys.has('flag:design:west'));
      expect(stand.has('l_threads')).toBe(stand.has('l_spur'));
      expect(stand.has('l_crown')).toBe(stand.has('l_threads'));
      expect(stand.has('l_beach')).toBe(keys.has('flag:design:net'));
      // Wheel and Ribs have independently authored ingress routes. The old
      // Eagle–Low–Brake/Vane climb can reach the Wheel before the Net, but
      // cannot enter Bird or Watcher Horn until the actual Net is lowered.
      const wet=keys.has('ab:swim'),climb=wet&&keys.has('ab:wall');
      const lantern=wet&&keys.has('flag:v_upper_lantern');
      const drying=stand.has('v_mill_drying')&&['flag:mill_brake','flag:mill_clutch','ab:double'].every(k=>keys.has(k));
      const eagle=stand.has('v_eagle')&&lantern;
      const sail=stand.has('p_sail')&&keys.has('flag:boss:dark')&&keys.has('ab:double');
      const wheelSource=(keys.has('flag:design:net')&&stand.has('l_crown'))||keys.has('flag:design:mill');
      const ribsSource=(lantern&&(drying||eagle))||(wet&&sail);
      const linenDiscovered=keys.has('flag:design:discover_v_linen');
      if(linenDiscovered)expect(stand.has('v_linen')&&drying).toBe(true);
      expect(stand.has('v_linen')).toBe(drying);
      const linenRoof=stand.has('v_linen')&&linenDiscovered;
      const ribsReach=ribsSource||(climb&&(wheelSource||linenRoof));
      expect(stand.has('l_wheel')).toBe(wheelSource||(climb&&(ribsSource||linenRoof)));
      expect(stand.has('v_roof')).toBe(linenRoof||climb&&(wheelSource||ribsSource));
      expect(stand.has('v_ribs')).toBe(ribsReach);
      expect(stand.has('p_shelter')).toBe(sail||(wet&&ribsReach));
      expect(stand.has('p_sail')).toBe(stand.has('p_shelter')&&keys.has('flag:boss:dark')&&keys.has('ab:double'));
      expect(stand.has('p_whistle')).toBe(stand.has('p_sail'));
      expect(stand.has('p_bowl')).toBe(stand.has('p_whistle'));
      expect(stand.has('p_back')).toBe(stand.has('p_bowl'));
      expect(stand.has('p_turn')).toBe(stand.has('p_back'));
      if(keys.has('flag:design:rear'))expect(stand.has('p_turn')&&keys.has('flag:boss:dark')).toBe(true);
      expect(stand.has('p_watch_board')).toBe(keys.has('flag:design:rear'));
      const mailbagEntered=stand.has('p_watch_board')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard');
      expect(stand.has('p_mailbag')).toBe(mailbagEntered);
      if(keys.has('flag:design:discover_p_mailbag'))expect(mailbagEntered&&stand.has('p_scree')).toBe(true);
      expect(stand.has('p_watch_gully')).toBe(stand.has('p_watch_board'));
      expect(stand.has('p_wind')).toBe(stand.has('p_watch_gully'));
      expect(stand.has('p_shrine')).toBe(stand.has('p_wind')&&keys.has('flag:p_watch_route_ready')&&keys.has('flag:boss:dark'));
      if(keys.has('ab:hook'))expect(stand.has('p_shrine')).toBe(true);
      expect(stand.has('p_relief_ledge')).toBe(stand.has('p_shrine')&&keys.has('ab:hook'));
      if(keys.has('flag:pamir_rope_set'))expect(stand.has('p_relief_ledge')).toBe(true);
      expect(stand.has('p_relief_winch')).toBe(stand.has('p_relief_ledge')&&keys.has('flag:pamir_rope_set'));
      if(keys.has('flag:pamir_relief_done'))expect(stand.has('p_relief_winch')).toBe(true);
      expect(stand.has('p_return_vane')).toBe(stand.has('p_relief_winch')&&keys.has('flag:pamir_relief_done'));
      expect(stand.has('p_watch_saddle')).toBe(stand.has('p_return_vane'));
      if(keys.has('flag:design:bag'))expect(keys.has('flag:p_return_report_sent')&&keys.has('flag:p_watch_saddle_done')).toBe(true);
      expect(stand.has('p_relief_shelter')).toBe(stand.has('p_relief_winch')&&keys.has('flag:pamir_relief_done'));
      expect(stand.has('p_bridge')).toBe(stand.has('p_relief_shelter'));
      expect(stand.has('p_peak')).toBe(stand.has('p_bridge')&&keys.has('flag:pamir_relief_done')&&keys.has('flag:p_return_report_sent')&&keys.has('ab:hook'));
      if(keys.has('flag:boss:leopard'))expect(stand.has('p_peak')).toBe(true);
      expect(stand.has('p_star')).toBe(stand.has('p_peak')&&keys.has('flag:boss:leopard'));
      expect(stand.has('p_star_eaves')).toBe(stand.has('p_star'));
      expect(stand.has('p_star_shutter')).toBe(stand.has('p_star_eaves'));
      const copperEntered=stand.has('p_star_shutter')&&keys.has('flag:boss:leopard')&&keys.has('flag:p_observatory_shutter');
      expect(stand.has('p_copper')).toBe(copperEntered);
      if(keys.has('flag:design:discover_p_copper'))expect(copperEntered&&keys.has('ab:hook')&&stand.has('p_return_vane')).toBe(true);
      expect(stand.has('p_star_beacon')).toBe(keys.has('flag:p_observatory_shutter'));
      expect(stand.has('p_scree')).toBe(stand.has('p_turn')&&keys.has('flag:boss:leopard')&&keys.has('ab:hook'));
      expect(stand.has('t_basket')).toBe(stand.has('p_scree'));
      if(stand.has('t_reed'))expect(stand.has('t_basket')&&keys.has('ab:double')).toBe(true);
      if(stand.has('t_split'))expect(stand.has('t_reed')&&keys.has('ab:double')).toBe(true);
      if(stand.has('t_nest'))expect(stand.has('t_split')&&keys.has('ab:double')).toBe(true);
      // The existing Willow is now reachable from either authored dry spur, only with Double.
      expect(stand.has('t_willow')).toBe(keys.has('ab:double')&&(stand.has('t_nest')||stand.has('t_oxbow')));
      // The connected Net/Waves loop has a genuine lower ungated return.
      // Moor extends the free Cotton route with Double; optional boat receipts and fares are not progression keys.
      const spoorReach=stand.has('t_willow')&&keys.has('ab:double');
      expect(stand.has('t_spoor')).toBe(spoorReach);
      expect(stand.has('t_net')).toBe(spoorReach);
      expect(stand.has('t_waves')).toBe(spoorReach);
      expect(stand.has('t_cotton')).toBe(stand.has('t_net')&&keys.has('ab:double'));
      expect(stand.has('t_moor')).toBe(stand.has('t_cotton')&&keys.has('ab:double'));
      expect(stand.has('rim_river_road')).toBe(stand.has('t_moor')&&keys.has('ab:swim')&&keys.has('flag:boss:boar'));
      if(keys.has('flag:design:rim_river_approach'))expect(stand.has('rim_river_road')&&keys.has('ab:swim')&&keys.has('flag:boss:boar')).toBe(true);
      expect(keys.has('flag:'+MOOR_FARE_GATE)).toBe(false);
      expect(keys.has('flag:t_cotton_pass')).toBe(false);
      // The dry Double route through Willow/Oxbow reaches camp without the post.
      // Camp can return to the lookout only after Arzu actually gives the field map.
      const tugaiBasket=stand.has('t_basket'),tugaiDouble=keys.has('ab:double'),tugaiPost=keys.has('flag:design:post'),tugaiQuest=keys.has('flag:'+SIGHTS.quest);
      const campReach=tugaiBasket&&(tugaiDouble||tugaiPost);
      const lookoutReach=(tugaiBasket&&tugaiPost)||(campReach&&tugaiQuest);
      expect(stand.has('t_camp')).toBe(campReach);
      expect(stand.has('t_survey_lookout')).toBe(lookoutReach);
      expect(stand.has('t_reeds')).toBe(stand.has('t_camp'));
      const whisperEntered=stand.has('t_reeds')&&keys.has('ab:double')&&keys.has('ab:swim');
      expect(stand.has('t_whisper')).toBe(whisperEntered);
      if(keys.has('flag:design:discover_t_whisper'))expect(whisperEntered&&stand.has('t_swamp')&&stand.has('t_camp')).toBe(true);
      expect(stand.has('t_poplars')).toBe(stand.has('t_reeds'));
      expect(stand.has('t_swamp')).toBe(stand.has('t_camp'));
      expect(stand.has('t_survey_fork')).toBe(stand.has('t_survey_lookout')&&[SIGHTS.bridge,SIGHTS.reeds].every(k=>keys.has('flag:'+k)));
      expect(stand.has('t_edge')).toBe(stand.has('t_reeds')&&keys.has('ab:double'));
      expect(stand.has('h_gate')).toBe(stand.has('c_alley')&&
        ['serpent','dev','nahang','bronze','dark','leopard'].every(id=>keys.has('flag:boss:'+id)));
      expect(stand.has('h_seal_test')).toBe(stand.has('h_gate'));
      expect(stand.has('h_watch_change')).toBe(keys.has('flag:hisor_trace_read'));
      expect(stand.has('h_wall')).toBe(keys.has('flag:hisor_watch_kept'));
      expect(stand.has('h_tower')).toBe(stand.has('h_wall'));
      expect(stand.has('h_open_ledger')).toBe(stand.has('h_tower')&&keys.has('flag:hisor_watch_kept'));
      const paperEntered=stand.has('k_entry')&&['boss:leopard','hisor_watch_kept','h_ledger_witnessed'].every(k=>keys.has('flag:'+k));
      expect(stand.has('k_paper')).toBe(paperEntered);
      if(keys.has('flag:design:discover_k_paper'))expect(paperEntered&&stand.has('h_open_ledger')).toBe(true);
      expect(stand.has('h_hall')).toBe(stand.has('h_tower'));
      if(keys.has('flag:hall:open'))expect(stand.has('h_hall')&&keys.has('ab:light')).toBe(true);
      expect(stand.has('h_dungeon')).toBe(stand.has('h_hall')&&keys.has('flag:hall:open')&&keys.has('flag:h_ledger_witnessed'));
      expect(stand.has('h_throne')).toBe((stand.has('h_dungeon')&&keys.has('flag:hisor_watch_kept'))||
        (stand.has('h_gate')&&keys.has('flag:h_hatch')));
      if(keys.has('flag:boss:shadow'))expect(stand.has('h_throne')&&['hisor_watch_kept','h_ledger_witnessed','hall:open'].every(k=>keys.has('flag:'+k))).toBe(true);
      if(keys.has('flag:hisor_finale_ready'))expect(keys.has('flag:boss:shadow')).toBe(true);
      if(keys.has('flag:h_hatch'))expect(keys.has('flag:hisor_finale_ready')).toBe(true);
      expect(stand.has('r_well')).toBe(stand.has('r_shrine'));
      expect(stand.has('rim_court_road')).toBe(stand.has('h_watch_change')&&keys.has('ab:hook')&&keys.has('flag:h_hatch'));
      if(keys.has('flag:design:rim_court_approach'))expect(stand.has('rim_court_road')&&keys.has('flag:h_hatch')&&keys.has('ab:hook')).toBe(true);
      expect(stand.has('rim_court_end')).toBe(stand.has('rim_court_road')&&keys.has('flag:design:rim_court_approach'));
      if(keys.has('flag:design:rim_court_payoff'))expect(stand.has('rim_court_end')&&keys.has('flag:design:rim_court_approach')&&keys.has('ab:hook')).toBe(true);
      expect(stand.has('rim_court_cache')).toBe(stand.has('rim_court_road')&&keys.has('ab:hook')&&keys.has('ab:light')&&keys.has('flag:h_hatch'));
      if(keys.has('flag:design:rim_court_cache'))expect(stand.has('rim_court_cache')&&keys.has('ab:hook')&&keys.has('ab:light')&&keys.has('flag:h_hatch')).toBe(true);
      if(keys.has('flag:h_ledger_witnessed'))expect(stand.has('h_open_ledger')&&
        ['hisor_trace_read','hisor_watch_kept','h_ledger_order_read','h_ledger_receipt_read'].every(k=>keys.has('flag:'+k))).toBe(true);
      expect(keys.has('sim:well')||keys.has('flag:sim:well')).toBe(false);
      if(keys.has('flag:seal:h_tower:3,26'))expect(stand.has('h_tower')).toBe(true);
      if(keys.has('flag:hisor_watch_kept'))expect(stand.has('h_watch_change')).toBe(true);
      if(keys.has('flag:hisor_trace_read'))expect(stand.has('h_seal_test')&&keys.has('ab:light')).toBe(true);
      if(keys.has('flag:'+SIGHTS.quest))expect(stand.has('t_camp')).toBe(true);
      for(const key of [SIGHTS.bridge,SIGHTS.reeds])if(keys.has('flag:'+key))expect(keys.has('flag:'+SIGHTS.quest)).toBe(true);
      if(keys.has('flag:'+SIGHTS.route))expect(stand.has('t_survey_fork')&&[SIGHTS.quest,SIGHTS.bridge,SIGHTS.reeds].every(k=>keys.has('flag:'+k))).toBe(true);
      if(keys.has('flag:design:post'))expect(stand.has('t_basket')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard')).toBe(true);
      if(keys.has('flag:q:observatory'))expect(stand.has('p_star')&&keys.has('ab:hook')&&keys.has('ab:light')).toBe(true);
      if(keys.has('flag:p_return_vane_raised'))expect(stand.has('p_return_vane')&&keys.has('ab:hook')).toBe(true);
      if(keys.has('flag:p_return_report_sent'))expect(keys.has('flag:p_return_vane_raised')).toBe(true);
      if(keys.has('flag:p_watch_route_clear'))expect(stand.has('p_watch_gully')&&keys.has('ab:pogo')).toBe(true);
      if(keys.has('flag:p_watch_route_call'))expect(keys.has('flag:p_watch_route_clear')).toBe(true);
      if(keys.has('flag:p_watch_route_ready'))expect(keys.has('flag:p_watch_route_call')).toBe(true);
      if(stand.has('v_brake'))expect(
        stand.has('v_ribs')&&keys.has('flag:v_upper_lantern')&&keys.has('ab:swim')||
        stand.has('v_mill_drying')&&keys.has('flag:mill_brake')&&keys.has('flag:mill_clutch')&&keys.has('ab:double'),
      ).toBe(true);
      if(stand.has('v_vane'))expect(
        stand.has('v_ribs')&&keys.has('ab:swim')&&keys.has('flag:v_upper_lantern'),
      ).toBe(true);
      if(stand.has('v_low'))expect(keys.has('ab:swim')&&keys.has('flag:v_upper_lantern')&&
        (stand.has('v_brake')||stand.has('v_vane')||stand.has('v_eagle'))).toBe(true);
      if(stand.has('p_lens'))expect(keys.has('flag:design:lens')&&keys.has('flag:boss:leopard')&&
        (stand.has('p_star')||stand.has('p_whistle'))).toBe(true);
      if(keys.has('flag:design:lens'))expect(keys.has('flag:boss:leopard')&&stand.has('p_star')).toBe(true);
      expect(stand.has('p_track_01')).toBe(stand.has('p_back')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard'));
      expect(stand.has('p_track_02')).toBe(stand.has('p_track_01')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard'));
      expect(stand.has('p_track_03')).toBe(stand.has('p_track_02')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard'));
      expect(stand.has('p_track_04')).toBe(stand.has('p_track_03')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard'));
      expect(stand.has('p_track_05')).toBe(stand.has('p_track_04')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard'));
      expect(stand.has('p_track_06')).toBe(stand.has('p_track_05')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard'));
      expect(stand.has('p_track_07')).toBe(stand.has('p_track_06')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard'));
      expect(stand.has('p_track_08')).toBe(stand.has('p_track_07')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard'));
      expect(stand.has('p_track_09')).toBe(stand.has('p_track_08')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard'));
      expect(stand.has('p_track_10')).toBe(stand.has('p_track_09')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard'));
      if(keys.has('flag:design:snow'))expect(stand.has('p_track_10')&&keys.has('ab:hook')&&keys.has('ab:pogo')&&keys.has('ab:double')&&keys.has('flag:boss:leopard')).toBe(true);
      expect(stand.has('p_rope')).toBe(stand.has('p_track_10')&&keys.has('flag:design:snow')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard'));
      expect(stand.has('rim_ridge_road')).toBe(stand.has('v_ribs')&&keys.has('ab:wall')&&keys.has('flag:boss:dev'));
      if(keys.has('flag:design:rim_ridge_approach'))expect(stand.has('rim_ridge_road')&&keys.has('ab:wall')&&keys.has('flag:boss:dev')).toBe(true);
      expect(stand.has('rim_ridge_end')).toBe(stand.has('rim_ridge_road')&&keys.has('flag:design:rim_ridge_approach'));
      if(keys.has('flag:design:rim_ridge_payoff'))expect(stand.has('rim_ridge_end')).toBe(true);
      expect(stand.has('rim_ridge_cache')).toBe(stand.has('rim_ridge_road')&&keys.has('ab:wall')&&keys.has('flag:boss:dev'));
      if(keys.has('flag:design:rim_ridge_cache'))expect(stand.has('rim_ridge_cache')).toBe(true);
      expect(stand.has('rim_wind_road')).toBe(stand.has('p_track_07')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard'));
      if(keys.has('flag:design:rim_wind_approach'))expect(stand.has('rim_wind_road')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard')).toBe(true);
      expect(stand.has('rim_wind_end')).toBe(stand.has('rim_wind_road')&&keys.has('flag:design:rim_wind_approach'));
      if(keys.has('flag:design:rim_wind_payoff'))expect(stand.has('rim_wind_end')&&keys.has('flag:design:rim_wind_approach')&&keys.has('ab:hook')).toBe(true);
      expect(stand.has('rim_wind_cache')).toBe(stand.has('rim_wind_road')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard'));
      if(keys.has('flag:design:rim_wind_cache'))expect(stand.has('rim_wind_cache')&&keys.has('ab:hook')&&keys.has('flag:boss:leopard')).toBe(true);
      if(keys.has('flag:design:cliff')) expect(stand.has('l_beach')).toBe(true);
      expect(stand.has('l_ladder')).toBe(keys.has('flag:design:net'));
      if(keys.has('flag:design:net')) expect(stand.has('l_crown')).toBe(true);
      if (stand.has('l_rigger')) expect(stand.has('l_crown')).toBe(true);
      expect(stand.has('l_spy')).toBe(stand.has('l_beach')&&keys.has('flag:design:net'));
      if(keys.has('flag:design:mill'))expect(stand.has('l_wheel')&&keys.has('ab:swim')).toBe(true);
      if(stand.has('v_flume'))expect(
        stand.has('l_wheel')&&keys.has('flag:design:mill')||
        stand.has('v_mill_store')&&keys.has('ab:swim')||
        stand.has('v_mill_sluice')&&keys.has('ab:double')&&keys.has('flag:mill_return')||
        stand.has('l_shore')&&keys.has('ab:swim')&&keys.has('flag:v_upper_lantern'),
      ).toBe(true);
      expect(keys.has('flag:l_spy_album')).toBe(false);
      if (keys.has('flag:design:west')) expect(stand.has('l_weight')).toBe(true);
      expect(stand.has('k_boss')).toBe(keys.has('flag:fann_echo_addressed'));
      if (keys.has('flag:boss:dark')) expect(keys.has('flag:fann_echo_addressed')).toBe(true);
      if (keys.has('flag:fann_echo_addressed')) {
        expect(stand.has('k_fann_echo')).toBe(true);
        expect(keys.has('ab:double') && keys.has('ab:light')).toBe(true);
      }
      if (keys.has('ab:double')) expect(stand.has('k_shrine')).toBe(true);
      if (stand.has('k_sill_01')) expect(keys.has('ab:double') &&
        ((stand.has('k_sharif_arch') && keys.has('ab:dash')) || (stand.has('k_fann_gallery') && keys.has('ab:light')))).toBe(true);
      expect(stand.has('r_clay')).toBe(keys.has('flag:sogd_public:open') && (stand.has('r_sogd_gate_top') || (stand.has('k_lift') && keys.has('flag:boss:dark'))));
      expect(stand.has('r_ash')).toBe(stand.has('r_clay') && keys.has('flag:sogd_public:open'));
      expect(stand.has('r_dye')).toBe(keys.has('flag:sogd_public:open') && (stand.has('r_clay') || stand.has('r_sogd_gate_inside')));
      expect(stand.has('r_line')).toBe(
        (stand.has('r_threshold_yard') && keys.has('flag:r_threshold_witnessed')) ||
        (stand.has('r_sogd_rail') && keys.has('flag:r_sogd_shutters')) ||
        (stand.has('l_home_stairs') && keys.has('flag:boss:bronze') && keys.has('flag:l_home_kitchen_seen')),
      );
      expect(stand.has('r_vault')).toBe(stand.has('r_line') && keys.has('flag:r_threshold_witnessed'));
      expect(stand.has('r_rest')).toBe(stand.has('r_vault') && keys.has('flag:r_threshold_witnessed'));
      expect(stand.has('r_kiln')).toBe(stand.has('l_weight') && keys.has('ab:light'));
      expect(stand.has('a_wool')).toBe((keys.has('flag:design:west') &&
        (stand.has('l_rock') || stand.has('a_salt'))) || (stand.has('a_fold') && keys.has('flag:a_water_flowing')));
      expect(stand.has('a_step')).toBe(keys.has('flag:design:west') && (stand.has('l_spur') || (stand.has('l_rock') && keys.has('ab:wall'))));
      expect(stand.has('a_satchel')).toBe(stand.has('a_step') && keys.has('flag:design:west') && keys.has('ab:wall'));
      // The atlas opens Wheel from the lawful Spur with West alone. Shears
      // may now be reached from either that route or the old Wall/Satchel mouth;
      // the strict Wall conditions on Satchel and Cloud themselves remain.
      expect(stand.has('a_wheel')).toBe(stand.has('l_spur')&&keys.has('flag:design:west'));
      expect(stand.has('a_shears')).toBe(keys.has('flag:design:west')&&
        (stand.has('a_wheel')||(stand.has('a_satchel')&&keys.has('ab:wall'))));
      expect(stand.has('a_cloud')).toBe(stand.has('a_shears') && keys.has('flag:design:west') && keys.has('ab:wall'));
      expect(stand.has('a_horn')).toBe(keys.has('flag:design:west') && (stand.has('l_threads') || (stand.has('a_cloud') && keys.has('ab:wall'))));
      expect(stand.has('a_tea')).toBe(stand.has('a_horn') && keys.has('flag:design:west') && keys.has('ab:wall'));
      expect(stand.has('l_bird')).toBe(stand.has('l_crown')&&keys.has('flag:design:net'));
      expect(stand.has('l_horn')).toBe(keys.has('flag:design:net')&&(stand.has('l_bird')||stand.has('l_beach')||stand.has('l_wheel')));
      expect(stand.has('l_chime')).toBe(keys.has('flag:design:net')&&(stand.has('l_bird')||stand.has('l_horn')));
      expect(stand.has('rim_mirror_road')).toBe(stand.has('l_chime')&&keys.has('ab:swim')&&keys.has('ab:double')&&keys.has('flag:boss:nahang'));
      if(keys.has('flag:design:rim_mirror_approach'))expect(stand.has('rim_mirror_road')).toBe(true);
      expect(stand.has('rim_mirror_end')).toBe(stand.has('rim_mirror_road')&&keys.has('flag:design:rim_mirror_approach'));
      if(keys.has('flag:design:rim_mirror_payoff'))expect(stand.has('rim_mirror_end')&&keys.has('ab:double')).toBe(true);
      expect(stand.has('rim_mirror_cache')).toBe(stand.has('rim_mirror_road')&&keys.has('ab:swim')&&keys.has('ab:double')&&keys.has('flag:boss:nahang'));
      if(keys.has('flag:design:rim_mirror_cache'))expect(stand.has('rim_mirror_cache')).toBe(true);
      expect(stand.has('rim_shift_road')).toBe(stand.has('k_tools')&&keys.has('ab:light')&&keys.has('ab:double')&&keys.has('flag:fann_echo_addressed'));
      if(keys.has('flag:design:rim_shift_approach'))expect(stand.has('rim_shift_road')&&keys.has('flag:fann_echo_addressed')).toBe(true);
      expect(stand.has('rim_shift_end')).toBe(stand.has('rim_shift_road')&&keys.has('flag:design:rim_shift_approach'));
      if(keys.has('flag:design:rim_shift_payoff'))expect(stand.has('rim_shift_end')&&keys.has('flag:design:rim_shift_approach')).toBe(true);
      expect(stand.has('rim_shift_cache')).toBe(stand.has('rim_shift_road')&&keys.has('ab:light')&&keys.has('ab:double')&&keys.has('flag:fann_echo_addressed'));
      if(keys.has('flag:design:rim_shift_cache'))expect(stand.has('rim_shift_cache')&&keys.has('flag:fann_echo_addressed')).toBe(true);
      expect(stand.has('rim_kiln_road')).toBe(stand.has('r_kiln')&&keys.has('ab:light')&&keys.has('flag:boss:bronze'));
      if(keys.has('flag:design:rim_kiln_approach'))expect(stand.has('rim_kiln_road')).toBe(true);
      expect(stand.has('rim_kiln_end')).toBe(stand.has('rim_kiln_road')&&keys.has('flag:design:rim_kiln_approach'));
      if(keys.has('flag:design:rim_kiln_payoff'))expect(stand.has('rim_kiln_end')&&keys.has('ab:light')).toBe(true);
      expect(stand.has('rim_kiln_cache')).toBe(stand.has('rim_kiln_road')&&keys.has('ab:light')&&keys.has('flag:boss:bronze'));
      if(keys.has('flag:design:rim_kiln_cache'))expect(stand.has('rim_kiln_cache')).toBe(true);
      expect(stand.has('l_aqueduct')).toBe(keys.has('flag:v_float_line'));
      expect(stand.has('l_shore')).toBe(keys.has('flag:l_supply_live') || keys.has('flag:v_upper_lantern'));
      // The old gorge grate still needs the sluice; the atlas's open Cliff↔Camp
      // trail can also reach camp from the waterfall without operating it.
      if (keys.has('flag:v_river_sluice')) expect(stand.has('v_camp')).toBe(true);
      else if (stand.has('v_camp')) expect(stand.has('v_cliff')).toBe(true);
      if (keys.has('flag:v_cliff_braced')) {
        expect(keys.has('flag:v_river_sluice')).toBe(true);
        expect(keys.has('ab:pogo')).toBe(true);
      }
      if (keys.has('flag:v_river_crossing')) expect(keys.has('flag:v_cliff_braced')).toBe(true);
      expect(stand.has('p_kishlak')).toBe(keys.has('flag:v_river_crossing'));
      expect(stand.has('v_ledge')).toBe(keys.has('flag:v_river_crossing'));
      expect(stand.has('v_bridge')).toBe(keys.has('flag:v_river_crossing'));
      expect(stand.has('v_wall')).toBe(keys.has('flag:boss:dev'));
      expect(stand.has('v_pass')).toBe(keys.has('ab:wall'));
      expect(stand.has('v_spring')).toBe(keys.has('ab:wall'));
      expect(stand.has('v_upper_channel')).toBe(keys.has('ab:wall'));
      expect(stand.has('v_upper_beacon')).toBe(keys.has('ab:wall'));
      expect(stand.has('v_top')).toBe(keys.has('ab:wall'));
      expect(stand.has('v_eagle')).toBe(stand.has('v_top')||(stand.has('v_ledge')&&keys.has('ab:wall')));
      if (keys.has('flag:v_upper_lantern')) expect(keys.has('ab:wall')).toBe(true);
      if (keys.has('flag:boss:dev')) expect(keys.has('flag:v_river_crossing')).toBe(true);
      expect(stand.has('p_road')).toBe(keys.has('ab:double')&&(stand.has('c_tower')||stand.has('p_kishlak')));
      expect(stand.has('p_ice')).toBe(stand.has('p_road'));
      expect(stand.has('p_glacier')).toBe(stand.has('p_ice'));
      expect(stand.has('p_camp')).toBe(stand.has('p_glacier'));
      expect(stand.has('c_boss')).toBe(keys.has('flag:c_caller_met') && keys.has('flag:c_dispatch_done'));
      for (const id of ['c_underpass', 'c_metro', 'c_depot']) expect(stand.has(id)).toBe(keys.has('ab:dash'));
      if (!keys.has('ab:dash')) {
        expect(stand.has('c_teahouse')).toBe(false);
        expect(stand.get('c_roof')?.has('12,21')).toBe(false);
      } else expect(stand.get('c_roof')?.has('12,21')).toBe(true);
    },
  });
  expect(report.warnings).toEqual([]);
  expect(report.errors).toEqual([]);
  for (const key of ['flag:c_depot_gate','flag:v_road_done','ab:pogo','flag:v_river_sluice','flag:v_cliff_braced','flag:v_river_crossing','flag:boss:dev','ab:wall','flag:v_upper_lantern','flag:v_float_line','flag:l_supply_live','flag:l_lantern_lit','ab:swim','flag:l_guide_done','flag:l_hold_drained','flag:boss:nahang','flag:r_threshold_lifted','flag:r_threshold_witnessed','ab:light','flag:temple:open','flag:r_sogd_rail','flag:r_sogd_shutters','flag:q:market_measure','flag:crypt:open','flag:boss:bronze','flag:sogd_edict:open','flag:sogd_cloth:open','flag:sogd_public:open','ab:double','flag:fann_echo_addressed','flag:boss:dark']) expect(lastKeys.has(key),key).toBe(true);
  expect(lastKeys.has('flag:design:west')).toBe(true);
  expect(lastKeys.has('flag:design:net')).toBe(true);
  expect(lastKeys.has('flag:design:cliff')).toBe(true);
  expect(lastKeys.has('flag:hisor_trace_read')).toBe(true);
  expect(lastKeys.has('flag:hisor_watch_kept')).toBe(true);
  expect(lastKeys.has('flag:hall:open')).toBe(true);
  for(const key of ['boss:shadow','hisor_finale_ready','h_hatch'])expect(lastKeys.has('flag:'+key)).toBe(true);
  expect(lastKeys.has('flag:seal:h_tower:3,26')).toBe(true);
  for(const k of ['h_ledger_order_read','h_ledger_receipt_read','h_ledger_witnessed'])expect(lastKeys.has('flag:'+k)).toBe(true);
  expect(stages[0]).toBe(2);
  expect(lastKeys.has('flag:design:rear')).toBe(true);
  for(const key of ['clear','call','ready'])expect(lastKeys.has('flag:p_watch_route_'+key)).toBe(true);
  expect(lastKeys.has('ab:hook')).toBe(true);
  expect(lastKeys.has('flag:pamir_rope_set')).toBe(true);
  expect(lastKeys.has('flag:pamir_relief_done')).toBe(true);
  expect(lastKeys.has('flag:p_return_report_sent')).toBe(true);
  expect(lastKeys.has('flag:q:observatory')).toBe(true);
  expect(lastKeys.has('flag:design:post')).toBe(true);
  for(const key of [SIGHTS.quest,SIGHTS.bridge,SIGHTS.reeds,SIGHTS.route])expect(lastKeys.has('flag:'+key)).toBe(true);
  for(const flag of ['r_measure_left','r_measure_right','r_measure_pin','r_measure_verified'])expect(lastKeys.has('flag:'+flag)).toBe(true);
  expect(lastKeys.has('flag:k_drip_braced')).toBe(true);
  expect(lastKeys.has('flag:k_hatch')).toBe(true);
  expect(lastKeys.has('flag:q:fann_trail')).toBe(true);
  expect(lastKeys.has('flag:k_trail_chalk')).toBe(true);
  expect(lastKeys.has('flag:k_trail_rim')).toBe(true);
  expect(lastKeys.has('flag:k_trail_aligned')).toBe(true);
  expect(lastKeys.has('flag:k_trail_rope')).toBe(true);
  expect(stages.at(-1)).toBe(EXPEDITION.length);
  expect(stages).toEqual([...stages].sort((a,b)=>a-b));
}, EXPEDITION_GRAPH_TEST_TIMEOUT);

test('Opening the east bars alone cannot bypass the bazaar dash', () => {
  // Open the east bars only. Removing the metro hatch too would bypass the
  // bazaar gap via the entire underground loop.
  const bare = EXPEDITION.map((r) => r.id !== 'c_bazaar' ? r : {
    ...r, ents: r.ents?.filter((e) => e.type !== 'gate' || e.x !== 28),
  });
  let checked = false;
  // validateWorld's earned keys only grow. This predicate stops applying
  // at the first stage with Dash; all later graphs can be skipped here.
  // Only our exact sentinel is caught; any actual error/assertion still fails.
  const afterDash = Symbol('all pre-Dash stages verified');
  try {
    validateWorld(bare, {
      start: 'c_roof', final: 'c_boss',
      onReach: (keys, stand) => {
        if (keys.has('ab:dash')) throw afterDash;
        checked = true;
        expect(stand.has('c_teahouse')).toBe(false);
      },
    });
  } catch (error) {
    if (error !== afterDash) throw error;
  }
  expect(checked).toBe(true);
}, EXPEDITION_GRAPH_TEST_TIMEOUT);

test('All route conditions through the ordinary ending, without side rewards', () => {
  const keys = new Set<string>();
  const allowed = (c: Condition) =>
    (c.need.every((k) => keys.has(k)) || !!c.orProject?.every((k) => keys.has(k))) &&
    (c.additionalProject ?? []).every((k) => keys.has(k));
  for (const [i, step] of plan.walk.entries()) {
    if (i) {
      const edge = plan.edges.find((e) => e.id === step.via && !e.archiveOnly)!;
      expect([edge.a, edge.b, allowed(edge)]).toEqual([plan.walk[i - 1].room, step.room, true]);
    }
    for (const key of step.add) {
      const a = plan.actions.find((a) => a.key === key && a.room === step.room)!;
      expect(allowed(a), key).toBe(true);
      expect(key).not.toMatch(/rim_|^amulet:|^secret:|^arena:|^boss:(boar|albasty|khurshed|tigran)$/);
      keys.add(key);
    }
  }
  expect(keys.has('ending:duty')).toBe(true);
});
test('Old coordinates are aliases only on an explicit copy', () => {
  const original = {
    ...newSave(),
    saveId: 'c_roof',
    dropped: { room: 'c_roof', x: 45, y: 129, amount: 5 },
    collected: ['coins:c_roof:40,13', 'secret:c_roof:38,12'],
  };
  const copy = copyRoofCheckpoint(original);
  expect(copy).toMatchObject({
    dropped: null,
    coins: 5,
    collected: ['coins:c_roof:letter', 'secret:c_roof:letter'],
  });
  expect(original.dropped.amount).toBe(5);
  expect(original.collected[0]).toBe('coins:c_roof:40,13');
});

test('Hidden rewards sit inside their masked pockets with unique keys', () => {
  const keys = new Set<string>();
  for (const r of EXPEDITION) {
    const { map, ents } = parseRoom(r);
    for (const zone of ents.filter((e) => e.type === 'secret')) {
      const key = String(zone.key);
      expect(keys.has(key)).toBe(false);
      keys.add(key);
      if (r.id === 'c_metro' || r.id === 'v_pass') {
        const reward = ents.find(e => r.id === 'c_metro' ? e.type === 'vessel'
          : e.type === 'qitem' && e.id === 'let_baliqchi')!;
        expect(map.get(reward.x, reward.y)).toBe(T.FAKE);
        expect(reward.x >= zone.x && reward.x < zone.x + Number(zone.w)).toBe(true);
        expect(reward.y >= zone.y && reward.y < zone.y + Number(zone.h)).toBe(true);
        continue;
      }
      if (r.id==='c_roof'&&key==='secret:c_roof:moon') {
        // The old two-row moon cache is now a three-row workshop under a
        // real service hatch; retain exact key, size, masked tiles and floor.
        expect(zone).toEqual({type:'secret',key:'secret:c_roof:moon',x:54,y:26,w:4,h:3,roofWorkshop:true});
        const purse=ents.filter(e=>e.key==='coins:c_roof:moon');
        expect(purse).toEqual([{type:'coins',key:'coins:c_roof:moon',purse:true,x:55,y:28,amount:15,roofWorkshop:true}]);
        for(let y=26;y<=28;y++)for(let x=54;x<=57;x++)expect(map.get(x,y)).toBe(T.FAKE);
        for(let x=54;x<=61;x++)expect(map.get(x,29)).toBe(T.SOLID);
        for(let x=58;x<=61;x++){
          expect(map.get(x,25)).toBe(T.ONEWAY);
          for(let y=26;y<=28;y++)expect(map.get(x,y)).toBe(x>=60&&y===27?T.ONEWAY:T.EMPTY);
        }
        continue;
      }
      if (r.id==='p_road') {
        // Madina's old letter is the reward, not a concealed purse.
        // The real jamb is six fake tiles outside the dry pocket itself.
        expect(r.zone).toBe('pamir');
        expect(zone).toEqual({type:'secret',x:46,y:29,w:10,h:3,key:'secret:p_road:1,13',concealSense:true});
        const letter=ents.filter(e=>e.type==='qitem'&&e.id==='let_alpinist');
        expect(letter).toEqual([{type:'qitem',x:49,y:31,id:'let_alpinist',concealed:true}]);
        expect([map.get(49,30),map.get(49,31),map.get(49,32)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
        for(let y=29;y<=31;y++){
          expect(r.rows[y]?.slice(43,45)).toBe('??');
          for(let x=43;x<=44;x++)expect(map.get(x,y)).toBe(T.FAKE);
        }
        for(let x=43;x<56;x++)expect(map.get(x,32)).toBe(T.SOLID);
        const inside=ents.filter(e=>e.x>=46&&e.x<56&&e.y>=29&&e.y<32);
        expect(inside).toHaveLength(2);
        expect(inside).toEqual(expect.arrayContaining([zone,letter[0]]));
        expect(pamirRoadCacheEntered({cx:49.5*TILE,cy:31.5*TILE})).toBe(true);
        expect(pamirRoadCacheEntered({cx:44.5*TILE,cy:31.5*TILE})).toBe(false);
        expect(ents.some(e=>e.type==='coins'||e.purse||e.key==='coins:p_road:1,13')).toBe(false);
        continue;
      }
      if (r.id==='a_trail') {
        // This old secret receipt discovers the passage, and the rescued
        // lamb is a separate real objective on its own dry terrace.
        expect(zone).toEqual({type:'secret',x:175,y:23,w:5,h:5,key:'secret:a_trail:23,9',concealSense:true});
        expect(r.zone).toBe('asht');
        const lamb=ents.filter(e=>e.type==='lamb');
        expect(lamb).toEqual([{type:'lamb',x:116,y:42,id:'trail'}]);
        expect([map.get(116,41),map.get(116,42),map.get(116,43)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
        const pier=EXPEDITION.find(room=>room.id==='l_pier')!;
        const pierMap=parseRoom(pier).map;
        for(let y=23;y<=27;y++)for(let x=175;x<=179;x++)expect(map.get(x,y)).toBe(T.FAKE);
        for(let y=6;y<=10;y++)expect(pierMap.get(30,y)).toBe(T.FAKE);
        for(let x=175;x<=179;x++)expect(map.get(x,28)).toBe(T.SOLID);
        expect(pierMap.get(30,11)).toBe(T.SOLID);
        expect(ashtTrailEntered({cx:177.5*TILE,cy:26.5*TILE})).toBe(true);
        expect(ashtTrailEntered({cx:179.5*TILE,cy:26.5*TILE})).toBe(false);
        expect(ents.filter(e=>e.x>=175&&e.x<180&&e.y>=23&&e.y<28)).toEqual([zone]);
        expect(ents.some(e=>e.type==='coins'||e.purse||e.key==='coins:a_trail:23,9')).toBe(false);
        continue;
      }
      if (r.id==='t_oxbow') {
        // The old +40 cache and vessel retain independent historical keys.
        // Unlike the ordinary 2-row pockets, this four-row blind ends
        // on a deeper dry floor; still prove the exact concealed purse.
        expect(zone).toEqual({type:'secret',x:109,y:43,w:7,h:4,key:'secret:t_oxbow:37,13',concealSense:true});
        expect(r.zone).toBe('tugai');
        const purse=ents.filter(e=>e.type==='coins'||e.purse);
        expect(purse).toEqual([{type:'coins',x:112,y:46,key:'coins:t_oxbow:41,14',amount:40,purse:true,concealed:true}]);
        expect(ents.filter(e=>e.type==='vessel')).toEqual([{type:'vessel',x:48,y:29,key:'vessel:t_oxbow:2,10',concealed:true}]);
        for(let y=43;y<=46;y++)for(let x=109;x<=115;x++)expect(map.get(x,y)).toBe(T.FAKE);
        for(let x=109;x<=115;x++)expect(map.get(x,47)).toBe(T.SOLID);
        expect(oxbowCacheEntered({cx:112.5*TILE,cy:46.5*TILE})).toBe(true);
        expect(oxbowCacheEntered({cx:108.5*TILE,cy:46.5*TILE})).toBe(false);
        const inside=ents.filter(e=>e.x>=109&&e.x<116&&e.y>=43&&e.y<47);
        expect(inside).toHaveLength(2);
        expect(inside).toEqual(expect.arrayContaining([zone,purse[0]]));
        expect(ents.some(e=>e.key==='coins:t_oxbow:37,13')).toBe(false);
        continue;
      }
      if (r.id==='r_well'&&key==='secret:r_well:28,13') {
        expect([map.get(28,13),map.get(28,14)]).toEqual([T.BREAK,T.BREAK]);
        expect(map.get(zone.x,zone.y)).toBe(T.FAKE);
        expect(ents.some(e=>e.type==='coins')).toBe(false);
        continue;
      }
      const purseKey = key === 'secret:c_depot:25,4' ? 'coins:c_depot:18,6'
        : key==='secret:k_exit:18,13' ? 'coins:k_exit:23,14'
        : key === WATCH_CACHE ? WATCH_PURSE : key === COURT.cache ? COURT.purse : key === TEMPLE.secret ? TEMPLE.purse
        : key === EAGLE_NEST_SECRET ? EAGLE_NEST_PURSE
        : key === HISOR_TOWER_SECRET ? HISOR_TOWER_COIN
        : key === OBSERVATORY_SECRET ? OBSERVATORY_PURSE : key === ROOTS_SECRET ? ROOTS_PURSE : key === WIND_LEDGE_SECRET ? WIND_LEDGE_PURSE : key.replace('secret:', 'coins:');
      const purse = ents.find((e) => e.purse && e.key === purseKey)!;
      expect(purse, purseKey).toBeDefined();
      expect(map.get(purse.x, purse.y)).toBe(T.FAKE);
      expect(purse.x).toBeGreaterThanOrEqual(zone.x);
      expect(purse.x).toBeLessThan(zone.x + Number(zone.w));
      expect(purse.y).toBe(zone.y + 1);
    }
  }
  // Parse of historical commit 51ab885 produces the preceding 63 unique
  // keys. All are retained in the current map, plus the exact three
  // historically recovered receipts, not three new purses.
  for(const key of ['secret:a_trail:23,9','secret:p_road:1,13','secret:t_oxbow:37,13'])
    expect(keys.delete(key),key).toBe(true);
  expect(keys.size).toBe(63);
});

test('Tea roofs, consoles and operators fit inside the playable mask without masonry clipping', () => {
  for (const room of EXPEDITION) {
    const { map, ents } = parseRoom(room);
    for (const e of ents) {
      // Offsets from tile left and floor. Include the projecting tea roof,
      // the 68 px desk centred at -22 and the 44 px seated character.
      const bounds = e.type === 'save' ? [-44, 60, 68]
        : e.type !== 'dispatchBoard' ? null
        : e.part === 'switch' ? [-42, 58, 59] : [-56, 49, 53];
      if (!bounds) continue;
      const [left, right, height] = bounds;
      for (let y = e.y + 1 - Math.ceil(height / 16); y <= e.y; y++) {
        for (let x = e.x + Math.floor(left / 16); x < e.x + Math.ceil(right / 16); x++) {
          expect(map.get(x, y), `${room.id} ${e.type} at ${x},${y}`).not.toBe(T.SOLID);
        }
      }
    }
  }
});

test('Removing the single sign-maker ledge breaks the route to the crank', () => {
  const rooms = structuredClone(EXPEDITION);
  const booth = rooms.find(r => r.id === 'c_last_call')!;
  const row = booth.rows[25]!;
  expect(row[40]).toBe('=');
  booth.rows[25] = row.slice(0, 40) + '.' + row.slice(41);
  const report = validateWorld(rooms, { start: 'c_roof', final: 'c_last_call' });
  expect(report.errors.join(' ')).toContain('c_caller_shutter');
}, EXPEDITION_GRAPH_TEST_TIMEOUT);

test('The shaft replay cannot cross a missing central pier', () => {
  const rooms = structuredClone(EXPEDITION);
  const shaft = rooms.find(r => r.id === 'c_dispatch_shaft')!;
  for (let y = 10; y <= 15; y++) {
    const row = shaft.rows[y]!;
    shaft.rows[y] = row.slice(0, 28) + (y === 15 ? '^^^' : '...') + row.slice(31);
  }
  const report = validateWorld(rooms, { start: 'c_roof', final: 'c_last_call' });
  expect(report.errors.join(' ')).toContain('c_dispatch_switch');
}, EXPEDITION_GRAPH_TEST_TIMEOUT);

test('falling streams meet wading pools and never create deep water in the jump path', () => {
  for (const id of ['v_falls', 'v_spray']) {
    const room = EXPEDITION.find(r => r.id === id)!;
    const { surface, streams } = fallsLayout[id];
    expect(room.rows.slice(0, surface).join('')).not.toContain('~');
    for (const [left,right] of fallsLayout[id].pools) {
      expect(room.rows[surface][left - 1]).toBe('#');
      expect(room.rows[surface][right + 1]).toBe('#');
      expect(room.rows[surface + 1][left]).toBe('#');
      expect(room.rows[surface + 1][left + 2]).toBe('~');
      expect(room.rows[surface + 2][left + 2]).toBe('#');
    }
    for (const [center, width] of streams) {
      for (let x = Math.floor(center - width / 2); x < center + width / 2; x++) {
        expect(room.rows[surface][x]).toBe('~');
        expect(room.rows[surface + 2][x]).toBe('#');
      }
    }
  }
});
