import { sound } from '../audio/sound';
import { TILE } from '../config';
import { T } from '../engine/tilemap';
import { SHARIF_BOOT,sharifBootProof,sharifBootStepWords } from '../story/expedition-sharif-boot';
import { expedition,atlas } from '../world/expedition-mode';
import { SHARIF_ARCH_LAYOUT,isAuthoredSharifArch } from '../world/sharif-arch-route';
import type { Play } from './play';

/** Called only from the native Player step event, after its actual body movement. */
export function sharifArchStep(p: Play,x: number,y: number,pitch: number): boolean {
  if (!expedition || atlas || p.rush || !isAuthoredSharifArch(p.def)) return false;
  const [left,right,floor]=SHARIF_ARCH_LAYOUT.board;
  const {player:pl,map}=p, {body}=pl;
  if (pl.state!=='normal'||!pl.onGround||pl.inWater||pl.wading||Math.abs(body.vx)<=1||
      x!==pl.cx||y!==pl.bottom||y!==floor*TILE||
      body.x<left*TILE||body.x+body.w>right*TILE||
      !body.onGround(map)) return false;
  // Both sides of the foot contact must be the native dry boards. The masonry
  // lip, lower catch and merely touching the side do not count as a boot test.
  for (let tx=Math.floor(body.x/TILE);tx<=Math.floor((body.x+body.w-1)/TILE);tx++) {
    if (map.get(tx,floor)!==T.ONEWAY) return false;
  }
  const {flags}=p.save,repaired=sharifBootProof(flags[SHARIF_BOOT.fixed]);
  sound.sfx('step',pitch*(repaired?0.86:1.12),0.38);
  if (!repaired) sound.sfx('clink',pitch*0.78,0.22);
  const receipt=repaired?SHARIF_BOOT.tested:SHARIF_BOOT.heard;
  if (!sharifBootProof(flags[receipt])) {
    flags[receipt]=1;
    p.toastMsg(sharifBootStepWords(repaired),'#e6c49b');
    p.autosave();
  }
  return true;
}
