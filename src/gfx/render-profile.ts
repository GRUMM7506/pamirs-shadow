/** Опциональные CPU-таймеры этапов. Не выдают время Canvas-вызовов за время GPU. */
import { frameStats, type FrameStats } from '../engine/loop';

export const RENDER_STAGES = [
  'prepare',
  'background',
  'world-back',
  'actors',
  'liquids',
  'world-front',
  'lighting',
  'emissive',
  'foreground-weather',
  'combat-effects',
  'post',
  'ui',
] as const;
export type RenderStage = (typeof RENDER_STAGES)[number];
const SAMPLES = 120;

export class RenderProfiler {
  private values = RENDER_STAGES.map(() => new Float32Array(SAMPLES));
  private current = new Float64Array(RENDER_STAGES.length);
  private active = false;
  private stage = 0;
  private last = 0;
  private frames = 0;
  private room: string | null = null;
  private scale = 0;

  constructor(
    readonly enabled: boolean,
    private now: () => number = () => performance.now(),
  ) {}

  begin(room: string, scale: number): void {
    if (!this.enabled) return;
    if (room !== this.room || scale !== this.scale) {
      this.room = room;
      this.scale = scale;
      this.frames = 0;
      for (const row of this.values) row.fill(0);
    }
    this.current.fill(0);
    this.stage = 0;
    this.active = true;
    this.last = this.now();
  }

  mark(stage: RenderStage): void {
    if (!this.active) return;
    const t = this.now();
    this.current[this.stage]! += t - this.last;
    this.last = t;
    this.stage = RENDER_STAGES.indexOf(stage);
  }

  end(): void {
    if (!this.active) return;
    this.current[this.stage]! += this.now() - this.last;
    const slot = this.frames++ % SAMPLES;
    for (let i = 0; i < this.values.length; i++) this.values[i]![slot] = this.current[i]!;
    this.active = false;
  }

  snapshot(): {
    enabled: boolean;
    room: string | null;
    scale: number;
    frames: number;
    stages: Record<RenderStage, FrameStats>;
  } {
    const stages = {} as Record<RenderStage, FrameStats>;
    for (let i = 0; i < RENDER_STAGES.length; i++)
      stages[RENDER_STAGES[i]!] = frameStats(this.values[i]!, this.frames, SAMPLES);
    return {
      enabled: this.enabled,
      room: this.room,
      scale: this.scale,
      frames: Math.min(this.frames, SAMPLES),
      stages,
    };
  }
}

export const renderProfile = new RenderProfiler(
  typeof location !== 'undefined' && new URLSearchParams(location.search).get('perf') === '1',
);
