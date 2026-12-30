import { atlas, expedition } from './expedition-mode';
import { worldProfile } from './world-selection';

// Keep the long-established pair of mode flags as the authoritative runtime API.
// The private fixture is a subdivision of non-Expedition, never a new public save.
export const isArchive169 = (): boolean => !expedition && worldProfile === 'archive169';
export const isClassic95 = (): boolean => !expedition && !isArchive169();
export const storagePrefix = (): string => atlas ? 'atlas4:' : expedition ? 'expedition4:' : isArchive169() ? 'archive169:' : '';
