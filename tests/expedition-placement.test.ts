import { hasShearsTally, SHEARS_TALLY } from '../src/world/expedition-shears';
import { SHELTER_REPAIR_NOOK } from '../src/world/expedition-stone-shelter';
import { DAYLIGHT_REST } from '../src/world/expedition-daylight';
import { HALL_MASONS_PURSE, hasMasonsRest } from '../src/world/expedition-hall';
import {PAMIR_TRACK10_LAYOUT,isAuthoredPamirTrack10} from '../src/world/pamir-track10-route';
import {PAMIR_TRACK09_LAYOUT,isAuthoredPamirTrack09} from '../src/world/pamir-track09-route';
import {PAMIR_TRACK07_LAYOUT,isAuthoredPamirTrack07} from '../src/world/pamir-track07-route';
import {PAMIR_TRACK05_LAYOUT,isAuthoredPamirTrack05} from '../src/world/pamir-track05-route';
import {RETAKE_LAYOUT,isAuthoredRetake} from '../src/world/retake-route';
import {WOOL_FOLD_GATE} from '../src/world/wool-route';
import { LINE_HOME_GATE,LINE_LAYOUT } from '../src/world/line-route';
import {REED_LAYOUT,isAuthoredReedBundles} from '../src/world/reed-bundles-route';
import {BRAKE_LAYOUT as BRAKE,isAuthoredBrake} from '../src/world/brake-route';
import {UNDER_HALL_LAYOUT,UNDER_HALL_PURSE,isAuthoredUnderHall} from '../src/world/under-hall-route';
import {ASHT_FOLD_LAYOUT,ASHT_FOLD_HEART,isAuthoredAshtFold} from '../src/world/asht-fold-route';
import {ASHT_ORCHARD_PURSES,isAuthoredAshtOrchard} from '../src/world/asht-orchard-route';
import {ASHT_CLOSET_LAYOUT as CLOSET,isAuthoredAshtCloset} from '../src/world/asht-closet-route';
import {ASHT_SALT_LAYOUT,ASHT_SALT_PURSE,isAuthoredAshtSalt} from '../src/world/asht-salt-route';
import {ASHT_PASTURE_LAYOUT,ASHT_PASTURE_PURSE,isAuthoredAshtPasture} from '../src/world/asht-pasture-route';
import { CAMP_LEDGE_SEAL, isAuthoredPamirCamp } from '../src/world/pamir-camp-route';
import { CAMP_REST } from '../src/world/pamir-camp-rest';
import { FANN_AIR_EMITTER, isAuthoredFannAir } from '../src/world/fann-air-pockets';
import { FANN_SUMP_LAYOUT, isAuthoredFannSump } from '../src/world/fann-sump';
import { FANN_PIPE_LAYOUT, isAuthoredFannPipe } from '../src/world/fann-pipe';
import { LAKE_DOOR_GATE, LAKE_DOOR_LAYOUT } from '../src/world/lake-door';
import { lakeDoorHookMounted } from '../src/story/expedition-lake-door-route';
import { BAT_HALL_LAYOUT, BAT_PURSE, isAuthoredBatHall } from '../src/world/expedition-bat-hall';
import { isAuthoredPool,POOL_HEART,POOL_HEART_KEY } from '../src/world/pool-heart';
import { DRIP_BRACE,isAuthoredDrip } from '../src/world/cave-brace';
import { DRIP_CACHE,DRIP_PURSE } from '../src/world/expedition-drip';
import { isAuthoredRuinsWell } from '../src/world/expedition-ruins-well';
import { isAuthoredHomeStairs,STAIRS_LAYOUT } from '../src/world/expedition-home-stairs';
import { SPILLWAY_LATCH,isAuthoredPierSpillway } from '../src/world/expedition-pier-spillway';
import { CAISSON_LATCH,isAuthoredPierCaissons } from '../src/world/expedition-pier-caissons';
import { MILL_DRIVE_LAYOUT,isAuthoredMillDrive } from '../src/world/expedition-mill-drive';
import { MILL_COUNTERWEIGHT_LAYOUT,MILL_COUNTERWEIGHT_PURSE,isAuthoredMillCounterweight } from '../src/world/expedition-mill-counterweight';
import { isAuthoredMillStore,MILL_STORE_LAYOUT,MILL_STORE_PURSE } from '../src/world/expedition-mill-store';
import { isAuthoredHisorTower } from '../src/world/expedition-hisor-tower';
import { isAuthoredReedSea,REED_SEA_LAYOUT,REED_SEA_PURSE } from '../src/world/expedition-reed-sea';
import { isAuthoredTugaiPoplars, TUGAI_POPLAR_PURSES } from '../src/world/tugai-poplar-route';
import { isAuthoredTugaiCamp, TUGAI_CAMP_LAYOUT } from '../src/world/expedition-tugai-camp';
import {isAuthoredTugaiHeart,TUGAI_HEART_LAYOUT,TUGAI_HEART_COINS,TUGAI_HEART_VESSEL} from '../src/world/tugai-heart-route';
import {isAuthoredTugaiOxbow,TUGAI_OXBOW_COINS,TUGAI_OXBOW_LAYOUT,TUGAI_OXBOW_SECRET,TUGAI_OXBOW_VESSEL} from '../src/world/tugai-oxbow-route';
import { isAuthoredTugaiDen,TUGAI_DEN_HEART,TUGAI_DEN_LAYOUT } from '../src/world/tugai-den-route';
import { isAuthoredTugaiSwamp, TUGAI_SWAMP_LAYOUT, TUGAI_SWAMP_HEART } from '../src/world/tugai-swamp-route';
import { expect, test } from 'vitest';
import { EXPEDITION } from '../src/world/expedition';
import { CELL_H, CELL_W, parseRoom } from '../src/world/room';
import { isSolid, T } from '../src/engine/tilemap';

