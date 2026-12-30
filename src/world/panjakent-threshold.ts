export const THRESHOLD = {
  lifted: 'r_threshold_lifted',
  witnessed: 'r_threshold_witnessed',
} as const;

export const THRESHOLD_LEGACY = ['r_hall1', 'r_shrine', 'r_court', 'r_frescoes', 'r_boss'];

/** The water route needs a real witness and a real victory, not just a raised shutter. */
export const YARD_BELL_GATE = 'all:boss:nahang,r_threshold_witnessed';
