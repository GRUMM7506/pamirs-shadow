/** Фасад звука. Реализация синтезатора подключается в audio/engine.ts. */
export interface SoundApi {
  unlock(): void;
  sfx(name: string, pitch?: number, vol?: number): void;
  music(name: string | null): void;
  /** Интенсивность (0 — спокойно, 1 — бой, -1 — чайхана). */
  intensity(v: number): void;
  setVolumes(music: number, sfx: number): void;
  voice(seed: number, pitch: number): void;
  /** Где герой: зона и материал (шаги, эхо комнаты), закрытое помещение. */
  env(zone: string, material: string, indoor: boolean): void;
  /** Голова под водой: всё глуше. */
  underwater(on: boolean): void;
}

const noop: SoundApi = {
  unlock() {},
  sfx() {},
  music() {},
  intensity() {},
  setVolumes() {},
  voice() {},
  env() {},
  underwater() {},
};

export let sound: SoundApi = noop;
export function setSound(s: SoundApi): void {
  sound = s;
}