// Regions and architectural entities may cross terrain deliberately. Flying
// enemies, suspended machinery and upgrades need free space, but no floor.
const regions = new Set(['hint', 'secret', 'gate', 'neon', 'cloth', 'rocks', 'current', 'bubbles', 'millRoofRig', 'fabricSail', 'watchGullyFlap', 'reedRustle']);
const suspended = new Set(['enemy', 'heart', 'vessel', 'qitem', 'anchor', 'rescueAnchor', 'reliefReturnAnchor', 'crystal',
  'flagspot', 'cityName', 'postBasket', 'platform', 'marketLift', 'fannBellows', 'bellowsHaulRail', 'fannSaltCage', 'beachShoreWindow', 'windWhistleVeil', 'turnDeck', 'returnVane']);

test('Expedition objects occupy free tiles and grounded objects have support', () => {
  for (const room of EXPEDITION) {
    const { map, ents } = parseRoom(room);
    if(isAuthoredBatHall(room))expect(ents.filter(e=>e.type==='enemy'&&e.kind==='bat').map(e=>[e.x,e.y,e.hallRoost]))
      .toEqual(BAT_HALL_LAYOUT.roosts.map(([x,y])=>[x,y,true]));
    for (const e of ents) {
      const label = `${room.id}: ${e.type} (${e.x},${e.y})`;
      expect(e.x, label).toBeGreaterThanOrEqual(0);
      expect(e.y, label).toBeGreaterThanOrEqual(0);
      expect(e.x, label).toBeLessThan(room.w * CELL_W);
      expect(e.y, label).toBeLessThan(room.h * CELL_H);
      if(isAuthoredReedBundles(room)&&(e.type==='reedHeavyBundle'||e.type==='reedLightBundle')){
        const heavy=e.type==='reedHeavyBundle',bundle=heavy?REED_LAYOUT.heavy:REED_LAYOUT.light;
        expect([e.x,e.y,e.w],label).toEqual([bundle.x,bundle.y,bundle.w]);
        const {surface,bed}=REED_LAYOUT.pool;
        for(let x=bundle.x;x<bundle.x+bundle.w;x++){
          for(let y=bundle.y-1;y<surface;y++)expect(map.get(x,y),label).toBe(T.EMPTY);
          expect([map.get(x,surface),map.get(x,bed)],label).toEqual([T.WATER,T.SOLID]);
        }
        const [lo,hi,f]=heavy?REED_LAYOUT.west:REED_LAYOUT.east;
        expect(map.get(heavy?hi:lo,f),label).toBe(T.SOLID);
        continue;
      }
      if(isAuthoredBrake(room)&&e.type==='dryerGear'){
        expect([e.x,e.y],label).toEqual(BRAKE.gear);
        expect(map.get(e.x,e.y-3),label).toBe(T.SOLID);
        for(let y=e.y-2;y<=e.y+2;y++)expect(map.get(e.x,y),label).toBe(T.EMPTY);
        expect(map.get(e.x,BRAKE.ladder.bottom),label).toBe(T.SOLID);
        continue;
      }
      if(isAuthoredBrake(room)&&e.type==='dryerLadder'){
        const {span:[l,r],treads,top,bottom}=BRAKE.ladder;
        expect([e.x,e.y],label).toEqual([l,treads.at(-1)]);
        for(let x=l;x<=r;x++){
          expect([map.get(x,top),map.get(x,bottom)],label).toEqual([T.ONEWAY,T.SOLID]);
          for(const y of treads)expect(map.get(x,y),label).toBe(T.EMPTY);
        }
        continue;
      }
      if(isAuthoredPamirCamp(room)&&e.type==='pamirCampCloth'){
        const {x,y,w}=CAMP_REST.cloth;
        expect([e.x,e.y,e.w],label).toEqual([x,y,w]);
        for(let i=x;i<x+w;i++) expect(map.get(i,y),label).toBe(T.EMPTY);
        expect([map.get(x,y+4),map.get(x+w-1,y+4)],label).toEqual([T.SOLID,T.SOLID]);
        continue;
      }
      if(isAuthoredPamirCamp(room)&&e.type==='seal'){
        const {x,y,h,floor}=CAMP_LEDGE_SEAL;
        expect([e.x,e.y,e.w,e.h,e.side,e.need],label).toEqual([x,y,1,h,'right','ab:double']);
        for(let i=y;i<y+h;i++)expect(map.get(x,i),label).toBe(T.BREAK);
        expect(map.get(x+1,floor),label).toBe(T.SOLID);
        continue;
      }
      if(e.type==='fannAirBubbles'){
        // Only the exact submerged chimney is a suspended emitter: a long
        // air gap or a blocked mouth here would give a false water cue.
        const sump=isAuthoredFannSump(room);
        expect(sump||isAuthoredFannAir(room),label).toBe(true);
        const [x,y]=sump?FANN_SUMP_LAYOUT.bubbles:[FANN_AIR_EMITTER.x,FANN_AIR_EMITTER.y];
        expect([e.x,e.y],label).toEqual([x,y]);
        if(sump){
          const [cx,cy,cw,ch]=FANN_SUMP_LAYOUT.current;
          expect(ents.filter(a=>a.type==='fannAirBubbles'),label).toHaveLength(1);
          expect(ents.filter(a=>a.type==='current'&&a.x===cx&&a.y===cy&&a.w===cw&&a.h===ch&&a.readable===true),label).toHaveLength(1);
          expect(x>=cx&&x<cx+cw&&y>=cy&&y<cy+ch,label).toBe(true);
        }
        expect([map.get(x,y-3),map.get(x,y-2),map.get(x,y-1),map.get(x,y)],label)
          .toEqual([T.EMPTY,T.WATER,T.WATER,T.WATER]);
        continue;
      }
      if (regions.has(e.type)) continue;
      if(isAuthoredBatHall(room)&&e.type==='enemy'&&e.kind==='bat'&&e.hallRoost===true) {
        expect(BAT_HALL_LAYOUT.roosts.some(([x,y])=>e.x===x&&e.y===y),label).toBe(true);
        expect([map.get(e.x,e.y-1),map.get(e.x,e.y),map.get(e.x,e.y+1)],label).toEqual([T.SOLID,T.EMPTY,T.EMPTY]);
        continue;
      }
      if (isAuthoredBatHall(room)&&e.type==='coins'&&e.key===BAT_PURSE) {
        const {x,y}=BAT_HALL_LAYOUT.purse;
        expect([e.x,e.y,e.purse,e.amount,e.key],label).toEqual([x,y,true,5,'coins:k_bats:12,11']);
        expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)],label).toEqual([T.FAKE,T.FAKE,T.SOLID]);
        expect(ents.some(r=>r.type==='secret'),label).toBe(false);
        continue;
      }
      if (isAuthoredPool(room) && e.type==='heart' && e.key===POOL_HEART_KEY) {
        const {x,y}=POOL_HEART;
        expect([e.x,e.y,e.concealed,e.key],label).toEqual([x,y,true,'heart:k_pool:27,9']);
        expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)],label).toEqual([T.FAKE,T.FAKE,T.SOLID]);
        expect(ents.some(r=>r.type==='secret'),label).toBe(false);
        continue;
      }
      if (isAuthoredDrip(room) && e.type==='caveBrace' && e.span===true) {
        const span=DRIP_BRACE.deck;
        expect([e.authored,e.x,e.y,span.width],label).toEqual([true,57,12,3]);
        for (let x=span.x;x<span.x+span.width;x++)
          expect([map.get(x,span.y-1),map.get(x,span.y),map.get(x,span.y+1)],label).toEqual([T.EMPTY,T.EMPTY,T.EMPTY]);
        for (const shoulder of [span.x-1,span.x+span.width])
          expect([map.get(shoulder,span.y),map.get(shoulder,span.y+1)],label).toEqual([T.SOLID,T.SOLID]);
        continue;
      }
      if (isAuthoredDrip(room) && e.type==='coins' && e.key===DRIP_PURSE) {
        const {x,y}=DRIP_CACHE;
        expect([e.x,e.y,e.purse,e.amount,e.key],label).toEqual([x,y,true,5,'coins:k_drip:15,8']);
        expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)],label).toEqual([T.FAKE,T.FAKE,T.SOLID]);
        expect(ents.some(r=>r.type==='secret'),label).toBe(false);
        continue;
      }
      if(isAuthoredTugaiHeart(room)&&e.type==='boss'&&e.boss==='albasty'){
        const [x,y]=TUGAI_HEART_LAYOUT.boss;
        expect([e.x,e.y],label).toEqual([x,y]);
        // Albasty actually hovers, unlike the grounded Boar. Verify her
        // clear launch volume and the native protected pool right below.
        for(let j=y-2;j<=y+2;j++)expect(map.get(x,j),label).toBe(T.EMPTY);
        expect([map.get(x,14),map.get(x,15),map.get(x,16)],label).toEqual([T.ONEWAY,T.WATER,T.SOLID]);
        continue;
      }
      if(isAuthoredTugaiHeart(room)&&(e.type==='coins'||e.type==='vessel')){
        const [x,y]=e.type==='coins'?TUGAI_HEART_LAYOUT.coins:TUGAI_HEART_LAYOUT.vessel;
        expect([e.x,e.y,e.key,e.concealed],label).toEqual([x,y,e.type==='coins'?TUGAI_HEART_COINS:TUGAI_HEART_VESSEL,true]);
        expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)],label).toEqual([T.FAKE,T.FAKE,T.SOLID]);
        expect(ents.filter(o=>o.type===e.type),label).toHaveLength(1);
        if(e.type==='coins')expect([e.purse,e.amount],label).toEqual([true,5]);
        continue;
      }
      if(isAuthoredTugaiOxbow(room)&&['coins','secret','vessel'].includes(e.type)){
        if(e.type==='coins'){
          const [x,y]=TUGAI_OXBOW_LAYOUT.purse;
          expect([e.x,e.y,e.key,e.amount,e.purse,e.concealed],label).toEqual([x,y,TUGAI_OXBOW_COINS,40,true,true]);
          expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)],label).toEqual([T.FAKE,T.FAKE,T.SOLID]);
        }else if(e.type==='vessel'){
          const [x,y]=TUGAI_OXBOW_LAYOUT.vessel;
          expect([e.x,e.y,e.key,e.concealed],label).toEqual([x,y,TUGAI_OXBOW_VESSEL,true]);
          expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)],label).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
        }else{
          const [l,t,r,b]=TUGAI_OXBOW_LAYOUT.blind;
          expect([e.x,e.y,e.w,e.h,e.key,e.concealSense],label).toEqual([l,t,r-l+1,b-t+1,TUGAI_OXBOW_SECRET,true]);
          for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)expect(map.get(x,y),label).toBe(T.FAKE);
        }
        expect(ents.filter(o=>o.type===e.type),label).toHaveLength(1);
        continue;
      }
      if (isAuthoredTugaiDen(room) && e.type==='heart' && e.key===TUGAI_DEN_HEART) {
        // Same geometric rule as other deliberate pockets: two masked body
        // tiles above genuine stone, with exactly one upgraded legacy shard.
        const [x,y]=TUGAI_DEN_LAYOUT.heart;
        expect([e.x,e.y,e.concealed,e.key],label).toEqual([x,y,true,'heart:t_den:3,14']);
        expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)],label).toEqual([T.FAKE,T.FAKE,T.SOLID]);
        expect(ents.filter(r=>r.type==='heart'),label).toHaveLength(1);
        expect(ents.some(r=>r.type==='secret'),label).toBe(false);
        continue;
      }
      if (isAuthoredTugaiSwamp(room) && e.type==='heart') {
        const [x,y]=TUGAI_SWAMP_LAYOUT.heart;
        expect([e.key,e.x,e.y,e.concealed],label).toEqual([TUGAI_SWAMP_HEART,x,y,true]);
        expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)],label)
          .toEqual([T.FAKE,T.FAKE,T.SOLID]);
        expect(ents.filter(r=>r.type==='heart'),label).toHaveLength(1);
        expect(ents.some(r=>r.type==='secret'),label).toBe(false);
        continue;
      }
      if(isAuthoredAshtFold(room)&&e.type==='heart'){
        expect([e.key,e.x,e.y,e.concealed],label).toEqual([ASHT_FOLD_HEART,...ASHT_FOLD_LAYOUT.heart,true]);
        expect([map.get(e.x,e.y-1),map.get(e.x,e.y),map.get(e.x,e.y+1)],label).toEqual([T.FAKE,T.FAKE,T.SOLID]);
        continue;
      }
      if (isAuthoredTugaiPoplars(room) && e.type==='coins') {
        const purse = TUGAI_POPLAR_PURSES.find(p => p.key===e.key);
        expect(purse, label).toBeDefined();
        expect([e.x,e.y,e.amount,e.purse,e.concealed], label).toEqual([purse?.x,purse?.y,5,true,true]);
        expect([map.get(e.x,e.y-1),map.get(e.x,e.y),map.get(e.x,e.y+1)],label)
          .toEqual([T.FAKE,T.FAKE,T.SOLID]);
        expect(ents.some(r=>r.type==='secret'),label).toBe(false);
        continue;
      }
      if(isAuthoredPamirTrack10(room)&&e.type==='pamirTrackSnow'){
        // A native downward strike has to hit the ice-mounted facet.
        // Its single actor is not a generic exemption for solid tiles.
        const [l,r,f]=PAMIR_TRACK10_LAYOUT.facet;
        expect([e.x,e.y,e.w],label).toEqual([l,f,r-l+1]);
        expect(ents.filter(o=>o.type===e.type),label).toHaveLength(1);
        for(let x=l;x<=r;x++)expect([map.get(x,f-2),map.get(x,f-1),map.get(x,f)],label)
          .toEqual([T.EMPTY,T.EMPTY,T.ICE]);
        const [sx,sy]=PAMIR_TRACK10_LAYOUT.control,[rx,ry]=PAMIR_TRACK10_LAYOUT.rope;
        for(const [x,y] of [[sx,sy],[rx,ry]] as const)
          expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)],label).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
        continue;
      }
      if(isAuthoredPamirTrack09(room)&&e.type==='pamirTrackLee'){
        // The actual start post stands on the real ice runway. Require
        // exact authored coordinates and grounded ice, not a loose
        // exemption for all objects on solid or slippery tiles.
        const [x,y]=PAMIR_TRACK09_LAYOUT.control;
        expect([e.x,e.y],label).toEqual([x,y]);
        expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)],label)
          .toEqual([T.EMPTY,T.EMPTY,T.ICE]);
        expect(ents.filter(o=>o.type===e.type),label).toHaveLength(1);
        const [l,r,f]=PAMIR_TRACK09_LAYOUT.ice;
        for(let u=l;u<=r;u++)expect(map.get(u,f),label).toBe(T.ICE);
        continue;
      }
      if(isAuthoredPamirTrack07(room)&&e.type==='pamirTrackContinuous'){
        // Continuous-series strike collider is physically mounted on the
        // actual narrow wall/facet, not in a free-standing actor tile.
        const [l,r,f]=PAMIR_TRACK07_LAYOUT.facet;
        expect([e.x,e.y,e.w],label).toEqual([l,f,r-l+1]);
        expect(ents.filter(o=>o.type===e.type),label).toHaveLength(1);
        for(let x=l;x<=r;x++){
          expect([map.get(x,f-2),map.get(x,f-1),map.get(x,f),map.get(x,f+1)],label)
            .toEqual([T.EMPTY,T.EMPTY,T.ICE,T.SOLID]);
        }
        continue;
      }
      if(isAuthoredPamirTrack05(room)&&e.type==='pamirTrackIceRebound'){
        // Native strike target is a thin collider mounted on the actual ice,
        // not a free-standing object. Require the exact ice face, clear
        // approach volume, and stone substrate; no broad solid-tile exemption.
        const [l,r,f]=PAMIR_TRACK05_LAYOUT.facet;
        expect([e.x,e.y,e.w],label).toEqual([l,f,r-l+1]);
        expect(ents.filter(o=>o.type===e.type),label).toHaveLength(1);
        for(let x=l;x<=r;x++){
          expect([map.get(x,f-2),map.get(x,f-1),map.get(x,f),map.get(x,f+1)],label)
            .toEqual([T.EMPTY,T.EMPTY,T.ICE,T.SOLID]);
        }
        continue;
      }
      if(isAuthoredRuinsWell(room)&&e.type==='seal'){
        expect([e.x,e.y,e.w,e.h,e.side],label).toEqual([28,13,1,2,'right']);
        expect([map.get(28,13),map.get(28,14),map.get(28,15)],label).toEqual([T.BREAK,T.BREAK,T.SOLID]);
        continue;
      }
      if(isAuthoredHisorTower(room)&&e.type==='seal'){
        // Native plate occupies its own breakable tiles, not a free-standing sprite.
        expect([e.x,e.y,e.w,e.h,e.side],label).toEqual([3,26,1,2,'right']);
        expect([map.get(3,26),map.get(3,27),map.get(3,28)],label).toEqual([T.BREAK,T.BREAK,T.SOLID]);
        continue;
      }
      // Метки ремонта — рисунок на стене укрытия, упирается в потолок ниши (stone-shelter-layout).
      const repairMarks=room.id==='p_shelter'&&e.type==='shelterRibbons'&&e.part==='repair-marks'&&e.x===SHELTER_REPAIR_NOOK.art[0]&&e.y===SHELTER_REPAIR_NOOK.art[1];
      // Жалюзи разгрузки в жёлобе свисают с настоящего потолка (gully-relief-draft).
      const ceilingVent=e.type==='gullyReliefVent';
      if(ceilingVent)expect(map.get(e.x,e.y-1),label).toBe(T.SOLID);
      for (const y of repairMarks||ceilingVent?[e.y]:[e.y - 1, e.y]) {
        const tile = map.get(e.x, y);
        expect(isSolid(tile), label).toBe(false);
        if (tile === T.FAKE) {
          // Preserve upgrades and purses intentionally concealed in masonry.
          // Reed Sea keeps the exact inherited purse out of the map legend:
          // the true fake cover is its proof, not a synthetic SecretZone.
          const [reedX,reedY]=REED_SEA_LAYOUT.purse;
          const reedPurse=isAuthoredReedSea(room)&&e.type==='coins'&&e.purse===true&&e.key===REED_SEA_PURSE&&
            e.x===reedX&&e.y===reedY&&map.get(reedX,reedY-1)===T.FAKE&&map.get(reedX,reedY)===T.FAKE;
          const [millX,millY]=MILL_STORE_LAYOUT.purse;
          const millPurse=isAuthoredMillStore(room)&&e.type==='coins'&&e.purse===true&&e.key===MILL_STORE_PURSE&&
            e.x===millX&&e.y===millY&&map.get(millX,millY-1)===T.FAKE&&map.get(millX,millY)===T.FAKE;
          const [shaftX,shaftY]=MILL_COUNTERWEIGHT_LAYOUT.purse;
          const shaftPurse=isAuthoredMillCounterweight(room)&&e.type==='coins'&&e.purse===true&&e.key===MILL_COUNTERWEIGHT_PURSE&&
            e.x===shaftX&&e.y===shaftY&&map.get(shaftX,shaftY-1)===T.FAKE&&map.get(shaftX,shaftY)===T.FAKE;
          const [pastureX,pastureY]=ASHT_PASTURE_LAYOUT.purse;
          // This inherited purse is not a separate SecretZone; hiding it from the
          // map is intentional. Require the exact body cover and a grounded pocket.
          const pasturePurse=isAuthoredAshtPasture(room)&&e.type==='coins'&&e.purse===true&&e.concealed===true&&
            e.key===ASHT_PASTURE_PURSE&&e.amount===5&&e.x===pastureX&&e.y===pastureY&&
            map.get(e.x,e.y-1)===T.FAKE&&map.get(e.x,e.y)===T.FAKE&&map.get(e.x,e.y+1)===T.SOLID;
          const [saltX,saltY]=ASHT_SALT_LAYOUT.purse;
          const saltPurse=isAuthoredAshtSalt(room)&&e.type==='coins'&&e.purse===true&&e.concealed===true&&
            e.key===ASHT_SALT_PURSE&&e.amount===5&&e.x===saltX&&e.y===saltY&&
            map.get(e.x,e.y-1)===T.FAKE&&map.get(e.x,e.y)===T.FAKE&&map.get(e.x,e.y+1)===T.SOLID;
          const orchardPurse=isAuthoredAshtOrchard(room)&&e.type==='coins'&&e.purse===true&&e.concealed===true&&e.amount===5&&
            ASHT_ORCHARD_PURSES.some(c=>c.key===e.key&&c.x===e.x&&c.y===e.y)&&
            map.get(e.x,e.y-1)===T.FAKE&&map.get(e.x,e.y)===T.FAKE&&map.get(e.x,e.y+1)===T.SOLID;
          const [hallX,hallY]=UNDER_HALL_LAYOUT.purse;
          const hallPurse=isAuthoredUnderHall(room)&&e.type==='coins'&&e.purse===true&&e.concealed===true&&e.amount===15&&
            e.key===UNDER_HALL_PURSE&&e.x===hallX&&e.y===hallY&&
            map.get(e.x,e.y-1)===T.FAKE&&map.get(e.x,e.y)===T.FAKE&&map.get(e.x,e.y+1)===T.SOLID;
          // Письмо в погребе деревни скрыто ложным камнем намеренно (expedition-rafik-letters-placement).
          const cellarLetter=room.id==='l_village'&&e.type==='qitem'&&e.id==='let_sogdian'&&e.concealed===true&&e.x===7&&e.y===26;
          // Кошелёк и надпись отдыха каменщиков в Колонном зале тоже лежат за ложной кладкой (masonsRest).
          const masonsRest=hasMasonsRest(room)&&e.y===30&&(e.type==='coins'&&e.purse===true&&e.key===HALL_MASONS_PURSE&&e.x===167||e.type==='sign'&&e.wall===true&&e.x===165);
          // Старый счёт у стригалей: кошелёк и зарубки за ломкой стенкой.
          const shearsTally=hasShearsTally(room)&&(e.type==='coins'&&e.key===SHEARS_TALLY.key&&e.x===SHEARS_TALLY.purse[0]&&e.y===SHEARS_TALLY.purse[1]||
            e.type==='sign'&&e.shearsTallyInside===true&&e.x===SHEARS_TALLY.note[0]&&e.y===SHEARS_TALLY.note[1]);
          expect(shearsTally||masonsRest||cellarLetter||reedPurse||millPurse||shaftPurse||pasturePurse||saltPurse||orchardPurse||hallPurse||ents.some(s => s.type === 'secret' && e.x >= s.x &&
            e.x < s.x + Number(s.w) && y >= s.y && y < s.y + Number(s.h)), label).toBe(true);
        }
      }
      if (e.type === 'cliffStep' && e.manual === true) {
        expect(map.get(e.x + 5, e.y), label).toBe(T.SOLID);
        continue;
      }
      if(isAuthoredMillDrive(room)&&e.type==='millDrive'&&e.authoredDrive===true){
        expect([e.x,e.y],label).toEqual(MILL_DRIVE_LAYOUT.mechanism);
        expect(map.get(e.x,e.y-2),label).toBe(T.SOLID); // backdrop support above the mill axle
        continue;
      }
      if (e.type === 'floodMachinery' && (
        isAuthoredPierCaissons(room) && e.flag === CAISSON_LATCH ||
        isAuthoredPierSpillway(room) && e.flag === SPILLWAY_LATCH
      )) {
        // The mechanism is four tiles tall and takes its load on the sump floor.
        for (let x=e.x;x<e.x+4;x++) {
          for (let y=e.y;y<e.y+4;y++) expect(map.get(x,y),label).toBe(T.WATER);
          expect(map.get(x,e.y+4),label).toBe(T.SOLID);
        }
        continue;
      }
      if (isAuthoredHomeStairs(room)&&e.type==='floodedHome'&&e.part==='rubbing') {
        const {rubbing,raft}=STAIRS_LAYOUT;
        expect([e.x,e.y,rubbing.y+1],label).toEqual([rubbing.x,rubbing.y,raft.top]);
        expect(map.get(e.x,raft.top),label).toBe(T.EMPTY);
        expect(ents.some(r=>r.type==='homeRaft'&&r.x===raft.x&&r.y===raft.bottom),label).toBe(true);
        continue;
      }
      if (isAuthoredTugaiCamp(room) && e.type==='sign' && e.wall===true && e.x===65 && e.y===25) {
        // This inscription is engraved on the face of the new descent board,
        // not a post standing on the tile below it.
        expect([map.get(65,24),map.get(65,25),map.get(65,26)],label)
          .toEqual([T.EMPTY,T.ONEWAY,T.EMPTY]);
        const [lo,hi,base]=TUGAI_CAMP_LAYOUT.swamp;
        for (let x=lo;x<=hi;x++) expect(map.get(x,base),label).toBe(T.EMPTY);
        continue;
      }
      if(isAuthoredPamirCamp(room)&&e.type==='sign'&&e.wall===true){
        // Check the actual mounting point and reading perch of inscriptions,
        // rather than demanding a signpost at floor level for wall writing.
        if(e.x===56&&e.y===26){
          expect([map.get(56,27),map.get(56,28)],label).toEqual([T.EMPTY,T.SOLID]);
          continue;
        }
        if(e.x===17&&e.y===4){
          expect([map.get(16,5),map.get(18,4),map.get(20,4)],label)
            .toEqual([T.ONEWAY,T.EMPTY,T.SOLID]);
          continue;
        }
      }
      if(e.type==='retakeTrace'){
        // The trace is a moving non-solid reflection over the real gap, not
        // a grounded object. Its exact mounted net and both banks are required.
        expect(isAuthoredRetake(room)&&room.secret,label).toBe(true);
        expect([e.x,e.y],label).toEqual(RETAKE_LAYOUT.trace);
        const [left,right,net]=RETAKE_LAYOUT.gap;
        expect([map.get(left-1,e.y+1),map.get(right+1,e.y+1)],label).toEqual([T.SOLID,T.SOLID]);
        for(let x=left;x<=right;x++){
          for(let y=e.y-1;y<net;y++)expect(map.get(x,y),label).toBe(T.EMPTY);
          expect([map.get(x,net),map.get(x,RETAKE_LAYOUT.gapFloor)],label).toEqual([T.ONEWAY,T.SOLID]);
        }
        continue;
      }
      if(e.type==='fannPipeTrial'){
        // The percussion head hangs from the true solid roof, not from a
        // floor; the landing bracket and water below are literal geometry.
        const [sx,sy,w]=FANN_PIPE_LAYOUT.strike,[l,r,f]=FANN_PIPE_LAYOUT.high;
        expect(isAuthoredFannPipe(room),label).toBe(true);
        expect([e.x,e.y,e.w],label).toEqual([sx,sy,w]);
        expect(ents.filter(q=>q.type==='fannPipeTrial'),label).toHaveLength(1);
        for(let x=sx;x<sx+w;x++){
          expect(map.get(x,18),label).toBe(T.SOLID);
          for(let y=19;y<=sy+1;y++)expect(map.get(x,y),label).toBe(T.EMPTY);
          expect(map.get(x,FANN_PIPE_LAYOUT.water[1]),label).toBe(T.WATER);
        }
        for(let x=l;x<=r;x++){
          expect(map.get(x,f-1),label).toBe(T.EMPTY);
          expect(map.get(x,f),label).toBe(T.ONEWAY);
        }
        expect(map.get(r+1,f),label).toBe(T.SOLID);
        continue;
      }
      // Записка в нише отдыха приколота к стене на высоте глаз (expedition-daylight-rest).
      const restNote=room.id==='r_sogd_daylight'&&e.type==='sign'&&e.wall===true&&e.x===DAYLIGHT_REST.note[0]&&e.y===DAYLIGHT_REST.note[1];
      if (!restNote&&!repairMarks&&!ceilingVent&&!suspended.has(e.type))
        expect([T.SOLID, T.ONEWAY], label).toContain(map.get(e.x, e.y + 1));
    }
  }
});

