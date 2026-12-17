/** Width and positions in tiles. The streams pass behind the ledges.
 * Only the plunge pools at their feet touch the playable plane. */
export const fallsLayout: Record<string, {
  surface: number;
  pools: [left: number, right: number][];
  streams: [center: number, width: number][];
}> = {
  v_falls: { surface: 65, pools: [[38, 50]], streams: [[44, 9]] },
  v_spray: { surface: 31, pools: [[15, 35], [47, 52]], streams: [[33, 5], [51, 3]] },
};
