import { expect,test } from 'vitest';
import { HISOR_GUARDIANS } from '../src/game/save';
import { HISOR_THRONE_POST_ENTS } from '../src/game/hisor-throne-ending';
import { makeHisorGate } from '../src/world/expedition-hisor-gate';
import { makeHisorSealTrial } from '../src/world/expedition-hisor-seal-test';
import { makeHisorWatchChange } from '../src/world/expedition-hisor-watch-change';
import { makeHisorWall } from '../src/world/expedition-hisor-wall';
import { makeHisorTower } from '../src/world/expedition-hisor-tower';
import { makeHisorOpenLedger } from '../src/world/expedition-hisor-ledger';
import { makeHisorHall } from '../src/world/expedition-hisor-hall';
import { makeHisorDungeon } from '../src/world/expedition-hisor-dungeon';
import { makeHisorThrone } from '../src/world/expedition-hisor-throne';
import { previewOpenings } from '../src/world/preview-passages';
import { validateWorld } from '../src/world/validator';

test('090 exact chamber scope proves the two return routes and serial Shadow, READY, hatch without automatic ending',()=>{
  for(const mode of ['complete','missing-sixth','missing-witness'] as const){
    const gate=makeHisorGate(false,true,true),trial=makeHisorSealTrial(true,true),watch=makeHisorWatchChange(true,true);
    const wall=makeHisorWall(true,true),tower=makeHisorTower(true,true,true),archive=makeHisorOpenLedger(true,true);
    const hall=makeHisorHall(true,true,true),dungeon=makeHisorDungeon(true,true);
    const throne=makeHisorThrone(true,true,HISOR_THRONE_POST_ENTS);
    // Model prior regional progress once at the test perimeter. All nine
    // Hisor rooms, the internal physical seams, the real WATCH, books, bowls,
    // stance at Shadow, Keeper contact and supported lever are unchanged.
    const earlier=mode==='missing-sixth'?HISOR_GUARDIANS.slice(0,-1):HISOR_GUARDIANS;
    gate.ents=gate.ents!.concat(earlier.map(boss=>({type:'boss',x:32,y:14,boss})),
      ['light','dash','wall','pogo','double','hook','swim'].map(ability=>({type:'shrine',x:32,y:14,ability})));
    if(mode==='missing-witness')archive.ents=archive.ents!.filter(e=>e.type!=='hisorLedger'||e.part!=='desk');
    let last=new Set<string>();
    const result=validateWorld([gate,trial,watch,wall,tower,archive,hall,dungeon,throne],{start:gate.id,final:throne.id,
      onReach:(keys,rooms)=>{
        last=new Set(keys);
        if(keys.has('flag:h_hatch'))expect(keys.has('flag:hisor_finale_ready')).toBe(true);
        if(keys.has('flag:hisor_finale_ready'))expect(keys.has('flag:boss:shadow')).toBe(true);
        if(keys.has('flag:boss:shadow')){
          expect(rooms.has(throne.id)).toBe(true);
          expect(['hisor_watch_kept','hall:open','h_ledger_witnessed',...HISOR_GUARDIANS.map(id=>'boss:'+id)].every(k=>keys.has('flag:'+k))).toBe(true);
        }
      }});
    if(mode==='complete'){
      expect(result.errors).toEqual([]);
      expect(result.reachableRooms).toBe(9);
      expect(result.order.filter(k=>/shadow|finale_ready|h_hatch/.test(k))).toEqual([
        'flag:boss:shadow (h_throne)','flag:hisor_finale_ready (h_throne)','flag:h_hatch (h_throne)',
      ]);
    } else {
      expect(last.has('flag:boss:shadow')).toBe(false);
      expect(last.has('flag:hisor_finale_ready')).toBe(false);
      expect(last.has('flag:h_hatch')).toBe(false);
    }
    expect([...last].some(k=>k.includes('ending:'))).toBe(false);
    for(const [a,b,i,j,key] of [
      [dungeon,throne,4,0,'hisor_watch_kept'],[throne,dungeon,-1,2,'hisor_watch_kept'],
      [gate,throne,0,2,'h_hatch'],[throne,gate,1,-1,'h_hatch'],
    ] as const){
      const apertures=previewOpenings(a,b,i,j);
      expect(apertures.length).toBeGreaterThan(0);
      expect(apertures.every(aperture=>aperture.gates.length===1&&aperture.gates[0]===key)).toBe(true);
    }
  }
});