test('Expedition manual decorations attach to an exposed floor or ceiling', () => {
  for (const room of EXPEDITION) {
    const { map } = parseRoom(room);
    for (const d of room.decorations ?? []) {
      const label = `${room.id}: ${d.kind} (${d.x},${d.y})`;
      const hanging = ['vines', 'stalactite'].includes(d.kind);
      expect([T.SOLID, T.ONEWAY], label).toContain(map.get(d.x, d.y));
      expect(map.get(d.x, d.y + (hanging ? 1 : -1)), label).toBe(T.EMPTY);
    }
  }
});

test('Waterfall props stay on the dry banks above the pool', () => {
  expect(EXPEDITION.find(r => r.id === 'v_spray')!.decorations).toEqual(expect.arrayContaining([
    { kind: 'rock', x: 8, y: 28 }, { kind: 'cairn', x: 54, y: 28 },
  ]));
  expect(EXPEDITION.find(r => r.id === 'v_falls')!.decorations)
    .toContainEqual({ kind: 'rock', x: 36, y: 65 });
});

test('Lake water is contained and inspection hatches have solid mounts', () => {
  for (const r of EXPEDITION.filter(room => room.zone === 'lake')) {
    // Closet is a shallow shore joined to a real submerged gallery, not
    // a leaking water tile. Prove its entire wet footprint and all other
    // containing borders before permitting only the six dry shore tiles.
    const closet=isAuthoredAshtCloset(r);
    const [pl,pt,pr,pb]=CLOSET.pool,[rl,rt,rr,rb]=CLOSET.poolRoof;
    if(closet){
      expect(r.secret).toBe(true);
      expect([pl,pt,pr,pb,rl,rt,rr,rb]).toEqual([18,26,40,30,23,25,40,25]);
      const wet=r.rows.flatMap((row,y)=>Array.from(row,(ch,x)=>ch==='~'?[x,y]:null).filter(v=>v!==null));
      const expected=Array.from({length:rr-rl+1},(_,i)=>[rl+i,rt])
        .concat(Array.from({length:pb-pt+1},(_,i)=>Array.from({length:pr-pl+1},(_,j)=>[pl+j,pt+i])).flat());
      expect(wet,'Closet exact water tiles').toEqual(expected);
      expect(r.rows[rt-1]?.slice(rl,rr+1)).toBe('#'.repeat(rr-rl+1));
      expect(r.rows[rt]?.[rl-1]).toBe('#');
      for(let y=pt;y<=pb;y++)expect(r.rows[y]?.[pl-1]).toBe('#');
      expect(r.rows[pb+1]?.slice(pl,pr+3)).toBe('#'.repeat(pr-pl+3));
      // Real dry shore a full two tiles wide, with hard floor below;
      // the other end is a head-clear trapped air bell under the chest.
      for(let y=rt;y<=pb;y++)expect(r.rows[y]?.slice(pr+1,pr+3)).toBe('..');
      const [al,at,ar,ab]=CLOSET.bell;
      expect([al,at,ar,ab]).toEqual([18,22,21,25]);
      expect(r.rows[at-1]?.slice(al,ar+1)).toBe('#'.repeat(ar-al+1));
      for(let y=at;y<=ab;y++){
        expect(r.rows[y]?.slice(al,ar+1)).toBe('.'.repeat(ar-al+1));
        expect([r.rows[y]?.[al-1],r.rows[y]?.[ar+1]]).toEqual(['#','#']);
      }
      expect(r.rows[ab+1]?.slice(al,ar+1)).toBe('~'.repeat(ar-al+1));
      expect(r.ents?.filter(e=>e.type==='ashtClosetTrial').map(e=>[e.x,e.y])).toEqual([CLOSET.hinge]);
      for(const [x,y] of [CLOSET.hinge,CLOSET.chest])
        expect([r.rows[y-1]?.[x],r.rows[y]?.[x],r.rows[y+1]?.[x]]).toEqual(['.','.','#']);
    }
    const closetShore=(x:number,y:number)=>closet&&x===pr+1&&y>=rt&&y<=pb;
    for (const [y,row] of r.rows.entries()) for (const pool of row.matchAll(/~+/g)) {
      const start = pool.index, end = start + pool[0].length;
      // A mapped air refuge is deliberately dry below the water in 162. Only
      // its four-tile inlet, with a mounted real shutter and three solid treads,
      // may contact the wet tiles; every other water edge remains contained.
      const [l,h,edge]=LINE_LAYOUT.home.home,C=LINE_LAYOUT.homeCollar;
      const mounted=isAuthoredHomeStairs(r)&&r.ents?.some(e=>
        e.type==='gate'&&e.flag===LINE_HOME_GATE&&e.x===l&&e.y===edge&&e.w===h-l+1&&e.h===1)&&
        C.treads.every(f=>r.rows[f]?.slice(l,h+1)==='='.repeat(h-l+1));
      const dryRefuge=(x:number,t:number)=>mounted&&x>=l&&x<=h&&t>=C.top&&t<C.treads[0]&&r.rows[t]?.slice(l,h+1)==='.'.repeat(h-l+1);
      // The new authored shoulder deliberately meets the old upper pool
      // at its raised dry lip. Require the exact supported lip/two wet rows
      // and actual mounted doorway/hook; never waive below-water checks.
      const [dx,dt,db]=LAKE_DOOR_LAYOUT.stairs,[dl,dr,df]=LAKE_DOOR_LAYOUT.stairsLip;
      const [wl,wr,wt,wb]=LAKE_DOOR_LAYOUT.stairsWet;
      const mountedShoulder=isAuthoredHomeStairs(r)&&lakeDoorHookMounted(r)&&
        r.ents?.some(e=>e.type==='gate'&&e.flag===LAKE_DOOR_GATE&&e.x===dx&&e.y===dt&&e.w===1&&e.h===db-dt+1)&&
        r.rows[df]?.slice(dl,dr+1)==='#'.repeat(dr-dl+1)&&
        [wt,wt+1].every(t=>r.rows[t]?.slice(dl,wr+1)==='.'.repeat(dr-dl+1)+'~'.repeat(wr-wl+1))&&
        Array.from({length:wb-wt+1},(_,i)=>wt+i).every(t=>r.rows[t]?.slice(wl,wr+1)==='~'.repeat(wr-wl+1));
      const shoulder=(x:number,t:number)=>mountedShoulder&&x===dr&&t>=wt&&t<df;
      for(const x of [start-1,end])if(!dryRefuge(x,y)&&!shoulder(x,y)&&!closetShore(x,y))expect(row[x],r.id).not.toBe('.');
      for(let x=start;x<end;x++)if(!dryRefuge(x,y+1))expect(r.rows[y+1]?.[x],r.id).not.toBe('.');
      // Standalone wading pools have stone beds. Deep channels can meet
      // another pool or continue through an atlas seam.
      if (r.rows[y-1]?.slice(start,end).includes('~') || r.rows[y+1]?.slice(start,end).includes('~')) continue;
      expect([row[start-1],row[end]],r.id).toEqual(['#','#']);
      expect(r.rows[y+1].slice(start,end),r.id).toBe('#'.repeat(end-start));
    }
    for (const e of r.ents ?? []) if (e.type === 'gate' && Number(e.w)>1)
      expect([r.rows[e.y][e.x-1],r.rows[e.y][e.x+Number(e.w)]],r.id).toEqual(['#','#']);
  }
});

