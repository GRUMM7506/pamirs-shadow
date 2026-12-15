/** Фасад звука. Реализация синтезатора подключается в audio/engine.ts. */
export interface SoundApi {
  score?(): {tick(t:number):void;stop():void} | undefined;
  unlock(): void;
  sfx(name: string, pitch?: number, vol?: number): void;
  /**
   * Сменить запись; null — тишина. Остановка музыки боя по умолчанию — победа: трек кончается финальным
   * аккордом. quiet — просто затихнуть, без аккорда (бой бросили или начали заново, магнитофон выключили).
   */
  music(name: string | null, quiet?: boolean): void;
  /** Интенсивность (0 — спокойно, 1 — бой, -1 — чайхана). */
  intensity(v: number): void;
  setVolumes(music: number, sfx: number): void;
  voice(seed: number, pitch: number): void;
  /** Где герой: зона и материал (шаги, эхо комнаты), закрытое помещение. */
  env(zone: string, material: string, indoor: boolean): void;
  /** Голова под водой: всё глуше. */
  underwater(on: boolean): void;
  /**
   * Своя кассета: файл игрока (url — ссылка на него в памяти браузера), вместо какой записи играть
   * (null — только в магнитофоне) и «без голоса». null — кассеты нет. Имя записи '@tape' играет саму кассету.
   */
  tape(t: OwnTape | null): void;
}

export interface OwnTape {
  url: string;
  as: string | null;
  novoice: boolean;
}

/** Имя записи «своя кассета» для sound.music. */
export const TAPE = '@tape';
/** Записи-продолжения: для своей кассеты это тот же бой, что и запись справа. */
export const TAPE_SAME: Readonly<Record<string, string>> = { boss11: 'boss10' };

const noop: SoundApi = {
  unlock() {},
  sfx() {},
  music() {},
  intensity() {},
  setVolumes() {},
  voice() {},
  env() {},
  underwater() {},
  tape() {},
};

export let sound: SoundApi = noop;
export function setSound(s: SoundApi): void {
  sound = s;
}
