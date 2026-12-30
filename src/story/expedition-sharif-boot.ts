import { local } from './lost-address';

export const SHARIF_BOOT = {
  heard: 'fj_sharif_heard',
  fixed: 'fj_sharif_fixed',
  tested: 'fj_sharif_tested',
} as const;

/** Preserve genuine positive numbers and old boolean receipts, not truthy junk. */
export function sharifBootProof(value: unknown): boolean {
  return value === true || typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export function sharifBootStepWords(repaired: boolean): string {
  return repaired
    ? local('После починки каблук звучит ровнее.',
      'Пас аз таъмир садои пошна ҳамвортар шуд.', 'After the repair, the heel sounds steadier.')
    : local('Каблук стукнул. Снизу отозвалась доска.',
      'Пошна тақ зад. Аз поён тахта садо дод.', 'The heel struck. A board answered from below.');
}
