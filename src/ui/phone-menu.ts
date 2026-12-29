/** Physical phone viewport in CSS pixels, independent of DPR, render quality and orientation.
 * The media query remains live on rotation. No zoom or change to the game camera. */
let query: MediaQueryList | undefined;
export function phoneUI(): boolean {
  if (typeof matchMedia !== 'function') return false;
  return (query ??= matchMedia('(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 600px)')).matches;
}

/** A single ceremonial primary action under the original logo, with a compact
 * secondary grid. Flat menu indices still drive keyboard and touch selection. */
export function phoneTitleBox(count: number, i: number) {
  if(i===0) return {x:146,y:91,w:188,h:32};
  const cols = count>13 ? 4 : 3;
  const gap=5, w = Math.floor((432-gap*(cols-1))/cols);
  const rows = Math.ceil((count-1)/cols), step=Math.min(29,Math.floor(112/Math.max(1,rows)));
  const row=Math.floor((i-1)/cols), col=(i-1)%cols;
  const cells=Math.min(cols,count-1-row*cols), start=(480-(cells*w+(cells-1)*gap))/2;
  return {x:start+col*(w+gap),y:135+row*step,w,h:step};
}

/** Two columns avoid shrinking sound, display and touch options into 14px rows.
 * The original flat order is retained for keyboard, pad and queued touch steps. */
export function phoneOptionBox(count: number, index: number) {
  const cols = count > 8 ? 2 : 1;
  const rows = Math.ceil(count / cols);
  const step = Math.min(36, Math.floor(216 / Math.max(1, rows)));
  const w = cols === 2 ? 208 : 344;
  return {
    x: cols === 2 ? 24 + Math.floor(index / rows) * 224 : 68,
    y: 25 + Math.floor((216 - step * rows) / 2) + index % rows * step,
    w, h: step,
  };
}