test('Gates occupy clear openings and vertical grilles span rock to rock', () => {
  for (const r of EXPEDITION) for (const e of r.ents ?? []) {
    if (e.type !== 'gate') continue;
    const h = Number(e.h ?? 1), w = Number(e.w ?? 1);
    const label = r.id + ' ' + e.flag;
    for (let y = e.y; y < e.y+h; y++)
      expect(r.rows[y].slice(e.x,e.x+w), label).not.toContain('#');
    if (h > 1) {
      expect(r.rows[e.y-1][e.x],label).toBe('#');
      const fold=ASHT_FOLD_LAYOUT, collar=fold.woolCollar;
      const foldJamb=isAuthoredAshtFold(r)&&e.flag==='all:boss:khurshed'&&e.style==='stone'&&
        collar.jambs.some(([x,y,jw,jh])=>e.x===x&&e.y===y&&w===jw&&h===jh);
      if(foldJamb){
        const [left,right,hatch]=fold.wool, [cl,cr,cap]=collar.cap, [dl,dr,deck]=collar.deck;
        expect(r.ents?.filter(g=>g.type==='gate'&&g.flag===WOOL_FOLD_GATE).map(g=>[g.x,g.y,g.w,g.h]),label)
          .toEqual([[left,hatch,right-left+1,1]]);
        expect(r.rows[cap].slice(cl,cr+1),label).toBe('#'.repeat(cr-cl+1));
        expect(r.rows[deck].slice(dl,dr+1),label).toBe('='.repeat(dr-dl+1));
        // The victor-only internal cheeks terminate immediately above the
        // water gate's actual shaft; neither side of that shaft is excavated.
        expect(e.y+h,label).toBe(hatch-1);
        for(const y of [hatch-1,hatch]){
          expect(r.rows[y].slice(left-1,right+2),label).toBe('#....#');
        }
        const [fl,ft,fr,fb]=fold.blind;
        for(let y=ft;y<=fb;y++)expect(r.rows[y].slice(fl,fr+1),label).toBe('?'.repeat(fr-fl+1));
      } else expect(r.rows[e.y+h][e.x],label).toBe('#');
    }
  }
});

test('Diving rooms have no sealed voids apart from the pump-operated bilge', () => {
  for (const room of EXPEDITION.filter(r => r.zone === 'lake' && r.rows.some(row => row.includes('~')))) {
    const width = room.rows[0].length;
    const open = new Set<number>();
    for (const [y,row] of room.rows.entries()) for (let x=0;x<width;x++) {
      if (row[x] === '#') continue;
      if (room.id === 'l_wreck' && x >= 8 && x <= 12 && y >= 13 && y <= 16) continue;
      open.add(y * width + x);
    }
    const queue = [Math.min(...open)];
    for (const k of queue) {
      if (!open.delete(k)) continue;
      queue.push(k-width,k+width);
      if (k%width) queue.push(k-1);
      if (k%width < width-1) queue.push(k+1);
    }
    expect([...open].slice(0,3).map(k=>[k%width,Math.floor(k/width)]), room.id).toEqual([]);
  }
});
