/**
 * Композитор: из описания трека (темп, лад, две прогрессии, голоса) детерминированно строит
 * трекерную песню с формой: вступление (i), тема (A), вариация (a), контраст (B), проигрыш (b).
 * Мелодия собирается из фраз «вопрос — ответ» с каденцией на тонику; у трека может быть общий
 * лейтмотив (`theme`) — тогда ритм и контур темы совпадают с другими треками того же мотива.
 * Слои: calm (пэд, струны, мелодия), action (барабаны, бас) и lead (мелодия стража).
 * Динамика — громкостью слоёв в движке (интенсивность боя, чайхана).
 */

export type Inst =
  | 'rubab'
  | 'dutar'
  | 'santur'
  | 'pad'
  | 'bass'
  | 'sub'
  | 'lead'
  | 'arp'
  | 'bell'
  | 'nay'
  | 'ghijak'
  | 'choir'
  | 'drone'
  | 'dum'
  | 'tak'
  | 'jingle'
  | 'kick'
  | 'snare'
  | 'hat'
  | 'tom'
  | 'crash'
  | 'clap'
  | 'riff'
  | 'solo'
  | 'cowbell'
  | 'b808'
  | 'brass'
  | 'riser';
export type Layer = 'calm' | 'action' | 'lead';

export interface NoteEv {
  step: number;
  inst: Inst;
  layer: Layer;
  midi: number;
  /** Длительность в шагах (16-е). */
  len: number;
  vel: number;
  /** Форшлаг: нота, с которой голос соскальзывает в основную. */
  grace?: number;
}

export interface Song {
  id: string;
  bpm: number;
  steps: number;
  events: NoteEv[];
  /** События по шагам — для планировщика. */
  byStep: NoteEv[][];
  /** Эхо для струн (пещеры, озеро). */
  echo: number;
  /** Доля реверберации. */
  space: number;
  /** Драйв стража: сайдчейн от бочки в движке. */
  drive: boolean;
  /** Тоника (MIDI, регистр мелодии) — для финального аккорда. */
  root: number;
  /** Свинг: на сколько шага сдвинуты нечётные шестнадцатые. */
  swing: number;
  /** Что играть после полного прохода (вторая песня зоны). */
  next?: string;
  /** Лад: интервалы от тоники (для музыканта в чайхане). */
  scale: number[];
}

