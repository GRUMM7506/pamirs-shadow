/** Read-only reference query for snapshot assertions that cannot open a live
 * TravelView without resting, moving the player or writing the ordinary slot.
 * Vite preview deliberately does not serve /src/*.ts. Load the exact checked-in
 * implementation in the Playwright Node worker, never recreate its predicates.
 */
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import type {SaveData} from '../../src/game/save';

type Worldmap = typeof import('../../src/ui/worldmap');
export type PreviewTravelProof = Pick<SaveData,'visited'|'flags'|'bosses'|'abilities'|'collected'>;
let worldmap:Promise<Worldmap>|undefined;

export async function expeditionSourceWorldmap():Promise<Worldmap>{
  if(!worldmap)worldmap=(async()=>{
    // Playwright's Node ESM loader does not apply Vite's JSON transform to
    // atlas-plan.json. Bundle the exact same canonical source in memory,
    // with its own explicitly selected Expedition registry. No source edits,
    // external dependencies, browser /src requests, or temporary build files.
    if(process.env.PAMIR_WORLD&&process.env.PAMIR_WORLD!=='expedition')
      throw Error('Snapshot query requires PAMIR_WORLD=expedition');
    const bundle=await build({
      entryPoints:[fileURLToPath(new URL('../../src/ui/worldmap.ts',import.meta.url))],
      bundle:true,write:false,format:'esm',platform:'node',
      loader:{'.json':'json'},define:{'process.env.PAMIR_WORLD':'"expedition"'},
      logLevel:'silent',
    });
    if(bundle.outputFiles.length!==1||bundle.warnings.length)
      throw Error('Canonical Expedition snapshot bundle was not self-contained');
    const map=await import('data:text/javascript;base64,'+
      Buffer.from(bundle.outputFiles[0]!.contents).toString('base64')) as Worldmap;
    const infos=map.roomInfos();
    if(!infos.has('r_rest')||!infos.has('rim_river_end'))throw Error('Canonical Expedition registry missing in snapshot query');
    return map;
  })();
  return worldmap;
}

export async function expeditionSnapshotTravelIds(s:PreviewTravelProof):Promise<string[]>{
  const map=await expeditionSourceWorldmap();
  return map.travelStops(s.visited,s.flags,s.bosses,s.abilities,s.collected).map(r=>r.id);
}
