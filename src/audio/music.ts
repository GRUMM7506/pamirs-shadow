/**
 * Композитор: из описания трека (темп, лад, прогрессия, инструменты) детерминированно строит
 * трекерные паттерны. Слои: calm (пэд, струны), action (барабаны, бас) и lead (мелодия босса).
 * Динамика — громкостью слоёв в движке (интенсивность боя, чайхана).
 */

export type Inst = 'rubab' | 'dutar' | 'pad' | 'bass' | 'lead' | 'arp' | 'bell' | 'dum' | 'tak' | 'jingle' | 'kick' | 'snare' | 'hat';
export type Layer = 'calm' | 'action' | 'lead';

export interface NoteEv {
  step: number;
  inst: Inst;
  layer: Layer;
  midi: number;
  /** Длительность в шагах (16-е). */
  len: number;
  vel: number;
}

export interface Song {
  id: string;
  bpm: number;
  steps: number;
  events: NoteEv[];
  /** Эхо для струн (пещеры, озеро). */
  echo: number;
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

interface TrackDef {
  bpm: number;
  root: number;
  mode: keyof typeof MODES;
  prog: number[];
  pluck?: 'rubab' | 'dutar';
  density: number;
  drums: 'doira' | 'electro' | 'both' | 'none';
  bass: 'pump' | 'roots' | 'none';
  pad: boolean;
  arp?: boolean;
  lead?: boolean;
  bell?: boolean;
  echo?: number;
  /** Ритм дойры: D — дум, t — так, j — бубенцы, . — пауза (16 шагов). */
  usul?: string;
}

export const TRACKS: Record<string, TrackDef> = {
  title: { bpm: 84, root: 57, mode: 'aeolian', prog: [0, 5, 3, 4], pluck: 'dutar', density: 0.35, drums: 'none', bass: 'roots', pad: true, arp: true, echo: 0.3 },
  city: { bpm: 100, root: 57, mode: 'aeolian', prog: [0, 5, 2, 6], pluck: 'rubab', density: 0.4, drums: 'electro', bass: 'pump', pad: true, arp: true, echo: 0.2 },
  varzob: { bpm: 104, root: 62, mode: 'dorian', prog: [0, 3, 0, 4], pluck: 'rubab', density: 0.55, drums: 'doira', bass: 'roots', pad: true, usul: 'D..tD.t.D..tD.tj' },
  lake: { bpm: 78, root: 60, mode: 'lydian', prog: [0, 1, 5, 4], pluck: 'dutar', density: 0.3, drums: 'doira', bass: 'roots', pad: true, bell: true, echo: 0.4, usul: 'D.......t...j...' },
  ruins: { bpm: 92, root: 62, mode: 'hijaz', prog: [0, 1, 0, 6], pluck: 'rubab', density: 0.5, drums: 'doira', bass: 'roots', pad: true, usul: 'D.tt.tD.t.D.t.tj' },
  caves: { bpm: 68, root: 52, mode: 'phrygian', prog: [0, 1, 0, 5], pluck: 'dutar', density: 0.2, drums: 'doira', bass: 'roots', pad: true, bell: true, echo: 0.55, usul: 'D...........t...' },
  pamir: { bpm: 82, root: 59, mode: 'aeolian', prog: [0, 6, 5, 6], pluck: 'dutar', density: 0.35, drums: 'doira', bass: 'roots', pad: true, bell: true, echo: 0.35, usul: 'D.....t.D.....t.' },
  hisor: { bpm: 108, root: 55, mode: 'harmonic', prog: [0, 5, 3, 4], pluck: 'rubab', density: 0.5, drums: 'both', bass: 'pump', pad: true, usul: 'D.t.D.ttD.t.D.tj' },
  tugai: { bpm: 96, root: 57, mode: 'mixolydian', prog: [0, 6, 3, 0], pluck: 'dutar', density: 0.45, drums: 'doira', bass: 'roots', pad: true, echo: 0.25, usul: 'D..t..D.t.D..tj.' },
  asht: { bpm: 108, root: 60, mode: 'mixolydian', prog: [0, 3, 4, 0], pluck: 'dutar', density: 0.5, drums: 'doira', bass: 'roots', pad: true, bell: true, echo: 0.2, usul: 'D.t.D.tjD.t.D...' },
  boss1: { bpm: 140, root: 57, mode: 'aeolian', prog: [0, 0, 5, 6], pluck: 'rubab', density: 0.5, drums: 'electro', bass: 'pump', pad: true, arp: true, lead: true },
  boss2: { bpm: 132, root: 50, mode: 'dorian', prog: [0, 6, 5, 6], pluck: 'rubab', density: 0.5, drums: 'both', bass: 'pump', pad: true, lead: true, usul: 'D.D.t.D.D.t.t.t.' },
  boss3: { bpm: 126, root: 52, mode: 'phrygian', prog: [0, 1, 0, 6], pluck: 'dutar', density: 0.45, drums: 'both', bass: 'pump', pad: true, lead: true, echo: 0.3, usul: 'D..tD..tD..tD.tt' },
  boss4: { bpm: 138, root: 50, mode: 'hijaz', prog: [0, 1, 6, 1], pluck: 'rubab', density: 0.6, drums: 'both', bass: 'pump', pad: true, lead: true, usul: 'D.tt.tD.t.D.t.tt' },
  boss5: { bpm: 120, root: 48, mode: 'phrygian', prog: [0, 1, 5, 1], pluck: 'dutar', density: 0.4, drums: 'both', bass: 'pump', pad: true, lead: true, bell: true, echo: 0.4, usul: 'D.....t.D..t..t.' },
  boss6: { bpm: 146, root: 59, mode: 'aeolian', prog: [0, 5, 6, 4], pluck: 'rubab', density: 0.55, drums: 'both', bass: 'pump', pad: true, lead: true, arp: true, usul: 'D.t.D.t.D.ttD.tj' },
  boss7: { bpm: 150, root: 52, mode: 'dorian', prog: [0, 0, 3, 6], pluck: 'rubab', density: 0.6, drums: 'both', bass: 'pump', pad: true, lead: true, usul: 'D.D.tjD.D.t.D.tt' },
  boss8: { bpm: 118, root: 53, mode: 'hijaz', prog: [0, 1, 0, 5], pluck: 'dutar', density: 0.45, drums: 'both', bass: 'pump', pad: true, lead: true, bell: true, echo: 0.45, usul: 'D...t.D..t..t.j.' },
  boss9: { bpm: 124, root: 48, mode: 'dorian', prog: [0, 3, 0, 4], pluck: 'rubab', density: 0.55, drums: 'both', bass: 'pump', pad: true, lead: true, usul: 'D.D.t...D.D.t.tj' },
  final: { bpm: 152, root: 55, mode: 'harmonic', prog: [0, 5, 1, 4], pluck: 'rubab', density: 0.6, drums: 'both', bass: 'pump', pad: true, lead: true, arp: true, usul: 'D.tDt.D.tD.tD.tt' },
  ending: { bpm: 72, root: 60, mode: 'mixolydian', prog: [0, 6, 3, 0], pluck: 'dutar', density: 0.3, drums: 'none', bass: 'roots', pad: true, bell: true, echo: 0.4 },
  ending_true: { bpm: 76, root: 62, mode: 'ionian', prog: [0, 4, 5, 3], pluck: 'dutar', density: 0.4, drums: 'doira', bass: 'roots', pad: true, bell: true, echo: 0.35, usul: 'D.......t...j...' },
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

const cache = new Map<string, Song>();

export function buildSong(id: string): Song | null {
  const hit = cache.get(id);
  if (hit) return hit;
  const t = TRACKS[id];
  if (!t) return null;
  const r = rng(hash(id));
  const mode = MODES[t.mode]!;
  const bars = t.prog.length * 2;
  const steps = bars * 16;
  const ev: NoteEv[] = [];
  const add = (step: number, inst: Inst, layer: Layer, midi: number, len: number, vel: number): void => {
    ev.push({ step, inst, layer, midi, len, vel });
  };

  // мотив струн: 2 такта, повторяется с вариациями от аккорда
  const motif: { s: number; d: number; len: number }[] = [];
  for (let s = 0; s < 32; s++) {
    const strong = s % 4 === 0;
    if (r() < t.density * (strong ? 1.4 : 0.7)) {
      const d = Math.floor(r() * 5) - 1 + (s >= 16 ? Math.floor(r() * 3) : 0);
      const len = r() < 0.3 ? 4 : r() < 0.5 ? 2 : 1;
      motif.push({ s, d, len });
    }
  }
  if (motif.length === 0) motif.push({ s: 0, d: 0, len: 4 });

  // мелодия босса: 4 такта, быстрее
  const leadLine: { s: number; d: number; len: number }[] = [];
  let ld = 4;
  for (let s = 0; s < 64; s += r() < 0.3 ? 1 : 2) {
    if (r() < 0.75) {
      ld += Math.floor(r() * 5) - 2;
      ld = Math.max(0, Math.min(10, ld));
      leadLine.push({ s, d: ld, len: r() < 0.25 ? 4 : 2 });
    }
  }

  for (let bar = 0; bar < bars; bar++) {
    const chordDeg = t.prog[bar % t.prog.length]!;
    const base = bar * 16;
    const variation = bar >= t.prog.length; // вторая половина — вариация
    // пэд: трезвучие на весь такт
    if (t.pad) {
      for (const k of [0, 2, 4]) add(base, 'pad', 'calm', degree(t.root - 12, mode, chordDeg + k), 16, 0.5);
    }
    // струны
    if (t.pluck) {
      const half = (bar % 2) * 16;
      for (const m of motif) {
        if (m.s < half || m.s >= half + 16) continue;
        const shift = variation && r() < 0.3 ? (r() < 0.5 ? 1 : -1) : 0;
        add(base + (m.s - half), t.pluck, 'calm', degree(t.root, mode, chordDeg + m.d + shift), m.len, 0.55 + r() * 0.3);
      }
      // «дробь» рубаба на последней доле иногда
      if (t.pluck === 'rubab' && r() < 0.4) for (let k = 0; k < 4; k++) add(base + 12 + k, 'rubab', 'calm', degree(t.root, mode, chordDeg + 4 - k), 1, 0.35);
    }
    // арпеджио (неон)
    if (t.arp) {
      for (let s = 0; s < 16; s += 2) {
        const k = [0, 2, 4, 7][(s / 2) % 4]!;
        add(base + s, 'arp', 'calm', degree(t.root, mode, chordDeg + k), 1, 0.3);
      }
    }
    // колокольчики
    if (t.bell && bar % 2 === 0) add(base + Math.floor(r() * 4) * 4, 'bell', 'calm', degree(t.root + 12, mode, chordDeg + [0, 2, 4][Math.floor(r() * 3)]!), 8, 0.35);
    // бас
    const bassMidi = degree(t.root - 24, mode, chordDeg);
    if (t.bass === 'pump') {
      for (let s = 0; s < 16; s += 2) add(base + s, 'bass', 'action', bassMidi + (s % 8 === 6 ? 12 : 0), 2, s % 4 === 0 ? 0.8 : 0.55);
    } else if (t.bass === 'roots') {
      add(base, 'bass', 'calm', bassMidi, 8, 0.5);
      if (r() < 0.5) add(base + 10, 'bass', 'calm', degree(t.root - 24, mode, chordDeg + 4), 4, 0.4);
    }
    // барабаны
    if (t.drums === 'doira' || t.drums === 'both') {
      const u = t.usul ?? 'D..tD.t.D..tD.t.';
      for (let s = 0; s < 16; s++) {
        const c = u[s];
        if (c === 'D') add(base + s, 'dum', 'action', 0, 1, 0.8);
        else if (c === 't') add(base + s, 'tak', 'action', 0, 1, 0.6);
        else if (c === 'j') add(base + s, 'jingle', 'action', 0, 1, 0.5);
      }
    }
    if (t.drums === 'electro' || t.drums === 'both') {
      for (let s = 0; s < 16; s++) {
        if (s % 4 === 0) add(base + s, 'kick', 'action', 0, 1, 0.9);
        if (s % 8 === 4) add(base + s, 'snare', 'action', 0, 1, 0.7);
        if (s % 2 === 1 || (t.bpm > 120 && r() < 0.3)) add(base + s, 'hat', 'action', 0, 1, 0.4);
      }
    }
    // мелодия
    if (t.lead) {
      const off = (bar % 4) * 16;
      for (const n of leadLine) {
        if (n.s < off || n.s >= off + 16) continue;
        add(base + n.s - off, 'lead', 'lead', degree(t.root, mode, n.d), n.len, 0.45);
      }
    }
  }
  const song: Song = { id, bpm: t.bpm, steps, events: ev.sort((a, b) => a.step - b.step), echo: t.echo ?? 0.15 };
  cache.set(id, song);
  return song;
}