const MODES: Record<string, number[]> = {
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  hijaz: [0, 1, 4, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  ionian: [0, 2, 4, 5, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
};

type Voice = 'nay' | 'ghijak' | 'rubab' | 'dutar' | 'santur' | 'lead' | 'solo' | 'cowbell';
/** Как звучит бой со стражем: рок (гитары), фонк (ковбелл и бас 808), народный бой (дойра, карнай, гиджак). */
export type Style = 'rock' | 'phonk' | 'folk';

interface TrackDef {
  bpm: number;
  /** Тоника в регистре мелодии (MIDI). */
  root: number;
  mode: keyof typeof MODES;
  /** Аккорды темы (ступени лада, по такту). */
  prog: number[];
  /** Аккорды контрастной части. */
  progB?: number[];
  /** Голос мелодии. */
  melody: Voice;
  /** Второй голос в вариации и контрасте. */
  counter?: 'nay' | 'ghijak' | 'lead';
  /** Струна аккомпанемента. */
  pluck?: 'rubab' | 'dutar' | 'santur';
  density: number;
  drums: 'doira' | 'electro' | 'both' | 'none';
  bass: 'pump' | 'roots' | 'none';
  pad: boolean;
  arp?: boolean;
  /** Мелодия в слое стража (звучит только в бою). */
  lead?: boolean;
  bell?: boolean;
  /** Бурдон тоники (как танбур). */
  drone?: boolean;
  choir?: boolean;
  tom?: boolean;
  sub?: boolean;
  echo?: number;
  space?: number;
  /** Ритм дойры: D — дум, t — так, j — бубенцы, . — пауза (16 шагов). */
  usul?: string;
  /** Форма: i — вступление, A — тема, a — вариация, B — контраст, b — проигрыш. */
  form?: string;
  /** Лейтмотив: треки с одним мотивом делят ритм и контур темы. */
  theme?: string;
  /** Свой рисунок боя вместо рок-драйва: 'broken' — ломаный бит с синкопами и половинным темпом в теме. */
  beat?: 'broken';
  /** Стиль боя (у треков стражей); по умолчанию рок. */
  style?: Style;
  next?: string;
}

export const TRACKS: Record<string, TrackDef> = {
  // ── титул и концовки: общий мотив «main» ──
  title: {
    bpm: 72,
    root: 57,
    mode: 'aeolian',
    prog: [0, 5, 2, 6],
    progB: [3, 0, 5, 4],
    melody: 'nay',
    counter: 'ghijak',
    pluck: 'santur',
    density: 0.35,
    drums: 'none',
    bass: 'roots',
    pad: true,
    drone: true,
    choir: true,
    bell: true,
    echo: 0.3,
    space: 0.55,
    theme: 'main',
  },
  ending: {
    bpm: 70,
    root: 60,
    mode: 'mixolydian',
    prog: [0, 6, 3, 0],
    progB: [5, 3, 6, 0],
    melody: 'nay',
    counter: 'ghijak',
    pluck: 'santur',
    density: 0.3,
    drums: 'none',
    bass: 'roots',
    pad: true,
    choir: true,
    bell: true,
    echo: 0.4,
    space: 0.55,
    theme: 'main',
  },
  ending_true: {
    bpm: 76,
    root: 62,
    mode: 'ionian',
    prog: [0, 4, 5, 3],
    progB: [3, 0, 4, 5],
    melody: 'ghijak',
    counter: 'nay',
    pluck: 'santur',
    density: 0.4,
    drums: 'doira',
    bass: 'roots',
    pad: true,
    drone: true,
    choir: true,
    bell: true,
    echo: 0.35,
    space: 0.5,
    usul: 'D.......t...j...',
    theme: 'main',
  },

  // ── зоны: у каждой две песни, они сменяют друг друга ──
  city: {
    bpm: 100,
    root: 57,
    mode: 'aeolian',
    prog: [0, 5, 2, 6],
    progB: [3, 4, 5, 6],
    melody: 'rubab',
    counter: 'lead',
    pluck: 'dutar',
    density: 0.45,
    drums: 'electro',
    bass: 'pump',
    pad: true,
    arp: true,
    echo: 0.25,
    space: 0.3,
    next: 'city2',
  },
  city2: {
    bpm: 88,
    root: 54,
    mode: 'dorian',
    prog: [0, 3, 6, 0],
    progB: [2, 3, 4, 0],
    melody: 'lead',
    counter: 'ghijak',
    pluck: 'santur',
    density: 0.35,
    drums: 'electro',
    bass: 'roots',
    pad: true,
    arp: true,
    choir: true,
    echo: 0.35,
    space: 0.45,
    next: 'city',
  },
  varzob: {
    bpm: 104,
    root: 62,
    mode: 'dorian',
    prog: [0, 3, 0, 4],
    progB: [6, 3, 0, 4],
    melody: 'nay',
    counter: 'ghijak',
    pluck: 'rubab',
    density: 0.5,
    drums: 'doira',
    bass: 'roots',
    pad: true,
    space: 0.3,
    usul: 'D..tD.t.D..tD.tj',
    next: 'varzob2',
  },
  varzob2: {
    bpm: 116,
    root: 55,
    mode: 'mixolydian',
    prog: [0, 6, 3, 0],
    progB: [5, 3, 6, 4],
    melody: 'rubab',
    counter: 'nay',
    pluck: 'dutar',
    density: 0.55,
    drums: 'doira',
    bass: 'roots',
    pad: true,
    space: 0.3,
    usul: 'D.tD.tD.t.D.t.tj',
    next: 'varzob',
  },
  lake: {
    bpm: 78,
    root: 60,
    mode: 'lydian',
    prog: [0, 1, 5, 4],
    progB: [5, 2, 1, 4],
    melody: 'nay',
    counter: 'ghijak',
    pluck: 'santur',
    density: 0.3,
    drums: 'doira',
    bass: 'roots',
    pad: true,
    choir: true,
    bell: true,
    echo: 0.4,
    space: 0.6,
    usul: 'D.......t...j...',
    next: 'lake2',
  },
  lake2: {
    bpm: 66,
    root: 52,
    mode: 'dorian',
    prog: [0, 3, 0, 6],
    progB: [2, 6, 3, 0],
    melody: 'santur',
    counter: 'nay',
    pluck: 'dutar',
    density: 0.3,
    drums: 'none',
    bass: 'roots',
    pad: true,
    drone: true,
    choir: true,
    bell: true,
    echo: 0.45,
    space: 0.65,
    next: 'lake',
  },
  ruins: {
    bpm: 92,
    root: 62,
    mode: 'hijaz',
    prog: [0, 1, 0, 6],
    progB: [3, 1, 6, 0],
    melody: 'ghijak',
    counter: 'nay',
    pluck: 'rubab',
    density: 0.5,
    drums: 'doira',
    bass: 'roots',
    pad: true,
    drone: true,
    space: 0.4,
    usul: 'D.tt.tD.t.D.t.tj',
    next: 'ruins2',
  },
  ruins2: {
    bpm: 84,
    root: 57,
    mode: 'hijaz',
    prog: [0, 6, 1, 0],
    progB: [3, 0, 6, 1],
    melody: 'nay',
    counter: 'ghijak',
    pluck: 'dutar',
    density: 0.4,
    drums: 'doira',
    bass: 'roots',
    pad: true,
    drone: true,
    bell: true,
    space: 0.5,
    usul: 'D...t.D.D...t.tj',
    next: 'ruins',
  },
  caves: {
    bpm: 66,
    root: 52,
    mode: 'phrygian',
    prog: [0, 1, 0, 5],
    progB: [3, 1, 6, 0],
    melody: 'ghijak',
    counter: 'nay',
    pluck: 'dutar',
    density: 0.22,
    drums: 'doira',
    bass: 'none',
    sub: true,
    pad: true,
    drone: true,
    choir: true,
    bell: true,
    echo: 0.55,
    space: 0.75,
    usul: 'D...........t...',
    next: 'caves2',
  },
  caves2: {
    bpm: 58,
    root: 50,
    mode: 'aeolian',
    prog: [0, 5, 3, 0],
    progB: [5, 6, 0, 4],
    melody: 'nay',
    counter: 'ghijak',
    pluck: 'santur',
    density: 0.2,
    drums: 'none',
    bass: 'none',
    sub: true,
    pad: true,
    drone: true,
    choir: true,
    bell: true,
    echo: 0.5,
    space: 0.8,
    next: 'caves',
  },
  pamir: {
    bpm: 82,
    root: 59,
    mode: 'aeolian',
    prog: [0, 6, 5, 6],
    progB: [3, 5, 0, 4],
    melody: 'nay',
    counter: 'ghijak',
    pluck: 'dutar',
    density: 0.35,
    drums: 'doira',
    bass: 'roots',
    pad: true,
    drone: true,
    choir: true,
    bell: true,
    echo: 0.35,
    space: 0.6,
    usul: 'D.....t.D.....t.',
    next: 'pamir2',
  },
  pamir2: {
    bpm: 74,
    root: 62,
    mode: 'mixolydian',
    prog: [0, 6, 3, 0],
    progB: [5, 6, 3, 4],
    melody: 'ghijak',
    counter: 'nay',
    pluck: 'santur',
    density: 0.3,
    drums: 'doira',
    bass: 'roots',
    pad: true,
    drone: true,
    choir: true,
    bell: true,
    echo: 0.35,
    space: 0.6,
    usul: 'D.......D...t.j.',
    next: 'pamir',
  },
  hisor: {
    bpm: 108,
    root: 55,
    mode: 'harmonic',
    prog: [0, 5, 3, 4],
    progB: [3, 0, 5, 4],
    melody: 'rubab',
    counter: 'ghijak',
    pluck: 'dutar',
    density: 0.5,
    drums: 'both',
    bass: 'pump',
    pad: true,
    tom: true,
    space: 0.35,
    usul: 'D.t.D.ttD.t.D.tj',
    next: 'hisor2',
  },
  hisor2: {
    bpm: 96,
    root: 60,
    mode: 'harmonic',
    prog: [0, 3, 4, 0],
    progB: [5, 3, 4, 4],
    melody: 'ghijak',
    counter: 'nay',
    pluck: 'rubab',
    density: 0.45,
    drums: 'doira',
    bass: 'roots',
    pad: true,
    tom: true,
    choir: true,
    drone: true,
    space: 0.45,
    usul: 'D..tD.t.D.tt.tD.',
    next: 'hisor',
  },

  tugai: {
    bpm: 96,
    root: 57,
    mode: 'mixolydian',
    prog: [0, 6, 3, 0],
    progB: [5, 3, 6, 4],
    melody: 'nay',
    counter: 'ghijak',
    pluck: 'dutar',
    density: 0.45,
    drums: 'doira',
    bass: 'roots',
    pad: true,
    drone: true,
    echo: 0.25,
    space: 0.4,
    usul: 'D..t..D.t.D..tj.',
    next: 'tugai2',
  },
  tugai2: {
    bpm: 86,
    root: 53,
    mode: 'dorian',
    prog: [0, 6, 3, 0],
    progB: [2, 3, 6, 0],
    melody: 'ghijak',
    counter: 'nay',
    pluck: 'santur',
    density: 0.35,
    drums: 'doira',
    bass: 'roots',
    pad: true,
    bell: true,
    echo: 0.3,
    space: 0.45,
    usul: 'D.....tjD..t....',
    next: 'tugai',
  },
  asht: {
    bpm: 108,
    root: 60,
    mode: 'mixolydian',
    prog: [0, 3, 4, 0],
    progB: [5, 3, 6, 4],
    melody: 'rubab',
    counter: 'nay',
    pluck: 'dutar',
    density: 0.5,
    drums: 'doira',
    bass: 'roots',
    pad: true,
    bell: true,
    echo: 0.2,
    space: 0.3,
    usul: 'D.t.D.tjD.t.D...',
    next: 'asht2',
  },
  asht2: {
    bpm: 120,
    root: 62,
    mode: 'ionian',
    prog: [0, 3, 4, 0],
    progB: [5, 3, 1, 4],
    melody: 'nay',
    counter: 'ghijak',
    pluck: 'rubab',
    density: 0.55,
    drums: 'doira',
    bass: 'roots',
    pad: true,
    bell: true,
    space: 0.3,
    usul: 'D.tjD.t.D.tjD.t.',
    next: 'asht',
  },

  // ── чайхана: своя застольная — дойра с бубенцами, рубаб ведёт, най отвечает. Звучит в магнитофоне ──
  chay: {
    bpm: 112,
    root: 62,
    mode: 'dorian',
    prog: [0, 3, 6, 0],
    progB: [5, 3, 4, 0],
    melody: 'rubab',
    counter: 'nay',
    pluck: 'dutar',
    density: 0.62,
    drums: 'doira',
    bass: 'roots',
    pad: false,
    space: 0.22,
    usul: 'D.tjD.ttD.tjDtt.',
    form: 'iAaBaA',
    next: 'chay2',
  },
  chay2: {
    bpm: 100,
    root: 57,
    mode: 'mixolydian',
    prog: [0, 6, 3, 0],
    progB: [3, 4, 6, 0],
    melody: 'nay',
    counter: 'ghijak',
    pluck: 'rubab',
    density: 0.5,
    drums: 'doira',
    bass: 'roots',
    pad: true,
    space: 0.28,
    usul: 'D..tD.t.D.ttD.tj',
    form: 'iAaBA',
    next: 'chay',
  },

  // ── Изнанка: мир без красок. Медленно, пусто, один смычок и хор издалека ──
  under: {
    bpm: 62,
    root: 50,
    mode: 'phrygian',
    prog: [0, 1, 0, 6],
    progB: [3, 1, 6, 0],
    melody: 'ghijak',
    pluck: 'santur',
    density: 0.28,
    drums: 'none',
    bass: 'roots',
    pad: true,
    drone: true,
    choir: true,
    echo: 0.45,
    space: 0.6,
    next: 'under2',
  },
  under2: {
    bpm: 68,
    root: 50,
    mode: 'aeolian',
    prog: [0, 5, 3, 0],
    progB: [6, 3, 5, 4],
    melody: 'nay',
    counter: 'ghijak',
    pluck: 'santur',
    density: 0.32,
    drums: 'none',
    bass: 'roots',
    pad: true,
    drone: true,
    bell: true,
    echo: 0.4,
    space: 0.6,
    next: 'under',
  },

  // ── стражи: без вступления, мелодия в слое боя ──
  boss1: {
    style: 'phonk',
    bpm: 140,
    root: 57,
    mode: 'aeolian',
    prog: [0, 0, 5, 6],
    progB: [3, 4, 5, 6],
    melody: 'lead',
    counter: 'ghijak',
    pluck: 'rubab',
    density: 0.5,
    drums: 'electro',
    bass: 'pump',
    pad: true,
    arp: true,
    lead: true,
    space: 0.25,
    form: 'AaBa',
  },
  boss2: {
    style: 'rock',
    bpm: 132,
    root: 50,
    mode: 'dorian',
    prog: [0, 6, 5, 6],
    progB: [3, 0, 6, 4],
    melody: 'lead',
    counter: 'ghijak',
    pluck: 'rubab',
    density: 0.5,
    drums: 'both',
    bass: 'pump',
    pad: true,
    lead: true,
    space: 0.25,
    usul: 'D.D.t.D.D.t.t.t.',
    form: 'AaBa',
  },
  boss3: {
    style: 'folk',
    bpm: 126,
    root: 52,
    mode: 'phrygian',
    prog: [0, 1, 0, 6],
    progB: [3, 5, 1, 0],
    melody: 'lead',
    counter: 'nay',
    pluck: 'dutar',
    density: 0.45,
    drums: 'both',
    bass: 'pump',
    pad: true,
    lead: true,
    choir: true,
    echo: 0.3,
    space: 0.4,
    usul: 'D..tD..tD..tD.tt',
    form: 'AaBa',
  },
  boss4: {
    style: 'folk',
    bpm: 138,
    root: 50,
    mode: 'hijaz',
    prog: [0, 1, 6, 1],
    progB: [3, 6, 1, 0],
    melody: 'lead',
    counter: 'ghijak',
    pluck: 'rubab',
    density: 0.6,
    drums: 'both',
    bass: 'pump',
    pad: true,
    lead: true,
    tom: true,
    space: 0.3,
    usul: 'D.tt.tD.t.D.t.tt',
    form: 'AaBa',
  },
  boss5: {
    style: 'phonk',
    bpm: 120,
    root: 48,
    mode: 'phrygian',
    prog: [0, 1, 5, 1],
    progB: [3, 6, 1, 0],
    melody: 'lead',
    counter: 'ghijak',
    pluck: 'dutar',
    density: 0.4,
    drums: 'both',
    bass: 'pump',
    pad: true,
    lead: true,
    bell: true,
    drone: true,
    choir: true,
    echo: 0.4,
    space: 0.5,
    usul: 'D.....t.D..t..t.',
    form: 'AaBa',
  },
  boss6: {
    style: 'rock',
    bpm: 146,
    root: 59,
    mode: 'aeolian',
    prog: [0, 5, 6, 4],
    progB: [3, 4, 5, 6],
    melody: 'lead',
    counter: 'nay',
    pluck: 'rubab',
    density: 0.55,
    drums: 'both',
    bass: 'pump',
    pad: true,
    lead: true,
    arp: true,
    tom: true,
    space: 0.3,
    usul: 'D.t.D.t.D.ttD.tj',
    form: 'AaBa',
  },
  boss7: {
    style: 'rock',
    bpm: 150,
    root: 52,
    mode: 'dorian',
    prog: [0, 0, 3, 6],
    progB: [3, 6, 0, 4],
    melody: 'lead',
    counter: 'ghijak',
    pluck: 'rubab',
    density: 0.6,
    drums: 'both',
    bass: 'pump',
    pad: true,
    lead: true,
    tom: true,
    space: 0.3,
    usul: 'D.D.tjD.D.t.D.tt',
    form: 'AaBa',
  },
  boss8: {
    style: 'phonk',
    bpm: 118,
    root: 53,
    mode: 'hijaz',
    prog: [0, 1, 0, 5],
    progB: [3, 1, 6, 0],
    melody: 'lead',
    counter: 'nay',
    pluck: 'dutar',
    density: 0.45,
    drums: 'both',
    bass: 'pump',
    pad: true,
    lead: true,
    bell: true,
    choir: true,
    drone: true,
    echo: 0.45,
    space: 0.55,
    usul: 'D...t.D..t..t.j.',
    form: 'AaBa',
  },
  boss9: {
    style: 'folk',
    bpm: 124,
    root: 48,
    mode: 'dorian',
    prog: [0, 3, 0, 4],
    progB: [6, 3, 0, 4],
    melody: 'lead',
    counter: 'nay',
    pluck: 'rubab',
    density: 0.55,
    drums: 'both',
    bass: 'pump',
    pad: true,
    lead: true,
    space: 0.3,
    usul: 'D.D.t...D.D.t.tj',
    form: 'AaBa',
  },
  // Тигран: ломаный бит. Тема идёт вполовину темпа и давит, вариация срывается в частый прямой бой.
  boss10: {
    bpm: 142,
    root: 48,
    mode: 'phrygian',
    prog: [0, 0, 1, 0],
    progB: [5, 6, 1, 0],
    melody: 'lead',
    counter: 'ghijak',
    pluck: 'santur',
    density: 0.62,
    drums: 'both',
    bass: 'pump',
    pad: true,
    lead: true,
    arp: true,
    tom: true,
    choir: true,
    sub: true,
    space: 0.25,
    usul: 'D..t..D...t.D.tj',
    form: 'AaBaAB',
    beat: 'broken',
  },
  // овертайм того же боя: быстрее, плотнее, с первой доли — без раскачки
  boss11: {
    bpm: 156,
    root: 48,
    mode: 'phrygian',
    prog: [0, 1, 0, 6],
    progB: [1, 0, 6, 5],
    melody: 'lead',
    counter: 'ghijak',
    pluck: 'santur',
    density: 0.7,
    drums: 'both',
    bass: 'pump',
    pad: true,
    lead: true,
    arp: true,
    tom: true,
    choir: true,
    sub: true,
    space: 0.22,
    usul: 'D.tD..t.D.t.DjtD',
    form: 'aBaBAB',
    beat: 'broken',
  },
  final: {
    style: 'rock',
    bpm: 152,
    root: 55,
    mode: 'harmonic',
    prog: [0, 5, 1, 4],
    progB: [3, 0, 5, 4],
    melody: 'lead',
    counter: 'ghijak',
    pluck: 'rubab',
    density: 0.6,
    drums: 'both',
    bass: 'pump',
    pad: true,
    lead: true,
    arp: true,
    tom: true,
    choir: true,
    space: 0.35,
    usul: 'D.tDt.D.tD.tD.tt',
    form: 'AaBaB',
    theme: 'main',
  },
};

function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hash(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Нота ступени лада (ступень может быть больше 7 — переходит в октаву). */
function degree(root: number, mode: number[], d: number): number {
  const o = Math.floor(d / 7);
  const i = ((d % 7) + 7) % 7;
  return root + o * 12 + mode[i]!;
}

// ───────────── мелодия ─────────────

interface MNote {
  s: number;
  d: number;
  len: number;
}

/** Ритм фразы в 2 такта: ячейки по доле, в конце — долгая нота и вдох. */
function rhythm(r: () => number, density: number): { s: number; len: number }[] {
  const cells: { c: number[]; w: number }[] = [
    { c: [4], w: 1 },
    { c: [2, 2], w: 0.5 + density },
    { c: [3, 1], w: 0.6 },
    { c: [2, 1, 1], w: density * 1.2 },
    { c: [1, 1, 2], w: density },
    { c: [-4], w: 0.5 * (1 - density) },
    { c: [8], w: (1 - density) * 0.8 },
  ];
  const out: { s: number; len: number }[] = [];
  let s = 0;
  while (s < 24) {
    const ok = cells.filter(
      (x) => !(x.c[0]! < 0 && s === 0) && !(x.c[0] === 8 && (s % 8 !== 0 || s + 8 > 24)),
    );
    let k = r() * ok.reduce((a, x) => a + x.w, 0);
    let pick = ok[0]!;
    for (const x of ok) {
      k -= x.w;
      if (k <= 0) {
        pick = x;
        break;
      }
    }
    for (const len of pick.c) {
      if (len > 0) out.push({ s, len });
      s += Math.abs(len);
    }
  }
  out.push({ s: 24, len: 6 });
  return out;
}

const isChordTone = (d: number, chord: number): boolean => [0, 2, 4].includes((((d - chord) % 7) + 7) % 7);

function snap(d: number, chord: number, choices?: number[]): number {
  if (choices) return choices.reduce((b, c) => (Math.abs(c - d) < Math.abs(b - d) ? c : b), choices[0]!);
  for (const k of [0, -1, 1, -2, 2]) if (isChordTone(d + k, chord) && d + k >= 0 && d + k <= 11) return d + k;
  return d;
}

function walk(
  r: () => number,
  rh: { s: number; len: number }[],
  start: number,
  off: number,
  chordOf: (bar: number) => number,
): MNote[] {
  let d = start;
  const out: MNote[] = [];
  for (const n of rh) {
    if (out.length > 0) {
      const x = r();
      if (x < 0.12) {
        // повтор
      } else if (x < 0.78) d += r() < 0.5 + (4.5 - d) * 0.08 ? 1 : -1;
      else d += (r() < 0.5 ? 1 : -1) * (2 + Math.floor(r() * 2));
    }
    d = Math.max(0, Math.min(10, d));
    const s = n.s + off;
    if (s % 8 === 0 || n.len >= 4) d = snap(d, chordOf(Math.floor(s / 16)));
    out.push({ s, d, len: n.len });
  }
  return out;
}

/** Тема в 8 тактов: мотив, его секвенция с полукаденцией, развитие, мотив с каденцией на тонику. */
function makeTheme(r: () => number, density: number, chordOf: (bar: number) => number): MNote[] {
  const r1 = rhythm(r, density);
  const r2 = rhythm(r, Math.min(1, density + 0.2));
  const p1 = walk(r, r1, 2 + Math.floor(r() * 3), 0, chordOf);
  const shift = Math.max(-2, Math.min(2, chordOf(2) - chordOf(0)));
  const p2 = p1.map((n, i) => {
    const s = n.s + 32;
    let d = Math.max(0, Math.min(10, n.d + shift));
    if (i === p1.length - 1) d = snap(d, 0, [1, 4, 8]);
    else if (s % 8 === 0) d = snap(d, chordOf(Math.floor(s / 16)));
    return { s, d, len: n.len };
  });
  const top = Math.max(...p1.map((n) => n.d));
  const p3 = walk(r, r2, Math.min(9, top + 1), 64, chordOf);
  const p4 = p1.map((n, i) => {
    const s = n.s + 96;
    let d = n.d;
    if (i === p1.length - 1) d = snap(d, 0, [0, 7]);
    else if (i === p1.length - 2) d = snap(d, 0, [1, 4, 6, 8]);
    else if (s % 8 === 0) d = snap(d, chordOf(Math.floor(s / 16)));
    return { s, d, len: n.len };
  });
  return [...p1, ...p2, ...p3, ...p4];
}

// ───────────── сборка ─────────────

const SECTION_BARS: Record<string, number> = { i: 4, A: 8, a: 8, B: 8, b: 4 };
const ENERGY: Record<string, number> = { i: 0.15, A: 0.6, a: 0.85, B: 0.75, b: 0.3 };
/**
 * Октава голоса относительно тоники трека. Най и сантур раньше всегда шли октавой выше — и на высоких
 * тониках най свистел чистым тоном на 1–1,5 кГц («пискляво»). Теперь октава вверх — только если тоника
 * низкая: мелодия держится около первой октавы.
 */
const HIGH_VOICE = new Set<Inst>(['nay', 'santur']);
function voiceOct(v: Inst, root: number): number {
  // ковбелл звенит в первой октаве и выше: ниже он превращается в гул
  if (v === 'cowbell') return root < 48 ? 24 : root < 60 ? 12 : 0;
  return HIGH_VOICE.has(v) && root + 12 <= 67 ? 12 : 0;
}
/** Потолок голоса (MIDI): нота выше уходит октавой вниз — редкий случай, когда тема забралась на самый верх. */
const CEIL: Partial<Record<Inst, number>> = { nay: 79, santur: 79, bell: 81, ghijak: 77, lead: 77, solo: 79, cowbell: 81, arp: 77, rubab: 76, dutar: 74 };
const PLUCKS = new Set<Inst>(['rubab', 'dutar', 'santur']);

/** Узоры аккомпанемента: [шаг, тон аккорда в ступенях]. */
const ARP_LOW: [number, number][][] = [
  [
    [0, 0],
    [6, 4],
    [10, 7],
  ],
  [
    [0, 0],
    [4, 2],
    [8, 4],
    [12, 2],
  ],
];
const ARP_MID: [number, number][][] = [
  [0, 2, 4, 7, 4, 2, 4, 7].map((d, i): [number, number] => [i * 2, d]),
  [0, 4, 7, 9, 7, 4, 2, 4].map((d, i): [number, number] => [i * 2, d]),
];
const ARP_HIGH: [number, number][][] = [
  [0, 4, 2, 4, 7, 4, 2, 4, 0, 4, 2, 4, 7, 9, 7, 4].map((d, i): [number, number] => [i, d]),
  [0, 2, 4, 2, 7, 4, 2, 4, 9, 7, 4, 2, 4, 2, 0, 2].map((d, i): [number, number] => [i, d]),
];

/** Риффы стража: X — квинта с ударением, o — заглушённый корень, 5 — квинта, 8 — октава. */
const RIFFS: Record<'A' | 'a' | 'B', string[]> = {
  A: ['X..oX..oX.oX.o8.', 'X..oX..oX.oXo5o.'],
  a: ['XooXooXoXooXoo5o', 'XooXooXoXoo8o5o.'],
  B: ['X.ooX.ooX.oo8.5.', 'X.ooX.ooX.ooXo88'],
};

/** Галоп: восьмая и две шестнадцатых — рифф скачет. */
const GALLOP_RIFFS: Record<'A' | 'a' | 'B', string[]> = {
  A: ['X.ooX.ooX.oo5.8.', 'X.ooX.ooX.o58.5.'],
  a: ['XoooXoooXooo8o5o', 'XoooXooo8o5oXo88'],
  B: ['X...X.o.5...8.o.', 'X...X.o.8.5.Xo5o'],
};
/** Тяжёлый шаг: долгие квинты с паузами, на вторую половину такта — ответ. */
const STOMP_RIFFS: Record<'A' | 'a' | 'B', string[]> = {
  A: ['X.....o.X...o.5.', 'X.....o.8...5.o.'],
  a: ['X..o..X.X..o8.5.', 'X..o..X.8.5.X.o.'],
  B: ['X.o.o.X.o.o.8.5.', 'X.o.o.8.o.5.Xo8o'],
};
const RIFF_SETS = [RIFFS, GALLOP_RIFFS, STOMP_RIFFS];

/** Фонк: бас 808. X — тоника (долгая), 5 и 8 — квинта и октава с подъездом от прошлой ноты. */
const BASS_808: Record<'A' | 'a' | 'B', string[]> = {
  A: ['X.....X...5.....', 'X.....X...8...5.'],
  a: ['X..X..X.X..X..8.', 'X..X..X.X..5..8.'],
  B: ['X.X...8.X.X...5.', 'X.X...8.X.5.8.X.'],
};
/** Народный бой: нагора (большие барабаны) — сила ударов по шагам, 0 — пауза. */
const NAGORA: Record<'A' | 'a' | 'B', number[]> = {
  A: [9, 0, 0, 0, 0, 0, 5, 0, 8, 0, 0, 0, 0, 0, 6, 0],
  a: [9, 0, 0, 6, 0, 0, 7, 0, 9, 0, 0, 6, 0, 5, 7, 0],
  B: [9, 0, 5, 0, 7, 0, 5, 0, 9, 0, 5, 6, 0, 7, 0, 6],
};

/** Ломаный бит (трек Изнанки): рифф отрывистый, с дырами — в них бьют бочка и хлопок. */
const BROKEN_RIFFS: Record<'A' | 'a' | 'B', string[]> = {
  A: ['X..o..X...o.8...', 'X..o..X..5..8.5.'],
  a: ['X.oX.o8.X.o5.o8.', 'X.oX.o8.5.8.X.o5'],
  B: ['8.8.5.X...8.5.X.', 'X.X.8.5.X.8.5.o8'],
};

const cache = new Map<string, Song>();

/**
 * Собрать песню. pass — номер проигрыша: тема та же, а орнаменты, второй голос,
 * колокольчики и сбивки каждый раз свои (кэшируются два варианта на трек).
 */
export function buildSong(id: string, pass = 0): Song | null {
  const key = id + '#' + (pass % 2);
  const hit = cache.get(key);
  if (hit) return hit;
  const t = TRACKS[id];
  if (!t) return null;
  const r = rng(hash(id) + (pass % 2) * 7919);
  const mode = MODES[t.mode]!;
  const progB = t.progB ?? [t.prog[2]!, t.prog[3]!, t.prog[0]!, t.prog[3]!];
  const motif = t.theme ?? id;
  const drive = !!t.lead;
  const themeDensity = t.theme ? 0.4 : drive ? Math.min(1, t.density + 0.2) : t.density;
  const themeA = makeTheme(rng(hash(motif)), themeDensity, (b) => t.prog[b % t.prog.length]!);
  const themeB = makeTheme(
    rng(hash(motif + ':b')),
    Math.min(1, themeDensity + 0.1),
    (b) => progB[b % progB.length]!,
  );
  const form = t.form ?? 'iAaBbA';
  const ev: NoteEv[] = [];
  const add = (
    step: number,
    inst: Inst,
    layer: Layer,
    midi: number,
    len: number,
    vel: number,
    grace?: number,
  ): void => {
    const top = CEIL[inst];
    if (top !== undefined)
      while (midi > top) {
        midi -= 12;
        if (grace !== undefined) grace -= 12;
      }
    ev.push(
      grace === undefined
        ? { step, inst, layer, midi, len, vel }
        : { step, inst, layer, midi, len, vel, grace },
    );
  };
  const melLayer: Layer = t.lead ? 'lead' : 'calm';
  // стиль боя: у рока тему ведёт соло-гитара, у фонка — ковбелл, у народного боя — гиджак;
  // у ломаного бита Изнанки остаётся синтезатор
  const style: Style | null = drive && t.beat !== 'broken' ? (t.style ?? 'rock') : null;
  const rock = style === 'rock';
  const phonk = style === 'phonk';
  const folk = style === 'folk';
  const melody: Voice =
    t.melody !== 'lead' || !style ? t.melody : rock ? 'solo' : phonk ? 'cowbell' : 'ghijak';
  // второй проигрыш песни зоны: первое проведение темы отдаём второму голосу — другой тембр
  const second = pass % 2 === 1 && !drive && !!t.counter && t.counter !== t.melody;
  let bar0 = 0;
  let counterD = 4;

  /**
   * Драйв стража: перегруженный рифф квинтами, бас за риффом, рок-барабаны поверх дойры,
   * брасс-стабы, тарелка на первой доле части и нарастание шума перед следующей.
   */
  const driveBar = (base: number, b: number, bars: number, sec: string, chord: number): void => {
    const busy = sec === 'a' || sec === 'B';
    const lastBar = b === bars - 1;
    if (b === 0) add(base, 'crash', 'action', 0, 1, sec === 'A' ? 0.7 : 0.9);
    if (lastBar) add(base, 'riser', 'action', 0, 16, busy ? 0.7 : 0.5);
    // рифф
    let rr = degree(t.root - 12, mode, chord);
    if (rr > 50) rr -= 12;
    const broken = t.beat === 'broken';
    const part = (sec === 'a' || sec === 'B' ? sec : 'A') as 'A' | 'a' | 'B';
    if (phonk) {
      // фонк: ни гитар, ни дойры — бочка, хлопок, частый хэт и бас 808, который «подъезжает» к ноте
      let low = rr - 12;
      while (low > 43) low -= 12;
      while (low < 31) low += 12;
      const fillBar = busy && lastBar;
      const pat = BASS_808[part][b % 2]!;
      let prev = low;
      for (let s = 0; s < (fillBar ? 8 : 16); s++) {
        const c = pat[s]!;
        if (c === '.') continue;
        let len = 1;
        while (len < 6 && s + len < 16 && pat[s + len] === '.') len++;
        const note = c === '5' ? low + 7 : c === '8' ? low + 12 : low;
        add(base + s, 'b808', 'action', note, len, c === 'X' ? 0.95 : 0.8, note !== prev ? prev : undefined);
        prev = note;
        // в теме бочка бьёт вместе с басом — половинный темп, тяжело
        if (!busy && c === 'X') add(base + s, 'kick', 'action', 0, 1, 0.95);
      }
      if (fillBar) {
        add(base, 'kick', 'action', 0, 1, 0.95);
        add(base + 4, 'clap', 'action', 0, 1, 0.8);
        for (let s = 8; s < 16; s++) {
          add(base + s, 'snare', 'action', 0, 1, 0.35 + (s - 8) * 0.07);
          add(base + s, 'hat', 'action', 0, 1, 0.2 + (s - 8) * 0.04);
        }
        return;
      }
      if (busy) {
        // вариация и контраст: прямая бочка в каждую долю, хлопок на вторую и четвёртую
        for (const k of [0, 4, 8, 12]) add(base + k, 'kick', 'action', 0, 1, 0.95);
        if (b % 2 === 1) add(base + 14, 'kick', 'action', 0, 1, 0.6);
        for (const k of [4, 12]) {
          add(base + k, 'clap', 'action', 0, 1, 0.85);
          add(base + k, 'snare', 'action', 0, 1, 0.5);
        }
      } else {
        add(base + 8, 'clap', 'action', 0, 1, 0.9);
        add(base + 8, 'snare', 'action', 0, 1, 0.6);
      }
      // хэт: восьмые с ударением на слабую долю, в конце каждого второго такта — дробь
      for (let s = 0; s < 16; s++) {
        const roll = b % 2 === 1 && s >= 12;
        if (!busy && !roll && s % 2 === 1) continue;
        add(base + s, 'hat', 'action', 0, 1, roll ? 0.22 + (s - 12) * 0.08 : s % 4 === 2 ? 0.46 : s % 2 === 0 ? 0.3 : 0.16);
      }
      return;
    }
    if (folk) {
      // народный бой: дутар рубит остинато, нагора держит шаг, карнай зовёт; дойра — как в зоне, в полную силу
      const hi = rr + 12;
      const pat = RIFF_SETS[hash(id) % RIFF_SETS.length]![part][b % 2]!;
      for (let s = 0; s < 16; s++) {
        const c = pat[s]!;
        if (c === '.') continue;
        const note = c === '5' ? hi + 7 : c === '8' ? hi + 12 : hi;
        add(base + s, 'dutar', 'action', note, 2, c === 'o' ? 0.4 : 0.8);
        if (c === 'X') add(base + s, 'dutar', 'action', hi + 7, 2, 0.55);
      }
      for (const [k, len] of busy ? [[0, 4], [6, 2], [8, 4], [14, 2]] : [[0, 6], [8, 6]])
        add(base + k!, 'bass', 'action', rr - 12, len!, k! % 8 === 0 ? 0.85 : 0.6);
      // карнай: долгий зов в начале части и каждые четыре такта, в насыщенных частях — ответы
      if (b % 4 === 0) for (const k of [0, 4]) add(base, 'brass', 'action', degree(t.root - 12, mode, chord + k), 12, 1.7);
      if (busy && b % 2 === 1)
        for (const k of [0, 6, 10])
          for (const d of [0, 4]) add(base + k, 'brass', 'action', degree(t.root - 12, mode, chord + d), 2, 1.2);
      if (busy && lastBar) {
        // сбивка: нагора разгоняется к следующей части
        add(base, 'kick', 'action', 0, 1, 0.8);
        for (let s = 0; s < 16; s++) if (s < 8 ? s % 4 === 0 : true) add(base + s, 'tom', 'action', 0, 1, s < 8 ? 0.8 : 0.45 + (s - 8) * 0.07);
        return;
      }
      const nag = NAGORA[part];
      for (let s = 0; s < 16; s++) if (nag[s]) add(base + s, 'tom', 'action', 0, 1, nag[s]! / 13);
      // бочка под нагорой — только вес на сильных долях; хлопки ладоней во второй половине
      for (const k of [0, 8]) add(base + k, 'kick', 'action', 0, 1, 0.7);
      if (busy) for (const k of [4, 12]) add(base + k, 'clap', 'action', 0, 1, sec === 'B' ? 0.7 : 0.5);
      return;
    }
    // у каждого стража свой рисунок риффа (по имени трека)
    const riffs = broken ? BROKEN_RIFFS : RIFF_SETS[hash(id) % RIFF_SETS.length]!;
    const pat = riffs[sec as 'A' | 'a' | 'B']?.[b % 2] ?? riffs.A[0]!;
    for (let s = 0; s < 16; s++) {
      const c = pat[s]!;
      if (c === '.') continue;
      let len = 1;
      while (c === 'X' && len < 3 && s + len < 16 && pat[s + len] === '.') len++;
      const accent = c !== 'o';
      const note = c === '5' ? rr + 7 : c === '8' ? rr + 12 : rr;
      add(base + s, 'riff', 'action', note, len, accent ? 0.9 : 0.55);
      if (c === 'X') add(base + s, 'riff', 'action', rr + 7, len, 0.75);
      // рок: квинтаккорд с октавой — плотнее
      if (c === 'X' && !broken) add(base + s, 'riff', 'action', rr + 12, len, 0.6);
      add(base + s, 'bass', 'action', rr - 12 + (c === '8' ? 12 : 0), len, accent ? 0.85 : 0.6);
    }
    // брасс-стабы: в роке их меньше — место занято гитарой
    if (busy) {
      const hits = b % 2 === 1 ? [0, 3, 6] : sec === 'B' ? [0, 6, 12] : [];
      for (const s of hits)
        for (const k of [0, 2, 4])
          add(base + s, 'brass', 'action', degree(t.root - 12, mode, chord + k), 2, broken ? 0.7 : 0.45);
    }
    // барабаны
    if (busy && lastBar) {
      for (const s of [0, 8]) add(base + s, 'kick', 'action', 0, 1, 0.85);
      add(base + 4, 'snare', 'action', 0, 1, 0.8);
      for (let s = 8; s < 16; s++)
        add(base + s, s < 12 ? 'snare' : 'tom', 'action', 0, 1, 0.45 + (s - 8) * 0.07);
      return;
    }
    if (broken) {
      // тема — в половинном темпе: бочка синкопами, хлопок один, на третью долю; в вариации бит выпрямляется и частит
      for (const s of busy ? [0, 3, 6, 8, 11, 14] : [0, 3, 6, 10]) add(base + s, 'kick', 'action', 0, 1, s % 8 === 0 ? 0.9 : 0.65);
      for (const s of busy ? [4, 12] : [8]) {
        add(base + s, 'snare', 'action', 0, 1, 0.9);
        add(base + s, 'clap', 'action', 0, 1, 0.65);
      }
      if (b % 2 === 1) add(base + 15, 'tom', 'action', 0, 1, 0.6);
      // хэт: восьмые с дробью шестнадцатых в конце такта
      for (let s = 0; s < 16; s++) {
        const roll = s >= 12 && b % 2 === 1;
        if (!busy && !roll && s % 2 === 1) continue;
        add(base + s, 'hat', 'action', 0, 1, s % 4 === 2 ? 0.45 : roll ? 0.2 + (s - 12) * 0.07 : 0.24);
      }
      return;
    }
    // рок-установка: бочка под рифф, малый на вторую и четвёртую, хэт восьмыми, раз в четыре такта — сбивка томами
    const fill = !lastBar && b % 4 === 3;
    const kicks = busy ? [0, 2, 3, 6, 8, 10, 11] : [0, 6, 8, 10];
    for (const s of kicks) if (!(fill && s >= 12)) add(base + s, 'kick', 'action', 0, 1, s % 4 === 0 ? 0.95 : 0.65);
    for (const s of [4, 12]) {
      if (fill && s === 12) continue;
      add(base + s, 'snare', 'action', 0, 1, 1);
      if (sec === 'B') add(base + s, 'clap', 'action', 0, 1, 0.5);
    }
    // тихий «призрак» малого перед сильной долей
    if (busy && b % 2 === 0) add(base + 15, 'snare', 'action', 0, 1, 0.3);
    if (fill) for (let s = 12; s < 16; s++) add(base + s, 'tom', 'action', 0, 1, 0.5 + (s - 12) * 0.1);
    for (let s = 0; s < (fill ? 12 : 16); s += busy ? 1 : 2) add(base + s, 'hat', 'action', 0, 1, s % 4 === 2 ? 0.5 : s % 2 === 0 ? 0.36 : 0.2);
  };

  for (const sec of form) {
    const bars = SECTION_BARS[sec]!;
    const energy = ENERGY[sec]!;
    const prog = sec === 'B' ? progB : t.prog;
    const theme = sec === 'B' ? themeB : themeA;
    const busy = sec === 'a' || sec === 'B';
    // бурдон: тоника и квинта на всю часть
    if (t.drone)
      add(
        bar0 * 16,
        'drone',
        'calm',
        t.root - (t.root < 60 ? 12 : 24),
        bars * 16,
        sec === 'i' || sec === 'b' ? 0.7 : 0.5,
      );

    for (let b = 0; b < bars; b++) {
      const base = (bar0 + b) * 16;
      const chord = prog[b % prog.length]!;
      const lastBar = b === bars - 1;

      // пэд: трезвучие, в спокойных треках с септимой
      if (t.pad) {
        const v = (0.35 + 0.25 * energy) * (drive ? (rock ? 0.35 : 0.6) : 1);
        for (const k of [0, 2, 4]) add(base, 'pad', 'calm', degree(t.root - 12, mode, chord + k), 16, v);
        if (!t.lead && t.bpm < 100)
          add(base, 'pad', 'calm', degree(t.root - 12, mode, chord + 6), 16, v * 0.5);
      }
      // хор: в вариации, контрасте, проигрыше и на последних тактах вступления
      if (t.choir && (busy || sec === 'b' || (sec === 'i' && b >= 2))) {
        for (const k of [0, 2, 4])
          add(
            base,
            'choir',
            'calm',
            degree(t.root, mode, chord + k - 7 * (k === 4 ? 1 : 0)),
            16,
            sec === 'b' ? 0.55 : 0.4,
          );
      }
      // струна аккомпанемента
      if (t.pluck && !phonk) {
        const set = energy < 0.4 ? ARP_LOW : energy < 0.7 || t.density < 0.35 ? ARP_MID : ARP_HIGH;
        const pat = set[(b + (sec === 'B' ? 1 : 0)) % set.length]!;
        const reg = t.pluck === 'santur' ? t.root : t.root - 12;
        for (const [s, k] of pat) {
          if (sec === 'i' && s % 4 !== 0 && r() < 0.5) continue;
          add(
            base + s,
            t.pluck,
            'calm',
            degree(reg, mode, chord + k),
            s % 4 === 0 ? 3 : 1,
            ((s % 4 === 0 ? 0.44 : 0.3) + r() * 0.1) * (rock ? 0.6 : 1),
          );
        }
        // «дробь» рубаба на последней доле
        if (t.pluck === 'rubab' && busy && r() < 0.35)
          for (let k = 0; k < 4; k++)
            add(base + 12 + k, 'rubab', 'calm', degree(reg + 12, mode, chord + 4 - k), 1, 0.35);
      }
      // неоновое арпеджио
      if (t.arp && sec !== 'b' && !rock) {
        for (let s = 0; s < 16; s += 2) {
          if (sec === 'i' && s >= 8) break;
          const k = [0, 2, 4, 7][(s / 2) % 4]!;
          add(base + s, 'arp', 'calm', degree(t.root, mode, chord + k), 1, 0.3);
        }
      }
      // колокольчики
      if (t.bell && (sec === 'i' || sec === 'A' || sec === 'b') && b % 2 === 0) {
        add(
          base + Math.floor(r() * 4) * 4,
          'bell',
          'calm',
          degree(t.root + (t.root <= 57 ? 12 : 0), mode, chord + [0, 2, 4][Math.floor(r() * 3)]!),
          8,
          0.35,
        );
      }
      // в проигрыше колокольчики повторяют начало темы
      if (t.bell && sec === 'b' && b < 2) {
        for (const n of themeA)
          if (n.s >= b * 16 && n.s < b * 16 + 16 && n.len >= 2)
            add(base + n.s - b * 16, 'bell', 'calm', degree(t.root + (t.root <= 57 ? 12 : 0), mode, n.d), n.len, 0.3);
      }

      // бас
      const bassMidi = degree(t.root - 24, mode, chord);
      if (t.sub && sec !== 'i') add(base, 'sub', 'calm', bassMidi < 33 ? bassMidi + 12 : bassMidi, 16, 0.6);
      if (drive) {
        // бас идёт за риффом (ниже)
      } else if (t.bass === 'pump' && sec !== 'i' && sec !== 'b') {
        for (let s = 0; s < 16; s += 2)
          add(base + s, 'bass', 'action', bassMidi + (s % 8 === 6 ? 12 : 0), 2, s % 4 === 0 ? 0.8 : 0.55);
      } else if (t.bass !== 'none' && sec !== 'i') {
        if (sec === 'b') add(base, 'bass', 'calm', bassMidi, 16, 0.4);
        else {
          add(base, 'bass', 'calm', bassMidi, 6, 0.5);
          add(base + 6, 'bass', 'calm', bassMidi, 2, 0.35);
          if (busy) add(base + 10, 'bass', 'calm', degree(t.root - 24, mode, chord + 4), 4, 0.4);
          if (busy && lastBar) add(base + 14, 'bass', 'calm', degree(t.root - 24, mode, chord + 1), 2, 0.4);
        }
      }

      // барабаны
      if ((t.drums === 'doira' || t.drums === 'both') && !phonk) {
        if (sec === 'b' && lastBar) {
          for (const s of [0, 4, 8, 10, 12, 13, 14, 15])
            add(base + s, s < 12 ? 'dum' : 'tak', 'action', 0, 1, 0.4 + s * 0.025);
        } else if (sec === 'b') {
          if (b === 0) add(base, 'jingle', 'action', 0, 1, 0.35);
        } else if (sec !== 'i' || (t.lead && b >= 2)) {
          const u = t.usul ?? 'D..tD.t.D..tD.t.';
          const soft = (sec === 'A' || sec === 'i' ? 0.75 : 1) * (drive ? (rock ? 0.5 : folk ? 1 : 0.7) : 1);
          for (let s = 0; s < 16; s++) {
            if (busy && lastBar && s >= 12) {
              add(base + s, 'tak', 'action', 0, 1, 0.45 + (s - 12) * 0.1);
              continue;
            }
            const c = u[s];
            if (c === 'D') add(base + s, 'dum', 'action', 0, 1, 0.8 * soft);
            else if (c === 't') add(base + s, 'tak', 'action', 0, 1, 0.6 * soft);
            else if (c === 'j' && sec !== 'A') add(base + s, 'jingle', 'action', 0, 1, 0.5);
            // ghost-удары между долями в насыщенных частях
            else if (busy && s % 2 === 1 && r() < 0.18) add(base + s, 'tak', 'action', 0, 1, 0.25);
          }
        }
      }
      if (drive) {
        driveBar(base, b, bars, sec, chord);
      } else if ((t.drums === 'electro' || t.drums === 'both') && sec !== 'i' && sec !== 'b') {
        const full = busy || t.lead;
        for (let s = 0; s < 16; s++) {
          if (busy && lastBar && s >= 12) {
            add(base + s, 'snare', 'action', 0, 1, 0.35 + (s - 12) * 0.12);
            continue;
          }
          if (s % 8 === 0 || (full && s % 4 === 0)) add(base + s, 'kick', 'action', 0, 1, 0.9);
          if (s % 8 === 4) add(base + s, 'snare', 'action', 0, 1, 0.7);
          if (s % 2 === 1 || (t.bpm > 120 && r() < 0.3))
            add(base + s, 'hat', 'action', 0, 1, full ? 0.4 : 0.3);
        }
      }
      if (t.tom && busy) {
        const tv = drive ? 0.55 : 1;
        add(base, 'tom', 'action', 0, 1, 0.75 * tv);
        if (b % 2 === 1) add(base + 10, 'tom', 'action', 0, 1, 0.6 * tv);
        if (lastBar && !drive)
          for (const s of [12, 13, 14, 15]) add(base + s, 'tom', 'action', 0, 1, 0.5 + (s - 12) * 0.1);
      }

      // мелодия
      if (sec === 'A' || busy) {
        const inBar = theme.filter((n) => n.s >= (b % 8) * 16 && n.s < (b % 8) * 16 + 16);
        const mInst: Voice = second && sec === 'A' ? t.counter! : melody;
        for (const n of inBar) {
          const at = base + n.s - (b % 8) * 16;
          const midi = degree(t.root + voiceOct(mInst, t.root), mode, n.d);
          const shape = 0.62 + 0.18 * Math.sin((n.s / 128) * Math.PI);
          const vel = shape + (n.s % 4 === 0 ? 0.08 : 0);
          if (PLUCKS.has(mInst) && busy && n.len >= 4) {
            // тремоло на долгой ноте, как играют на рубабе и сантуре
            for (let k = 0; k < n.len; k++)
              add(at + k, mInst, melLayer, midi, 1, vel * (k % 2 ? 0.55 : 0.75));
          } else {
            const grace =
              !PLUCKS.has(mInst) && busy && n.len >= 2 && r() < 0.35
                ? degree(t.root + voiceOct(mInst, t.root), mode, n.d + (n.d >= 10 ? -1 : 1))
                : undefined;
            // гиджак в бою без усилителя — играет громче, чтобы не тонуть под барабанами
            add(at, mInst, melLayer, midi, n.len, (mInst === melody ? vel : vel * 0.9) * (folk ? 1.9 : 1), grace);
            // у синтезатора — октавное удвоение; соло-гитаре и ковбеллу оно не нужно
            if (drive && busy && !style) add(at, melody, melLayer, midi - 12, n.len, vel * 0.55);
            // народный бой: тему гиджака октавой ниже подхватывает рубаб — тремоло на долгих нотах
            if (folk && busy)
              for (let k = 0; k < n.len; k += n.len >= 4 ? 1 : n.len) add(at + k, 'rubab', melLayer, midi - 12, 1, vel * (k % 2 ? 0.7 : 1.05));
            // фонк: долгая нота ковбелла повторяется восьмыми — так он и играет
            if (phonk) for (let k = 2; k < n.len; k += 2) add(at + k, 'cowbell', melLayer, midi, 2, vel * 0.7);
          }
        }
      }
      // второй голос: долгие тоны аккорда с плавным ведением
      if (t.counter && busy) {
        let held = false;
        for (const half of [0, 8]) {
          if (half === 8 && (held || r() < 0.4)) continue;
          const cands = [-3, -2, -1, 0, 1, 2, 3]
            .map((k) => counterD + k)
            .filter((d) => d >= 0 && d <= 9 && isChordTone(d, chord));
          counterD = cands.length ? cands[Math.floor(r() * cands.length)]! : counterD;
          const oct = t.counter === 'ghijak' ? -12 : voiceOct(t.counter, t.root);
          held = half === 0 && r() < 0.5;
          add(base + half, t.counter, melLayer, degree(t.root + oct, mode, counterD), held ? 16 : 8, 0.45);
        }
      }
    }
    bar0 += bars;
  }

  const steps = bar0 * 16;
  ev.sort((a, b) => a.step - b.step);
  const byStep: NoteEv[][] = Array.from({ length: steps }, () => []);
  for (const e of ev) byStep[e.step]!.push(e);
  const song: Song = {
    id,
    bpm: t.bpm,
    steps,
    events: ev,
    byStep,
    echo: t.echo ?? 0.15,
    space: t.space ?? 0.3,
    drive,
    root: t.root,
    scale: mode,
    // дойра «качает»: нечётные шестнадцатые чуть позже; у электроники и стражей — ровно
    swing: drive || t.drums === 'electro' ? 0 : t.drums === 'none' ? 0.06 : 0.12,
  };
  if (t.next) song.next = t.next;
  cache.set(key, song);
  return song;
}

// ───────────── музыкант в чайхане ─────────────

const STRUMS = ['X..xX.x.X..xX.x.', 'X.x.x.X.X.x.xx..', 'X..x..x.X..x.xx.'];
const LICKS = [
  [0, 2, 3, 4, 6, 8, 12],
  [0, 3, 4, 6, 8, 10, 12],
  [0, 1, 2, 4, 8, 10, 12],
  [0, 2, 4, 6, 7, 8, 12],
];

/**
 * Такт дутариста, который сидит в чайхане и подыгрывает музыке зоны:
 * два такта бой по двум струнам (тон аккорда и квинта), потом короткий наигрыш по ладу.
 * chord — текущий бас зоны (MIDI), tonic и scale — лад песни. Шаги 0..15.
 */
export function musicianBar(
  bar: number,
  chord: number,
  tonic: number,
  scale: number[],
  r: () => number,
): NoteEv[] {
  const inScale = (m: number): boolean => scale.includes((((m - tonic) % 12) + 12) % 12);
  const low = 45 + ((((chord - 45) % 12) + 12) % 12);
  const fifth = [7, 6, 8].map((k) => low + k).find(inScale) ?? low + 7;
  const ev: NoteEv[] = [];
  const add = (step: number, midi: number, len: number, vel: number): void => {
    ev.push({ step, inst: 'dutar', layer: 'calm', midi, len, vel });
  };
  const phrase = bar % 4 === 1 || bar % 4 === 3;
  if (!phrase) {
    const pat = STRUMS[(bar >> 2) % STRUMS.length]!;
    for (let s = 0; s < 16; s++) {
      const c = pat[s]!;
      if (c === 'X') {
        add(s, low, 4, s % 8 === 0 ? 0.55 : 0.45);
        add(s, fifth, 4, s % 8 === 0 ? 0.45 : 0.36);
      } else if (c === 'x')
        add(s, fifth + 5 <= low + 12 && inScale(fifth + 5) ? fifth + 5 : low + 12, 2, 0.28);
    }
    return ev;
  }
  // наигрыш: шаги по ладу от тона аккорда, в конце — снова тон аккорда
  const ladder: number[] = [];
  for (let m = low + 12; m <= low + 27; m++) if (inScale(m)) ladder.push(m);
  const chordIdx = [0, 2, 4].filter((i) => i < ladder.length);
  let i = chordIdx[Math.floor(r() * chordIdx.length)]!;
  const rhythm = LICKS[Math.floor(r() * LICKS.length)]!;
  add(0, low, 8, 0.4);
  add(0, fifth, 8, 0.32);
  for (let k = 0; k < rhythm.length; k++) {
    const at = rhythm[k]!;
    const last = k === rhythm.length - 1;
    if (last) {
      // разрешение на ближайший тон аккорда
      i = chordIdx.reduce((a, b) => (Math.abs(b - i) < Math.abs(a - i) ? b : a), chordIdx[0]!);
      if (bar % 4 === 3) add(at, low, 4, 0.4);
    } else if (k > 0) {
      const x = r();
      i += x < 0.55 ? -1 : x < 0.85 ? 1 : x < 0.93 ? 2 : -2;
      i = Math.max(0, Math.min(ladder.length - 1, i));
    }
    const len = last ? 4 : (rhythm[k + 1] ?? 16) - at;
    add(at, ladder[i]!, len, (at % 4 === 0 ? 0.6 : 0.48) + r() * 0.06);
  }
  return ev;
}
