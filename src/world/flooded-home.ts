export const HOME = {
  quest: 'q:flooded_home',
  kitchen: 'l_home_kitchen_seen',
  raised: 'l_home_raft_raised',
  rubbing: 'l_home_rubbing',
} as const;
export const HOME_RAFT_Y = 6;
export const HOME_RAFT_W = 5;
export const HOME_REWARD = 65;

interface HomeRoom {
  id: string; x: number; y: number; w: number; h: number; footprint?: readonly string[];
}

export function isExpeditionHomeBell(r: HomeRoom): boolean {
  return r.id === 'l_guide_bell' && r.x === -22 && r.y === -8 && r.w === 2 && r.h === 5 &&
    r.footprint?.join('/') === '11/10/10/10/10';
}

export function isExpeditionHomeKitchen(r: HomeRoom): boolean {
  return r.id === 'l_home_kitchen' && r.x === -25 && r.y === -7 && r.w === 3 && r.h === 2 &&
    r.footprint?.join('/') === '111/101';
}

export function isExpeditionHomeStairs(r: HomeRoom): boolean {
  return r.id === 'l_home_stairs' && r.x === -27 && r.y === -7 && r.w === 2 && r.h === 3 &&
    r.footprint?.join('/') === '11/01/01';
}
