import type { SaveData } from '../game/save';
import { local } from './lost-address';

export const ZUHRA_LETTER = 'let_bolo';

export function courtLetterResolved(s: SaveData): boolean {
  return (s.flags['qi:' + ZUHRA_LETTER] ?? 0) > 0 || (s.flags['talk:q_let_bolo'] ?? 0) > 0;
}

export function courtLetterToast(): string {
  return local(
    'Письмо для картографа Зухры. Печать Географического общества цела.',
    'Мактуб барои харитасоз Зуҳро. Муҳри Ҷамъияти ҷуғрофӣ солим аст.',
    'A letter for Zuhra the cartographer. The Geographical Society’s seal is intact.',
  );
}
