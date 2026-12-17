/** Width and positions in tiles. The streams pass behind the ledges.
 * Only the shallow pools at their feet touch the playable plane. */
export const fallsLayout: Record<string, {
  surface: number;
  pools: [left: number, right: number][];
  streams: [center: number, width: number][];
}> = {
  v_falls: { surface: 64, pools: [[39, 58]], streams: [[44, 9]] },
  v_spray: { surface: 30, pools: [[10, 25], [30, 35], [49, 52]], streams: [[33, 5], [51, 3]] },
};
