export const CRYPT = {
  room: 'r_crypt',
  count: 'crypt',
  open: 'crypt:open',
  keys: ['lamp:r_crypt:4,13', 'lamp:r_crypt:25,6'],
} as const;

export type CryptLampKey = (typeof CRYPT.keys)[number];

export function isCryptLampKey(key: string): key is CryptLampKey {
  return key === CRYPT.keys[0] || key === CRYPT.keys[1];
}

export function cryptLampCount(flags: Record<string, number>): number {
  return CRYPT.keys.filter(key => (flags[key] ?? 0) > 0).length;
}

export function cryptLampsSolved(flags: Record<string, number>): boolean {
  return (flags[CRYPT.open] ?? 0) > 0;
}
